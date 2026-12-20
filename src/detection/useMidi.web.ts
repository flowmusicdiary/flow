import { useEffect, useRef, useState } from 'react';

type MIDIMessage = { data: Uint8Array };
type MIDIInput = { onmidimessage: ((e: MIDIMessage) => void) | null };
type MIDIAccess = { inputs: Map<string, MIDIInput>; onstatechange: (() => void) | null };

export const midiSupported = typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator;

/** Piano digital por MIDI (USB o Bluetooth) en navegadores compatibles, como Chrome. Cada nota cuenta como sonido. */
export function useMidi(active: boolean, onNote: (at: number) => void) {
  const cb = useRef(onNote);
  cb.current = onNote;
  const [connected, setConnected] = useState(0);

  useEffect(() => {
    if (!active || !midiSupported) return;
    let access: MIDIAccess | null = null;
    let cancelled = false;
    const bind = () => {
      if (!access) return;
      let n = 0;
      access.inputs.forEach((input) => {
        n++;
        input.onmidimessage = (e) => {
          const [status, , velocity] = e.data;
          const kind = status & 0xf0;
          // Nota pulsada, o pedal / controladores: cualquier actividad indica que estás tocando.
          if ((kind === 0x90 && velocity > 0) || kind === 0xb0) cb.current(Date.now());
        };
      });
      setConnected(n);
    };
    (navigator as unknown as { requestMIDIAccess: () => Promise<MIDIAccess> })
      .requestMIDIAccess()
      .then((a) => {
        if (cancelled) return;
        access = a;
        a.onstatechange = bind;
        bind();
      })
      .catch(() => setConnected(0));
    return () => {
      cancelled = true;
      if (access) {
        access.onstatechange = null;
        access.inputs.forEach((i) => { i.onmidimessage = null; });
      }
    };
  }, [active]);

  return { connected };
}
