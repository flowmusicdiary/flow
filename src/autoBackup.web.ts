import { AutoBackup, Session, Settings } from './types';

// En la web no se puede guardar en una carpeta de forma permanente: solo exportar a mano.
export const AUTO_FILE = 'flow-copia.json';
export const autoBackupSupported = false;
export async function chooseBackupFolder(): Promise<{ uri: string; name: string; kind: 'dir' | 'file' } | null> { return null; }
export function backupDue(_a: AutoBackup | undefined) { return false; }
export async function runAutoBackup(_s: Settings, _x: Session[]) { throw new Error('web'); }
