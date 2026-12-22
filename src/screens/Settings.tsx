import React, { useState } from 'react';
import { Appearance, Linking, Platform, Pressable, Switch, View } from 'react-native';
import { exportBackup, pickBackup } from '../backup';
import { autoBackupSupported, chooseBackupFolder } from '../autoBackup';
import { deleteRecording, recordingsSize } from '../recording/files';
import { useToast } from '../components/motion';
import { TaskProgress } from '../components/Progress';
import { cancelReminders, remindersSupported, scheduleDailyReminder } from '../reminders';
import { formatDate, formatDuration, formatTime, pad } from '../time';
import { Screen } from '../components/Screen';
import Slider from '@react-native-community/slider';
import { Button, Chip, Confirm, Field, Section, Stepper, Txt } from '../components/ui';
import { rmsDb, thresholdFromSensitivity } from '../detection/levels';
import { useDetector } from '../detection/useDetector';
import { useMicSamples } from '../detection/useMicSamples';
import { useVoiceFilter } from '../detection/useVoiceFilter';
import { getAppIcon, openDndSettings, setAppIcon, systemSupported, useDndAccess } from '../system';
import { bluetoothMidiSupported, midiSupported, scanBluetoothMidi } from '../detection/useMidi';
import { AboutContent, appVersion } from './About';
import { LevelMeter } from './ActiveSession';
import { INSTRUMENT_KEYS, LANGUAGES } from '../i18n';
import { useNav } from '../nav';
import { useStore } from '../store';
import { colors, space } from '../theme';

/** Correo de contacto para errores y sugerencias. Mientras esté vacío, se muestra «próximamente». */
export const CONTACT_EMAIL = 'flow@demiguel.music';
/** Enlace de donaciones (p. ej. Buy Me a Coffee). Mientras esté vacío, se muestra «próximamente». */
export const DONATE_URL = 'https://buymeacoffee.com/flow.app';
/**
 * Las versiones para Google Play y App Store no pueden enlazar a donaciones externas (normas de las
 * tiendas), así que ahí se oculta la sección. Se activa compilando con EXPO_PUBLIC_STORE_BUILD=1.
 */
export const STORE_BUILD = process.env.EXPO_PUBLIC_STORE_BUILD === '1';

export type SettingsSection = 'general' | 'practice' | 'data' | 'help';
const GROUPS: SettingsSection[] = ['general', 'practice', 'data', 'help'];

