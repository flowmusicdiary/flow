import React, { useMemo, useState } from 'react';
import { Pressable, View, StyleSheet } from 'react-native';
import { Screen, SettingsLink } from '../components/Screen';
import { FadeIn } from '../components/motion';
import { SessionRow } from '../components/SessionRow';
import { Chip, Txt } from '../components/ui';
import { useStore } from '../store';
import { colors, MAX_YEAR, MIN_YEAR, space, themed } from '../theme';
import { addDays, dayKey, formatDate, formatDuration, formatMonth, formatWeekday, sameDay, startOfDay, startOfWeek } from '../time';

type View_ = 'week' | 'month';

export function History() {
  const { t, settings, sessions } = useStore();
  const lang = settings.language;
  const [view, setView] = useState<View_>('week');
  const [anchor, setAnchor] = useState(startOfDay(new Date()));
  const [selected, setSelected] = useState<Date | null>(null);

  // Segundos practicados por día.
  const perDay = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of sessions) {
      const k = dayKey(new Date(s.startedAt));
      m.set(k, (m.get(k) ?? 0) + s.durationSec);
    }
    return m;
  }, [sessions]);

  const range = useMemo(() => {
    if (view === 'week') {
      const from = startOfWeek(anchor);
      return { from, to: addDays(from, 7) };
    }
    const from = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    return { from, to: new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1) };
  }, [view, anchor]);

  const inRange = sessions.filter((s) => {
    const d = new Date(s.startedAt);
    return d >= range.from && d < range.to;
  });
  const listed = selected ? inRange.filter((s) => sameDay(new Date(s.startedAt), selected)) : inRange;
  const total = listed.reduce((a, s) => a + s.durationSec, 0);

  const move = (dir: -1 | 1) => {
    const next = view === 'week' ? addDays(anchor, 7 * dir) : new Date(anchor.getFullYear(), anchor.getMonth() + dir, 1);
    if (next.getFullYear() > MAX_YEAR || next.getFullYear() < MIN_YEAR) return;
    setSelected(null);
    setAnchor(next);
  };

  const title = view === 'week'
    ? `${formatDate(range.from, lang)} – ${formatDate(addDays(range.to, -1), lang)}`
    : formatMonth(anchor, lang);
  const atEnd = view === 'week' ? addDays(anchor, 7).getFullYear() > MAX_YEAR : anchor.getFullYear() === MAX_YEAR && anchor.getMonth() === 11;
  const atStart = view === 'week' ? addDays(anchor, -7).getFullYear() < MIN_YEAR : anchor.getFullYear() === MIN_YEAR && anchor.getMonth() === 0;

  const toggle = (d: Date) => setSelected(selected && sameDay(selected, d) ? null : d);

  return (
    <Screen title={t.tabs.history} right={<SettingsLink />}>
      <View style={{ flexDirection: 'row', gap: space(2), marginTop: space(2) }}>
        <Chip label={t.history.week} selected={view === 'week'} onPress={() => { setView('week'); setSelected(null); }} />
        <Chip label={t.history.month} selected={view === 'month'} onPress={() => { setView('month'); setSelected(null); }} />
      </View>

      <View style={st.navRow}>
        <Arrow label="‹" onPress={() => move(-1)} disabled={atStart} />
        <Pressable onPress={() => { setAnchor(startOfDay(new Date())); setSelected(null); }} style={{ flex: 1 }}>
          <Txt v="h2" style={{ textAlign: 'center', fontSize: view === 'week' ? 16 : 20 }}>{title}</Txt>
        </Pressable>
        <Arrow label="›" onPress={() => move(1)} disabled={atEnd} />
      </View>

      {/* Fundido suave al cambiar de semana o de mes. */}
      <FadeIn key={`${view}-${dayKey(range.from)}`}>
        {view === 'week'
          ? <WeekBars from={range.from} perDay={perDay} selected={selected} onPick={toggle} weekdays={t.history.weekdays} />
          : <MonthGrid month={anchor} perDay={perDay} selected={selected} onPick={toggle} weekdays={t.history.weekdays} />}
      </FadeIn>

      <View style={st.summary}>
        <Txt v="label">{selected ? formatWeekday(selected, lang) : t.history.total}</Txt>
        <Txt v="h2">{formatDuration(total)} · {t.history.sessions(listed.length)}</Txt>
      </View>

      {listed.length === 0
        ? <Txt v="muted" style={{ marginTop: space(3) }}>{selected ? t.history.emptyDay : t.history.empty}</Txt>
        : listed.map((s) => <SessionRow key={s.id} s={s} />)}
      {selected && (
        <Pressable onPress={() => setSelected(null)} style={{ marginTop: space(4) }} hitSlop={8}>
          <Txt v="muted" style={{ textDecorationLine: 'underline' }}>{t.history.showAll}</Txt>
        </Pressable>
      )}
    </Screen>
  );
}

