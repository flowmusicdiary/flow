import Slider from '@react-native-community/slider';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, Text, TextInput, TextProps, TextInputProps, View, ViewStyle, StyleSheet } from 'react-native';
import { colors, fonts, radius, space, themed } from '../theme';
import { GrowBar, useReducedMotion, WaveLine } from './motion';
import { Mode } from '../types';
import { useStore } from '../store';

type Variant = 'body' | 'title' | 'h1' | 'h2' | 'label' | 'muted' | 'small';

export function Txt({ v = 'body', style, ...p }: TextProps & { v?: Variant }) {
  return <Text {...p} style={[styles.base, styles[v], style]} />;
}

export function Button({
  label, onPress, kind = 'primary', disabled, style, big,
}: {
  label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean; style?: ViewStyle; big?: boolean;
}) {
  const k = btn[kind];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [btn.base, big && btn.big, k, disabled && { opacity: 0.4 }, pressed && { opacity: 0.7 }, style]}
    >
      <Text style={[styles.base, btn.text, big && btn.bigText, kind === 'primary' ? { color: colors.paper } : kind === 'danger' ? { color: colors.danger } : null]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, disabled }: { label: string; selected?: boolean; onPress?: () => void; disabled?: boolean }) {
  // El color cambia con una transición corta en lugar de golpe.
  const v = React.useRef(new Animated.Value(selected ? 1 : 0)).current;
  const reduce = useReducedMotion();
  React.useEffect(() => {
    if (reduce) v.setValue(selected ? 1 : 0);
    else Animated.timing(v, { toValue: selected ? 1 : 0, duration: 180, useNativeDriver: false }).start();
  }, [selected, reduce, v]);
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled }} onPress={onPress} disabled={disabled}>
      <Animated.View
        style={[chip.base, disabled && { opacity: 0.45 }, {
          backgroundColor: v.interpolate({ inputRange: [0, 1], outputRange: [colors.paper + '00', colors.ink] }),
          borderColor: v.interpolate({ inputRange: [0, 1], outputRange: [colors.line, colors.ink] }),
        }]}
      >
        <Animated.Text style={[styles.base, chip.text, { color: v.interpolate({ inputRange: [0, 1], outputRange: [colors.ink, colors.paper] }) }]}>{label}</Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

export function ModeTag({ mode }: { mode: Mode }) {
  const { t } = useStore();
  return (
    <View style={tag.box}>
      <Text style={[styles.base, tag.text]}>{t.modes[mode]}</Text>
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[card.box, style]}>{children}</View>;
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: space(6) }}>
      <Txt v="label" style={{ marginBottom: space(2) }}>{title}</Txt>
      {children}
    </View>
  );
}

export function Field(p: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor={colors.muted}
      {...p}
      style={[styles.base, field.box, p.multiline && { minHeight: 96, textAlignVertical: 'top' }, p.style]}
    />
  );
}

/** Puntuación opcional sobre 20: oculta hasta que el usuario decide puntuar. */
export function ScoreField({ value, onChange }: { value?: number; onChange: (v?: number) => void }) {
  const { t } = useStore();
  if (value === undefined) {
    return <Button kind="secondary" label={`+ ${t.form.addScore}`} onPress={() => onChange(10)} style={{ alignSelf: 'flex-start' }} />;
  }
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Txt v="h1">{value}<Txt v="muted"> / 20</Txt></Txt>
        <Pressable onPress={() => onChange(undefined)} hitSlop={10}>
          <Txt v="muted" style={{ textDecorationLine: 'underline' }}>{t.form.removeScore}</Txt>
        </Pressable>
      </View>
      <Slider
        minimumValue={0}
        maximumValue={20}
        step={1}
        value={value}
        onValueChange={(v: number) => onChange(Math.round(v))}
        minimumTrackTintColor={colors.accent}
        maximumTrackTintColor={colors.line}
        thumbTintColor={colors.accent}
        style={{ height: 40 }}
      />
    </View>
  );
}

/** Selector numérico con botones − y + (más fiable que un teclado para horas y minutos). */
export function Stepper({ value, onChange, min, max, step = 1, format }: {
  value: number; onChange: (v: number) => void; min: number; max: number; step?: number; format?: (v: number) => string;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  return (
    <View style={stp.row}>
      <Pressable style={stp.btn} onPress={() => onChange(clamp(value - step))} accessibilityLabel="−" hitSlop={6}>
        <Txt v="h2">−</Txt>
      </Pressable>
      <Txt v="h2" style={stp.val}>{format ? format(value) : value}</Txt>
      <Pressable style={stp.btn} onPress={() => onChange(clamp(value + step))} accessibilityLabel="+" hitSlop={6}>
        <Txt v="h2">+</Txt>
      </Pressable>
    </View>
  );
}

/** Confirmación en línea (Alert no funciona en la versión web). */
export function Confirm({ text, onYes, onNo, yes, no }: { text: string; onYes: () => void; onNo: () => void; yes: string; no: string }) {
  return (
    <Card style={{ borderColor: colors.danger }}>
      <Txt>{text}</Txt>
      <View style={{ flexDirection: 'row', gap: space(3), marginTop: space(3) }}>
        <Button kind="danger" label={yes} onPress={onYes} style={{ flex: 1 }} />
        <Button kind="secondary" label={no} onPress={onNo} style={{ flex: 1 }} />
      </View>
    </Card>
  );
}

const styles = themed(() => StyleSheet.create({
  base: { fontFamily: fonts.regular, color: colors.ink, fontSize: 16, lineHeight: 24 },
  body: {},
  title: { fontFamily: fonts.semibold, fontSize: 40, lineHeight: 46 },
  h1: { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 34 },
  h2: { fontFamily: fonts.medium, fontSize: 20, lineHeight: 28 },
  label: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, letterSpacing: 1, textTransform: 'uppercase', color: colors.muted },
  muted: { color: colors.muted },
  small: { fontSize: 13, lineHeight: 18, color: colors.muted },
}));

