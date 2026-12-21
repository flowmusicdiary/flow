import { requestRecordingPermissionsAsync, useAudioStream } from 'expo-audio';
import { audioForMic } from '../audioMode';
import { useEffect, useRef, useState } from 'react';
import { SamplesListener } from './levels';

/**
 * Escucha el micrófono y entrega cada bloque de audio (para medir el volumen o la afinación).
 * El audio llega como números en memoria, se mide y se descarta: no se graba ni se envía.
 */
export function useMicSamples(active: boolean, onSamples: SamplesListener) {
  const cb = useRef(onSamples);
  cb.current = onSamples;
  const [error, setError] = useState<'denied' | 'unavailable' | null>(null);

  const { stream } = useAudioStream({
    sampleRate: 44100, // calidad suficiente para las grabaciones; el detector y el afinador se adaptan
    channels: 1,
    encoding: 'float32',
    onBuffer: (b) => cb.current(new Float32Array(b.data), b.sampleRate, Date.now()),
  });

  useEffect(() => {
    if (!active || !stream) return;
    let stopped = false;
    let micOn = false;
    (async () => {
      try {
        const perm = await requestRecordingPermissionsAsync();
        if (!perm.granted) { setError('denied'); return; }
        await audioForMic(true);
        micOn = true;
        if (stopped) return;
        await stream.start();
        setError(null);
      } catch (e) {
        console.warn('Flow: microphone unavailable', e);
        setError('unavailable');
      }
    })();
    return () => {
      stopped = true;
      try { stream.stop(); } catch { /* ya parado */ }
      if (micOn) audioForMic(false).catch(() => {});
    };
  }, [active, stream]);

  return { error };
}
