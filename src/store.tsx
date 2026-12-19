import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { dictionaries, Dict, instrumentLabel } from './i18n';
import { ActiveSession, Lang, Session, Settings } from './types';

const KEYS = { settings: 'flow.settings.v1', sessions: 'flow.sessions.v1', active: 'flow.active.v1' };

function deviceLang(): Lang {
  try {
    return getLocales()[0]?.languageCode === 'es' ? 'es' : 'en';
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
  theme: 'system',
  goal: null,
  reminder: { enabled: false, hour: 19, minute: 0 },
});

interface Store {
  ready: boolean;
  settings: Settings;
  sessions: Session[];
  active: ActiveSession | null;
  t: Dict;
  instr: (key: string) => string;
  updateSettings: (patch: Partial<Settings>) => void;
  addSession: (s: Session) => void;
  updateSession: (s: Session) => void;
  deleteSession: (id: string) => void;
  /** Añade las sesiones que aún no existen (por id). Devuelve cuántas se añadieron. */
  importSessions: (incoming: Session[]) => number;
  setActive: (a: ActiveSession | null) => void;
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
        if (s) setSettings({ ...defaultSettings(), ...JSON.parse(s) });
        if (ss) setSessions(JSON.parse(ss));
        if (a) setActiveState(JSON.parse(a));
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
  const deleteSession = useCallback((id: string) => writeSessions((p) => p.filter((x) => x.id !== id)), []);
  const importSessions = useCallback((incoming: Session[]) => {
    const known = new Set(sessions.map((s) => s.id));
    const fresh = incoming.filter((s) => !known.has(s.id));
    if (fresh.length) writeSessions((p) => [...p, ...fresh.filter((s) => !p.some((x) => x.id === s.id))]);
    return fresh.length;
  }, [sessions]);

  const setActive = useCallback((a: ActiveSession | null) => {
    setActiveState(a);
    persist(KEYS.active, a);
  }, []);

  const value = useMemo<Store>(() => {
    const lang = settings.language;
    return {
      ready, settings, sessions, active,
      t: dictionaries[lang],
      instr: (k: string) => instrumentLabel(k, lang),
      updateSettings, addSession, updateSession, deleteSession, importSessions, setActive,
    };
  }, [ready, settings, sessions, active, updateSettings, addSession, updateSession, deleteSession, importSessions, setActive]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore outside StoreProvider');
  return v;
}

/** Tiempo transcurrido de la sesión activa, en ms. */
export function elapsedMs(a: ActiveSession, now = Date.now()) {
  return a.accumulatedMs + (a.runningSince ? now - a.runningSince : 0);
}
