import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { clickWav, MetroSound } from './clickSound';

/* eslint-disable @typescript-eslint/no-require-imports */
const HI = require('../../assets/sounds/click-hi.wav');
const LO = require('../../assets/sounds/click-lo.wav');

export interface Metronome {
  start(bpm: number, beats: number, onBeat: (beat: number) => void, sound?: MetroSound): void;
  setSound(sound: MetroSound): void;
  /** Hace sonar un pulso fuerte y uno normal, para oír el sonido antes de empezar. */
  preview(sound: MetroSound): void;
  setTempo(bpm: number, beats: number): void;
  stop(): void;
}

/**
 * Metrónomo en el móvil. Cada pulso se programa contando desde el inicio
 * (no desde el pulso anterior), así el tempo no se va desviando con el tiempo.
 */
export function createMetronome(): Metronome {
  // «Clásico» usa los archivos de siempre; los demás sonidos se generan una vez y se guardan en caché.
  const src = (sound: MetroSound, accent: boolean) => {
    if (sound === 'classic') return accent ? HI : LO;
    const f = new File(Paths.cache, `flow-metro-${sound}-${accent ? 'hi' : 'lo'}.wav`);
    if (!f.exists) { f.create({ overwrite: true }); f.write(clickWav(sound, accent)); }
    return { uri: f.uri };
  };
  let pool: { hi: AudioPlayer[]; lo: AudioPlayer[] } = { hi: [], lo: [] };
  let current: MetroSound | null = null;
  const load = (sound: MetroSound) => {
    if (sound === current) return;
    [...pool.hi, ...pool.lo].forEach((p) => { try { p.remove(); } catch { /* ya liberado */ } });
    const hi = src(sound, true), lo = src(sound, false);
    pool = { hi: [createAudioPlayer(hi), createAudioPlayer(hi)], lo: [createAudioPlayer(lo), createAudioPlayer(lo)] };
    current = sound;
  };
  load('classic');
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
    start(bpm, b, onBeat, sound = 'classic') {
      this.stop();
      load(sound);
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
      interval = 60000 / bpm; beats = b; cb = onBeat; n = 0; t0 = Date.now();
      tick();
    },
    setSound(sound) { load(sound); },
    preview(sound) {
      if (timer) return;
      load(sound);
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
      play(true);
      setTimeout(() => play(false), 320);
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
