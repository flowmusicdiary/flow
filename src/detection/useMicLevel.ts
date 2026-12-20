import { requestRecordingPermissionsAsync, setAudioModeAsync, useAudioStream } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { LevelListener, rmsDb } from './levels';

/**
 * Escucha el micrófono y entrega el volumen de cada bloque de audio.
 * El audio llega como números en memoria, se mide y se descarta: no se graba ni se envía.
 */
export function useMicLevel(active: boolean, onLevel: LevelListener) {
  const cb = useRef(onLevel);
  cb.current = onLevel;
  const [error, setError] = useState<'denied' | 'unavailable' | null>(null);

  const { stream } = useAudioStream({
    sampleRate: 16000,
    channels: 1,
    encoding: 'float32',
    onBuffer: (b) => cb.current(rmsDb(new Float32Array(b.data)), Date.now()),
  });

  useEffect(() => {
    if (!active || !stream) return;
    let stopped = false;
    (async () => {
      try {
        const perm = await requestRecordingPermissionsAsync();
        if (!perm.granted) { setError('denied'); return; }
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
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
      setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    };
  }, [active, stream]);

  return { error };
}
