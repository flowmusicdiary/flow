/**
 * Detección de la nota que suena. Todo se calcula en el dispositivo con las muestras del
 * micrófono, que se descartan después.
 *
 * Cubre todo el piano, del La0 (27,5 Hz) al Do8 (4186 Hz), en tres pasos:
 * 1. Notas agudas: algoritmo YIN sobre un trozo corto a resolución completa.
 * 2. Si no hay nota aguda: YIN sobre la ventana entera reducida a ~8 kHz, para las graves
 *    (necesitan una ventana larga, y así el cálculo sigue siendo ligero).
 * 3. Afinado fino: se mide la duración de varios periodos seguidos a resolución completa,
 *    lo que da una precisión de alrededor de 1 cent también en las notas más agudas.
 */
const MIN_FREQ = 26;
const MAX_FREQ = 4400;
const SPLIT_FREQ = 420; // frontera entre el paso 1 y el paso 2
const THRESHOLD = 0.15;

/** YIN: devuelve el periodo en muestras (con decimales) o null. */
function yin(buf: Float32Array, start: number, size: number, minLag: number, maxLag: number, threshold = THRESHOLD): number | null {
  const half = size - maxLag;
  if (half < maxLag || minLag < 2) return null;
  const cmnd = new Float32Array(maxLag + 2);
  let running = 0;
  cmnd[0] = 1;
  for (let lag = 1; lag <= maxLag + 1; lag++) {
    let sum = 0;
    for (let i = 0; i < half; i++) {
      const diff = buf[start + i] - buf[start + i + lag];
      sum += diff * diff;
    }
    running += sum;
    cmnd[lag] = running ? (sum * lag) / running : 1;
  }
  for (let t = minLag; t <= maxLag; t++) {
    if (cmnd[t] < threshold) {
      while (t + 1 <= maxLag && cmnd[t + 1] < cmnd[t]) t++;
      const a = cmnd[t - 1], b = cmnd[t], c = cmnd[t + 1];
      const den = a - 2 * b + c;
      return t + (den ? (a - c) / (2 * den) : 0);
    }
  }
  return null;
}

/**
 * Reduce la resolución con un filtro paso bajo de verdad (sinc con ventana): así las notas
 * agudas no se «doblan» en notas graves falsas al bajar a ~8 kHz.
 */
const firCache = new Map<number, Float32Array>();
function decimate(buf: Float32Array, factor: number) {
  let h = firCache.get(factor);
  if (!h) {
    const taps = factor * 8 + 1, mid = (taps - 1) / 2, fc = 0.45 / factor;
    h = new Float32Array(taps);
    let sum = 0;
    for (let i = 0; i < taps; i++) {
      const x = i - mid;
      const sinc = x === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * x) / (Math.PI * x);
      h[i] = sinc * (0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (taps - 1)));
      sum += h[i];
    }
    for (let i = 0; i < taps; i++) h[i] /= sum;
    firCache.set(factor, h);
  }
  const taps = h.length;
  const out = new Float32Array(Math.max(0, Math.floor((buf.length - taps) / factor)));
  for (let o = 0; o < out.length; o++) {
    let s = 0;
    const start = o * factor;
    for (let k = 0; k < taps; k++) s += buf[start + k] * h[k];
    out[o] = s;
  }
  return out;
}

/** Mínimo de la diferencia entre la señal y ella misma desplazada, cerca de `guess` muestras. */
function bestLag(buf: Float32Array, guess: number, radius: number): number | null {
  const lo = Math.max(2, Math.floor(guess - radius));
  const hi = Math.ceil(guess + radius);
  const n = buf.length - hi - 2;
  if (n < hi) return null;
  const d = new Float32Array(hi + 2);
  let best = -1, bestVal = Infinity;
  for (let lag = lo - 1; lag <= hi + 1; lag++) {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const diff = buf[i] - buf[i + lag];
      sum += diff * diff;
    }
    d[lag] = sum;
    if (lag >= lo && lag <= hi && sum < bestVal) { bestVal = sum; best = lag; }
  }
  if (best < 0) return null;
  const a = d[best - 1], b = d[best], c = d[best + 1];
  const den = a - 2 * b + c;
  return best + (den > 0 ? (a - c) / (2 * den) : 0);
}

