import { useKeepAwake } from 'expo-keep-awake';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, ScrollView, View } from 'react-native';
import { Screen } from '../components/Screen';
import { MetronomePanel } from '../components/Metronome';
import { BreathingDot, useToast } from '../components/motion';
import { TunerPanel } from '../components/Tuner';
import { DronePanel } from '../components/Drone';
import { RecorderPanel } from '../components/Recorder';
import { Mp3Recorder } from '../recording/encoder';
import { deleteRecording, saveRecording } from '../recording/files';
import { Button, Card, Chip, Confirm, Txt } from '../components/ui';
import { rmsDb, thresholdFromSensitivity } from '../detection/levels';
import { useMicSamples } from '../detection/useMicSamples';
import { useVoiceFilter } from '../detection/useVoiceFilter';
import { useTuner } from '../tools/useTuner';
import { useDetector } from '../detection/useDetector';
import { elapsedMs, useStore } from '../store';
import { colors, fonts, space } from '../theme';
import { dayKey, formatClock, newId } from '../time';
import { ActiveSession as Active, LiveMode, Recording } from '../types';
import { SessionForm } from './SessionForm';
import { isScreenOn, setDnd, startBackgroundListening, stopBackgroundListening, systemSupported } from '../system';

/**
 * Sesión en curso, en modo Contador o Automático. Ocupa toda la pantalla (sin pestañas)
 * para no tocar nada por accidente. Para cambiar de modo hay que pausar primero.
 */
/** Tramos más cortos que esto se descartan en modo Automático. */
const MIN_SEGMENT_MS = 2000;

