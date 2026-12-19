import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Screen, SettingsLink } from '../components/Screen';
import { Button, Card, Chip, ProgressBar, Section, Txt } from '../components/ui';
import { goalProgress } from '../goals';
import { useNav } from '../nav';
import { useStore } from '../store';
import { space } from '../theme';
import { formatDuration, formatWeekday, sameDay } from '../time';

// El aviso de No molestar se muestra una vez por apertura de la app.
let dndShownThisLaunch = false;

export function Practice() {
  const { t, settings, sessions, updateSettings, setActive, instr } = useStore();
  const { push } = useNav();
  const [instrument, setInstrument] = useState(settings.defaultInstrument);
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
    if (instrument !== settings.defaultInstrument) updateSettings({ defaultInstrument: instrument });
    dndShownThisLaunch = true;
    setActive({ instrument, startedAt: new Date().toISOString(), accumulatedMs: 0, runningSince: Date.now() });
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
          <Chip label={t.modes.counter} selected />
          <Chip label={`${t.modes.auto} · ${t.practice.autoSoon}`} disabled />
        </View>
      </Section>

      <Button big label={t.practice.start} onPress={start} style={{ marginTop: space(10) }} />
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
