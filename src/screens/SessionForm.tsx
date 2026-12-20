import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Screen } from '../components/Screen';
import { Button, ChipPicker, Field, ModeTag, ScoreField, Section, Stepper, Txt } from '../components/ui';
import { TAG_KEYS } from '../i18n';
import { useStore } from '../store';
import { colors, space } from '../theme';
import { addDays, formatDate, formatDuration, pad, startOfDay } from '../time';
import { Mode, Session } from '../types';

type Draft = Pick<Session, 'title' | 'notes' | 'score' | 'startedAt' | 'durationSec' | 'instrument' | 'pieces' | 'tags'>;

/**
 * Formulario único para guardar, añadir a mano o editar una sesión.
 * Solo en las sesiones manuales se pueden elegir fecha, hora y duración.
 */
export function SessionForm({ mode, heading, initial, onSave, onCancel, extra }: {
  mode: Mode; heading: string; initial: Draft; onSave: (d: Draft) => void; onCancel: () => void; extra?: React.ReactNode;
}) {
  const { t, settings, sessions, instr, tagName } = useStore();
  const editableTime = mode === 'manual';
  const start = new Date(initial.startedAt);

  const [title, setTitle] = useState(initial.title ?? '');
  const [notes, setNotes] = useState(initial.notes ?? '');
  const [score, setScore] = useState<number | undefined>(initial.score);
  const [instrument, setInstrument] = useState(initial.instrument);
  const [pieces, setPieces] = useState<string[]>(initial.pieces ?? []);
  const [tags, setTags] = useState<string[]>(initial.tags ?? []);
  // Título y etiquetas quedan plegados salvo que la sesión ya los tenga.
  const [more, setMore] = useState(!!initial.title || !!initial.tags?.length);
  // Piezas ya usadas, de la más reciente a la más antigua (las sesiones están ordenadas por fecha).
  const knownPieces = [...new Set(sessions.flatMap((x) => x.pieces ?? []))].slice(0, 12);
  const knownTags = [...TAG_KEYS, ...new Set(sessions.flatMap((x) => x.tags ?? []).filter((k) => !(TAG_KEYS as readonly string[]).includes(k)))];
  const [day, setDay] = useState(startOfDay(start));
  const [hour, setHour] = useState(start.getHours());
  const [minute, setMinute] = useState(start.getMinutes() - (start.getMinutes() % 5));
  const [durH, setDurH] = useState(Math.floor(initial.durationSec / 3600));
  const [durM, setDurM] = useState(Math.round((initial.durationSec % 3600) / 60));

  const startDate = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
  const durationSec = editableTime ? durH * 3600 + durM * 60 : initial.durationSec;
  const inFuture = editableTime && startDate.getTime() > Date.now();
  const invalid = durationSec <= 0 || inFuture;

  const save = () => {
    if (invalid) return;
    onSave({
      title: title.trim() || undefined,
      notes: notes.trim() || undefined,
      score,
      instrument,
      pieces: pieces.length ? pieces : undefined,
      tags: tags.length ? tags : undefined,
      startedAt: editableTime ? startDate.toISOString() : initial.startedAt,
      durationSec,
    });
  };

  const today = startOfDay(new Date());
  const instruments = settings.instruments.includes(instrument) ? settings.instruments : [instrument, ...settings.instruments];

  return (
    <Screen onBack={onCancel} title={heading}>
      <ModeTag mode={mode} />

      {editableTime ? (
        <>
          <Section title={t.form.date}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space(2) }}>
              <RoundBtn label="‹" onPress={() => setDay(addDays(day, -1))} />
              <Txt v="h2" style={{ flex: 1, textAlign: 'center' }}>{formatDate(day, settings.language)}</Txt>
              <RoundBtn label="›" onPress={() => setDay(addDays(day, 1))} disabled={day.getTime() >= today.getTime()} />
            </View>
            {day.getTime() > today.getTime() && <Txt style={{ color: colors.danger }}>{t.form.noFuture}</Txt>}
          </Section>
          <Section title={t.form.time}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
              <Stepper value={hour} min={0} max={23} onChange={setHour} format={pad} />
              <Txt v="h2">:</Txt>
              <Stepper value={minute} min={0} max={55} step={5} onChange={setMinute} format={pad} />
            </View>
            {inFuture && day.getTime() <= today.getTime() && <Txt style={{ color: colors.danger }}>{t.form.noFuture}</Txt>}
          </Section>
          <Section title={t.form.duration}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(3), flexWrap: 'wrap' }}>
              <Stepper value={durH} min={0} max={12} onChange={setDurH} format={(v) => `${v} ${t.form.hours}`} />
              <Stepper value={durM} min={0} max={55} step={5} onChange={setDurM} format={(v) => `${v} ${t.form.minutes}`} />
            </View>
            <View style={{ flexDirection: 'row', gap: space(2), marginTop: space(3), flexWrap: 'wrap' }}>
              {[15, 30, 45, 60, 90, 120].map((m) => (
                <Pressable key={m} onPress={() => { setDurH(Math.floor(m / 60)); setDurM(m % 60); }} hitSlop={4}
                  style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 16, paddingHorizontal: 12, minHeight: 36, justifyContent: 'center' }}>
                  <Txt v="small" style={{ color: colors.ink }}>{formatDuration(m * 60)}</Txt>
                </Pressable>
              ))}
            </View>
            {durationSec <= 0 && <Txt v="small" style={{ marginTop: space(2) }}>{t.form.needDuration}</Txt>}
          </Section>
        </>
      ) : (
        <View style={{ marginTop: space(4) }}>
          <Txt v="h1">{formatDuration(initial.durationSec)}</Txt>
          <Txt v="muted">{formatDate(start, settings.language)} · {pad(start.getHours())}:{pad(start.getMinutes())}</Txt>
        </View>
      )}

      {instruments.length > 1 && (
        <Section title={t.practice.instrument}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
            {instruments.map((k) => (
              <Pressable key={k} onPress={() => setInstrument(k)}
                style={{ borderWidth: 1, borderColor: instrument === k ? colors.ink : colors.line, backgroundColor: instrument === k ? colors.ink : 'transparent', borderRadius: 18, paddingHorizontal: 14, minHeight: 36, justifyContent: 'center' }}>
                <Txt style={{ color: instrument === k ? colors.paper : colors.ink, fontSize: 14 }}>{instr(k)}</Txt>
              </Pressable>
            ))}
          </View>
        </Section>
      )}

      <Section title={`${t.form.pieces} (${t.form.optional})`}>
        <ChipPicker options={knownPieces} selected={pieces} onChange={setPieces} label={(k) => k} placeholder={t.form.piecePlaceholder} addLabel={t.form.add} />
      </Section>
      <Section title={`${t.form.notes} (${t.form.optional})`}>
        <Field value={notes} onChangeText={setNotes} placeholder={t.form.notesPlaceholder} multiline />
      </Section>
      <Section title={`${t.form.score} (${t.form.optional})`}>
        <ScoreField value={score} onChange={setScore} />
      </Section>

      <Pressable onPress={() => setMore(!more)} hitSlop={8} accessibilityRole="button" style={{ marginTop: space(6), minHeight: 44, justifyContent: 'center' }}>
        <Txt style={{ textDecorationLine: 'underline' }}>{more ? t.form.lessDetails : t.form.moreDetails}</Txt>
      </Pressable>
      {more && (
        <>
      <Section title={`${t.form.title} (${t.form.optional})`}>
        <Field value={title} onChangeText={setTitle} placeholder={t.form.titlePlaceholder} maxLength={80} />
      </Section>
      <Section title={`${t.form.tags} (${t.form.optional})`}>
        <ChipPicker options={knownTags} selected={tags} onChange={setTags} label={tagName} placeholder={t.form.tagPlaceholder} addLabel={t.form.add} />
      </Section>
        </>
      )}

      <Button big label={t.save} onPress={save} disabled={invalid} style={{ marginTop: space(8) }} />
      {extra}
    </Screen>
  );
}

function RoundBtn({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={6} accessibilityRole="button"
      style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.3 : 1 }}>
      <Txt v="h2">{label}</Txt>
    </Pressable>
  );
}
