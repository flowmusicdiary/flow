import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNav } from '../nav';
import { useStore } from '../store';
import { colors, space, themed } from '../theme';
import { GearIcon } from './Icons';
import { Txt } from './ui';

/** Contenedor común: cabecera opcional con «Atrás», contenido desplazable y ancho máximo para web. */
export function Screen({ title, onBack, right, children, scroll = true, edges }: {
  title?: string; onBack?: () => void; right?: React.ReactNode; children: React.ReactNode; scroll?: boolean;
  edges?: ('top' | 'bottom')[];
}) {
  const { t } = useStore();
  const header = (onBack || title || right) && (
    <View style={s.header}>
      {onBack ? (
        <Pressable onPress={onBack} hitSlop={12} accessibilityRole="button" style={s.back}>
          <Txt v="h2">‹ </Txt>
          <Txt>{t.back}</Txt>
        </Pressable>
      ) : title ? (
        <Txt v="h1">{title}</Txt>
      ) : <View />}
      {right}
    </View>
  );
  const body = scroll ? (
    <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      {onBack && title ? <Txt v="h1" style={{ marginBottom: space(2) }}>{title}</Txt> : null}
      {children}
    </ScrollView>
  ) : (
    <View style={[s.content, { flex: 1 }]}>{children}</View>
  );
  return (
    <SafeAreaView style={s.root} edges={edges ?? ['top']}>
      <KeyboardAvoidingView style={s.inner} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {header}
        {body}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Enlace discreto a Ajustes, arriba a la derecha de las pestañas. */
export function SettingsLink() {
  const { push } = useNav();
  const { t } = useStore();
  return (
    <Pressable onPress={() => push({ name: 'settings' })} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.settings.title} style={{ padding: 6 }}>
      <GearIcon size={26} color={colors.muted} />
    </Pressable>
  );
}

const s = themed(() => StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  inner: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space(5), paddingTop: space(3), paddingBottom: space(1), minHeight: 56 },
  back: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  content: { paddingHorizontal: space(5), paddingBottom: space(12) },
}));
