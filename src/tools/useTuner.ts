import { useCallback, useRef, useState } from 'react';
import { detectPitch } from './pitch';

const WINDOW_SEC = 0.2;

/** Recibe muestras del micrófono y devuelve la frecuencia detectada, suavizada. */
export function useTuner() {
  const acc = useRef<Float32Array>(new Float32Array(0));
  const recent = useRef<number[]>([]);
  const [freq, setFreq] = useState<number | null>(null);
  const lastUi = useRef(0);
  const lastRun = useRef(0);

  const analyse = useCallback((win: Float32Array, sampleRate: number) => {
    const f = detectPitch(win, sampleRate);
    const r = recent.current;
    if (f) {
      r.push(f);
      if (r.length > 3) r.shift();
    } else r.length = 0;
    const now = Date.now();
    if (now - lastUi.current > 100) {
      lastUi.current = now;
      // Solo se muestra una nota cuando las últimas lecturas coinciden (a menos de 20 cents):
      // así una lectura suelta equivocada (habitual en los extremos del piano) no aparece
      // como nota ni como «Afinado». Después, la mediana para que la aguja no tiemble.
      const steady = r.length === 3 && Math.abs(1200 * Math.log2(Math.max(...r) / Math.min(...r))) < 20;
      setFreq(steady ? [...r].sort((a, b) => a - b)[1] : null);
    }
  }, []);

  const push = useCallback((samples: Float32Array, sampleRate: number) => {
    // Se guarda una ventana móvil de 0,2 s
    // (las notas más graves del piano necesitan varios periodos de 36 ms).
    const keep = Math.floor(sampleRate * WINDOW_SEC);
    const merged = new Float32Array(Math.min(keep, acc.current.length + samples.length));
    const old = acc.current.subarray(Math.max(0, acc.current.length - (merged.length - samples.length)));
    merged.set(old);
    merged.set(samples.subarray(Math.max(0, samples.length - merged.length)), old.length);
    acc.current = merged;
    const now = Date.now();
    if (merged.length < keep || now - lastRun.current < 90) return;
    lastRun.current = now;
    analyse(merged, sampleRate);
  }, [analyse]);

  return { freq, push };
}
