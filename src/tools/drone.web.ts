import { Drone, DroneTimbre, droneSamples } from './droneTone';

/** Bordón en el navegador: osciladores de Web Audio con entrada y salida suaves. */
export function createDrone(): Drone {
  let ctx: AudioContext | null = null;
  let out: GainNode | null = null;
  let srcs: AudioScheduledSourceNode[] = [];

  const stop = () => {
    if (!ctx || !out) return;
    const c = ctx, g = out, o = srcs;
    g.gain.setTargetAtTime(0, c.currentTime, 0.08);
    setTimeout(() => { o.forEach((x) => { try { x.stop(); } catch { /* ya parado */ } }); c.close().catch(() => {}); }, 400);
    ctx = null; out = null; srcs = [];
  };

  return {
    start(freq: number, timbre: DroneTimbre, volume: number) {
      stop();
      const c = new AudioContext();
      const g = c.createGain();
      g.gain.value = 0;
      g.connect(c.destination);
      // El mismo bucle que en el móvil, para que suene igual en los dos sitios.
      const { samples } = droneSamples(freq, timbre, c.sampleRate);
      const buf = c.createBuffer(1, samples.length, c.sampleRate);
      buf.copyToChannel(samples, 0);
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(g);
      src.start();
      srcs = [src];
      g.gain.setTargetAtTime(0.8 * volume, c.currentTime, 0.15);
      ctx = c; out = g;
    },
    stop,
  };
}
