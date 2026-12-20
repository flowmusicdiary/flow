import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Screen, SettingsLink } from '../components/Screen';
import { Button, Card, Chip, ProgressBar, Section, Txt } from '../components/ui';
import { goalProgress } from '../goals';
import { useNav } from '../nav';
import { useStore } from '../store';
import { LiveMode } from '../types';
import { space } from '../theme';
import { formatDuration, formatWeekday, sameDay } from '../time';

// El aviso de No molestar se muestra una vez por apertura de la app.
let dndShownThisLaunch = false;

export function Practice() {
  const { t, settings, sessions, updateSettings, setActive, instr } = useStore();
  const { push } = useNav();
  const [instrument, setInstrument] = useState(settings.defaultInstrument);
  const [mode, setMode] = useState<LiveMode>(settings.defaultMode);
  const [showDnd, setShowDnd] = useState(settings.dndReminder && !dndShownThisLaunch);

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
        <Card style={{ marginTop: space(5) }}>
          <Txt v="label">{t.practice.dndTitle}</Txt>
          <Txt style={{ marginTop: space(1) }}>{t.practice.dndBody}</Txt>
          <View style={{ flexDirection: 'row', gap: space(3), marginTop: space(3), flexWrap: 'wrap' }}>
            <Button kind="secondary" label={t.practice.dndOk} onPress={() => closeDnd(false)} />
            <Button kind="ghost" label={t.practice.dndNever} onPress={() => closeDnd(true)} />
          </View>
        </Card>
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
          <Chip label={t.modes.auto} selected={mode === 'auto'} onPress={() => setMode('auto')} />
        </View>
        <Txt v="small" style={{ marginTop: space(2) }}>{mode === 'auto' ? t.practice.autoHint : t.practice.counterHint}</Txt>
        {mode === 'auto' && !settings.micNoticeSeen && (
          <Card style={{ marginTop: space(3) }}>
            <Txt v="label">{t.practice.micTitle}</Txt>
            <Txt style={{ marginTop: space(1) }}>{t.practice.micBody}</Txt>
            <Txt v="muted" style={{ marginTop: space(2), fontStyle: 'italic' }}>{t.practice.micQuote}</Txt>
            <Button kind="secondary" label={t.practice.micOk} onPress={() => updateSettings({ micNoticeSeen: true })} style={{ marginTop: space(3), alignSelf: 'flex-start' }} />
          </Card>
        )}
      </Section>

      <Button big label={t.practice.start} onPress={start} disabled={mode === 'auto' && !settings.micNoticeSeen} style={{ marginTop: space(10) }} />
      <Button kind="ghost" label={t.practice.addManual} onPress={() => push({ name: 'manual' })} style={{ marginTop: space(3) }} />
    </Screen>
  );
}

function GoalLine() {
  const { t, settings, sessions } = useStore();
  const goal = settings.goal!;
  const g = goalProgress(sessions, goal);
  return (
    <View style={{ marginTop: space(4) }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space(2) }}>
        <Txt v="small">{goal.period === 'day' ? t.practice.goalToday : t.practice.goalWeek}</Txt>
        <Txt v="small">{g.reached ? t.practice.goalDone : `${formatDuration(g.done)} / ${formatDuration(g.target)}`}</Txt>
      </View>
      <ProgressBar ratio={g.ratio} />
    </View>
  );
}
