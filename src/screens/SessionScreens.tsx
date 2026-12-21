import { RecordingList } from '../components/Recordings';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Screen } from '../components/Screen';
import { useToast } from '../components/motion';
import { Button, Confirm, ModeTag, Section, Txt } from '../components/ui';
import { useNav } from '../nav';
import { useStore } from '../store';
import { colors, space } from '../theme';
import { formatDate, formatDuration, formatTime, newId, sessionTitle } from '../time';
import { SessionForm } from './SessionForm';

/** Añadir una práctica olvidada, o editar una existente. */
export function ManualEntry({ editId }: { editId?: string }) {
  const { t, settings, sessions, addSession, updateSession } = useStore();
  const toast = useToast();
  const { back } = useNav();
  const existing = editId ? sessions.find((s) => s.id === editId) : undefined;

  if (existing) {
    return (
      <SessionForm
        mode={existing.mode}
        heading={t.form.editTitle}
        initial={existing}
        onCancel={back}
        onSave={(d) => { updateSession({ ...existing, ...d }); back(); toast(t.session.saved); }}
        extra={existing.mode !== 'manual' ? <Txt v="small" style={{ marginTop: space(4) }}>{t.form.lockedDate}</Txt> : null}
      />
    );
  }

  const now = new Date();
  now.setHours(now.getHours() - 1, 0, 0, 0);
  return (
    <SessionForm
      mode="manual"
      heading={t.form.manualTitle}
      initial={{ startedAt: now.toISOString(), durationSec: 0, instrument: settings.defaultInstrument }}
      onCancel={back}
      onSave={(d) => {
        addSession({ ...d, id: newId(), mode: 'manual', createdAt: new Date().toISOString() });
        back();
        toast(t.session.saved);
      }}
    />
  );
}

export function SessionDetail({ id }: { id: string }) {
  const { t, settings, sessions, deleteSession, updateSession, instr, tagName } = useStore();
  const toast = useToast();
  const { back, push } = useNav();
  const [confirm, setConfirm] = useState(false);
  const s = sessions.find((x) => x.id === id);

  if (!s) return <Screen onBack={back}><Txt v="muted">—</Txt></Screen>;
  const d = new Date(s.startedAt);

  return (
    <Screen onBack={back} title={sessionTitle(s, t.form.titlePlaceholder)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
        <ModeTag mode={s.mode} />
        <Txt v="muted">{formatDate(d, settings.language)} · {formatTime(d)}</Txt>
      </View>
      <View style={{ flexDirection: 'row', marginTop: space(6), gap: space(8) }}>
        <View>
          <Txt v="label">{t.form.duration}</Txt>
          <Txt v="h1">{formatDuration(s.durationSec)}</Txt>
        </View>
        {s.score !== undefined && (
          <View>
            <Txt v="label">{t.form.score}</Txt>
            <Txt v="h1" style={{ color: colors.accent }}>{s.score}<Txt v="muted"> / 20</Txt></Txt>
          </View>
        )}
      </View>
      <Section title={t.practice.instrument}><Txt>{instr(s.instrument)}</Txt></Section>
      {s.pieces?.length ? <Section title={t.form.pieces}>{s.pieces.map((p) => <Txt key={p}>· {p}</Txt>)}</Section> : null}
      {s.tags?.length ? <Section title={t.form.tags}><Txt>{s.tags.map(tagName).join(' · ')}</Txt></Section> : null}
      {s.notes ? <Section title={t.form.notes}><Txt>{s.notes}</Txt></Section> : null}
      {s.recordings?.length ? (
        <Section title={t.rec.title}>
          <RecordingList items={s.recordings} onChange={(next) => updateSession({ ...s, recordings: next })} />
        </Section>
      ) : null}

      <View style={{ marginTop: space(10), gap: space(3) }}>
        <Button kind="secondary" label={t.edit} onPress={() => push({ name: 'manual', editId: s.id })} />
        {confirm ? (
          <Confirm text={t.history.deleteConfirm} yes={t.delete} no={t.cancel} onYes={() => { deleteSession(s.id); back(); toast(t.history.deleted); }} onNo={() => setConfirm(false)} />
        ) : (
          <Button kind="ghost" label={t.delete} onPress={() => setConfirm(true)} />
        )}
      </View>
    </Screen>
  );
}
