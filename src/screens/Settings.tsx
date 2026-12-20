import React, { useState } from 'react';
import { Linking, Pressable, Switch, View } from 'react-native';
import { exportBackup, pickBackup } from '../backup';
import { cancelReminders, remindersSupported, scheduleDailyReminder } from '../reminders';
import { formatDuration, pad } from '../time';
import { Screen } from '../components/Screen';
import Slider from '@react-native-community/slider';
import { Button, Chip, Field, Section, Stepper, Txt } from '../components/ui';
import { rmsDb, thresholdFromSensitivity } from '../detection/levels';
import { useDetector } from '../detection/useDetector';
import { useMicSamples } from '../detection/useMicSamples';
import { useVoiceFilter } from '../detection/useVoiceFilter';
import { midiSupported } from '../detection/useMidi';
import { AboutContent, appVersion } from './About';
import { LevelMeter } from './ActiveSession';
import { INSTRUMENT_KEYS } from '../i18n';
import { useNav } from '../nav';
import { useStore } from '../store';
import { colors, space } from '../theme';

/** Correo de contacto para errores y sugerencias. Mientras esté vacío, se muestra «próximamente». */
export const CONTACT_EMAIL = '';
/** Enlace de donaciones (p. ej. Buy Me a Coffee). Mientras esté vacío, se muestra «próximamente». */
export const DONATE_URL = '';

export type SettingsSection = 'general' | 'practice' | 'data' | 'help';
const GROUPS: SettingsSection[] = ['general', 'practice', 'data', 'help'];

