export type Mode = 'counter' | 'manual' | 'auto';
export type Lang = 'es' | 'en';
export type ThemePref = 'system' | 'light' | 'dark';

export interface Session {
  id: string;
  mode: Mode;
  instrument: string;
  /** Inicio de la práctica (ISO). En Contador/Automático es la hora del teléfono. */
  startedAt: string;
  /** Duración en segundos. Siempre se guarda. */
  durationSec: number;
  title?: string;
  notes?: string;
  /** Puntuación opcional de 0 a 20. */
  score?: number;
  createdAt: string;
}

export interface Settings {
  onboarded: boolean;
  language: Lang;
  instruments: string[];
  defaultInstrument: string;
  dndReminder: boolean;
  theme: ThemePref;
  /** Objetivo de tiempo opcional, por día o por semana. */
  goal: Goal | null;
  /** Recordatorio diario para practicar. */
  reminder: { enabled: boolean; hour: number; minute: number };
}

export interface Goal {
  period: 'day' | 'week';
  minutes: number;
}

/** Sesión en curso (modo Contador). Se guarda para no perderla si se cierra la app. */
export interface ActiveSession {
  instrument: string;
  startedAt: string;
  accumulatedMs: number;
  runningSince: number | null;
}
