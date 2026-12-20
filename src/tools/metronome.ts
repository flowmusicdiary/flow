import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

/* eslint-disable @typescript-eslint/no-require-imports */
const HI = require('../../assets/sounds/click-hi.wav');
const LO = require('../../assets/sounds/click-lo.wav');

export interface Metronome {
  start(bpm: number, beats: number, onBeat: (beat: number) => void): void;
  setTempo(bpm: number, beats: number): void;
  stop(): void;
}

/**
 * Metrónomo en el móvil. Cada pulso se programa contando desde el inicio
 * (no desde el pulso anterior), así el tempo no se va desviando con el tiempo.
 */
export function createMetronome(): Metronome {
  const pool = { hi: [createAudioPlayer(HI), createAudioPlayer(HI)], lo: [createAudioPlayer(LO), createAudioPlayer(LO)] };
  let turn = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let t0 = 0;
  let n = 0;
  let interval = 500;
  let beats = 4;
  let cb: (b: number) => void = () => {};

  const play = (accent: boolean) => {
    const p = (accent ? pool.hi : pool.lo)[turn++ % 2];
    p.seekTo(0).catch(() => {});
    p.play();
  };
  const tick = () => {
    const beat = beats > 0 ? n % beats : 0;
    play(beats > 0 && beat === 0);
    cb(beat);
    n++;
    timer = setTimeout(tick, Math.max(0, t0 + n * interval - Date.now()));
  };

  return {
    start(bpm, b, onBeat) {
      this.stop();
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
      interval = 60000 / bpm; beats = b; cb = onBeat; n = 0; t0 = Date.now();
      tick();
    },
    setTempo(bpm, b) {
      // Reinicia la cuenta desde el pulso actual con el nuevo tempo.
      interval = 60000 / bpm; beats = b; t0 = Date.now() - n * interval + interval;
    },
    stop() {
      if (timer) clearTimeout(timer);
      timer = null;
    },
  };
}