/**
 * Afina el periodo midiendo 1, 2, 4, 8… periodos seguidos a resolución completa. Cada paso
 * parte del anterior, así que nunca salta a un periodo de más o de menos.
 */
function refine(buf: Float32Array, period: number, sampleRate: number): number {
  const target = Math.max(period, Math.min(sampleRate * 0.012, buf.length / 3));
  let p = period;
  for (let m = 1; m * p <= target; m *= 2) {
    const lag = bestLag(buf, m * p, Math.max(1.5, 0.3 * p));
    if (lag === null) break;
    p = lag / m;
  }
  return p;
}

export function detectPitch(buf: Float32Array, sampleRate: number): number | null {
  const size = buf.length;
  // Silencio: no hay nota que buscar.
  let rms = 0;
  for (let i = 0; i < size; i++) rms += buf[i] * buf[i];
  if (Math.sqrt(rms / size) < 0.002) return null;

  // 1. Notas agudas: los últimos ~25 ms a resolución completa.
  const shortSize = Math.min(size, Math.round(sampleRate * 0.025) + Math.ceil(sampleRate / SPLIT_FREQ));
  let period = yin(buf, size - shortSize, shortSize, Math.floor(sampleRate / MAX_FREQ), Math.ceil(sampleRate / SPLIT_FREQ));
  if (period && sampleRate / period > SPLIT_FREQ * 1.05) return sampleRate / refine(buf, period, sampleRate);

  // 2. Notas graves y medias: ventana entera a ~8 kHz.
  const factor = Math.max(1, Math.floor(sampleRate / 8000));
  const low = factor > 1 ? decimate(buf, factor) : buf;
  const lowRate = sampleRate / factor;
  const maxLag = Math.min(Math.ceil(lowRate / MIN_FREQ), Math.floor(low.length / 2));
  const p = yin(low, 0, low.length, Math.floor(lowRate / (SPLIT_FREQ * 1.2)), maxLag)
    // Las cuerdas graves del piano no son perfectamente periódicas: segundo intento más tolerante.
    ?? yin(low, 0, low.length, Math.floor(lowRate / (SPLIT_FREQ * 1.2)), maxLag, 0.3);
  if (!p) {
    // Nota aguda débil o con ruido: intento más tolerante en el tramo corto.
    const hp = yin(buf, size - shortSize, shortSize, Math.floor(sampleRate / MAX_FREQ), Math.ceil(sampleRate / SPLIT_FREQ), 0.3);
    return hp && sampleRate / hp > SPLIT_FREQ * 1.05 ? sampleRate / refine(buf, hp, sampleRate) : null;
  }
  period = p * factor;
  return sampleRate / refine(buf, period, sampleRate);
}

export const NOTE_NAMES = {
  es: ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'],
  en: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'],
  // En alemán, el Si natural se llama H.
  de: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'H'],
  fr: ['Do', 'Do♯', 'Ré', 'Ré♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'],
  ja: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'],
  ko: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'],
  it: ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'],
  zh: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'],
};

/** Nota más cercana a una frecuencia y su desviación en cents (−50 a +50). */
export function noteOf(freq: number, lang: keyof typeof NOTE_NAMES, a4 = 440) {
  const midi = 69 + 12 * Math.log2(freq / a4);
  const rounded = Math.round(midi);
  const cents = Math.round((midi - rounded) * 100);
  const name = NOTE_NAMES[lang][((rounded % 12) + 12) % 12];
  const octave = Math.floor(rounded / 12) - 1;
  return { name, octave, cents };
}
