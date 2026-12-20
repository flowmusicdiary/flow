import { useCallback, useRef, useState } from 'react';
import { useMidi } from './useMidi';

const WINDOW_MS = 1500; // ventana para decidir si "estás tocando"
const MIN_ACTIVE = 0.5; // al menos la mitad de la ventana con sonido por encima del umbral
const MIDI_HOLD_MS = 1500; // una nota MIDI cuenta como sonido durante este tiempo

/**
 * Detector de práctica. Recibe el volumen del micrófono (pushLevel) y las notas MIDI, y llama a onSound(at) mientras detecta
 * que estás tocando. Un ruido aislado (un golpe, una puerta) no basta: hace falta sonido
 * sostenido durante la mayor parte de la ventana.
 */
export function useDetector({ active, thresholdDb, midi, bluetoothIds, onSound, speechRef }: {
  active: boolean; thresholdDb: number; midi: boolean; bluetoothIds?: string[];
  /** Si el filtro de voz dice que ahora solo se oye voz hablada, ese sonido no cuenta. */
  speechRef?: { current: boolean };
  /** at: ahora; since: primer instante de sonido de la ventana (para no perder el arranque). */
  onSound: (at: number, since: number) => void;
}) {
  const recent = useRef<{ at: number; on: boolean }[]>([]);
  const lastMidi = useRef(0);
  const lastUi = useRef(0);
  const [levelDb, setLevelDb] = useState(-100);
  const [hearing, setHearing] = useState(false);
  const cb = useRef(onSound);
  cb.current = onSound;
  const thr = useRef(thresholdDb);
  thr.current = thresholdDb;
  const speech = useRef(speechRef);
  speech.current = speechRef;

  const evaluate = useCallback((at: number, db: number | null) => {
    if (db !== null) {
      const arr = recent.current;
      arr.push({ at, on: db >= thr.current && !speech.current?.current });
      while (arr.length && arr[0].at < at - WINDOW_MS) arr.shift();
    }
    const arr = recent.current;
    const ratio = arr.length ? arr.filter((x) => x.on).length / arr.length : 0;
    const micPlaying = arr.length >= 3 && ratio >= MIN_ACTIVE && arr[arr.length - 1].on;
    const midiPlaying = at - lastMidi.current < MIDI_HOLD_MS;
    const playing = micPlaying || midiPlaying;
    if (playing) {
      const first = arr.find((x) => x.on);
      cb.current(at, micPlaying && first ? first.at : at);
    }
    // La interfaz se refresca unas 8 veces por segundo como mucho.
    if (at - lastUi.current > 120) {
      lastUi.current = at;
      if (db !== null) setLevelDb(db);
      setHearing(playing);
    }
  }, []);

  const { connected, devices: midiDevices } = useMidi(active && midi, (at) => { lastMidi.current = at; evaluate(at, null); }, bluetoothIds);
  const pushLevel = useCallback((db: number, at: number) => evaluate(at, db), [evaluate]);

  return { levelDb, hearing, pushLevel, midiConnected: connected, midiDevices };
}
