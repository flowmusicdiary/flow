/** Nivel RMS de un bloque de muestras en dBFS (0 = máximo, -100 = silencio). */
export function rmsDb(samples: Float32Array) {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  const rms = Math.sqrt(sum / Math.max(1, samples.length));
  return rms > 0 ? Math.max(-100, 20 * Math.log10(rms)) : -100;
}

/** La sensibilidad (0–100) se traduce a un umbral en dB: más sensibilidad, umbral más bajo. */
export const thresholdFromSensitivity = (sensitivity: number) => -20 - sensitivity * 0.5;

/** Recibe cada bloque de muestras del micrófono (valores entre -1 y 1). */
export type SamplesListener = (samples: Float32Array, sampleRate: number, at: number) => void;
