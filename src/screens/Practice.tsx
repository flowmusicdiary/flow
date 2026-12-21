import { systemSupported } from '../system';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Screen, SettingsLink } from '../components/Screen';
import { Button, Chip, ProgressBar, Section, Sheet, Txt } from '../components/ui';
import { goalProgress } from '../goals';
import { InkWave, useToast } from '../components/motion';
import { useNav } from '../nav';
import { useStore } from '../store';
import { LiveMode } from '../types';
import { colors, space } from '../theme';
import { dayKey, formatDuration, formatWeekday, sameDay, startOfDay, startOfWeek } from '../time';

// El aviso de No molestar se muestra una vez por apertura de la app.
let dndShownThisLaunch = false;

export function Practice() {
  const { t, settings, sessions, updateSettings, setActive, instr } = useStore();
  const { push } = useNav();
  const [instrument, setInstrument] = useState(settings.defaultInstrument);
  const [mode, setMode] = useState<LiveMode>(settings.micNoticeSeen ? settings.defaultMode : 'counter');
  const [micNotice, setMicNotice] = useState(false);
  // Si Flow ya activa No molestar solo, no hace falta el aviso.
  const [showDnd, setShowDnd] = useState(settings.dndReminder && !dndShownThisLaunch && !(settings.autoDnd && systemSupported));

  const today = new Date();
  const todaySec = useMemo(
    () => sessions.filter((s) => sameDay(new Date(s.startedAt), today)).reduce((a, s) => a + s.durationSec, 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sessions],
  );

  const closeDnd = (never: boolean) => {
    dndShownThisLaunch = true;
    setShowDnd(false);
    if (never) updateSettings({ dndReminder: false });
  };

  const start = () => {
    if (instrument !== settings.defaultInstrument || mode !== settings.defaultMode) updateSettings({ defaultInstrument: instrument, defaultMode: mode });
    dndShownThisLaunch = true;
    setActive({
      instrument, mode, paused: false, startedAt: new Date().toISOString(), accumulatedMs: 0, autoMs: 0,
      // En Contador el tiempo corre desde ya; en Automático espera a oírte tocar.
      runningSince: mode === 'counter' ? Date.now() : null, lastSoundAt: null,
    });
  };

  return (
    <Screen right={<SettingsLink />}>
      <Txt v="muted">{formatWeekday(today, settings.language)}</Txt>
      <Txt v="h1" style={{ marginTop: space(1) }}>
        {todaySec > 0 ? `${t.practice.today}: ${formatDuration(todaySec)}` : t.practice.todayNone}
      </Txt>

      {settings.goal && <GoalLine />}

      {showDnd && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2), marginTop: space(5), paddingVertical: space(2), paddingLeft: space(3), borderLeftWidth: 2, borderLeftColor: colors.accent }}>
          <View style={{ flex: 1 }}>
            <Txt v="small" style={{ color: colors.ink }}>{t.practice.dndShort}</Txt>
            <Pressable onPress={() => closeDnd(true)} hitSlop={6}>
              <Txt v="small" style={{ textDecorationLine: 'underline' }}>{t.practice.dndNever}</Txt>
            </Pressable>
          </View>
          <Pressable onPress={() => closeDnd(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel={t.practice.dndOk} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
            <Txt v="h2" style={{ color: colors.muted }}>×</Txt>
          </Pressable>
        </View>
      )}

      <Section title={t.practice.instrument}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
          {settings.instruments.map((k) => (
            <Chip key={k} label={instr(k)} selected={instrument === k} onPress={() => setInstrument(k)} />
          ))}
        </View>
      </Section>

      <Section title={t.practice.mode}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
          <Chip label={t.modes.counter} selected={mode === 'counter'} onPress={() => setMode('counter')} />
          <Chip label={t.modes.auto} selected={mode === 'auto'} onPress={() => (settings.micNoticeSeen ? setMode('auto') : setMicNotice(true))} />
        </View>
        <Txt v="small" style={{ marginTop: space(2) }}>{mode === 'auto' ? t.practice.autoHint : t.practice.counterHint}</Txt>

      </Section>

      <Button big label={t.practice.start} onPress={start} style={{ marginTop: space(10) }} />
      <Button kind="ghost" label={t.practice.addManual} onPress={() => push({ name: 'manual' })} style={{ marginTop: space(3) }} />
      <Sheet visible={micNotice} onClose={() => setMicNotice(false)}>
        <Txt v="h2">{t.practice.micTitle}</Txt>
        <Txt style={{ marginTop: space(2) }}>{t.practice.micBody}</Txt>
        <Txt v="muted" style={{ marginTop: space(3), fontStyle: 'italic' }}>{t.practice.micQuote}</Txt>
        <View style={{ flexDirection: 'row', gap: space(3), marginTop: space(5) }}>
          <Button kind="secondary" label={t.cancel} onPress={() => setMicNotice(false)} style={{ flex: 1 }} />
          <Button label={t.practice.micOk} onPress={() => { updateSettings({ micNoticeSeen: true }); setMode('auto'); setMicNotice(false); }} style={{ flex: 1 }} />
        </View>
      </Sheet>
    </Screen>
  );
}

// Recuerda si en esta apertura de la app ya vimos el objetivo sin cumplir, para celebrarlo solo al cumplirlo.
let goalSeen: { key: string; reached: boolean } | null = null;

function GoalLine() {
  const { t, settings, sessions } = useStore();
  const toast = useToast();
  const goal = settings.goal!;
  const g = goalProgress(sessions, goal);
  const key = `${goal.period}-${goal.minutes}-${dayKey(goal.period === 'day' ? startOfDay(new Date()) : startOfWeek(new Date()))}`;
  const [celebrate, setCelebrate] = useState(0);
  useEffect(() => {
    if (g.reached && goalSeen && goalSeen.key === key && !goalSeen.reached) {
      toast(t.practice.goalReached);
      setCelebrate((n) => n + 1);
    }
    goalSeen = { key, reached: g.reached };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.reached, key]);
  return (
    <View style={{ marginTop: space(4) }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space(2) }}>
        <Txt v="small">{goal.period === 'day' ? t.practice.goalToday : t.practice.goalWeek}</Txt>
        <Txt v="small">{g.reached ? t.practice.goalDone : `${formatDuration(g.done)} / ${formatDuration(g.target)}`}</Txt>
      </View>
      <ProgressBar ratio={g.ratio} />
      {g.reached && <View style={{ alignItems: 'flex-end', marginTop: 2 }}><InkWave key={celebrate} width={celebrate ? 140 : 96} /></View>}
    </View>
  );
}
