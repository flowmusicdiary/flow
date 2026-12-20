import { Drone, DroneTimbre, TIMBRES } from './droneTone';

/** Bordón en el navegador: osciladores de Web Audio con entrada y salida suaves. */
export function createDrone(): Drone {
  let ctx: AudioContext | null = null;
  let out: GainNode | null = null;
  let oscs: OscillatorNode[] = [];

  const stop = () => {
    if (!ctx || !out) return;
    const c = ctx, g = out, o = oscs;
    g.gain.setTargetAtTime(0, c.currentTime, 0.08);
    setTimeout(() => { o.forEach((x) => { try { x.stop(); } catch { /* ya parado */ } }); c.close().catch(() => {}); }, 400);
    ctx = null; out = null; oscs = [];
  };

  return {
    start(freq: number, timbre: DroneTimbre, volume: number) {
      stop();
      const c = new AudioContext();
      const g = c.createGain();
      g.gain.value = 0;
      g.connect(c.destination);
      const harmonics = TIMBRES[timbre];
      const total = harmonics.reduce((a, b) => a + b, 0);
      oscs = harmonics.map((amp, i) => {
        const o = c.createOscillator();
        const h = c.createGain();
        o.frequency.value = freq * (i + 1);
        h.gain.value = amp / total;
        o.connect(h).connect(g);
        o.start();
        return o;
      });
      g.gain.setTargetAtTime(0.5 * volume, c.currentTime, 0.15);
      ctx = c; out = g;
    },
    stop,
  };
}
