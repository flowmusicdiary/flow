import { Lang } from './types';

export const pad = (n: number) => String(n).padStart(2, '0');

export function formatClock(totalSec: number) {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export function formatDuration(totalSec: number) {
  const mins = Math.round(totalSec / 60);
  if (mins < 1) return `${Math.max(0, Math.round(totalSec))} s`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

const LOCALES: Record<Lang, string> = { es: 'es-ES', en: 'en-GB', de: 'de-DE', fr: 'fr-FR', ja: 'ja-JP', ko: 'ko-KR', zh: 'zh-CN', it: 'it-IT' };
const locale = (lang: Lang) => LOCALES[lang] ?? 'en-GB';

export function formatDate(d: Date, lang: Lang) {
  return d.toLocaleDateString(locale(lang), { day: 'numeric', month: 'short', year: 'numeric' });
}
export function formatShortDate(d: Date) {
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}
export function formatTime(d: Date) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
export function formatMonth(d: Date, lang: Lang) {
  const s = d.toLocaleDateString(locale(lang), { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
export function formatWeekday(d: Date, lang: Lang) {
  const s = d.toLocaleDateString(locale(lang), { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
/** Semana de lunes a domingo. */
export function startOfWeek(d: Date) {
  const s = startOfDay(d);
  const dow = (s.getDay() + 6) % 7;
  s.setDate(s.getDate() - dow);
  return s;
}
export function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}
export function sameDay(a: Date, b: Date) {
  return dayKey(a) === dayKey(b);
}
export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** Si la sesión no tiene título, se muestra «Práctica» (en el idioma elegido) y la fecha. */
/** Título visible: el que puso el usuario o «Práctica», «Práctica 2»… según el orden del día. */
export function sessionTitle(s: { title?: string; startedAt: string }, fallback = 'Practice', n = 1) {
  return s.title?.trim() || `${fallback}${n > 1 ? ` ${n}` : ''} · ${formatShortDate(new Date(s.startedAt))}`;
}

/** Número de cada sesión sin título dentro de su día (1, 2, 3…), por hora de inicio. */
export function untitledNumbers(sessions: { id: string; title?: string; startedAt: string }[]) {
  const byDay = new Map<string, { id: string; at: number }[]>();
  for (const s of sessions) {
    if (s.title?.trim()) continue;
    const d = new Date(s.startedAt);
    const k = dayKey(d);
    if (!byDay.has(k)) byDay.set(k, []);
    byDay.get(k)!.push({ id: s.id, at: d.getTime() });
  }
  const out = new Map<string, number>();
  for (const list of byDay.values()) list.sort((a, b) => a.at - b.at).forEach((x, i) => out.set(x.id, i + 1));
  return out;
}
