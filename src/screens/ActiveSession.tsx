import { useKeepAwake } from 'expo-keep-awake';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Screen } from '../components/Screen';
import { Button, Confirm, Txt } from '../components/ui';
import { elapsedMs, useStore } from '../store';
import { colors, fonts, space } from '../theme';
import { formatClock, newId } from '../time';
import { SessionForm } from './SessionForm';

/**
 * Sesión en modo Contador. Ocupa toda la pantalla (sin pestañas) para no tocar nada por accidente.
 * El tiempo se calcula a partir de marcas de hora, así que sigue contando aunque la pantalla se apague.
 */
export function ActiveSession() {
  useKeepAwake();
  const { t, active, setActive, addSession, instr } = useStore();
  const [now, setNow] = useState(Date.now());
  const [stage, setStage] = useState<'run' | 'save' | 'discard'>('run');
  const [frozenSec, setFrozenSec] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  if (!active) return null;
  const running = active.runningSince !== null;
  const sec = Math.floor(elapsedMs(active, now) / 1000);

  const pause = () => setActive({ ...active, accumulatedMs: elapsedMs(active), runningSince: null });
  const resume = () => setActive({ ...active, runningSince: Date.now() });
  const finish = () => {
    const paused = { ...active, accumulatedMs: elapsedMs(active), runningSince: null };
    setActive(paused);
    setFrozenSec(Math.max(1, Math.round(paused.accumulatedMs / 1000)));
    setStage('save');
  };

  if (stage === 'save') {
    return (
      <SessionForm
        mode="counter"
        heading={t.session.saveTitle}
        initial={{ startedAt: active.startedAt, durationSec: frozenSec, instrument: active.instrument }}
        onCancel={() => setStage('run')}
        onSave={(d) => {
          addSession({ ...d, id: newId(), mode: 'counter', createdAt: new Date().toISOString() });
          setActive(null);
        }}
      />
    );
  }

  return (
    <Screen scroll={false} edges={['top', 'bottom']}>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Txt v="label">{running ? t.session.running : t.session.paused} · {instr(active.instrument)}</Txt>
        <Txt
          style={{ fontFamily: fonts.semibold, fontSize: 76, lineHeight: 92, marginTop: space(3), color: running ? colors.ink : colors.muted, fontVariant: ['tabular-nums'] }}
          accessibilityLiveRegion="polite"
        >
          {formatClock(sec)}
        </Txt>
        <Txt v="small" style={{ marginTop: space(6) }}>{t.session.tools}</Txt>
      </View>
      {stage === 'discard' ? (
        <Confirm text={t.session.discardConfirm} yes={t.session.discard} no={t.cancel} onYes={() => setActive(null)} onNo={() => setStage('run')} />
      ) : (
        <View style={{ gap: space(3), paddingBottom: space(4) }}>
          <View style={{ flexDirection: 'row', gap: space(3) }}>
            <Button big kind="secondary" label={running ? t.session.pause : t.session.resume} onPress={running ? pause : resume} style={{ flex: 1 }} />
            <Button big label={t.session.finish} onPress={finish} style={{ flex: 1 }} />
          </View>
          <Button kind="ghost" label={t.session.discard} onPress={() => setStage('discard')} />
        </View>
      )}
    </Screen>
  );
}
