import Slider from '@react-native-community/slider';
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useStore } from '../store';
import { colors, space } from '../theme';
import { METRO_SOUNDS, MetroSound } from '../tools/clickSound';
import { createMetronome, Metronome as Engine } from '../tools/metronome';
import { BeatDot } from './motion';
import { Button, Chip, Stepper, Txt } from './ui';

const BEATS = [0, 2, 3, 4, 6];

/** Metrónomo dentro de la sesión. Recuerda el último tempo y compás. */
export function MetronomePanel() {
  const { t, settings, updateSettings } = useStore();
  const [bpm, setBpm] = useState(settings.tools.bpm);
  const [beats, setBeats] = useState(settings.tools.beats);
  const [sound, setSound] = useState<MetroSound>(settings.tools.metroSound ?? 'classic');
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(-1);
  const [tick, setTick] = useState(0);
  const onBeat = (b: number) => { setBeat(b); setTick((x) => x + 1); };
  const engine = useRef<Engine | null>(null);
  const taps = useRef<number[]>([]);

  useEffect(() => () => engine.current?.stop(), []);
  // Espera a que dejes de mover el tempo para no rehacer el sonido en cada paso.
  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => engine.current?.setTempo(bpm, beats), 250);
    return () => clearTimeout(id);
  }, [bpm, beats, running]);

  const save = (b: number, n: number) => updateSettings({ tools: { ...settings.tools, bpm: b, beats: n } });
  const toggle = () => {
    if (running) {
      engine.current?.stop();
      setRunning(false);
      setBeat(-1);
      return;
    }
    engine.current = engine.current ?? createMetronome();
    engine.current.start(bpm, beats, onBeat, sound);
    setRunning(true);
    save(bpm, beats);
  };
  const tap = () => {
    const now = Date.now();
    const arr = taps.current.filter((x) => now - x < 2500);
    arr.push(now);
    taps.current = arr;
    if (arr.length >= 2) {
      const avg = (arr[arr.length - 1] - arr[0]) / (arr.length - 1);
      const b = Math.min(240, Math.max(40, Math.round(60000 / avg)));
      setBpm(b);
      save(b, beats);
    }
  };

  const dots = beats > 0 ? beats : 1;
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Stepper value={bpm} min={40} max={240} onChange={(b) => { setBpm(b); save(b, beats); }} format={(v) => `${v}`} />
        <Txt v="muted">{t.session.bpm}</Txt>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {Array.from({ length: dots }, (_, i) => (
            <BeatDot key={i} on={running && beat === i} accent={i === 0 && beats > 0} tick={tick} />
          ))}
        </View>
      </View>
      <Slider
        minimumValue={40}
        maximumValue={240}
        step={1}
        value={bpm}
        onValueChange={(v: number) => setBpm(Math.round(v))}
        onSlidingComplete={(v: number) => save(Math.round(v), beats)}
        minimumTrackTintColor={colors.accent}
        maximumTrackTintColor={colors.line}
        thumbTintColor={colors.accent}
        style={{ height: 36 }}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
        {BEATS.map((n) => (
          <Chip key={n} label={n === 0 ? t.session.noAccent : `${n}/4`} selected={beats === n} onPress={() => { setBeats(n); save(bpm, n); }} />
        ))}
      </View>
      <Txt v="muted" style={{ marginTop: space(3) }}>{t.session.sound}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2), marginTop: space(2) }}>
        {METRO_SOUNDS.map((k) => (
          <Chip key={k} label={t.session.sounds[k]} selected={sound === k} onPress={() => {
            setSound(k);
            if (running) engine.current?.setSound(k);
            else { engine.current = engine.current ?? createMetronome(); engine.current.preview(k); }
            updateSettings({ tools: { ...settings.tools, bpm, beats, metroSound: k } });
          }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: space(3), marginTop: space(3) }}>
        <Button kind="secondary" label={t.session.tap} onPress={tap} style={{ flex: 1 }} />
        <Button kind={running ? 'secondary' : 'primary'} label={running ? t.session.stop : t.session.start} onPress={toggle} style={{ flex: 1 }} />
      </View>
    </View>
  );
}