export function ActiveSession() {
  useKeepAwake();
  const { t, settings, active, setActive, addSession, instr } = useStore();
  const toast = useToast();
  const [now, setNow] = useState(Date.now());
  const [stage, setStage] = useState<'run' | 'save' | 'discard'>('run');
  const [frozen, setFrozen] = useState({ sec: 0, mode: 'counter' as LiveMode });
  const ref = useRef(active);
  ref.current = active;
  const lastSaved = useRef(0);
  const graceMs = settings.detection.graceSec * 1000;

  // No molestar mientras dura la sesión (Android), y vuelta al estado anterior al terminar.
  useEffect(() => {
    if (!settings.autoDnd) return;
    setDnd(true);
    return () => { setDnd(false); };
  }, [settings.autoDnd]);

  // Automático: cada vez que el detector te oye tocar, abre un tramo o lo alarga.
  const onSound = useCallback((at: number, since: number) => {
    const a = ref.current;
    if (!a || a.mode !== 'auto' || a.paused) return;
    if (!a.runningSince) {
      lastSaved.current = at;
      // El tramo empieza en el primer sonido detectado, no cuando el detector se convence.
      setActive({ ...a, runningSince: since, lastSoundAt: at });
      return;
    }
    const save = at - lastSaved.current > 5000;
    if (save) lastSaved.current = at;
    setActive({ ...a, lastSoundAt: at }, save);
  }, [setActive]);

  const listening = !!active && active.mode === 'auto' && !active.paused && stage === 'run';
  const useAudio = settings.detection.source === 'audio';
  // Con la pantalla apagada, Flow sigue escuchando gracias a una notificación fija (Android).
  useEffect(() => {
    if (!listening || !systemSupported) return;
    startBackgroundListening('Flow', useAudio ? t.session.bgListening : t.session.bgMidi, useAudio);
    return () => stopBackgroundListening();
  }, [listening, useAudio, t]);
  const voice = useVoiceFilter(listening && useAudio && settings.detection.ignoreSpeech);
  const det = useDetector({
    speechRef: voice.speechRef,
    active: listening,
    thresholdDb: thresholdFromSensitivity(settings.detection.sensitivity),
    midi: !useAudio,
    bluetoothIds: settings.detection.bluetooth.map((d) => d.id),
    onSound,
  });

  // Herramientas: solo una abierta a la vez, para no llenar la pantalla.
  const [tool, setTool] = useState<'metronome' | 'tuner' | 'drone' | 'record' | null>(null);
  // Grabación: el .mp3 se codifica sobre la marcha con las mismas muestras del micrófono.
  const rec = useRef(new Mp3Recorder());
  const [recording, setRecording] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const tuner = useTuner();
  const tunerOn = tool === 'tuner' && stage === 'run';
  // Un único micrófono para el detector y el afinador.
  // Con MIDI el micrófono no se usa (salvo para el afinador).
  const mic = useMicSamples((listening && useAudio) || tunerOn || recording, (samples, rate, at) => {
    if (listening && useAudio) {
      const db = rmsDb(samples);
      voice.push(samples, rate, db >= thresholdFromSensitivity(settings.detection.sensitivity));
      det.pushLevel(db, at);
    }
    if (tunerOn) tuner.push(samples, rate);
    if (recording) rec.current.push(samples, rate);
  });

  /** Termina la toma en curso y la guarda en la sesión activa. */
  const stopRecording = () => {
    setRecording(false);
    const out = rec.current.finish();
    const a = ref.current;
    if (!out || !a || out.seconds < 0.5) return;
    const id = newId();
    saveRecording(id, out.bytes);
    const list = a.recordings ?? [];
    const r: Recording = { id, name: `${t.rec.take} ${list.length + 1} - ${dayKey(new Date(a.startedAt))}`, createdAt: new Date().toISOString(), durationSec: Math.round(out.seconds), size: out.bytes.length };
    const next = { ...a, recordings: [...list, r] };
    ref.current = next;
    setActive(next);
  };
  const toggleRecording = () => {
    if (recording) return stopRecording();
    setRecSec(0);
    rec.current.setEnhanced(!!settings.recordings.enhance);
    setRecording(true);
  };
  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => setRecSec(rec.current.seconds), 500);
    return () => clearInterval(id);
  }, [recording]);
  // Cerrar el panel o salir de la pantalla detiene y guarda la toma.
  useEffect(() => { if (tool !== 'record' && recording) stopRecording(); }, [tool]);

  useEffect(() => {
    const id = setInterval(() => {
      const n = Date.now();
      // Con la app en segundo plano o la pantalla apagada no hace falta redibujar el reloj.
      if (AppState.currentState === 'active') setNow(n);
      // Si hay silencio más tiempo que el margen, el tramo se cierra en el último sonido.
      const a = ref.current;
      if (a && a.mode === 'auto' && !a.paused && a.runningSince && a.lastSoundAt && n - a.lastSoundAt > graceMs) {
        // Un tramo muy corto (un golpe, una frase hablada) no cuenta como práctica.
        const raw = a.lastSoundAt - a.runningSince;
        const seg = raw >= MIN_SEGMENT_MS ? raw : 0;
        setActive({ ...a, accumulatedMs: a.accumulatedMs + seg, autoMs: a.autoMs + seg, runningSince: null, lastSoundAt: null });
      }
    }, 250);
    return () => clearInterval(id);
  }, [graceMs, setActive]);

  // Ajuste «Dejar de contar al salir de Flow»: si sales a otra app (la pantalla sigue
  // encendida), la sesión se pausa. Bloquear el móvil no la pausa.
  useEffect(() => {
    if (!settings.pauseOnLeave || !systemSupported) return;
    const sub = AppState.addEventListener('change', (state) => {
      const a = ref.current;
      if (state !== 'background' || !a || a.paused || !isScreenOn()) return;
      const total = elapsedMs(a);
      const seg = total - a.accumulatedMs;
      setActive({ ...a, paused: true, accumulatedMs: total, autoMs: a.autoMs + (a.mode === 'auto' ? seg : 0), runningSince: null, lastSoundAt: null });
    });
    return () => sub.remove();
  }, [settings.pauseOnLeave, setActive]);

  if (!active) return null;
  const sec = Math.floor(elapsedMs(active, now) / 1000);
  const isAuto = active.mode === 'auto';
  const counting = !active.paused && (!isAuto || !!active.runningSince);

  const paused = (a: Active): Active => {
    const total = elapsedMs(a);
    const seg = total - a.accumulatedMs;
    return { ...a, paused: true, accumulatedMs: total, autoMs: a.autoMs + (a.mode === 'auto' ? seg : 0), runningSince: null, lastSoundAt: null };
  };
  const pause = () => setActive(paused(active));
  const resume = (mode: LiveMode) =>
    setActive({ ...paused(active), mode, paused: false, runningSince: mode === 'counter' ? Date.now() : null });
  const finish = () => {
    if (recording) stopRecording();
    const p = paused(ref.current ?? active);
    setActive(p);
    // La etiqueta de la sesión es la del modo con el que se registró la mayor parte del tiempo.
    setFrozen({ sec: Math.max(1, Math.round(p.accumulatedMs / 1000)), mode: p.autoMs * 2 > p.accumulatedMs ? 'auto' : 'counter' });
    setStage('save');
  };

  if (stage === 'save') {
    return (
      <SessionForm
        mode={frozen.mode}
        heading={t.session.saveTitle}
        initial={{ startedAt: active.startedAt, durationSec: frozen.sec, instrument: active.instrument }}
        onCancel={() => setStage('run')}
        onSave={(d) => {
          addSession({ ...d, id: newId(), mode: frozen.mode, recordings: ref.current?.recordings, createdAt: new Date().toISOString() });
          setActive(null);
          toast(t.session.saved);
        }}
      />
    );
  }

  const status = active.paused ? t.session.paused
    : !isAuto ? t.session.running
    : det.hearing ? t.session.playing
    : voice.speech && det.levelDb >= thresholdFromSensitivity(settings.detection.sensitivity) ? t.session.speech
    : active.runningSince ? t.session.silence
    : t.session.listening;
  const other: LiveMode = isAuto ? 'counter' : 'auto';
  const micProblem = isAuto && !active.paused && useAudio && mic.error;

  return (
    <Screen scroll={false} edges={['top', 'bottom']}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: space(4) }}>
        <Txt v="label">{t.modes[active.mode]} · {instr(active.instrument)}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2), marginTop: space(2) }}>
          {listening && !micProblem && <BreathingDot active={det.hearing} />}
          <Txt v="h2" style={{ color: counting ? colors.accent : colors.muted }}>{status}</Txt>
        </View>
        <Txt
          style={{ fontFamily: fonts.semibold, fontSize: 76, lineHeight: 92, marginTop: space(1), color: counting ? colors.ink : colors.muted, fontVariant: ['tabular-nums'] }}
          accessibilityLiveRegion="polite"
        >
          {formatClock(sec)}
        </Txt>
        {listening && !useAudio && (
          <Txt v="small" style={{ marginTop: space(4), textAlign: 'center', color: det.midiConnected ? colors.muted : colors.danger, maxWidth: 320 }}>
            {det.midiConnected ? `${t.session.midiShort}: ${det.midiDevices.map((d) => d.name).join(', ')}` : t.session.midiNone}
          </Txt>
        )}
        {listening && useAudio && !micProblem && (
          <View style={{ alignItems: 'center', marginTop: space(4), width: '70%' }}>
            <LevelMeter db={det.levelDb} thresholdDb={thresholdFromSensitivity(settings.detection.sensitivity)} />
            <Txt v="small" style={{ marginTop: space(3), textAlign: 'center' }}>
              {t.session.micLocal}
            </Txt>
            {(systemSupported || Platform.OS === 'ios') && <Txt v="small" style={{ marginTop: space(1), textAlign: 'center', color: colors.muted }}>{t.session.lockOk}</Txt>}
          </View>
        )}
        {!isAuto && !active.paused && Platform.OS !== 'web' && (
          <Txt v="small" style={{ marginTop: space(4), textAlign: 'center', color: colors.muted, maxWidth: 320 }}>{t.session.lockCounter}</Txt>
        )}
        {micProblem && (
          <Txt style={{ marginTop: space(4), textAlign: 'center', color: colors.danger }}>
            {mic.error === 'denied' ? t.session.micDenied : t.session.micUnavailable}
          </Txt>
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space(2), marginTop: space(6) }}>
          <Chip label={t.session.metronome} selected={tool === 'metronome'} onPress={() => setTool(tool === 'metronome' ? null : 'metronome')} />
          <Chip label={t.session.tuner} selected={tool === 'tuner'} onPress={() => setTool(tool === 'tuner' ? null : 'tuner')} />
          <Chip label={t.session.drone} selected={tool === 'drone'} onPress={() => setTool(tool === 'drone' ? null : 'drone')} />
          <Chip label={recording ? `● ${t.rec.tool}` : t.rec.tool} selected={tool === 'record'} onPress={() => setTool(tool === 'record' ? null : 'record')} />
        </View>
        {/* Al cerrar el panel, el metrónomo o el bordón se detienen. */}
        {tool && (
          <Card style={{ marginTop: space(3), alignSelf: 'stretch' }}>
            {tool === 'metronome' ? (
              <>
                <MetronomePanel />
                {isAuto && <Txt v="small" style={{ marginTop: space(2) }}>{t.session.metronomeAutoNote}</Txt>}
              </>
            ) : tool === 'record' ? (
              <RecorderPanel
                recording={recording}
                seconds={recSec}
                error={mic.error && !recording ? (mic.error === 'denied' ? t.session.micDenied : t.session.micUnavailable) : null}
                onToggle={toggleRecording}
                items={active.recordings ?? []}
                onChange={(next) => ref.current && setActive({ ...ref.current, recordings: next })}
              />
            ) : tool === 'drone' ? (
              <>
                <DronePanel />
                {isAuto && useAudio && <Txt v="small" style={{ marginTop: space(2) }}>{t.session.droneAutoNote}</Txt>}
              </>
            ) : (
              <TunerPanel freq={tuner.freq} error={mic.error ? (mic.error === 'denied' ? t.session.micDenied : t.session.micUnavailable) : null} />
            )}
          </Card>
        )}
      </ScrollView>
      {stage === 'discard' ? (
        <Confirm text={t.session.discardConfirm} yes={t.session.discard} no={t.cancel} onYes={() => { if (recording) rec.current.finish(); active.recordings?.forEach((r) => deleteRecording(r.id)); setActive(null); }} onNo={() => setStage('run')} />
      ) : (
        <View style={{ gap: space(3), paddingBottom: space(4) }}>
          <View style={{ flexDirection: 'row', gap: space(3) }}>
            {active.paused ? (
              <Button big kind="secondary" label={t.session.resume} onPress={() => resume(active.mode)} style={{ flex: 1 }} />
            ) : micProblem ? (
              <Button big kind="secondary" label={`${t.session.continueIn} ${t.modes.counter}`} onPress={() => resume('counter')} style={{ flex: 1 }} />
            ) : (
              <Button big kind="secondary" label={t.session.pause} onPress={pause} style={{ flex: 1 }} />
            )}
            <Button big label={t.session.finish} onPress={finish} style={{ flex: 1 }} />
          </View>
          {active.paused && (
            <Button kind="secondary" label={`${t.session.continueIn} ${t.modes[other]}`} onPress={() => resume(other)} disabled={other === 'auto' && !settings.micNoticeSeen} />
          )}
          <Button kind="ghost" label={t.session.discard} onPress={() => setStage('discard')} />
        </View>
      )}
    </Screen>
  );
}

/** Medidor de volumen: la marca vertical es el umbral a partir del cual cuenta como tocar. */
export function LevelMeter({ db, thresholdDb }: { db: number; thresholdDb: number }) {
  const pct = (v: number) => `${Math.round(Math.min(1, Math.max(0, (v + 80) / 80)) * 100)}%` as const;
  const over = db >= thresholdDb;
  return (
    <View style={{ width: '100%', height: 10, borderRadius: 5, backgroundColor: colors.line, overflow: 'hidden' }}>
      <View style={{ width: pct(db), height: '100%', backgroundColor: over ? colors.accent : colors.muted, borderRadius: 5 }} />
      <View style={{ position: 'absolute', left: pct(thresholdDb), top: 0, bottom: 0, width: 2, backgroundColor: colors.ink }} />
    </View>
  );
}
