import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { Drone, DroneTimbre, TIMBRES } from './droneTone';

const RATE = 22050;

/**
 * Crea un archivo WAV corto con la nota, de una duración que contiene un número exacto de
 * vibraciones: así se repite en bucle sin cortes ni chasquidos.
 */
function toneWav(freq: number, timbre: DroneTimbre): Uint8Array {
  const cycles = Math.max(1, Math.round(freq * 2)); // unos 2 segundos
  const n = Math.round((cycles / freq) * RATE);
  const f = (cycles * RATE) / n; // frecuencia ajustada para que el bucle cierre exacto (error < 1 cent)
  const harmonics = TIMBRES[timbre];
  const total = harmonics.reduce((a, b) => a + b, 0);
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let h = 0; h < harmonics.length; h++) {
      if (f * (h + 1) >= RATE / 2) break;
      s += (harmonics[h] / total) * Math.sin((2 * Math.PI * f * (h + 1) * i) / RATE);
    }
    v.setInt16(44 + i * 2, Math.round(s * 0.8 * 32767), true);
  }
  return new Uint8Array(buf);
}

/** Bordón en el móvil: un sonido en bucle generado al momento. */
export function createDrone(): Drone {
  let player: AudioPlayer | null = null;
  const stop = () => {
    if (!player) return;
    try { player.pause(); player.remove(); } catch { /* ya parado */ }
    player = null;
  };
  return {
    start(freq: number, timbre: DroneTimbre, volume: number) {
      stop();
      setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
      const file = new File(Paths.cache, `flow-drone-${Math.round(freq * 100)}-${timbre}.wav`);
      if (!file.exists) {
        file.create({ overwrite: true });
        file.write(toneWav(freq, timbre));
      }
      const p = createAudioPlayer({ uri: file.uri });
      p.loop = true;
      p.volume = volume;
      p.play();
      player = p;
    },
    stop,
  };
}
