import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { barSamples, clickWav, MetroSound, toWav } from './clickSound';

export interface Metronome {
  start(bpm: number, beats: number, onBeat: (beat: number) => void, sound?: MetroSound): void;
  setSound(sound: MetroSound): void;
  /** Hace sonar un pulso fuerte y uno normal, para oír el sonido antes de empezar. */
  preview(sound: MetroSound): void;
  setTempo(bpm: number, beats: number): void;
  stop(): void;
}

const cached = (name: string, make: () => Uint8Array) => {
  const f = new File(Paths.cache, name);
  if (!f.exists) { f.create({ overwrite: true }); f.write(make()); }
  return f.uri;
};

/**
 * Metrónomo en el móvil. En lugar de disparar cada clic desde JavaScript (que puede dar
 * tirones), se genera un compás entero como audio y el sistema lo repite en bucle: el tempo
 * queda exacto al nivel de cada muestra. Los puntos de la pantalla siguen un reloj aparte.
 */
export function createMetronome(): Metronome {
  let player: AudioPlayer | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let state = { bpm: 60, beats: 4, sound: 'classic' as MetroSound };
  let cb: (b: number) => void = () => {};
  let t0 = 0;
  let n = 0;
  let running = false;

  const release = (p: AudioPlayer | null) => { if (!p) return; try { p.pause(); p.remove(); } catch { /* ya liberado */ } };
  const begin = () => {
    const { bpm, beats, sound } = state;
    const uri = cached(`flow-bar-${sound}-${bpm}-${beats}.wav`, () => toWav(barSamples(sound, bpm, beats)));
    const p = createAudioPlayer({ uri });
    p.loop = true;
    const old = player;
    player = p;
    p.play();
    release(old);
    // Reloj de la pantalla, contado desde el inicio para que no se desvíe.
    if (timer) clearTimeout(timer);
    t0 = Date.now(); n = 0;
    const interval = 60000 / bpm;
    const tick = () => {
      cb(beats > 0 ? n % beats : 0);
      n++;
      timer = setTimeout(tick, Math.max(0, t0 + n * interval - Date.now()));
    };
    tick();
  };

  let previewPlayers: AudioPlayer[] = [];
  return {
    start(bpm, beats, onBeat, sound = 'classic') {
      this.stop();
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
      state = { bpm: Math.round(bpm), beats, sound }; cb = onBeat; running = true;
      begin();
    },
    setSound(sound) {
      if (sound === state.sound) return;
      state = { ...state, sound };
      if (running) begin();
    },
    setTempo(bpm, beats) {
      if (Math.round(bpm) === state.bpm && beats === state.beats) return;
      state = { ...state, bpm: Math.round(bpm), beats };
      if (running) begin();
    },
    preview(sound) {
      if (running) return;
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
      previewPlayers.forEach(release);
      const hi = createAudioPlayer({ uri: cached(`flow-metro2-${sound}-hi.wav`, () => clickWav(sound, true)) });
      const lo = createAudioPlayer({ uri: cached(`flow-metro2-${sound}-lo.wav`, () => clickWav(sound, false)) });
      previewPlayers = [hi, lo];
      hi.play();
      setTimeout(() => lo.play(), 340);
      setTimeout(() => { if (previewPlayers[0] === hi) { previewPlayers.forEach(release); previewPlayers = []; } }, 1500);
    },
    stop() {
      running = false;
      if (timer) clearTimeout(timer);
      timer = null;
      release(player);
      player = null;
    },
  };
}
