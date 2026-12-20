/**
 * Detección de la nota que suena (algoritmo YIN simplificado). Todo se calcula en el
 * dispositivo con las muestras del micrófono, que se descartan después.
 */
export function detectPitch(buf: Float32Array, sampleRate: number): number | null {
  const size = buf.length;
  // Silencio: no hay nota que buscar.
  let rms = 0;
  for (let i = 0; i < size; i++) rms += buf[i] * buf[i];
  if (Math.sqrt(rms / size) < 0.01) return null;

  const maxLag = Math.min(Math.floor(sampleRate / 50), Math.floor(size / 2)); // hasta ~50 Hz
  const minLag = Math.floor(sampleRate / 2000); // hasta ~2000 Hz
  const half = size - maxLag;
  const d = new Float32Array(maxLag + 1);
  for (let lag = 1; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i < half; i++) {
      const diff = buf[i] - buf[i + lag];
      sum += diff * diff;
    }
    d[lag] = sum;
  }
  // Diferencia normalizada acumulada.
  let running = 0;
  const cmnd = new Float32Array(maxLag + 1);
  cmnd[0] = 1;
  for (let lag = 1; lag <= maxLag; lag++) {
    running += d[lag];
    cmnd[lag] = running ? (d[lag] * lag) / running : 1;
  }
  let lag = -1;
  for (let t = minLag; t <= maxLag; t++) {
    if (cmnd[t] < 0.15) {
      while (t + 1 <= maxLag && cmnd[t + 1] < cmnd[t]) t++;
      lag = t;
      break;
    }
  }
  if (lag < 0) return null;
  // Interpolación parabólica para afinar el resultado.
  const a = cmnd[lag - 1] ?? cmnd[lag];
  const b = cmnd[lag];
  const c = cmnd[lag + 1] ?? cmnd[lag];
  const shift = (a - c) / (2 * (a - 2 * b + c) || 1);
  return sampleRate / (lag + (isFinite(shift) ? shift : 0));
}

const NAMES = {
  es: ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'],
  en: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'],
};

/** Nota más cercana a una frecuencia y su desviación en cents (−50 a +50). */
export function noteOf(freq: number, lang: 'es' | 'en', a4 = 440) {
  const midi = 69 + 12 * Math.log2(freq / a4);
  const rounded = Math.round(midi);
  const cents = Math.round((midi - rounded) * 100);
  const name = NAMES[lang][((rounded % 12) + 12) % 12];
  const octave = Math.floor(rounded / 12) - 1;
  return { name, octave, cents };
}
