import { CLICK_RATE, clickSamples, MetroSound } from './clickSound';

export interface Metronome {
  start(bpm: number, beats: number, onBeat: (beat: number) => void, sound?: MetroSound): void;
  setSound(sound: MetroSound): void;
  /** Hace sonar un pulso fuerte y uno normal, para oír el sonido antes de empezar. */
  preview(sound: MetroSound): void;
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
  let sound: MetroSound = 'classic';
  const cache = new Map<string, AudioBuffer>();
  const buffer = (accent: boolean) => {
    const key = `${sound}-${accent}`;
    let b = cache.get(key);
    if (!b && ctx) {
      const data = clickSamples(sound, accent);
      b = ctx.createBuffer(1, data.length, CLICK_RATE);
      b.copyToChannel(data, 0);
      cache.set(key, b);
    }
    return b;
  };

  const click = (at: number, accent: boolean) => {
    if (!ctx) return;
    const b = buffer(accent);
    if (!b) return;
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(ctx.destination);
    s.start(at);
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
    start(bpm, b, onBeat, snd = 'classic') {
      this.stop();
      sound = snd;
      ctx = ctx ?? new AudioContext();
      ctx.resume().catch(() => {});
      interval = 60 / bpm; beats = b; cb = onBeat; n = 0; next = ctx.currentTime + 0.05;
      schedule();
      timer = setInterval(schedule, 25);
    },
    setTempo(bpm, b) { interval = 60 / bpm; beats = b; },
    setSound(snd) { sound = snd; },
    preview(snd) {
      if (timer) return;
      sound = snd;
      ctx = ctx ?? new AudioContext();
      ctx.resume().catch(() => {});
      const at = ctx.currentTime + 0.03;
      click(at, true);
      click(at + 0.32, false);
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
    },
  };
}
