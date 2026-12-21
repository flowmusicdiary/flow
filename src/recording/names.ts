/** Nombre de archivo válido en cualquier sistema, conservando acentos y espacios. */
export function safeFileName(name: string) {
  const s = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/\s+/g, ' ').trim().slice(0, 80);
  return s || 'Flow';
}
