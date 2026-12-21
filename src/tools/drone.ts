import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { Drone, DroneTimbre, droneSamples } from './droneTone';

const RATE = 22050;

/** Archivo WAV con un bucle del bordón (ver droneSamples). */
function toneWav(freq: number, timbre: DroneTimbre): Uint8Array {
  const { samples } = droneSamples(freq, timbre, RATE);
  const n = samples.length;
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const str = (o: number, x: string) => { for (let i = 0; i < x.length; i++) v.setUint8(o + i, x.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, samples[i] * 0.8)) * 32767), true);
  return new Uint8Array(buf);
}

/** Bordón en el móvil: un sonido en bucle generado al momento. */
export function createDrone(): Drone {
  let player: AudioPlayer | null = null;
  let fade: ReturnType<typeof setInterval> | null = null;
  // Sube o baja el volumen en ~200 ms para que no chasquee al empezar o parar.
  const ramp = (p: AudioPlayer, from: number, to: number, done?: () => void) => {
    let k = 0;
    const steps = 10;
    p.volume = from;
    const id = setInterval(() => {
      k++;
      try { p.volume = from + ((to - from) * k) / steps; } catch { /* ya liberado */ }
      if (k >= steps) { clearInterval(id); if (fade === id) fade = null; done?.(); }
    }, 20);
    return id;
  };
  const stop = () => {
    if (!player) return;
    const p = player;
    player = null;
    if (fade) clearInterval(fade);
    fade = null;
    let v = 0;
    try { v = p.volume; } catch { /* nada */ }
    ramp(p, v, 0, () => { try { p.pause(); p.remove(); } catch { /* ya parado */ } });
  };
  return {
    start(freq: number, timbre: DroneTimbre, volume: number) {
      stop();
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
      const file = new File(Paths.cache, `flow-drone2-${Math.round(freq * 100)}-${timbre}.wav`);
      if (!file.exists) {
        file.create({ overwrite: true });
        file.write(toneWav(freq, timbre));
      }
      const p = createAudioPlayer({ uri: file.uri });
      p.loop = true;
      p.volume = 0;
      p.play();
      player = p;
      fade = ramp(p, 0, volume);
    },
    stop,
  };
}
