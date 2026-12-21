import React from 'react';
import { View } from 'react-native';
import { useStore } from '../store';
import { colors, fonts, space } from '../theme';
import { noteOf } from '../tools/pitch';
import { Stepper, Txt } from './ui';

/** Afinador: nota más cercana y una aguja de −50 a +50 cents. */
export function TunerPanel({ freq, error }: { freq: number | null; error: string | null }) {
  const { t, settings, updateSettings } = useStore();
  const a4 = settings.tools.a4;
  const n = freq ? noteOf(freq, settings.language, a4) : null;
  const tol = settings.tools.tunerTolerance ?? 5;
  const inTune = n && Math.abs(n.cents) <= tol;
  const color = !n ? colors.muted : inTune ? colors.accent : colors.ink;

  return (
    <View style={{ alignItems: 'center' }}>
      {error ? (
        <Txt style={{ color: colors.danger, textAlign: 'center' }}>{error}</Txt>
      ) : (
        <>
          <Txt style={{ fontFamily: fonts.semibold, fontSize: 48, lineHeight: 56, color }}>
            {n ? n.name : '—'}
            {n && <Txt v="muted" style={{ fontSize: 22 }}>{n.octave}</Txt>}
          </Txt>
          <View style={{ width: '100%', height: 28, marginTop: space(2), justifyContent: 'center' }}>
            <View style={{ height: 2, backgroundColor: colors.line }} />
            <View style={{ position: 'absolute', left: '50%', marginLeft: -1, width: 2, height: 28, backgroundColor: colors.muted }} />
            {n && (
              <View style={{ position: 'absolute', left: `${50 + n.cents}%`, marginLeft: -3, width: 6, height: 28, borderRadius: 3, backgroundColor: color }} />
            )}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%' }}>
            <Txt v="small">{t.session.flat}</Txt>
            <Txt v="small" style={{ color }}>{n ? (inTune ? t.session.inTune : `${n.cents > 0 ? '+' : ''}${n.cents} cents`) : t.session.tunerHint}</Txt>
            <Txt v="small">{t.session.sharp}</Txt>
          </View>
        </>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2), marginTop: space(3) }}>
        <Txt v="small">{t.session.reference}</Txt>
        <Stepper value={a4} min={415} max={466} onChange={(v) => updateSettings({ tools: { ...settings.tools, a4: v } })} format={(v) => `${v} Hz`} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2), marginTop: space(2) }}>
        <Txt v="small">{t.session.tolerance}</Txt>
        <Stepper value={tol} min={1} max={20} onChange={(v) => updateSettings({ tools: { ...settings.tools, tunerTolerance: v } })} format={(v) => `±${v} cents`} />
      </View>
    </View>
  );
}
