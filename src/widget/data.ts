import AsyncStorage from '@react-native-async-storage/async-storage';
import { goalProgress } from '../goals';
import { dictionaries } from '../i18n';
import { addDays, dayKey, formatDuration, sameDay, startOfDay } from '../time';
import { Goal, Lang, Session } from '../types';

export type WidgetData = {
  todayLabel: string;
  today: string;
  streakLabel: string;
  streak: string;
  goalRatio: number | null;
  goalReached: boolean;
};

/** Calcula lo que muestra el widget: tiempo de hoy, racha y objetivo. */
export function widgetData(sessions: Session[], lang: Lang, goal: Goal | null, now = new Date()): WidgetData {
  const t = dictionaries[lang] ?? dictionaries.en;
  const todaySec = sessions.filter((s) => sameDay(new Date(s.startedAt), now)).reduce((a, s) => a + s.durationSec, 0);
  const days = new Set(sessions.map((s) => dayKey(new Date(s.startedAt))));
  const today = startOfDay(now);
  let streak = 0;
  let d = days.has(dayKey(today)) ? today : addDays(today, -1);
  while (days.has(dayKey(d))) { streak++; d = addDays(d, -1); }
  const g = goal ? goalProgress(sessions, goal, now) : null;
  return {
    todayLabel: t.practice.today,
    today: todaySec > 0 ? formatDuration(todaySec) : '0 min',
    streakLabel: t.progress.streak,
    streak: t.progress.days(streak),
    goalRatio: g ? g.ratio : null,
    goalReached: !!g?.reached,
  };
}

/** Lee los datos guardados por la app (el widget se pinta aunque la app esté cerrada). */
export async function loadWidgetData(): Promise<WidgetData> {
  const [rawS, rawSess] = await Promise.all([AsyncStorage.getItem('flow.settings.v1'), AsyncStorage.getItem('flow.sessions.v1')]);
  const settings = rawS ? JSON.parse(rawS) : {};
  const sessions: Session[] = rawSess ? JSON.parse(rawSess) : [];
  return widgetData(sessions, (settings.language as Lang) ?? 'en', settings.goal ?? null);
}
