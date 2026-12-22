import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { FlowSystem } from '../modules/flow-system';

/** Funciones del sistema que solo existen en la app de Android instalada. */
export const systemSupported = Platform.OS === 'android' && !!FlowSystem;

export function startBackgroundListening(title: string, text: string, useMicrophone: boolean) {
  try { FlowSystem?.startListening(title, text, useMicrophone); } catch (e) { console.warn('Flow: background listening unavailable', e); }
}
export function stopBackgroundListening() {
  try { FlowSystem?.stopListening(); } catch { /* ya parado */ }
}
export function setDnd(on: boolean) {
  try { return FlowSystem?.setDnd(on) ?? false; } catch { return false; }
}
export function openDndSettings() {
  try { FlowSystem?.openDndSettings(); } catch { /* sin pantalla de ajustes */ }
}

/** ¿Tiene Flow permiso para cambiar No molestar? Se vuelve a comprobar al volver a la app. */
export function useDndAccess() {
  const check = () => { try { return FlowSystem?.hasDndAccess() ?? false; } catch { return false; } };
  const [granted, setGranted] = useState(check);
  useEffect(() => {
    if (!systemSupported) return;
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') setGranted(check()); });
    return () => sub.remove();
  }, []);
  return granted;
}

/** ¿Pantalla encendida? Sin el módulo nativo devuelve false (no se puede saber). */
export function isScreenOn() {
  try { return FlowSystem?.isScreenOn?.() ?? false; } catch { return false; }
}

/** Icono de la app en Android (claro u oscuro). */
export function getAppIcon(): 'light' | 'dark' {
  try { return FlowSystem?.getAppIcon() ?? 'light'; } catch { return 'light'; }
}
export function setAppIcon(icon: 'light' | 'dark') {
  try { return FlowSystem?.setAppIcon(icon) ?? false; } catch { return false; }
}
