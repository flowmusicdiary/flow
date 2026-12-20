import { useEffect, useRef, useState } from 'react';
import { SamplesListener } from './levels';

/**
 * Versión web: Web Audio API. El sonido se mide en el navegador y se descarta;
 * no se graba ni se envía a ningún sitio.
 */
export function useMicSamples(active: boolean, onSamples: SamplesListener) {
  const cb = useRef(onSamples);
  cb.current = onSamples;
  const [error, setError] = useState<'denied' | 'unavailable' | null>(null);

  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let ctx: AudioContext | null = null;
    let media: MediaStream | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) { setError('unavailable'); return; }
        media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        if (stopped) { media.getTracks().forEach((t) => t.stop()); return; }
        ctx = new AudioContext();
        const src = ctx.createMediaStreamSource(media);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 4096;
        src.connect(analyser);
        const buf = new Float32Array(analyser.fftSize);
        timer = setInterval(() => {
          analyser.getFloatTimeDomainData(buf);
          cb.current(buf, ctx!.sampleRate, Date.now());
        }, 100);
        setError(null);
      } catch (e) {
        const name = (e as { name?: string })?.name;
        setError(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'unavailable');
      }
    })();
    return () => {
      stopped = true;
      if (timer) clearInterval(timer);
      media?.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => {});
    };
  }, [active]);

  return { error };
}
