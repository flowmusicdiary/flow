import React, { useMemo, useRef } from 'react';
import { ScrollView, ScrollViewInstance, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { colors, space } from '../theme';
import { addDays, dayKey, formatDuration, startOfDay, startOfWeek } from '../time';
import { Session } from '../types';
import { GrowBar } from './motion';
import { Txt } from './ui';

const weekStarts = (n: number) => {
  const w0 = startOfWeek(new Date());
  return Array.from({ length: n }, (_, i) => addDays(w0, -7 * (n - 1 - i)));
};

/** Barras con el tiempo total de cada una de las últimas 12 semanas. */
export function WeeklyBars({ sessions }: { sessions: Session[] }) {
  const weeks = useMemo(() => weekStarts(12).map((from) => {
    const to = addDays(from, 7);
    return { from, sec: sessions.reduce((a, s) => { const d = new Date(s.startedAt); return d >= from && d < to ? a + s.durationSec : a; }, 0) };
  }), [sessions]);
  const max = Math.max(3600, ...weeks.map((w) => w.sec));
  const last = weeks[weeks.length - 1];
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 4 }}>
        {weeks.map((w, i) => (
          <GrowBar key={i} delay={i * 25} style={{ flex: 1, height: Math.max(2, (w.sec / max) * 110), backgroundColor: w.sec ? (i === weeks.length - 1 ? colors.accent : colors.heat2) : colors.line, borderRadius: 2 }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        <Txt v="small">{weeks[0].from.getDate()}/{weeks[0].from.getMonth() + 1}</Txt>
        <Txt v="small" style={{ color: colors.ink }}>{formatDuration(last.sec)}</Txt>
      </View>
    </View>
  );
}

/** Línea con la puntuación media de cada semana (solo semanas con sesiones puntuadas). */
export function ScoreTrend({ sessions, emptyText }: { sessions: Session[]; emptyText: string }) {
  const points = useMemo(() => weekStarts(12).map((from) => {
    const to = addDays(from, 7);
    const sc = sessions.filter((s) => s.score !== undefined && new Date(s.startedAt) >= from && new Date(s.startedAt) < to).map((s) => s.score!);
    return sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : null;
  }), [sessions]);
  if (points.every((p) => p === null)) return <Txt v="muted">{emptyText}</Txt>;
  const W = 300, H = 100, pad = 6;
  const x = (i: number) => pad + (i / 11) * (W - 2 * pad);
  const y = (v: number) => H - pad - (v / 20) * (H - 2 * pad);
  const pts = points.map((v, i) => (v === null ? null : { x: x(i), y: y(v), v }));
  const valid = pts.filter((p): p is { x: number; y: number; v: number } => !!p);
  const latest = valid[valid.length - 1];
  return (
    <View>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
        <Line x1={0} x2={W} y1={y(10)} y2={y(10)} stroke={colors.line} strokeWidth={1} strokeDasharray="3 4" />
        <Polyline points={valid.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={colors.accent} strokeWidth={2} />
        {valid.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={3} fill={colors.accent} />)}
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Txt v="small">0–20</Txt>
        <Txt v="small" style={{ color: colors.ink }}>{latest.v.toFixed(1)} / 20</Txt>
      </View>
    </View>
  );
}

/** Mapa de calor del último año, estilo GitHub: una columna por semana, una fila por día. */
export function YearHeatmap({ sessions, less, more }: { sessions: Session[]; less: string; more: string }) {
  const per = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of sessions) { const k = dayKey(new Date(s.startedAt)); m.set(k, (m.get(k) ?? 0) + s.durationSec); }
    return m;
  }, [sessions]);
  const today = startOfDay(new Date());
  const start = addDays(startOfWeek(today), -7 * 52);
  const weeks = Array.from({ length: 53 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  const shade = (sec: number) => (sec <= 0 ? colors.line : sec < 20 * 60 ? colors.heat1 : sec < 45 * 60 ? colors.heat2 : sec < 90 * 60 ? colors.heat3 : colors.accent);
  const CELL = 11, GAP = 3;
  const scroller = useRef<ScrollViewInstance>(null);
  return (
    <View>
      {/* Empieza mostrando las semanas más recientes; se desliza hacia la izquierda para ver las anteriores. */}
      <ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false} onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}>
        <View style={{ flexDirection: 'row', gap: GAP }}>
          {weeks.map((days, w) => (
            <View key={w} style={{ gap: GAP }}>
              {days.map((d) => (
                <View key={dayKey(d)} style={{ width: CELL, height: CELL, borderRadius: 2, backgroundColor: d > today ? 'transparent' : shade(per.get(dayKey(d)) ?? 0) }} />
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: space(2), justifyContent: 'flex-end' }}>
        <Txt v="small">{less}</Txt>
        {[0, 600, 1800, 3600, 6000].map((v) => <View key={v} style={{ width: CELL, height: CELL, borderRadius: 2, backgroundColor: shade(v) }} />)}
        <Txt v="small">{more}</Txt>
      </View>
    </View>
  );
}

/** Lista de tiempos por categoría con una barra proporcional. */
export function TimeList({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <View>
      {rows.map(([label, sec]) => (
        <View key={label} style={{ paddingVertical: space(2), borderBottomWidth: 1, borderBottomColor: colors.line }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space(3) }}>
            <Txt style={{ flex: 1 }} numberOfLines={1}>{label}</Txt>
            <Txt>{formatDuration(sec)}</Txt>
          </View>
          <GrowBar horizontal style={{ height: 3, marginTop: 4, width: `${Math.round((sec / max) * 100)}%`, backgroundColor: colors.heat2, borderRadius: 2 }} />
        </View>
      ))}
    </View>
  );
}