/** Ajustes: un índice con cuatro apartados; cada uno se abre en su propia pantalla y se cierra con «Atrás». */
export function Settings({ section }: { section?: SettingsSection }) {
  const { t, settings, sessions, updateSettings, importSessions, instr } = useStore();
  const { back, push } = useNav();
  const [adding, setAdding] = useState(false);
  const [custom, setCustom] = useState('');
  const [dataMsg, setDataMsg] = useState('');
  const [reminderMsg, setReminderMsg] = useState('');

  const addInstrument = (k: string) => {
    const v = k.trim();
    if (!v || settings.instruments.includes(v)) return;
    updateSettings({ instruments: [...settings.instruments, v] });
    setCustom('');
    setAdding(false);
  };
  const removeInstrument = (k: string) => {
    const rest = settings.instruments.filter((x) => x !== k);
    if (rest.length === 0) return;
    updateSettings({ instruments: rest, defaultInstrument: settings.defaultInstrument === k ? rest[0] : settings.defaultInstrument });
  };

  const exportData = async () => {
    try {
      await exportBackup(settings, sessions);
      setDataMsg(t.settings.exported);
    } catch (e) {
      console.warn('Flow: export failed', e);
    }
  };

  const importData = async () => {
    try {
      const res = await pickBackup();
      if (!res) return;
      const added = importSessions(res.sessions);
      const newInstr = res.instruments.filter((i) => !settings.instruments.includes(i));
      if (newInstr.length) updateSettings({ instruments: [...settings.instruments, ...newInstr] });
      setDataMsg(t.settings.imported(added));
    } catch {
      setDataMsg(t.settings.importError);
    }
  };

  const setReminder = async (enabled: boolean, hour = settings.reminder.hour, minute = settings.reminder.minute) => {
    setReminderMsg('');
    if (!enabled) {
      updateSettings({ reminder: { enabled: false, hour, minute } });
      await cancelReminders().catch(() => {});
      return;
    }
    const ok = await scheduleDailyReminder(hour, minute, t.settings.reminderTitle, t.settings.reminderBody).catch(() => false);
    updateSettings({ reminder: { enabled: ok, hour, minute } });
    if (!ok) setReminderMsg(t.settings.reminderDenied);
  };

  const det = settings.detection;
  const setDet = (patch: Partial<typeof det>) => updateSettings({ detection: { ...det, ...patch } });
  const [testing, setTesting] = useState(false);
  const testVoice = useVoiceFilter(testing && det.ignoreSpeech);
  const test = useDetector({ active: testing, thresholdDb: thresholdFromSensitivity(det.sensitivity), midi: det.midi, onSound: () => {}, speechRef: testVoice.speechRef });
  const testMic = useMicSamples(testing, (samples, rate, at) => {
    testVoice.push(samples, rate);
    test.pushLevel(rmsDb(samples), at);
  });

  const goal = settings.goal;
  const setGoalPeriod = (period: 'day' | 'week' | null) =>
    updateSettings({ goal: period ? { period, minutes: goal?.period === period ? goal.minutes : period === 'day' ? 30 : 180 } : null });

  const available = INSTRUMENT_KEYS.filter((k) => !settings.instruments.includes(k));

  return (
    <Screen onBack={back} title={section ? t.settings.groups[section].title : t.settings.title}>
      {section === 'general' && (
        <>
      <Section title={t.settings.language}>
        <View style={{ flexDirection: 'row', gap: space(2) }}>
          <Chip label="Español" selected={settings.language === 'es'} onPress={() => updateSettings({ language: 'es' })} />
          <Chip label="English" selected={settings.language === 'en'} onPress={() => updateSettings({ language: 'en' })} />
        </View>
      </Section>

      <Section title={t.settings.appearance}>
        <View style={{ flexDirection: 'row', gap: space(2), flexWrap: 'wrap' }}>
          <Chip label={t.settings.themeSystem} selected={settings.theme === 'system'} onPress={() => updateSettings({ theme: 'system' })} />
          <Chip label={t.settings.themeLight} selected={settings.theme === 'light'} onPress={() => updateSettings({ theme: 'light' })} />
          <Chip label={t.settings.themeDark} selected={settings.theme === 'dark'} onPress={() => updateSettings({ theme: 'dark' })} />
        </View>
      </Section>

      <Section title={t.settings.instruments}>
        {settings.instruments.map((k) => {
          const isDefault = settings.defaultInstrument === k;
          return (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: space(2), borderBottomWidth: 1, borderBottomColor: colors.line, gap: space(3) }}>
              <Txt style={{ flex: 1 }}>{instr(k)}{isDefault ? <Txt v="small">  · {t.settings.default}</Txt> : null}</Txt>
              {!isDefault && (
                <Pressable onPress={() => updateSettings({ defaultInstrument: k })} hitSlop={8}>
                  <Txt v="small" style={{ textDecorationLine: 'underline' }}>{t.settings.makeDefault}</Txt>
                </Pressable>
              )}
              {settings.instruments.length > 1 && (
                <Pressable onPress={() => removeInstrument(k)} hitSlop={8}>
                  <Txt v="small" style={{ color: colors.danger }}>{t.settings.remove}</Txt>
                </Pressable>
              )}
            </View>
          );
        })}
        {adding ? (
          <View style={{ marginTop: space(3) }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
              {available.map((k) => <Chip key={k} label={instr(k)} onPress={() => addInstrument(k)} />)}
            </View>
            <View style={{ flexDirection: 'row', gap: space(2), marginTop: space(3) }}>
              <Field value={custom} onChangeText={setCustom} placeholder={t.onboarding.otherPlaceholder} style={{ flex: 1 }} maxLength={40} />
              <Button label={t.settings.add} onPress={() => addInstrument(custom)} disabled={!custom.trim()} />
            </View>
            <Button kind="ghost" label={t.cancel} onPress={() => setAdding(false)} />
          </View>
        ) : (
          <Button kind="secondary" label={`+ ${t.settings.addInstrument}`} onPress={() => setAdding(true)} style={{ marginTop: space(3), alignSelf: 'flex-start' }} />
        )}
      </Section>

        </>
      )}
      {section === 'practice' && (
        <>
      <Section title={t.settings.auto}>
        <Txt>{t.settings.sensitivity}: {det.sensitivity}</Txt>
        <Slider
          minimumValue={0}
          maximumValue={100}
          step={1}
          value={det.sensitivity}
          onSlidingComplete={(v: number) => setDet({ sensitivity: Math.round(v) })}
          minimumTrackTintColor={colors.accent}
          maximumTrackTintColor={colors.line}
          thumbTintColor={colors.accent}
          style={{ height: 40 }}
        />
        <Txt v="small">{t.settings.sensitivityHint}</Txt>
        <Button kind="secondary" label={testing ? t.settings.stopTest : t.settings.testMic} onPress={() => setTesting(!testing)} style={{ marginTop: space(3), alignSelf: 'flex-start' }} />
        {testing && (
          <View style={{ marginTop: space(3) }}>
            {testMic.error ? (
              <Txt style={{ color: colors.danger }}>{testMic.error === 'denied' ? t.session.micDenied : t.session.micUnavailable}</Txt>
            ) : (
              <>
                <LevelMeter db={test.levelDb} thresholdDb={thresholdFromSensitivity(det.sensitivity)} />
                <Txt v="small" style={{ marginTop: space(2), color: test.hearing ? colors.accent : colors.muted }}>{test.hearing ? t.session.playing : testVoice.speech && test.levelDb >= thresholdFromSensitivity(det.sensitivity) ? t.session.speech : t.session.listening}</Txt>
              </>
            )}
          </View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space(3), marginTop: space(5) }}>
          <Txt style={{ flex: 1 }}>{t.settings.ignoreSpeech}</Txt>
          <Switch
            value={det.ignoreSpeech}
            onValueChange={(ignoreSpeech) => setDet({ ignoreSpeech })}
            trackColor={{ true: colors.accent, false: colors.line }}
            thumbColor={colors.paper}
            {...({ activeThumbColor: colors.paper } as object)}
          />
        </View>
        <Txt v="small">{t.settings.ignoreSpeechHint}</Txt>
        {testing && testVoice.status === 'loading' && <Txt v="small" style={{ color: colors.muted }}>{t.settings.voiceLoading}</Txt>}
        {testVoice.status === 'error' && <Txt v="small" style={{ color: colors.danger }}>{t.settings.voiceError}</Txt>}
        <Txt style={{ marginTop: space(5) }}>{t.settings.grace}</Txt>
        <View style={{ marginTop: space(2) }}>
          <Stepper value={det.graceSec} min={2} max={30} onChange={(graceSec) => setDet({ graceSec })} format={(v) => `${v} s`} />
        </View>
        <Txt v="small" style={{ marginTop: space(1) }}>{t.settings.graceHint}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space(3), marginTop: space(5) }}>
          <Txt style={{ flex: 1 }}>{t.settings.midi}</Txt>
          <Switch
            value={det.midi && midiSupported}
            disabled={!midiSupported}
            onValueChange={(midi) => setDet({ midi })}
            trackColor={{ true: colors.accent, false: colors.line }}
            thumbColor={colors.paper}
            {...({ activeThumbColor: colors.paper } as object)}
          />
        </View>
        <Txt v="small">{t.settings.midiHint}</Txt>
      </Section>

      <Section title={t.settings.goal}>
        <View style={{ flexDirection: 'row', gap: space(2), flexWrap: 'wrap' }}>
          <Chip label={t.settings.goalNone} selected={!goal} onPress={() => setGoalPeriod(null)} />
          <Chip label={t.settings.goalDay} selected={goal?.period === 'day'} onPress={() => setGoalPeriod('day')} />
          <Chip label={t.settings.goalWeek} selected={goal?.period === 'week'} onPress={() => setGoalPeriod('week')} />
        </View>
        {goal && (
          <View style={{ marginTop: space(3) }}>
            <Stepper
              value={goal.minutes}
              min={goal.period === 'day' ? 5 : 15}
              max={goal.period === 'day' ? 600 : 3000}
              step={goal.period === 'day' ? 5 : 15}
              onChange={(minutes) => updateSettings({ goal: { ...goal, minutes } })}
              format={(m) => formatDuration(m * 60)}
            />
          </View>
        )}
      </Section>

      <Section title={t.settings.focus}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space(3) }}>
          <Txt style={{ flex: 1 }}>{t.settings.dndReminder}</Txt>
          <Switch
            value={settings.dndReminder}
            onValueChange={(v) => updateSettings({ dndReminder: v })}
            trackColor={{ true: colors.accent, false: colors.line }}
            thumbColor={colors.paper}
            // En la versión web el color del interruptor activo va en esta propiedad.
            {...({ activeThumbColor: colors.paper } as object)}
          />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space(3), marginTop: space(4) }}>
          <Txt style={{ flex: 1 }}>{t.settings.reminderLabel}</Txt>
          <Switch
            value={settings.reminder.enabled}
            disabled={!remindersSupported}
            onValueChange={(v) => setReminder(v)}
            trackColor={{ true: colors.accent, false: colors.line }}
            thumbColor={colors.paper}
            {...({ activeThumbColor: colors.paper } as object)}
          />
        </View>
        {!remindersSupported && <Txt v="small">{t.settings.reminderWeb}</Txt>}
        {settings.reminder.enabled && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2), marginTop: space(3) }}>
            <Stepper value={settings.reminder.hour} min={0} max={23} format={pad} onChange={(h) => setReminder(true, h, settings.reminder.minute)} />
            <Txt v="h2">:</Txt>
            <Stepper value={settings.reminder.minute} min={0} max={55} step={5} format={pad} onChange={(m) => setReminder(true, settings.reminder.hour, m)} />
          </View>
        )}
        {!!reminderMsg && <Txt v="small" style={{ marginTop: space(2), color: colors.danger }}>{reminderMsg}</Txt>}
      </Section>

        </>
      )}
      {section === 'data' && (
        <>
      <Section title={t.settings.data}>
        <Txt v="muted">{t.settings.privacy}</Txt>
        <Button kind="secondary" label={t.settings.export} onPress={exportData} style={{ marginTop: space(3) }} />
        <Button kind="secondary" label={t.settings.import} onPress={importData} style={{ marginTop: space(3) }} />
        <Txt v="small" style={{ marginTop: space(2) }}>{t.settings.importHint}</Txt>
        {!!dataMsg && <Txt style={{ marginTop: space(2), color: colors.accent }}>{dataMsg}</Txt>}
        <Txt style={{ marginTop: space(4) }}>{t.settings.backup}</Txt>
        <Txt v="small">{t.settings.backupSoon}</Txt>
        <Pressable onPress={() => push({ name: 'privacy' })} hitSlop={8} accessibilityRole="button" style={{ marginTop: space(4), minHeight: 44, justifyContent: 'center' }}>
          <Txt style={{ textDecorationLine: 'underline' }}>{t.settings.privacyPolicy}</Txt>
        </Pressable>
      </Section>

        </>
      )}
      {section === 'help' && (
        <>
      <AboutContent />

      <Section title={t.settings.help}>
        <Txt v="muted">{t.settings.helpBody}</Txt>
        {CONTACT_EMAIL ? (
          <Pressable
            onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}?subject=Flow`).catch(() => {})}
            hitSlop={8}
            accessibilityRole="link"
            style={{ marginTop: space(1), minHeight: 44, justifyContent: 'center' }}
          >
            <Txt style={{ textDecorationLine: 'underline', color: colors.accent }} selectable>{CONTACT_EMAIL}</Txt>
          </Pressable>
        ) : (
          <Txt v="small" style={{ marginTop: space(2) }}>{t.settings.contactSoon}</Txt>
        )}
      </Section>

      <Section title={t.settings.donate}>
        <Txt v="muted">{t.settings.donateBody}</Txt>
        {DONATE_URL ? (
          <Button kind="secondary" label={t.settings.donateButton} onPress={() => Linking.openURL(DONATE_URL).catch(() => {})} style={{ marginTop: space(3), alignSelf: 'flex-start' }} />
        ) : (
          <Txt v="small" style={{ marginTop: space(2) }}>{t.settings.donateSoon}</Txt>
        )}
      </Section>

      <Txt v="small" style={{ marginTop: space(8) }}>{t.about.version} {appVersion}</Txt>
        </>
      )}
      {!section && (
        <View style={{ marginTop: space(4) }}>
          {GROUPS.map((g) => (
            <Pressable
              key={g}
              onPress={() => push({ name: 'settings', section: g })}
              accessibilityRole="button"
              style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', paddingVertical: space(4), borderBottomWidth: 1, borderBottomColor: colors.line, gap: space(3) }, pressed && { opacity: 0.6 }]}
            >
              <View style={{ flex: 1 }}>
                <Txt v="h2">{t.settings.groups[g].title}</Txt>
                <Txt v="small">{t.settings.groups[g].desc}</Txt>
              </View>
              <Txt v="h2" style={{ color: colors.muted }}>›</Txt>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}
