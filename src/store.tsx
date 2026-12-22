import { sessionTitle, untitledNumbers } from './time';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteRecording } from './recording/files';
import { updateHomeWidget } from './widget/update';
import { getLocales } from 'expo-localization';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Appearance, AppState } from 'react-native';
import { getAppIcon, setAppIcon } from './system';
import { backupDue, runAutoBackup } from './autoBackup';
import { dictionaries, Dict, instrumentLabel, tagLabel } from './i18n';
import { ActiveSession, Lang, Session, Settings } from './types';

const KEYS = { settings: 'flow.settings.v1', sessions: 'flow.sessions.v1', active: 'flow.active.v1' };

function deviceLang(): Lang {
  try {
    const code = getLocales()[0]?.languageCode ?? 'en';
    return (['es', 'en', 'de', 'fr', 'ja', 'ko', 'zh', 'it'] as Lang[]).includes(code as Lang) ? (code as Lang) : 'en';
  } catch {
    return 'es';
  }
}

const defaultSettings = (): Settings => ({
  onboarded: false,
  language: deviceLang(),
  instruments: [],
  defaultInstrument: '',
  dndReminder: true,
  autoDnd: false,
  theme: 'system',
  goal: null,
  reminder: { enabled: false, hour: 19, minute: 0 },
  defaultMode: 'counter',
  detection: { source: 'audio', sensitivity: 50, graceSec: 4, ignoreSpeech: true, bluetooth: [] },
  micNoticeSeen: false,
  recordings: { keepDays: 30 },
  tools: { bpm: 80, beats: 4, a4: 440, tunerTolerance: 5, droneNote: 9, droneOctave: 3, droneTimbre: 'organ', droneVolume: 0.6, metroSound: 'classic' },
});

interface Store {
  ready: boolean;
  settings: Settings;
  sessions: Session[];
  active: ActiveSession | null;
  t: Dict;
  instr: (key: string) => string;
  /** Título visible de una sesión («Práctica 2 · 22 dic»…). */
  titleOf: (s: Session) => string;
  tagName: (key: string) => string;
  updateSettings: (patch: Partial<Settings>) => void;
  addSession: (s: Session) => void;
  updateSession: (s: Session) => void;
  deleteSession: (id: string) => void;
  /** Añade las sesiones que aún no existen (por id). Devuelve cuántas se añadieron. */
  importSessions: (incoming: Session[]) => number;
  /** Hace ahora la copia automática en la carpeta elegida (true si salió bien). */
  backupNow: () => Promise<boolean | null>;
  /** persist=false actualiza solo en memoria (para cambios muy frecuentes del detector). */
  setActive: (a: ActiveSession | null, persist?: boolean) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [active, setActiveState] = useState<ActiveSession | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [s, ss, a] = await Promise.all([
          AsyncStorage.getItem(KEYS.settings),
          AsyncStorage.getItem(KEYS.sessions),
          AsyncStorage.getItem(KEYS.active),
        ]);
        if (s) {
          const saved = JSON.parse(s);
          const d = defaultSettings();
          // Los ajustes nuevos toman su valor por defecto si el guardado no los tiene.
          setSettings({ ...d, ...saved, detection: { ...d.detection, ...saved.detection }, tools: { ...d.tools, ...saved.tools }, recordings: { ...d.recordings, ...saved.recordings } });
        }
        if (ss) {
          // Borrado automático de grabaciones antiguas (salvo las marcadas con estrella).
          const keep = s ? JSON.parse(s).recordings?.keepDays ?? 30 : 30;
          const { sessions: list, changed } = pruneRecordings(JSON.parse(ss), keep);
          setSessions(list);
          if (changed) persist(KEYS.sessions, list);
        }
        if (a) setActiveState(normalizeActive(JSON.parse(a)));
      } catch (e) {
        console.warn('Flow: could not load data', e);
      }
      setReady(true);
    })();
  }, []);

  const persist = (key: string, value: unknown) => {
    const p = value === null ? AsyncStorage.removeItem(key) : AsyncStorage.setItem(key, JSON.stringify(value));
    p.catch((e) => console.warn('Flow: could not save', e));
  };

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      persist(KEYS.settings, next);
      return next;
    });
  }, []);

  const writeSessions = (fn: (prev: Session[]) => Session[]) =>
    setSessions((prev) => {
      const next = fn(prev).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
      persist(KEYS.sessions, next);
      return next;
    });

  const addSession = useCallback((s: Session) => writeSessions((p) => [...p, s]), []);
  const updateSession = useCallback((s: Session) => writeSessions((p) => p.map((x) => (x.id === s.id ? s : x))), []);
  const deleteSession = useCallback((id: string) => writeSessions((p) => {
    p.find((x) => x.id === id)?.recordings?.forEach((r) => deleteRecording(r.id));
    return p.filter((x) => x.id !== id);
  }), []);
  const importSessions = useCallback((incoming: Session[]) => {
    const known = new Set(sessions.map((s) => s.id));
    const fresh = incoming.filter((s) => !known.has(s.id));
    if (fresh.length) writeSessions((p) => [...p, ...fresh.filter((s) => !p.some((x) => x.id === s.id))]);
    return fresh.length;
  }, [sessions]);

  const setActive = useCallback((a: ActiveSession | null, save = true) => {
    setActiveState(a);
    if (save) persist(KEYS.active, a);
  }, []);

  // Mantiene al día el widget de la pantalla de inicio (Android).
  // Copia de seguridad automática: al abrir Flow y al salir de ella, si toca, se guarda en la carpeta elegida.
  const latest = useRef({ settings, sessions });
  latest.current = { settings, sessions };
  const backingUp = useRef(false);
  const backupIfDue = useCallback(async (force = false) => {
    const { settings: st, sessions: ss } = latest.current;
    if (backingUp.current || !st.autoBackup?.folderUri || (!force && !backupDue(st.autoBackup))) return null;
    backingUp.current = true;
    try {
      await runAutoBackup(st, ss);
      updateSettings({ autoBackup: { ...st.autoBackup, lastAt: new Date().toISOString(), failed: false } });
      return true;
    } catch (e) {
      console.warn('Flow: automatic backup failed', e);
      updateSettings({ autoBackup: { ...st.autoBackup, failed: true } });
      return false;
    } finally {
      backingUp.current = false;
    }
  }, [updateSettings]);
  useEffect(() => {
    if (!ready || !settings.autoBackup?.folderUri) return;
    const first = setTimeout(() => { backupIfDue(); }, 8000);
    const sub = AppState.addEventListener('change', (st) => { if (st === 'background') backupIfDue(); });
    return () => { clearTimeout(first); sub.remove(); };
  }, [ready, settings.autoBackup?.folderUri, backupIfDue]);

  // Icono «Sistema» (Android): al salir de la app se pone el icono del modo claro u oscuro actual.
  useEffect(() => {
    if (settings.appIcon !== 'system') return;
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') return;
      const want = Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
      if (getAppIcon() !== want) setAppIcon(want);
    });
    return () => sub.remove();
  }, [settings.appIcon]);

  // Durante una sesión se repinta cada minuto y al salir de la app, para que la barra avance.
  const activeRef = useRef(active);
  activeRef.current = active;
  useEffect(() => {
    if (!ready) return;
    const paint = () => updateHomeWidget(sessions, settings.language, settings.goal, activeRef.current);
    paint();
    if (!active) return;
    const id = setInterval(paint, 60000);
    const sub = AppState.addEventListener('change', (st) => { if (st !== 'active') paint(); });
    return () => { clearInterval(id); sub.remove(); };
  }, [ready, sessions, settings.language, settings.goal, !!active]);

  const titleNo = useMemo(() => untitledNumbers(sessions), [sessions]);
  const value = useMemo<Store>(() => {
    const lang = settings.language;
    const t = dictionaries[lang];
    return {
      titleOf: (s: Session) => sessionTitle(s, t.form.titlePlaceholder, titleNo.get(s.id) ?? 1),
      ready, settings, sessions, active,
      t: dictionaries[lang],
      instr: (k: string) => instrumentLabel(k, lang),
      tagName: (k: string) => tagLabel(k, lang),
      updateSettings, addSession, updateSession, deleteSession, importSessions, setActive,
      backupNow: () => backupIfDue(true),
    };
  }, [ready, settings, sessions, titleNo, active, updateSettings, addSession, updateSession, deleteSession, importSessions, setActive, backupIfDue]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore outside StoreProvider');
  return v;
}

