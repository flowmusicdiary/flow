import { useCallback, useRef, useState } from 'react';
import { detectPitch } from './pitch';

const WINDOW_SEC = 0.1;

/** Recibe muestras del micrófono y devuelve la frecuencia detectada, suavizada. */
export function useTuner() {
  const acc = useRef<Float32Array>(new Float32Array(0));
  const recent = useRef<number[]>([]);
  const [freq, setFreq] = useState<number | null>(null);
  const lastUi = useRef(0);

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
      // Mediana de las últimas lecturas para que la aguja no tiemble.
      setFreq(r.length ? [...r].sort((a, b) => a - b)[Math.floor(r.length / 2)] : null);
    }
  }, []);

  const push = useCallback((input: Float32Array, inputRate: number) => {
    // Por encima de 30 kHz se reduce a la mitad: misma precisión, la mitad de cálculo.
    let samples = input;
    let sampleRate = inputRate;
    if (inputRate > 30000) {
      samples = new Float32Array(Math.floor(input.length / 2));
      for (let i = 0; i < samples.length; i++) samples[i] = (input[2 * i] + input[2 * i + 1]) / 2;
      sampleRate = inputRate / 2;
    }
    // La versión web entrega ventanas completas (y solapadas): se analizan tal cual.
    if (samples.length >= 2048) {
      analyse(samples, sampleRate);
      return;
    }
    const need = Math.floor(sampleRate * WINDOW_SEC);
    const merged = new Float32Array(acc.current.length + samples.length);
    merged.set(acc.current);
    merged.set(samples, acc.current.length);
    if (merged.length < need) {
      acc.current = merged;
      return;
    }
    acc.current = new Float32Array(0);
    analyse(merged.subarray(merged.length - need), sampleRate);
  }, [analyse]);

  return { freq, push };
}
