import { Directory, File } from 'expo-file-system';
import { backupJson } from './backup';
import { AutoBackup, Session, Settings } from './types';

/** Nombre del archivo que la copia automática sobrescribe cada vez. */
export const AUTO_FILE = 'flow-copia.json';
export const autoBackupSupported = true;

/** Abre el selector de carpetas del sistema (Drive, Proton Drive, Dropbox, el propio móvil…). */
export async function chooseBackupFolder(): Promise<{ uri: string; name: string } | null> {
  try {
    const dir = await Directory.pickDirectoryAsync();
    if (!dir?.uri) return null;
    let name = '';
    try { name = decodeURIComponent(dir.name || dir.uri.split('/').pop() || ''); } catch { name = dir.uri; }
    // Las carpetas de las nubes vienen como «primary:Documentos/Flow»: se muestra la última parte.
    return { uri: dir.uri, name: name.split(/[:/]/).filter(Boolean).pop() ?? name };
  } catch {
    return null;
  }
}

/** ¿Toca hacer copia? (cada día o cada semana desde la última). */
export function backupDue(a: AutoBackup | undefined, now = Date.now()) {
  if (!a?.folderUri) return false;
  if (!a.lastAt) return true;
  const span = (a.every === 'week' ? 7 : 1) * 24 * 3600 * 1000;
  // Un pequeño margen para que «cada día» no se retrase una hora cada vez.
  return now - Date.parse(a.lastAt) > span - 3600 * 1000;
}

/** Escribe la copia en la carpeta elegida, sobrescribiendo la anterior. */
export async function runAutoBackup(settings: Settings, sessions: Session[]) {
  const a = settings.autoBackup;
  if (!a?.folderUri) throw new Error('no folder');
  const json = await backupJson(settings, sessions, !!a.withAudio);
  const dir = new Directory(a.folderUri);
  const existing = dir.list().find((x) => x instanceof File && x.name.startsWith('flow-copia')) as File | undefined;
  const file = existing ?? dir.createFile(AUTO_FILE, 'application/json');
  file.write(json);
}
