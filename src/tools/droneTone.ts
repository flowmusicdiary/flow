/** Timbres del bordón: armónicos (1 = fundamental) y su volumen. */
export type DroneTimbre = 'soft' | 'organ' | 'strings' | 'reed';
export const DRONE_TIMBRES: DroneTimbre[] = ['soft', 'organ', 'strings', 'reed'];
export const TIMBRES: Record<DroneTimbre, number[]> = {
  soft: [1, 0.12, 0.04],
  organ: [1, 0.5, 0.3, 0.18, 0.1, 0.06],
  // Cuerdas: todos los armónicos, cayendo poco a poco (sonido de arco, brillante).
  strings: [1, 0.55, 0.38, 0.28, 0.21, 0.16, 0.12, 0.09, 0.07, 0.05],
  // Lengüeta (tipo clarinete): sobre todo armónicos impares, sonido hueco.
  reed: [1, 0.04, 0.42, 0.03, 0.24, 0.02, 0.14, 0.01, 0.08],
};

/** Cuántas voces ligeramente desafinadas entre sí (efecto coro: más cálido y vivo). */
const VOICES: Record<DroneTimbre, number> = { soft: 1, organ: 1, strings: 3, reed: 2 };

/**
 * Muestras de un bucle del bordón. Dura unos 4 segundos y contiene un número exacto de
 * vibraciones de cada voz, así se repite sin cortes. Suave y Órgano son los de siempre;
 * Cuerdas y Lengüeta llevan varias voces muy poco desafinadas y agudos más suaves.
 */
export function droneSamples(freq: number, timbre: DroneTimbre, rate: number): { samples: Float32Array<ArrayBuffer>; freq: number } {
  const voices = VOICES[timbre];
  const seconds = voices > 1 ? 4 : 2;
  const cycles = Math.max(1, Math.round(freq * seconds));
  const n = Math.round((cycles / freq) * rate);
  const f = (cycles * rate) / n; // frecuencia ajustada para que el bucle cierre exacto (error < 1 cent)
  const spread = Math.max(1, Math.round(cycles * 0.0025)); // unos 4 cents entre voces
  const voiceCycles = voices === 1 ? [cycles] : voices === 2 ? [cycles, cycles + spread] : [cycles - spread, cycles, cycles + spread];
  const harmonics = TIMBRES[timbre];
  const total = harmonics.reduce((a, b) => a + b, 0) * voices;
  const out = new Float32Array(n);
  for (const vc of voiceCycles) {
    const w0 = (2 * Math.PI * vc) / n;
    // Cada voz empieza en una fase distinta para que no se sumen de golpe.
    const ph = vc * 0.37;
    for (let h = 0; h < harmonics.length; h++) {
      const fh = (f * (h + 1) * vc) / cycles;
      if (fh >= rate / 2.2) break;
      // Los agudos por encima de unos 3 kHz se suavizan (menos estridente).
      const amp = (harmonics[h] / total) * (voices > 1 ? 1 / (1 + Math.pow(fh / 3000, 2)) : 1);
      const w = w0 * (h + 1);
      for (let i = 0; i < n; i++) out[i] += amp * Math.sin(w * i + ph * (h + 1));
    }
  }
  return { samples: out, freq: f };
}

/** Frecuencia de una nota (0 = Do … 11 = Si) en una octava, con el La de referencia elegido. */
export function droneFreq(note: number, octave: number, a4: number) {
  const midi = (octave + 1) * 12 + note;
  return a4 * Math.pow(2, (midi - 69) / 12);
}

export interface Drone {
  start(freq: number, timbre: DroneTimbre, volume: number): void;
  stop(): void;
}
