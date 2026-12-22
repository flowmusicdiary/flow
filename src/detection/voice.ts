/**
 * Filtro de voz: distingue la voz hablada de la música con YAMNet, un modelo de inteligencia
 * artificial abierto de Google que reconoce 521 tipos de sonido. Funciona dentro del
 * dispositivo: el audio no se graba ni sale de él.
 *
 * El modelo escucha trozos de 0,975 s a 16 kHz. Si oye voz y casi nada de música, ese sonido
 * no cuenta como práctica. El canto sí cuenta, porque YAMNet lo clasifica como música.
 */
export const VOICE_RATE = 16000;
export const VOICE_WINDOW = 15600;
/** Cada cuánto se vuelve a clasificar el sonido. */
export const VOICE_EVERY_MS = 600;

// Índices de YAMNet (yamnet_class_map.csv): habla, conversación, narración, balbuceo…
const SPEECH = [0, 1, 2, 3, 4, 6, 9, 12, 13];
// Canto (24–31) y toda la música e instrumentos (132–276).
const isMusic = (i: number) => (i >= 24 && i <= 31) || (i >= 132 && i <= 276);

/** true si el trozo es sobre todo voz hablada (la voz claramente por encima de la música). */
export function isSpeechOnly(scores: ArrayLike<number>) {
  let speech = 0, music = 0;
  for (const i of SPEECH) speech = Math.max(speech, scores[i]);
  for (let i = 24; i <= 276; i++) if (isMusic(i)) music = Math.max(music, scores[i]);
  return speech > 0.3 && speech > music * 2;
}

// Silencio (494) y el ambiente de la sala (500–505: sala pequeña o grande, reverberación…)
// aparecen también mientras tocas, así que no cuentan como «otro sonido».
const isAmbient = (i: number) => i === 494 || (i >= 500 && i <= 505);

/**
 * true si lo que suena no es música: voz, silbidos, una silla, el golpeteo de las teclas
 * de un piano apagado… Solo se descarta cuando el modelo apenas oye música y sí reconoce
 * claramente otro sonido, para no perder tiempo de práctica de verdad.
 */
export function isNotMusic(scores: ArrayLike<number>) {
  if (isSpeechOnly(scores)) return true;
  let music = 0, other = 0;
  for (let i = 0; i < scores.length; i++) {
    if (isMusic(i)) music = Math.max(music, scores[i]);
    else if (!isAmbient(i)) other = Math.max(other, scores[i]);
  }
  return music < 0.12 && other > 0.25;
}

/** Tras oír voz, el filtro sigue activo un momento: entre frase y frase también se calla. */
export const SPEECH_HOLD_MS = 1500;

/** Guarda el último segundo de audio, convertido a 16 kHz. */
export class VoiceBuffer {
  private buf = new Float32Array(VOICE_WINDOW);
  private write = 0;
  private filled = 0;
  private pos = 0; // posición fraccionaria pendiente en la señal de entrada

  push(samples: Float32Array, rate: number) {
    const step = rate / VOICE_RATE;
    let p = this.pos;
    while (p < samples.length - 1) {
      const i = Math.floor(p);
      // Media de las muestras que caen en este paso (filtro sencillo) e interpolación.
      let v: number;
      if (step >= 2) {
        let s = 0; const n = Math.floor(step);
        for (let k = 0; k < n && i + k < samples.length; k++) s += samples[i + k];
        v = s / n;
      } else {
        const f = p - i;
        v = samples[i] * (1 - f) + samples[i + 1] * f;
      }
      this.buf[this.write] = v;
      this.write = (this.write + 1) % VOICE_WINDOW;
      if (this.filled < VOICE_WINDOW) this.filled++;
      p += step;
    }
    this.pos = p - samples.length;
    if (this.pos < 0) this.pos = 0;
  }

  get ready() {
    return this.filled >= VOICE_WINDOW;
  }

  /** El último segundo, en orden. */
  snapshot() {
    const out = new Float32Array(VOICE_WINDOW);
    out.set(this.buf.subarray(this.write));
    out.set(this.buf.subarray(0, this.write), VOICE_WINDOW - this.write);
    return out;
  }

  reset() {
    this.filled = 0;
    this.write = 0;
    this.pos = 0;
  }
}
