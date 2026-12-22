export type Mode = 'counter' | 'manual' | 'auto';
export type Lang = 'es' | 'en' | 'de' | 'fr' | 'ja' | 'ko' | 'zh' | 'it';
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
  /** Obras trabajadas (opcional). */
  pieces?: string[];
  /** Etiquetas: claves predefinidas (technique, scales…) o texto libre. */
  tags?: string[];
  /** Fragmentos grabados durante la sesión (los archivos .mp3 se guardan solo en el dispositivo). */
  recordings?: Recording[];
  createdAt: string;
}

export interface Recording {
  id: string;
  /** Nombre que se usa también para el archivo .mp3 al compartirlo o descargarlo. */
  name: string;
  createdAt: string;
  durationSec: number;
  size: number;
  /** Las marcadas con estrella no se borran solas. */
  starred?: boolean;
}

export interface Settings {
  onboarded: boolean;
  language: Lang;
  instruments: string[];
  defaultInstrument: string;
  dndReminder: boolean;
  /** Android: activar No molestar mientras dura la sesión. */
  autoDnd: boolean;
  /** Pausar la sesión si sales de Flow con la pantalla encendida (Android). */
  pauseOnLeave?: boolean;
  theme: ThemePref;
  /** Copia de seguridad automática en una carpeta elegida por el usuario. */
  autoBackup?: AutoBackup;
  /** Icono de la app en Android: fijo o siguiendo el modo claro/oscuro del sistema. */
  appIcon?: 'system' | 'light' | 'dark';
  /** Objetivo de tiempo opcional, por día o por semana. */
  goal: Goal | null;
  /** Recordatorio diario para practicar. */
  reminder: { enabled: boolean; hour: number; minute: number };
  /** Modo con el que empieza la próxima sesión. */
  defaultMode: LiveMode;
  /** Ajustes del modo Automático. */
  detection: {
    /** Cómo escucha Flow en el modo Automático: micrófono (o entrada de audio USB) o instrumento MIDI. */
    source: 'audio' | 'midi';
    sensitivity: number; graceSec: number; ignoreSpeech: boolean;
    /** Instrumentos Bluetooth MIDI enlazados (Android). */
    bluetooth: { id: string; name: string }[];
  };
  /** Grabaciones: días que se guardan (0 = siempre). Las marcadas con estrella no se borran. */
  recordings: { keepDays: number; enhance?: boolean };
  /** Ya se mostró el aviso de privacidad del micrófono. */
  micNoticeSeen: boolean;
  /** Último tempo y compás del metrónomo, y La de referencia del afinador. */
  tools: {
    bpm: number; beats: number; a4: number; tunerTolerance: number;
    /** Bordón: nota (0 = Do … 11 = Si), octava, timbre y volumen. */
    droneNote: number; droneOctave: number; droneTimbre: 'soft' | 'organ' | 'strings' | 'reed';
    /** Sonido del metrónomo. */
    metroSound: 'classic' | 'click' | 'wood' | 'bell'; droneVolume: number;
  };
}

export type LiveMode = 'counter' | 'auto';

export interface Goal {
  period: 'day' | 'week';
  minutes: number;
}

/** Sesión en curso (Contador o Automático). Se guarda para no perderla si se cierra la app. */
export interface ActiveSession {
  instrument: string;
  startedAt: string;
  mode: LiveMode;
  /** Pausada por el usuario. En Automático, sin pausa, el detector decide cuándo corre el tiempo. */
  paused: boolean;
  /** Tiempo ya sumado, en ms. */
  accumulatedMs: number;
  /** Parte del tiempo sumada en modo Automático. */
  autoMs: number;
  /** Inicio del tramo que está contando ahora mismo, o null. */
  runningSince: number | null;
  /** Automático: último instante en que se oyó tocar dentro del tramo actual. */
  lastSoundAt?: number | null;
  /** Tomas grabadas en esta sesión. */
  recordings?: Recording[];
}

export interface AutoBackup {
  /** Carpeta elegida con el selector del sistema (content://…), con permiso permanente. */
  /** Carpeta (iPhone) o archivo elegido con «Guardar como» (Android). */
  folderUri?: string;
  kind?: 'dir' | 'file';
  folderName?: string;
  every: 'day' | 'week';
  withAudio: boolean;
  lastAt?: string;
  /** La última vez falló (por ejemplo, se quitó el permiso o la carpeta ya no existe). */
  failed?: boolean;
}
