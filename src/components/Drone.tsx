import Slider from '@react-native-community/slider';
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useStore } from '../store';
import { colors, space } from '../theme';
import { createDrone } from '../tools/drone';
import { DRONE_TIMBRES, Drone as Engine, DroneTimbre, droneFreq } from '../tools/droneTone';
import { NOTE_NAMES } from '../tools/pitch';
import { Button, Chip, Stepper, Txt } from './ui';

/** Bordón (drone): una nota tenida para practicar la afinación. Recuerda la última nota. */
export function DronePanel() {
  const { t, settings, updateSettings } = useStore();
  const tools = settings.tools;
  const [note, setNote] = useState(tools.droneNote);
  const [octave, setOctave] = useState(tools.droneOctave);
  const [timbre, setTimbre] = useState<DroneTimbre>(tools.droneTimbre);
  const [volume, setVolume] = useState(tools.droneVolume);
  const [playing, setPlaying] = useState(false);
  const engine = useRef<Engine | null>(null);
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearPreview = () => { if (previewTimer.current) clearTimeout(previewTimer.current); previewTimer.current = null; };

  useEffect(() => () => { clearPreview(); engine.current?.stop(); }, []);
  // Con el bordón parado, al elegir un timbre suena un momento para oír cómo es.
  const preview = (k: DroneTimbre) => {
    clearPreview();
    engine.current = engine.current ?? createDrone();
    engine.current.start(droneFreq(note, octave, tools.a4), k, volume);
    previewTimer.current = setTimeout(() => { previewTimer.current = null; engine.current?.stop(); }, 900);
  };
  // Si cambia la nota, el timbre, el volumen o el La de referencia mientras suena, se actualiza.
  useEffect(() => {
    if (!playing) return;
    engine.current?.start(droneFreq(note, octave, tools.a4), timbre, volume);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note, octave, timbre, volume, tools.a4]);

  const save = (patch: Partial<typeof tools>) => updateSettings({ tools: { ...tools, droneNote: note, droneOctave: octave, droneTimbre: timbre, droneVolume: volume, ...patch } });
  const toggle = () => {
    clearPreview();
    if (playing) {
      engine.current?.stop();
      setPlaying(false);
      return;
    }
    engine.current = engine.current ?? createDrone();
    engine.current.start(droneFreq(note, octave, tools.a4), timbre, volume);
    setPlaying(true);
    save({});
  };

  const names = NOTE_NAMES[settings.language];
  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
        {names.map((n, i) => (
          <Chip key={i} label={n} selected={note === i} onPress={() => { setNote(i); save({ droneNote: i }); }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space(3) }}>
        <Txt v="muted">{t.session.octave}</Txt>
        <Stepper value={octave} min={1} max={6} onChange={(o) => { setOctave(o); save({ droneOctave: o }); }} format={(v) => `${names[note]}${v}`} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2), marginTop: space(3) }}>
        {DRONE_TIMBRES.map((k) => (
          <Chip key={k} label={t.session.timbres[k]} selected={timbre === k} onPress={() => { setTimbre(k); save({ droneTimbre: k }); if (!playing) preview(k); }} />
        ))}
      </View>
      <Txt v="muted" style={{ marginTop: space(3) }}>{t.session.volume}</Txt>
      <Slider
        minimumValue={0.1}
        maximumValue={1}
        value={volume}
        onSlidingComplete={(v: number) => { setVolume(v); save({ droneVolume: v }); }}
        minimumTrackTintColor={colors.accent}
        maximumTrackTintColor={colors.line}
        thumbTintColor={colors.accent}
        style={{ height: 40 }}
      />
      <Button label={playing ? t.session.stop : t.session.start} onPress={toggle} style={{ marginTop: space(2) }} />
    </View>
  );
}