/** Completa sesiones activas guardadas por versiones anteriores. Un tramo automático a medias se cierra en el último sonido oído. */
function normalizeActive(a: Partial<ActiveSession> & { instrument: string; startedAt: string }): ActiveSession {
  const mode = a.mode ?? 'counter';
  let accumulatedMs = a.accumulatedMs ?? 0;
  let autoMs = a.autoMs ?? 0;
  let runningSince = a.runningSince ?? null;
  if (mode === 'auto' && runningSince) {
    const seg = Math.max(0, (a.lastSoundAt ?? runningSince) - runningSince);
    accumulatedMs += seg; autoMs += seg; runningSince = null;
  }
  return { instrument: a.instrument, startedAt: a.startedAt, mode, paused: a.paused ?? (mode === 'counter' && runningSince === null), accumulatedMs, autoMs, runningSince, lastSoundAt: null };
}

/** Tiempo transcurrido de la sesión activa, en ms. */
export function elapsedMs(a: ActiveSession, now = Date.now()) {
  if (!a.runningSince) return a.accumulatedMs;
  // En Automático solo cuenta hasta el último sonido: el silencio final no suma.
  const end = a.mode === 'auto' ? (a.lastSoundAt ?? a.runningSince) : now;
  return a.accumulatedMs + Math.max(0, end - a.runningSince);
}

/** Quita las grabaciones con más de `keepDays` días (0 = nunca), salvo las marcadas con estrella, y borra sus archivos. */
export function pruneRecordings(list: Session[], keepDays: number, now = Date.now()) {
  if (!keepDays) return { sessions: list, changed: false };
  const limit = now - keepDays * 86400000;
  let changed = false;
  const sessions = list.map((s) => {
    if (!s.recordings?.length) return s;
    const keep = s.recordings.filter((r) => r.starred || Date.parse(r.createdAt) >= limit);
    if (keep.length === s.recordings.length) return s;
    s.recordings.filter((r) => !keep.includes(r)).forEach((r) => deleteRecording(r.id));
    changed = true;
    return { ...s, recordings: keep };
  });
  return { sessions, changed };
}