const btn = themed(() => StyleSheet.create({
  base: { minHeight: 48, paddingHorizontal: space(5), borderRadius: radius, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  big: { minHeight: 64 },
  primary: { backgroundColor: colors.ink, borderColor: colors.ink },
  secondary: { backgroundColor: 'transparent', borderColor: colors.line },
  ghost: { backgroundColor: 'transparent', borderColor: 'transparent' },
  danger: { backgroundColor: 'transparent', borderColor: colors.danger },
  text: { fontFamily: fonts.medium, fontSize: 16 },
  bigText: { fontSize: 20 },
}));

const chip = themed(() => StyleSheet.create({
  base: { minHeight: 40, paddingHorizontal: space(4), borderRadius: 20, borderWidth: 1, borderColor: colors.line, justifyContent: 'center' },
  on: { backgroundColor: colors.ink, borderColor: colors.ink },
  text: { fontSize: 15 },
}));

const tag = themed(() => StyleSheet.create({
  box: { borderWidth: 1, borderColor: colors.accent, borderRadius: 4, paddingHorizontal: 6, alignSelf: 'flex-start' },
  text: { fontSize: 11, lineHeight: 18, color: colors.accent, fontFamily: fonts.medium },
}));

const card = themed(() => StyleSheet.create({
  box: { borderWidth: 1, borderColor: colors.line, borderRadius: radius, padding: space(4), backgroundColor: colors.paper },
}));

const field = themed(() => StyleSheet.create({
  box: { borderWidth: 1, borderColor: colors.line, borderRadius: radius, paddingHorizontal: space(3), paddingVertical: space(3), minHeight: 48, backgroundColor: colors.paperDeep },
}));

const stp = themed(() => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space(1) },
  btn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  val: { minWidth: 48, textAlign: 'center' },
}));

/** Barra de progreso fina, como un subrayado de tinta. */
export function ProgressBar({ ratio, celebrate = 0 }: { ratio: number; celebrate?: number }) {
  const [w, setW] = useState(0);
  const wave = useRef(new Animated.Value(0)).current;
  // Al cumplir el objetivo, la barra se convierte un momento en la onda de tinta y vuelve.
  useEffect(() => {
    if (!celebrate) return;
    Animated.sequence([
      Animated.timing(wave, { toValue: 1, duration: 350, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
      Animated.delay(1800),
      Animated.timing(wave, { toValue: 0, duration: 450, easing: Easing.in(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
    ]).start();
  }, [celebrate, wave]);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ marginTop: space(2), height: 14, justifyContent: 'center' }}>
      <Animated.View style={{ height: 8, borderRadius: 4, backgroundColor: colors.line, overflow: 'hidden', opacity: wave.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }}>
        <GrowBar horizontal style={{ width: `${Math.round(Math.min(1, Math.max(0, ratio)) * 100)}%`, height: '100%', backgroundColor: colors.accent, borderRadius: 4 }} />
      </Animated.View>
      {celebrate > 0 && (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, opacity: wave }}>
          <WaveLine ratio={ratio} moving width={w} height={14} amp={4} stroke={3} />
        </Animated.View>
      )}
    </View>
  );
}

/**
 * Selección múltiple con chips y un campo para añadir opciones nuevas.
 * Sirve para piezas y etiquetas.
 */
export function ChipPicker({ options, selected, onChange, label, placeholder, addLabel }: {
  options: string[]; selected: string[]; onChange: (v: string[]) => void;
  label: (k: string) => string; placeholder: string; addLabel: string;
}) {
  const [text, setText] = React.useState('');
  const all = [...selected.filter((x) => !options.includes(x)), ...options];
  const toggle = (k: string) => onChange(selected.includes(k) ? selected.filter((x) => x !== k) : [...selected, k]);
  const add = () => {
    const v = text.trim();
    if (!v) return;
    if (!selected.includes(v)) onChange([...selected, v]);
    setText('');
  };
  return (
    <View>
      {all.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2), marginBottom: space(2) }}>
          {all.map((k) => <Chip key={k} label={label(k)} selected={selected.includes(k)} onPress={() => toggle(k)} />)}
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: space(2) }}>
        <Field value={text} onChangeText={setText} placeholder={placeholder} style={{ flex: 1 }} maxLength={80} onSubmitEditing={add} returnKeyType="done" />
        <Button kind="secondary" label={addLabel} onPress={add} disabled={!text.trim()} />
      </View>
    </View>
  );
}

/** Ventana que sube desde abajo sobre un velo; se cierra tocando fuera o con sus botones. */
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(20,18,15,0.45)', justifyContent: 'flex-end' }} onPress={onClose}>
        <Pressable onPress={() => {}} style={{ backgroundColor: colors.paper, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: space(6), paddingBottom: space(10), width: '100%', maxWidth: 640, alignSelf: 'center' }}>
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
