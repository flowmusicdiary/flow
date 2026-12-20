/** En el móvil, el MIDI llegará con la app instalada (necesita código nativo). De momento no hace nada. */
export const midiSupported = false;
export function useMidi(_active: boolean, _onNote: (at: number) => void) {
  return { connected: 0 };
}