function Arrow({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[st.arrow, disabled && { opacity: 0.25 }]} hitSlop={6} accessibilityRole="button">
      <Txt v="h2">{label}</Txt>
    </Pressable>
  );
}

/** Intensidad del día: más tiempo, tinta más oscura. */
function shade(sec: number) {
  if (sec <= 0) return 'transparent';
  if (sec < 20 * 60) return colors.heat1;
  if (sec < 45 * 60) return colors.heat2;
  if (sec < 90 * 60) return colors.heat3;
  return colors.accent;
}

function MonthGrid({ month, perDay, selected, onPick, weekdays }: {
  month: Date; perDay: Map<string, number>; selected: Date | null; onPick: (d: Date) => void; weekdays: string[];
}) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = startOfWeek(first);
  const days: Date[] = [];
  for (let d = start; d.getMonth() === month.getMonth() || d < first || days.length % 7 !== 0; d = addDays(d, 1)) days.push(d);
  const today = new Date();
  return (
    <View>
      <View style={st.row}>{weekdays.map((w, i) => <Txt key={i} v="small" style={st.cellHead}>{w}</Txt>)}</View>
      <View style={[st.row, { flexWrap: 'wrap' }]}>
        {days.map((d) => {
          const out = d.getMonth() !== month.getMonth();
          const sec = perDay.get(dayKey(d)) ?? 0;
          const isSel = selected && sameDay(selected, d);
          return (
            <Pressable key={dayKey(d)} style={st.cell} onPress={() => onPick(d)} disabled={out} accessibilityLabel={`${d.getDate()}`}>
              <View style={[st.dot, { backgroundColor: shade(sec) }, sameDay(d, today) && st.today, isSel && st.sel]}>
                <Txt style={{ fontSize: 15, color: out ? colors.line : sec >= 45 * 60 ? colors.paper : colors.ink }}>{d.getDate()}</Txt>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function WeekBars({ from, perDay, selected, onPick, weekdays }: {
  from: Date; perDay: Map<string, number>; selected: Date | null; onPick: (d: Date) => void; weekdays: string[];
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const secs = days.map((d) => perDay.get(dayKey(d)) ?? 0);
  const max = Math.max(60 * 60, ...secs);
  const today = new Date();
  return (
    <View style={[st.row, { alignItems: 'flex-end', height: 160 }]}>
      {days.map((d, i) => {
        const isSel = selected && sameDay(selected, d);
        return (
          <Pressable key={i} style={st.barCol} onPress={() => onPick(d)} accessibilityLabel={formatDuration(secs[i])}>
            <Txt v="small" style={{ fontSize: 11 }}>{secs[i] > 0 ? Math.round(secs[i] / 60) : ''}</Txt>
            <View style={[st.bar, { height: Math.max(2, (secs[i] / max) * 110), backgroundColor: secs[i] > 0 ? (isSel ? colors.ink : colors.accent) : colors.line }]} />
            <Txt v="small" style={[{ marginTop: 4 }, sameDay(d, today) && { color: colors.ink, fontWeight: '700' }]}>{weekdays[i]}</Txt>
            <Txt v="small" style={[{ fontSize: 11 }, isSel && { color: colors.ink }]}>{d.getDate()}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const st = themed(() => StyleSheet.create({
  navRow: { flexDirection: 'row', alignItems: 'center', marginVertical: space(4), gap: space(2) },
  arrow: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row' },
  cellHead: { width: `${100 / 7}%`, textAlign: 'center', marginBottom: 4 },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  dot: { width: '82%', height: '82%', borderRadius: 999, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  sel: { borderColor: colors.ink, borderWidth: 2 },
  today: { borderColor: colors.muted },
  barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: '55%', borderRadius: 3 },
  summary: { marginTop: space(6), paddingBottom: space(2), borderBottomWidth: 1, borderBottomColor: colors.line },
}));
