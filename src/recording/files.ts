import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { safeFileName } from './names';

// Grabaciones guardadas solo en el móvil, en la carpeta privada de la app.
const dir = () => {
  const d = new Directory(Paths.document, 'recordings');
  if (!d.exists) d.create({ idempotent: true, intermediates: true });
  return d;
};
const fileOf = (id: string) => new File(dir(), `${id}.mp3`);

export function saveRecording(id: string, bytes: Uint8Array) {
  const f = fileOf(id);
  f.create({ overwrite: true });
  f.write(bytes);
}
export function recordingUri(id: string): string | null {
  const f = fileOf(id);
  return f.exists ? f.uri : null;
}
export function deleteRecording(id: string) {
  try { const f = fileOf(id); if (f.exists) f.delete(); } catch {}
}
export function recordingBytes(id: string): Uint8Array | null {
  try { const f = fileOf(id); return f.exists ? f.bytesSync() : null; } catch { return null; }
}
export function recordingsSize(): number {
  try {
    return dir().list().reduce((a, x) => a + (x instanceof File ? x.size ?? 0 : 0), 0);
  } catch { return 0; }
}

/** Comparte la toma como .mp3 con el nombre que le pusiste (para guardarla o enviarla). */
export async function shareRecording(id: string, name: string) {
  const src = fileOf(id);
  if (!src.exists) return;
  const out = new File(Paths.cache, `${safeFileName(name)}.mp3`);
  if (out.exists) out.delete();
  src.copySync(out);
  await Sharing.shareAsync(out.uri, { mimeType: 'audio/mpeg', dialogTitle: name, UTI: 'public.mp3' });
}
