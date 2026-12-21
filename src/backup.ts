import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform, Share } from 'react-native';
import { fromBase64, toBase64 } from './recording/base64';
import { recordingBytes, saveRecording } from './recording/files';
import { Session, Settings } from './types';

export interface Backup {
  app: 'Flow';
  version: 1;
  exportedAt: string;
  settings: Partial<Settings>;
  sessions: Session[];
  /** Opcional: las grabaciones (.mp3) en base64, por id. */
  audio?: Record<string, string>;
}

const fileName = () => `flow-${new Date().toISOString().slice(0, 10)}.json`;

/** Guarda una copia en un archivo .json que el usuario puede enviarse o guardar donde quiera. */
export async function exportBackup(settings: Settings, sessions: Session[], withAudio = false) {
  // Sin audios, las sesiones no apuntan a grabaciones que no viajan en el archivo.
  const list = withAudio ? sessions : sessions.map(({ recordings: _r, ...s }) => s);
  const data: Backup = { app: 'Flow', version: 1, exportedAt: new Date().toISOString(), settings, sessions: list };
  if (withAudio) {
    data.audio = {};
    for (const s of sessions) for (const r of s.recordings ?? []) {
      const b = recordingBytes(r.id);
      if (b) data.audio[r.id] = toBase64(b);
    }
  }
  const json = JSON.stringify(data, null, 2);
  if (Platform.OS === 'web') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = fileName();
    document.body.appendChild(a);
  a.click();
  a.remove();
    return;
  }
  const file = new File(Paths.cache, fileName());
  file.create({ overwrite: true });
  file.write(json);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Flow', UTI: 'public.json' });
  } else {
    await Share.share({ message: json, title: 'Flow' });
  }
}

const isSession = (s: unknown): s is Session => {
  const x = s as Session;
  return !!x && typeof x.id === 'string' && typeof x.startedAt === 'string' && !isNaN(Date.parse(x.startedAt))
    && typeof x.durationSec === 'number' && x.durationSec > 0 && ['counter', 'manual', 'auto'].includes(x.mode)
    && typeof x.instrument === 'string';
};

/** Abre un archivo exportado y devuelve sus sesiones válidas, o null si se cancela. Lanza un error si no es de Flow. */
export async function pickBackup(): Promise<{ sessions: Session[]; instruments: string[] } | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.[0]) return null;
  const asset = res.assets[0];
  const text = Platform.OS === 'web' && asset.file ? await asset.file.text() : await new File(asset.uri).text();
  const data = JSON.parse(text) as Partial<Backup>;
  if (data.app !== 'Flow' || !Array.isArray(data.sessions)) throw new Error('not-flow');
  const audio = data.audio ?? {};
  // Las grabaciones que vienen en el archivo se guardan; las que no, se quitan de la sesión.
  const sessions = data.sessions.filter(isSession).map((s) => {
    if (!s.recordings?.length) return s;
    const recordings = s.recordings.filter((r) => typeof audio[r.id] === 'string');
    recordings.forEach((r) => saveRecording(r.id, fromBase64(audio[r.id])));
    return { ...s, recordings };
  });
  const instruments = Array.isArray(data.settings?.instruments) ? data.settings!.instruments.filter((i) => typeof i === 'string') : [];
  return { sessions, instruments };
}
