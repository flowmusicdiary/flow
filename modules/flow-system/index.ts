import { requireOptionalNativeModule } from 'expo-modules-core';

interface FlowSystemNative {
  /** Mantiene Flow escuchando con la pantalla apagada (servicio en primer plano con notificación fija). */
  startListening(title: string, text: string, useMicrophone: boolean): void;
  stopListening(): void;
  /** ¿Puede Flow cambiar el modo No molestar? */
  hasDndAccess(): boolean;
  /** Abre la pantalla del sistema para dar a Flow acceso a No molestar. */
  openDndSettings(): void;
  /** Activa No molestar (solo prioritarias) o devuelve el modo que había antes. */
  setDnd(on: boolean): boolean;
  /** Icono de la pantalla de inicio: claro u oscuro. */
  getAppIcon(): 'light' | 'dark';
  setAppIcon(icon: 'light' | 'dark'): boolean;
  /** Selector «Guardar como» del sistema (cualquier nube o el móvil). null si se cancela. */
  createDocument(name: string): Promise<{ uri: string; name: string; provider: string } | null>;
  /** Sobrescribe el archivo elegido con createDocument. */
  writeDocument(uri: string, text: string): Promise<boolean>;
  /** ¿Pantalla encendida? */
  isScreenOn(): boolean;
}

/** null fuera de Android o en Expo Go. */
export const FlowSystem = requireOptionalNativeModule<FlowSystemNative>('FlowSystem');
