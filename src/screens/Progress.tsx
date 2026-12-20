import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Screen, SettingsLink } from '../components/Screen';
import { ScoreTrend, TimeList, WeeklyBars, YearHeatmap } from '../components/Charts';
import { InkWave } from '../components/motion';
import { Card, Chip, ProgressBar, Section, Txt } from '../components/ui';
import { goalHits, goalProgress } from '../goals';
import { useStore } from '../store';
import { colors, space } from '../theme';
import { addDays, dayKey, formatDuration, startOfDay, startOfWeek } from '../time';

export function Progress() {
  const { t, settings, sessions, instr, tagName } = useStore();
  // Dos vistas para no tener una pantalla interminable.
  const [tab, setTab] = useState<'summary' | 'detail'>('summary');

  const stats = useMemo(() => {
    const today = startOfDay(new Date());
    const days = new Set(sessions.map((s) => dayKey(new Date(s.startedAt))));

    // Racha actual: cuenta desde hoy (o desde ayer si hoy aún no has tocado).
    let streak = 0;
    let d = days.has(dayKey(today)) ? today : addDays(today, -1);
    while (days.has(dayKey(d))) { streak++; d = addDays(d, -1); }

    // Mejor racha.
    const sorted = [...days].sort();
    let best = 0, run = 0, prev: Date | null = null;
    for (const k of sorted) {
      const [y, m, dd] = k.split('-').map(Number);
      const cur = new Date(y, m - 1, dd);
      run = prev && dayKey(addDays(prev, 1)) === k ? run + 1 : 1;
      best = Math.max(best, run);
      prev = cur;
    }

    const sum = (from: Date) => sessions.filter((s) => new Date(s.startedAt) >= from).reduce((a, s) => a + s.durationSec, 0);
    const scored = sessions.filter((s) => s.score !== undefined && new Date(s.startedAt) >= addDays(today, -30));
    const avg = scored.length ? scored.reduce((a, s) => a + (s.score ?? 0), 0) / scored.length : null;


    const byInstr = new Map<string, number>();
    const byPiece = new Map<string, number>();
    const byTag = new Map<string, number>();
    for (const s of sessions) {
      byInstr.set(s.instrument, (byInstr.get(s.instrument) ?? 0) + s.durationSec);
      // Con varias piezas, el tiempo se reparte a partes iguales entre ellas.
      for (const p of s.pieces ?? []) byPiece.set(p, (byPiece.get(p) ?? 0) + s.durationSec / s.pieces!.length);
      for (const g of s.tags ?? []) byTag.set(g, (byTag.get(g) ?? 0) + s.durationSec);
    }
    const byTime = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]);

    return {
      streak, best, avg,
      week: sum(startOfWeek(today)),
      month: sum(new Date(today.getFullYear(), today.getMonth(), 1)),
      all: sessions.reduce((a, s) => a + s.durationSec, 0),
      byInstr: byTime(byInstr),
      byPiece: byTime(byPiece).slice(0, 15),
      byTag: byTime(byTag),
    };
  }, [sessions]);


  return (
    <Screen title={t.tabs.progress} right={<SettingsLink />}>
      <View style={{ flexDirection: 'row', gap: space(2), marginTop: space(2) }}>
        <Chip label={t.progress.summary} selected={tab === 'summary'} onPress={() => setTab('summary')} />
        <Chip label={t.progress.detail} selected={tab === 'detail'} onPress={() => setTab('detail')} />
      </View>
      {tab === 'summary' ? (
        <View key="summary">
      {settings.goal && (() => {
        const g = goalProgress(sessions, settings.goal);
        return (
          <Card style={{ marginTop: space(3) }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space(2) }}>
              <Txt v="small">{settings.goal.period === 'day' ? t.practice.goalToday : t.practice.goalWeek}</Txt>
              <Txt v="small">{g.reached ? t.practice.goalDone : `${formatDuration(g.done)} / ${formatDuration(g.target)}`}</Txt>
            </View>
            <ProgressBar ratio={g.ratio} />
            {g.reached && <View style={{ alignItems: 'flex-end', marginTop: 2 }}><InkWave width={96} /></View>}
            <Txt v="small" style={{ marginTop: space(2) }}>{t.progress.goalHits(goalHits(sessions, settings.goal), settings.goal.period)}</Txt>
          </Card>
        );
      })()}
      <View style={{ flexDirection: 'row', gap: space(3), marginTop: space(3) }}>
        <Stat label={t.progress.streak} value={t.progress.days(stats.streak)} />
        <Stat label={t.progress.bestStreak} value={t.progress.days(stats.best)} />
      </View>
      <View style={{ flexDirection: 'row', gap: space(3), marginTop: space(3) }}>
        <Stat label={t.progress.thisWeek} value={formatDuration(stats.week)} />
        <Stat label={t.progress.thisMonth} value={formatDuration(stats.month)} />
      </View>
      <View style={{ flexDirection: 'row', gap: space(3), marginTop: space(3) }}>
        <Stat label={t.progress.allTime} value={formatDuration(stats.all)} />
        <Stat label={t.progress.avgScore} value={stats.avg === null ? t.progress.none : `${stats.avg.toFixed(1)} / 20`} />
      </View>

      <Section title={t.progress.heatmap}>
        <YearHeatmap sessions={sessions} less={t.progress.less} more={t.progress.more} />
      </Section>

        </View>
      ) : (
        <View key="detail">
      <Section title={t.progress.weekly}>
        <WeeklyBars sessions={sessions} />
      </Section>

      <Section title={t.progress.scoreTrend}>
        <ScoreTrend sessions={sessions} emptyText={t.progress.noScores} />
      </Section>

      {stats.byInstr.length > 1 && (
        <Section title={t.progress.byInstrument}>
          <TimeList rows={stats.byInstr.map(([k, v]) => [instr(k), v] as [string, number])} />
        </Section>
      )}
      {stats.byPiece.length > 0 && (
        <Section title={t.progress.byPiece}>
          <TimeList rows={stats.byPiece} />
          <Txt v="small" style={{ marginTop: space(2) }}>{t.progress.byPieceHint}</Txt>
        </Section>
      )}
      {stats.byTag.length > 0 && (
        <Section title={t.progress.byTag}>
          <TimeList rows={stats.byTag.map(([k, v]) => [tagName(k), v] as [string, number])} />
        </Section>
      )}
        </View>
      )}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card style={{ flex: 1 }}>
      <Txt v="small">{label}</Txt>
      <Txt v="h2" style={{ marginTop: 2 }}>{value}</Txt>
    </Card>
  );
}
