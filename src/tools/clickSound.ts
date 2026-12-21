import { fromBase64 } from '../recording/base64';
import { ORIGINAL_HI, ORIGINAL_LO } from './originalClick';

/** Sonidos del metrónomo, generados al momento (mismo resultado en el móvil y en la web). */
export type MetroSound = 'classic' | 'click' | 'wood' | 'bell';
export const METRO_SOUNDS: MetroSound[] = ['classic', 'click', 'wood', 'bell'];
export const CLICK_RATE = 44100;


let originals: { hi: Float32Array<ArrayBuffer>; lo: Float32Array<ArrayBuffer> } | null = null;
const fromPcm = (b64: string) => {
  const bytes = fromBase64(b64);
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = new Float32Array(bytes.byteLength / 2);
  for (let i = 0; i < out.length; i++) out[i] = v.getInt16(i * 2, true) / 32768;
  return out;
};

/** Muestras (−1…1) de un golpe del metrónomo. `accent` es el primer tiempo del compás. */
export function clickSamples(sound: MetroSound, accent: boolean): Float32Array<ArrayBuffer> {
  if (sound === 'classic') {
    // El sonido original, idéntico al de las primeras versiones.
    originals = originals ?? { hi: fromPcm(ORIGINAL_HI), lo: fromPcm(ORIGINAL_LO) };
    return new Float32Array(accent ? originals.hi : originals.lo);
  }
  const len = sound === 'bell' ? 0.35 : sound === 'wood' ? 0.12 : 0.05;
  const n = Math.round(len * CLICK_RATE);
  const out = new Float32Array(n);
  let seed = 12345;
  const noise = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x3fffffff) - 1;
  const sin = (f: number, t: number) => Math.sin(2 * Math.PI * f * t);
  for (let i = 0; i < n; i++) {
    const t = i / CLICK_RATE;
    const attack = Math.min(1, t / 0.0006);
    let v = 0;
    switch (sound) {
      case 'click': { // clic de estudio: tono corto y limpio, como la claqueta de un secuenciador
        const f = accent ? 2093 : 1568;
        v = attack * (sin(f, t) * Math.exp(-t / 0.007) + 0.25 * sin(f * 2, t) * Math.exp(-t / 0.003))
          + 0.12 * noise() * Math.exp(-t / 0.0006);
        v *= accent ? 0.7 : 0.55;
        break;
      }
      case 'wood': { // caja china: tres modos de vibración de la madera y el golpe de la baqueta
        const f = accent ? 1180 : 930;
        v = attack * (sin(f, t) * Math.exp(-t / 0.03) + 0.32 * sin(f * 2.57, t) * Math.exp(-t / 0.012) + 0.1 * sin(f * 4.2, t) * Math.exp(-t / 0.006))
          + 0.18 * noise() * Math.exp(-t / 0.0008);
        v *= accent ? 0.62 : 0.5;
        break;
      }
      case 'bell': { // campanita (como un glockenspiel suave)
        const f = accent ? 1568 : 1319;
        v = attack * (sin(f, t) * Math.exp(-t / 0.11) + 0.28 * sin(f * 2.756, t) * Math.exp(-t / 0.04) + 0.08 * sin(f * 5.404, t) * Math.exp(-t / 0.015));
        v *= accent ? 0.45 : 0.34;
        break;
      }
    }
    out[i] = v;
  }
  // Paso bajo suave (quita la aspereza de los agudos) y fundido final para que no chasquee.
  let y = 0;
  for (let i = 0; i < n; i++) { y += 0.55 * (out[i] - y); out[i] = Math.max(-1, Math.min(1, y)); }
  const fade = Math.min(n, 512);
  for (let i = 0; i < fade; i++) out[n - 1 - i] *= i / fade;
  return out;
}

/** Un compás entero ya mezclado (para repetirlo en bucle con precisión de muestra en el móvil). */
export function barSamples(sound: MetroSound, bpm: number, beats: number): Float32Array<ArrayBuffer> {
  const per = Math.round((60 / bpm) * CLICK_RATE);
  const count = Math.max(1, beats);
  const out = new Float32Array(per * count);
  const hi = clickSamples(sound, beats > 0), lo = clickSamples(sound, false);
  for (let b = 0; b < count; b++) {
    const c = b === 0 ? hi : lo;
    for (let i = 0; i < c.length; i++) {
      const j = (b * per + i) % out.length; // la cola del último golpe vuelve al principio del bucle
      out[j] = Math.max(-1, Math.min(1, out[j] + c[i]));
    }
  }
  return out;
}

/** Muestras como archivo WAV de 16 bits. */
export function toWav(s: Float32Array): Uint8Array {
  const buf = new ArrayBuffer(44 + s.length * 2);
  const v = new DataView(buf);
  const str = (o: number, x: string) => { for (let i = 0; i < x.length; i++) v.setUint8(o + i, x.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + s.length * 2, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, CLICK_RATE, true); v.setUint32(28, CLICK_RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, s.length * 2, true);
  for (let i = 0; i < s.length; i++) v.setInt16(44 + i * 2, Math.round(s[i] * 32767), true);
  return new Uint8Array(buf);
}

/** El mismo golpe como archivo WAV (para el móvil). */
export function clickWav(sound: MetroSound, accent: boolean): Uint8Array {
  return toWav(clickSamples(sound, accent));
}
