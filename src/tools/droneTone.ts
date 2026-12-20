/** Timbres del bordón: armónicos (1 = fundamental) y su volumen. */
export type DroneTimbre = 'soft' | 'organ';
export const TIMBRES: Record<DroneTimbre, number[]> = {
  soft: [1, 0.12, 0.04],
  organ: [1, 0.5, 0.3, 0.18, 0.1, 0.06],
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
