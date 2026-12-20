import { requireOptionalNativeModule } from 'expo-modules-core';

export type MidiDevice = { id: string; name: string };
type Subscription = { remove(): void };

interface FlowMidiNative {
  isSupported(): boolean;
  /** Abre todos los instrumentos MIDI conectados (USB y los Bluetooth indicados). */
  start(bluetoothIds: string[]): Promise<void>;
  stop(): Promise<void>;
  /** Busca instrumentos MIDI por Bluetooth durante unos segundos. */
  scanBluetooth(seconds: number): Promise<MidiDevice[]>;
  addListener(event: 'onNote', cb: (e: { at: number }) => void): Subscription;
  addListener(event: 'onDevices', cb: (e: { devices: MidiDevice[] }) => void): Subscription;
}

/** null fuera de Android o en Expo Go (necesita la app instalada). */
export const FlowMidi = requireOptionalNativeModule<FlowMidiNative>('FlowMidi');
