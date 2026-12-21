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

/** Frecuencia de una nota (0 = Do … 11 = Si) en una octava, con el La de referencia elegido. */
export function droneFreq(note: number, octave: number, a4: number) {
  const midi = (octave + 1) * 12 + note;
  return a4 * Math.pow(2, (midi - 69) / 12);
}

export interface Drone {
  start(freq: number, timbre: DroneTimbre, volume: number): void;
  stop(): void;
}
