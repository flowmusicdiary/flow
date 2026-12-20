import { useEffect, useRef, useState } from 'react';

type MIDIMessage = { data: Uint8Array };
type MIDIInput = { id: string; name?: string; onmidimessage: ((e: MIDIMessage) => void) | null };
type MIDIAccess = { inputs: Map<string, MIDIInput>; onstatechange: (() => void) | null };

export const midiSupported = typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator;
/** En el navegador, el Bluetooth MIDI se enlaza desde el sistema operativo, no desde Flow. */
export const bluetoothMidiSupported = false;
export async function scanBluetoothMidi(): Promise<{ id: string; name: string }[] | 'denied'> {
  return [];
}

/** Piano digital por MIDI (USB o Bluetooth) en navegadores compatibles, como Chrome. Cada nota cuenta como sonido. */
export function useMidi(active: boolean, onNote: (at: number) => void, _bluetoothIds: string[] = []) {
  const cb = useRef(onNote);
  cb.current = onNote;
  const [devices, setDevices] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    if (!active || !midiSupported) return;
    let access: MIDIAccess | null = null;
    let cancelled = false;
    const bind = () => {
      if (!access) return;
      const list: { id: string; name: string }[] = [];
      access.inputs.forEach((input) => {
        list.push({ id: input.id, name: input.name || 'MIDI' });
        input.onmidimessage = (e) => {
          const [status, , velocity] = e.data;
          const kind = status & 0xf0;
          // Nota pulsada, o pedal / controladores: cualquier actividad indica que estás tocando.
          if ((kind === 0x90 && velocity > 0) || kind === 0xb0) cb.current(Date.now());
        };
      });
      setDevices(list);
    };
    (navigator as unknown as { requestMIDIAccess: () => Promise<MIDIAccess> })
      .requestMIDIAccess()
      .then((a) => {
        if (cancelled) return;
        access = a;
        a.onstatechange = bind;
        bind();
      })
      .catch(() => setDevices([]));
    return () => {
      cancelled = true;
      if (access) {
        access.onstatechange = null;
        access.inputs.forEach((i) => { i.onmidimessage = null; });
      }
    };
  }, [active]);

  return { connected: devices.length, devices };
}
