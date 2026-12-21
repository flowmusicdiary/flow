import { safeFileName } from './names';

// En la web las grabaciones viven en memoria mientras la página está abierta (versión de pruebas).
const mem = new Map<string, { bytes: Uint8Array; url: string }>();

export function saveRecording(id: string, bytes: Uint8Array) {
  const old = mem.get(id);
  if (old) URL.revokeObjectURL(old.url);
  mem.set(id, { bytes, url: URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'audio/mpeg' })) });
}
export function recordingUri(id: string): string | null {
  return mem.get(id)?.url ?? null;
}
export function deleteRecording(id: string) {
  const r = mem.get(id);
  if (r) { URL.revokeObjectURL(r.url); mem.delete(id); }
}
export function recordingBytes(id: string): Uint8Array | null {
  return mem.get(id)?.bytes ?? null;
}
export function recordingsSize(): number {
  let n = 0;
  mem.forEach((r) => (n += r.bytes.length));
  return n;
}
/** Descarga la toma como .mp3 con el nombre que le pusiste. */
export async function shareRecording(id: string, name: string) {
  const r = mem.get(id);
  if (!r) return;
  const a = document.createElement('a');
  a.href = r.url;
  a.download = `${safeFileName(name)}.mp3`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
