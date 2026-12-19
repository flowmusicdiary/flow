import { addDays, dayKey, startOfDay, startOfWeek } from './time';
import { Goal, Session } from './types';

const sumBetween = (sessions: Session[], from: Date, to: Date) =>
  sessions.reduce((a, s) => {
    const d = new Date(s.startedAt);
    return d >= from && d < to ? a + s.durationSec : a;
  }, 0);

/** Progreso del periodo actual (hoy o esta semana). */
export function goalProgress(sessions: Session[], goal: Goal, now = new Date()) {
  const from = goal.period === 'day' ? startOfDay(now) : startOfWeek(now);
  const to = addDays(from, goal.period === 'day' ? 1 : 7);
  const done = sumBetween(sessions, from, to);
  const target = goal.minutes * 60;
  return { done, target, ratio: Math.min(1, done / target), reached: done >= target };
}

/** Cuántos días (de 30) o semanas (de 8) se cumplió el objetivo. */
export function goalHits(sessions: Session[], goal: Goal, now = new Date()) {
  const target = goal.minutes * 60;
  if (goal.period === 'day') {
    const per = new Map<string, number>();
    for (const s of sessions) {
      const k = dayKey(new Date(s.startedAt));
      per.set(k, (per.get(k) ?? 0) + s.durationSec);
    }
    let n = 0;
    for (let i = 0; i < 30; i++) if ((per.get(dayKey(addDays(startOfDay(now), -i))) ?? 0) >= target) n++;
    return n;
  }
  let n = 0;
  const w0 = startOfWeek(now);
  for (let i = 0; i < 8; i++) {
    const from = addDays(w0, -7 * i);
    if (sumBetween(sessions, from, addDays(from, 7)) >= target) n++;
  }
  return n;
}
