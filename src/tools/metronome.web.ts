export interface Metronome {
  start(bpm: number, beats: number, onBeat: (beat: number) => void): void;
  setTempo(bpm: number, beats: number): void;
  stop(): void;
}

/** Metrónomo web: Web Audio programa cada pulso con antelación, con precisión de milisegundos. */
export function createMetronome(): Metronome {
  let ctx: AudioContext | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let next = 0;
  let n = 0;
  let interval = 0.5;
  let beats = 4;
  let cb: (b: number) => void = () => {};

  const click = (at: number, accent: boolean) => {
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = accent ? 1760 : 1175;
    g.gain.setValueAtTime(accent ? 0.6 : 0.4, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.04);
    o.connect(g).connect(ctx.destination);
    o.start(at);
    o.stop(at + 0.05);
  };
  const schedule = () => {
    if (!ctx) return;
    while (next < ctx.currentTime + 0.12) {
      const beat = beats > 0 ? n % beats : 0;
      click(next, beats > 0 && beat === 0);
      const delay = Math.max(0, (next - ctx.currentTime) * 1000);
      setTimeout(() => cb(beat), delay);
      next += interval;
      n++;
    }
  };

  return {
    start(bpm, b, onBeat) {
      this.stop();
      ctx = ctx ?? new AudioContext();
      ctx.resume().catch(() => {});
      interval = 60 / bpm; beats = b; cb = onBeat; n = 0; next = ctx.currentTime + 0.05;
      schedule();
      timer = setInterval(schedule, 25);
    },
    setTempo(bpm, b) { interval = 60 / bpm; beats = b; },
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
    },
  };
}
