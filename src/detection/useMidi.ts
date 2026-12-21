import { useEffect, useRef, useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import { FlowMidi, MidiDevice } from '../../modules/flow-midi';

/** MIDI en el móvil (Android e iPhone) con la app instalada, no en Expo Go. */
export const midiSupported = Platform.OS !== 'web' && !!FlowMidi?.isSupported();
export const bluetoothMidiSupported = midiSupported;

/** Instrumentos MIDI por USB y Bluetooth. Cada tecla o pedal cuenta como sonido. */
export function useMidi(active: boolean, onNote: (at: number) => void, bluetoothIds: string[] = []) {
  const cb = useRef(onNote);
  cb.current = onNote;
  const [devices, setDevices] = useState<MidiDevice[]>([]);
  const ids = bluetoothIds.join(',');

  useEffect(() => {
    const m = FlowMidi;
    if (!active || !midiSupported || !m) return;
    const subNote = m.addListener('onNote', (e) => cb.current(e.at));
    const subDev = m.addListener('onDevices', (e) => setDevices(e.devices));
    (async () => {
      if (ids) await requestBluetooth();
      await m.start(ids ? ids.split(',') : []);
    })().catch((e) => console.warn('Flow: MIDI unavailable', e));
    return () => {
      subNote.remove();
      subDev.remove();
      m.stop().catch(() => {});
      setDevices([]);
    };
  }, [active, ids]);

  return { connected: devices.length, devices };
}

/** Pide los permisos de Bluetooth (en Android 11 o anterior, el de ubicación). */
export async function requestBluetooth() {
  if (Platform.OS === 'ios') return true; // el sistema pide el permiso al abrir su panel
  if (Platform.OS !== 'android') return false;
  const v = typeof Platform.Version === 'number' ? Platform.Version : parseInt(String(Platform.Version), 10);
  const P = PermissionsAndroid.PERMISSIONS;
  const perms = v >= 31 ? [P.BLUETOOTH_SCAN, P.BLUETOOTH_CONNECT] : [P.ACCESS_FINE_LOCATION];
  const res = await PermissionsAndroid.requestMultiple(perms);
  return perms.every((p) => res[p] === PermissionsAndroid.RESULTS.GRANTED);
}

/** Busca pianos y teclados con Bluetooth MIDI cercanos. */
export async function scanBluetoothMidi(): Promise<MidiDevice[] | 'denied'> {
  if (!FlowMidi) return [];
  if (!(await requestBluetooth())) return 'denied';
  return FlowMidi.scanBluetooth(6);
}