/** Ajustes: un índice con cuatro apartados; cada uno se abre en su propia pantalla y se cierra con «Atrás». */
export function Settings({ section }: { section?: SettingsSection }) {
  const { t, settings, sessions, updateSettings, updateSession, importSessions, instr } = useStore();
  const { back, push } = useNav();
  const [adding, setAdding] = useState(false);
  const [custom, setCustom] = useState('');
  const [dataMsg, setDataMsg] = useState('');
  const [withAudio, setWithAudio] = useState(false);
  const [task, setTask] = useState<{ label: string; ratio: number | null } | null>(null);
  const toast = useToast();
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [, refresh] = useState(0);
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
    setDataMsg('');
    setTask({ label: t.settings.exporting, ratio: withAudio ? 0 : null });
    try {
      await exportBackup(settings, sessions, withAudio, (r) => setTask({ label: t.settings.exporting, ratio: r }));
      toast(t.settings.exported);
    } catch (e) {
      console.warn('Flow: export failed', e);
    } finally {
      setTask(null);
    }
  };

  const importData = async () => {
    setDataMsg('');
    try {
      const res = await pickBackup((r) => setTask({ label: t.settings.importing, ratio: r }));
      if (!res) return;
      const added = importSessions(res.sessions);
      const newInstr = res.instruments.filter((i) => !settings.instruments.includes(i));
      if (newInstr.length) updateSettings({ instruments: [...settings.instruments, ...newInstr] });
      toast(t.settings.imported(added));
    } catch {
      setDataMsg(t.settings.importError);
    } finally {
      setTask(null);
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
  const dndAccess = useDndAccess();
  const setDet = (patch: Partial<typeof det>) => updateSettings({ detection: { ...det, ...patch } });
  const [testing, setTesting] = useState(false);
  const testAudio = testing && det.source === 'audio';
  const testVoice = useVoiceFilter(testAudio && det.ignoreSpeech);
  const test = useDetector({
    active: testing, thresholdDb: thresholdFromSensitivity(det.sensitivity), midi: det.source === 'midi',
    bluetoothIds: det.bluetooth.map((d) => d.id), onSound: () => {}, speechRef: testVoice.speechRef,
  });
  const [scanning, setScanning] = useState(false);
  const [found, setFound] = useState<{ id: string; name: string }[] | null>(null);
  const [btDenied, setBtDenied] = useState(false);
  const scanBt = async () => {
    setScanning(true); setFound(null); setBtDenied(false);
    const r = await scanBluetoothMidi().catch(() => [] as { id: string; name: string }[]);
    setScanning(false);
    if (r === 'denied') setBtDenied(true); else if (Platform.OS !== 'ios') setFound(r);
  };
  const testMic = useMicSamples(testAudio, (samples, rate, at) => {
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
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
          {LANGUAGES.map((l) => (
            <Chip key={l.code} label={l.label} selected={settings.language === l.code} onPress={() => updateSettings({ language: l.code })} />
          ))}
        </View>
      </Section>

      <Section title={t.settings.appearance}>
        <View style={{ flexDirection: 'row', gap: space(2), flexWrap: 'wrap' }}>
          <Chip label={t.settings.themeSystem} selected={settings.theme === 'system'} onPress={() => updateSettings({ theme: 'system' })} />
          <Chip label={t.settings.themeLight} selected={settings.theme === 'light'} onPress={() => updateSettings({ theme: 'light' })} />
          <Chip label={t.settings.themeDark} selected={settings.theme === 'dark'} onPress={() => updateSettings({ theme: 'dark' })} />
        </View>
        {systemSupported && <AppIconChoice />}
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
        <Txt>{t.settings.source}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2), marginTop: space(2) }}>
          <Chip label={t.settings.sourceAudio} selected={det.source === 'audio'} onPress={() => { setTesting(false); setDet({ source: 'audio' }); }} />
          <Chip label={t.settings.sourceMidi} selected={det.source === 'midi'} onPress={() => { setTesting(false); setDet({ source: 'midi' }); }} />
        </View>
        <Txt v="small" style={{ marginTop: space(2) }}>{det.source === 'audio' ? t.settings.sourceAudioHint : t.settings.sourceMidiHint}</Txt>

        {det.source === 'audio' ? (
          <>
            <Txt style={{ marginTop: space(5) }}>{t.settings.sensitivity}: {det.sensitivity}</Txt>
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
          </>
        ) : !midiSupported ? (
          <Txt style={{ marginTop: space(4), color: colors.danger }}>{t.settings.midiUnsupported}</Txt>
        ) : (
          <>
            <Button kind="secondary" label={testing ? t.settings.stopTest : t.settings.testMidi} onPress={() => setTesting(!testing)} style={{ marginTop: space(4), alignSelf: 'flex-start' }} />
            {testing && (
              <Txt v="small" style={{ marginTop: space(2), color: test.hearing ? colors.accent : test.midiConnected ? colors.muted : colors.danger }}>
                {!test.midiConnected ? t.settings.midiNoneHere
                  : test.hearing ? `${t.session.playing} · ${test.midiDevices.map((d) => d.name).join(', ')}`
                  : `${t.settings.midiWaiting} · ${test.midiDevices.map((d) => d.name).join(', ')}`}
              </Txt>
            )}
            {bluetoothMidiSupported && (
              <View style={{ marginTop: space(5) }}>
                <Txt>{t.settings.bluetooth}</Txt>
                {Platform.OS !== 'ios' && det.bluetooth.map((d) => (
                  <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space(2) }}>
                    <Txt style={{ flex: 1 }}>{d.name}</Txt>
                    <Button kind="ghost" label={t.settings.forget} onPress={() => setDet({ bluetooth: det.bluetooth.filter((x) => x.id !== d.id) })} />
                  </View>
                ))}
                <Button kind="secondary" label={scanning ? t.settings.searching : t.settings.searchBluetooth} disabled={scanning} onPress={scanBt} style={{ marginTop: space(2), alignSelf: 'flex-start' }} />
                {found && found.length === 0 && <Txt v="small" style={{ marginTop: space(2) }}>{t.settings.noneFound}</Txt>}
                {btDenied && <Txt v="small" style={{ marginTop: space(2), color: colors.danger }}>{t.settings.bluetoothDenied}</Txt>}
                {found && found.filter((f) => !det.bluetooth.some((d) => d.id === f.id)).map((f) => (
                  <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space(2) }}>
                    <Txt style={{ flex: 1 }}>{f.name}</Txt>
                    <Button kind="secondary" label={t.settings.pair} onPress={() => { setDet({ bluetooth: [...det.bluetooth, f] }); setFound(null); }} />
                  </View>
                ))}
                <Txt v="small" style={{ marginTop: space(2) }}>{Platform.OS === 'ios' ? t.settings.bluetoothHintIos : t.settings.bluetoothHint}</Txt>
              </View>
            )}
          </>
        )}

        <Txt style={{ marginTop: space(5) }}>{t.settings.grace}</Txt>
        <View style={{ marginTop: space(2) }}>
          <Stepper value={det.graceSec} min={2} max={30} onChange={(graceSec) => setDet({ graceSec })} format={(v) => `${v} s`} />
        </View>
        <Txt v="small" style={{ marginTop: space(1) }}>{t.settings.graceHint}</Txt>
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
        {systemSupported && (
          <View style={{ marginBottom: space(4) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space(3) }}>
              <Txt style={{ flex: 1 }}>{t.settings.autoDnd}</Txt>
              <Switch
                value={settings.autoDnd}
                onValueChange={(v) => { updateSettings({ autoDnd: v }); if (v && !dndAccess) openDndSettings(); }}
                trackColor={{ true: colors.accent, false: colors.line }}
                thumbColor={colors.paper}
                {...({ activeThumbColor: colors.paper } as object)}
              />
            </View>
            <Txt v="small">{t.settings.autoDndHint}</Txt>
            {settings.autoDnd && !dndAccess && (
              <>
                <Txt v="small" style={{ marginTop: space(2), color: colors.danger }}>{t.settings.autoDndAccess}</Txt>
                <Button kind="secondary" label={t.settings.giveAccess} onPress={openDndSettings} style={{ marginTop: space(2), alignSelf: 'flex-start' }} />
              </>
            )}
          </View>
        )}
        {systemSupported && (
          <View style={{ marginBottom: space(4) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space(3) }}>
              <Txt style={{ flex: 1 }}>{t.settings.pauseOnLeave}</Txt>
              <Switch
                value={!!settings.pauseOnLeave}
                onValueChange={(v) => updateSettings({ pauseOnLeave: v })}
                trackColor={{ true: colors.accent, false: colors.line }}
                thumbColor={colors.paper}
                {...({ activeThumbColor: colors.paper } as object)}
              />
            </View>
            <Txt v="small">{t.settings.pauseOnLeaveHint}</Txt>
          </View>
        )}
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
      <AutoBackupSection />

      <Section title={t.settings.data}>
        <Txt v="muted">{t.settings.privacy}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space(3), marginTop: space(3) }}>
          <Txt style={{ flex: 1 }}>{t.rec.exportWith}</Txt>
          <Switch
            value={withAudio}
            onValueChange={setWithAudio}
            trackColor={{ true: colors.accent, false: colors.line }}
            thumbColor={colors.paper}
            {...({ activeThumbColor: colors.paper } as object)}
          />
        </View>
        {withAudio && <Txt v="small" style={{ marginTop: space(1) }}>{t.rec.exportWarn}</Txt>}
        <Button kind="secondary" label={t.settings.export} onPress={exportData} disabled={!!task} style={{ marginTop: space(3) }} />
        <Button kind="secondary" label={t.settings.import} onPress={importData} disabled={!!task} style={{ marginTop: space(3) }} />
        {task && <TaskProgress label={task.label} ratio={task.ratio} />}
        <Txt v="small" style={{ marginTop: space(2) }}>{t.settings.importHint}</Txt>
        {!!dataMsg && <Txt style={{ marginTop: space(2), color: colors.accent }}>{dataMsg}</Txt>}
        <Pressable onPress={() => push({ name: 'privacy' })} hitSlop={8} accessibilityRole="button" style={{ marginTop: space(4), minHeight: 44, justifyContent: 'center' }}>
          <Txt style={{ textDecorationLine: 'underline' }}>{t.settings.privacyPolicy}</Txt>
        </Pressable>
      </Section>

      <Section title={t.rec.title}>
        <Txt v="muted">{t.rec.keepLabel}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2), marginTop: space(2) }}>
          {[7, 30, 90, 0].map((d) => (
            <Chip key={d} label={d ? t.rec.days(d) : t.rec.forever} selected={settings.recordings.keepDays === d} onPress={() => updateSettings({ recordings: { ...settings.recordings, keepDays: d } })} />
          ))}
        </View>
        <Txt v="small" style={{ marginTop: space(2) }}>{t.rec.keepHint}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space(3), marginTop: space(4) }}>
          <Txt style={{ flex: 1 }}>{t.rec.enhance}</Txt>
          <Switch
            value={!!settings.recordings.enhance}
            onValueChange={(v) => updateSettings({ recordings: { ...settings.recordings, enhance: v } })}
            trackColor={{ true: colors.accent, false: colors.line }}
            thumbColor={colors.paper}
            {...({ activeThumbColor: colors.paper } as object)}
          />
        </View>
        <Txt v="small">{t.rec.enhanceHint}</Txt>
        <Txt style={{ marginTop: space(4) }}>{t.rec.space((recordingsSize() / 1048576).toFixed(1), sessions.reduce((a, s) => a + (s.recordings?.length ?? 0), 0))}</Txt>
        {confirmWipe ? (
          <Confirm text={t.rec.wipeConfirm} yes={t.delete} no={t.cancel} onNo={() => setConfirmWipe(false)} onYes={() => {
            sessions.forEach((s) => {
              if (!s.recordings?.length) return;
              s.recordings.forEach((r) => deleteRecording(r.id));
              updateSession({ ...s, recordings: [] });
            });
            setConfirmWipe(false);
            refresh((n) => n + 1);
            toast(t.rec.wiped);
          }} />
        ) : (
          <Button kind="ghost" label={t.rec.wipe} onPress={() => setConfirmWipe(true)} style={{ marginTop: space(2), alignSelf: 'flex-start' }} />
        )}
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

      {!STORE_BUILD && (
      <Section title={t.settings.donate}>
        <Txt v="muted">{t.settings.donateBody}</Txt>
        {DONATE_URL ? (
          <Button kind="secondary" label={t.settings.donateButton} onPress={() => Linking.openURL(DONATE_URL).catch(() => {})} style={{ marginTop: space(3), alignSelf: 'flex-start' }} />
        ) : (
          <Txt v="small" style={{ marginTop: space(2) }}>{t.settings.donateSoon}</Txt>
        )}
      </Section>
      )}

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

