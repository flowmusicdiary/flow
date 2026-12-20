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
    let node: ScriptProcessorNode | null = null;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) { setError('unavailable'); return; }
        media = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        if (stopped) { media.getTracks().forEach((t) => t.stop()); return; }
        ctx = new AudioContext();
        const src = ctx.createMediaStreamSource(media);
        // Bloques de audio seguidos, sin huecos (unos 85 ms cada uno a 48 kHz).
        const proc = ctx.createScriptProcessor(4096, 1, 1);
        const mute = ctx.createGain();
        mute.gain.value = 0; // no se oye nada: solo hace falta para que el navegador procese
        src.connect(proc);
        proc.connect(mute);
        mute.connect(ctx.destination);
        proc.onaudioprocess = (e) => {
          cb.current(new Float32Array(e.inputBuffer.getChannelData(0)), ctx!.sampleRate, Date.now());
        };
        node = proc;
        setError(null);
      } catch (e) {
        const name = (e as { name?: string })?.name;
        setError(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'unavailable');
      }
    })();
    return () => {
      stopped = true;
      if (node) node.onaudioprocess = null;
      media?.getTracks().forEach((t) => t.stop());
      ctx?.close().catch(() => {});
    };
  }, [active]);

  return { error };
}
