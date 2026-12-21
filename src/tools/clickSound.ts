/** Sonidos del metrónomo, generados al momento (mismo resultado en el móvil y en la web). */
export type MetroSound = 'classic' | 'click' | 'wood' | 'bell';
export const METRO_SOUNDS: MetroSound[] = ['classic', 'click', 'wood', 'bell'];
export const CLICK_RATE = 44100;

/** Muestras (−1…1) de un golpe del metrónomo. `accent` es el primer tiempo del compás. */
export function clickSamples(sound: MetroSound, accent: boolean): Float32Array<ArrayBuffer> {
  const len = sound === 'bell' ? 0.45 : sound === 'wood' ? 0.09 : 0.06;
  const n = Math.round(len * CLICK_RATE);
  const out = new Float32Array(n);
  let seed = 12345;
  const noise = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x3fffffff) - 1;
  for (let i = 0; i < n; i++) {
    const t = i / CLICK_RATE;
    let v = 0;
    switch (sound) {
      case 'classic': { // pitido corto (el de siempre)
        const f = accent ? 1760 : 1175;
        v = Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.012) * (accent ? 0.6 : 0.45);
        break;
      }
      case 'click': { // clic de estudio, el de las pistas de claqueta de los secuenciadores
        const f = accent ? 4000 : 3000;
        v = (0.55 * noise() * Math.exp(-t / 0.0012) + 0.7 * Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.005)) * (accent ? 0.75 : 0.55);
        break;
      }
      case 'wood': { // caja china
        const f = accent ? 1050 : 820;
        const env = Math.min(1, t / 0.0008) * Math.exp(-t / 0.018);
        v = (Math.sin(2 * Math.PI * f * t) + 0.45 * Math.sin(2 * Math.PI * f * 2.76 * t) + 0.15 * noise() * Math.exp(-t / 0.002)) * env * (accent ? 0.6 : 0.48);
        break;
      }
      case 'bell': { // campanita suave
        const f = accent ? 1320 : 990;
        const env = Math.min(1, t / 0.002) * Math.exp(-t / 0.12);
        v = (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t / 0.05) + 0.2 * Math.sin(2 * Math.PI * f * 5.4 * t) * Math.exp(-t / 0.03)) * env * (accent ? 0.5 : 0.38);
        break;
      }
    }
    out[i] = Math.max(-1, Math.min(1, v));
  }
  // Fundido final para que no chasquee al cortar.
  const fade = Math.min(n, 256);
  for (let i = 0; i < fade; i++) out[n - 1 - i] *= i / fade;
  return out;
}

/** El mismo golpe como archivo WAV (para el móvil). */
export function clickWav(sound: MetroSound, accent: boolean): Uint8Array {
  const s = clickSamples(sound, accent);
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