/** Android no cambia el icono de inicio con el modo oscuro: aquí se elige a mano. */
function AppIconChoice() {
  const { t, settings, updateSettings } = useStore();
  const icon = settings.appIcon ?? getAppIcon();
  const choose = (v: 'system' | 'light' | 'dark') => {
    updateSettings({ appIcon: v });
    setAppIcon(v === 'system' ? (Appearance.getColorScheme() === 'dark' ? 'dark' : 'light') : v);
  };
  return (
    <View style={{ marginTop: space(4) }}>
      <Txt v="label">{t.settings.appIcon}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2), marginTop: space(2) }}>
        <Chip label={t.settings.themeSystem} selected={icon === 'system'} onPress={() => choose('system')} />
        <Chip label={t.settings.themeLight} selected={icon === 'light'} onPress={() => choose('light')} />
        <Chip label={t.settings.themeDark} selected={icon === 'dark'} onPress={() => choose('dark')} />
      </View>
      <Txt v="small" style={{ marginTop: space(2) }}>{t.settings.appIconHint}</Txt>
    </View>
  );
}

/** Copia de seguridad automática: una carpeta elegida una vez (Drive, Proton Drive, el móvil…). */
function AutoBackupSection() {
  const { t, settings, updateSettings, backupNow } = useStore();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const a = settings.autoBackup ?? { every: 'day' as const, withAudio: false };
  const set = (patch: Partial<typeof a>) => updateSettings({ autoBackup: { ...a, ...patch } });
  const now = async () => {
    setBusy(true);
    const ok = await backupNow();
    setBusy(false);
    toast(ok ? t.settings.backupDone : t.settings.backupFailed);
  };
  const choose = async () => {
    const dir = await chooseBackupFolder();
    if (!dir) return;
    updateSettings({ autoBackup: { ...a, folderUri: dir.uri, folderName: dir.name, kind: dir.kind, lastAt: undefined, failed: false } });
    // Primera copia en cuanto se elige la carpeta.
    setTimeout(() => { now(); }, 300);
  };
  if (!autoBackupSupported) {
    return (
      <Section title={t.settings.backup}>
        <Txt v="small">{t.settings.backupHint}</Txt>
        <Txt v="small" style={{ marginTop: space(2) }}>{t.settings.reminderWeb}</Txt>
      </Section>
    );
  }
  const last = a.lastAt ? new Date(a.lastAt) : null;
  return (
    <Section title={t.settings.backup}>
      <Txt v="small">{t.settings.backupHint}</Txt>
      {a.folderUri ? (
        <>
          <Txt style={{ marginTop: space(3) }}>{t.settings.backupFolder(a.folderName || '—')}</Txt>
          <Txt v="small" style={{ marginTop: space(1), color: a.failed ? colors.danger : colors.muted }}>
            {a.failed ? t.settings.backupFailed : last ? t.settings.backupLast(`${formatDate(last, settings.language)} · ${formatTime(last)}`) : t.settings.backupNever}
          </Txt>
          <Txt v="muted" style={{ marginTop: space(3) }}>{t.settings.backupEvery}</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2), marginTop: space(2) }}>
            <Chip label={t.settings.backupDaily} selected={a.every === 'day'} onPress={() => set({ every: 'day' })} />
            <Chip label={t.settings.backupWeekly} selected={a.every === 'week'} onPress={() => set({ every: 'week' })} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space(3), marginTop: space(3) }}>
            <Txt style={{ flex: 1 }}>{t.rec.exportWith}</Txt>
            <Switch
              value={a.withAudio}
              onValueChange={(v) => set({ withAudio: v })}
              trackColor={{ true: colors.accent, false: colors.line }}
              thumbColor={colors.paper}
              {...({ activeThumbColor: colors.paper } as object)}
            />
          </View>
          {a.withAudio && <Txt v="small" style={{ marginTop: space(1) }}>{t.rec.exportWarn}</Txt>}
          <Button kind="secondary" label={t.settings.backupNow} onPress={now} disabled={busy} style={{ marginTop: space(3) }} />
          {busy && <TaskProgress label={t.settings.backupSaving} />}
          <View style={{ flexDirection: 'row', gap: space(4), marginTop: space(3) }}>
            <Pressable onPress={choose} hitSlop={8} accessibilityRole="button"><Txt v="small" style={{ textDecorationLine: 'underline' }}>{t.settings.backupChange}</Txt></Pressable>
            <Pressable onPress={() => updateSettings({ autoBackup: undefined })} hitSlop={8} accessibilityRole="button"><Txt v="small" style={{ textDecorationLine: 'underline', color: colors.danger }}>{t.settings.backupOff}</Txt></Pressable>
          </View>
        </>
      ) : (
        <Button kind="secondary" label={t.settings.backupChoose} onPress={choose} style={{ marginTop: space(3), alignSelf: 'flex-start' }} />
      )}
    </Section>
  );
}
