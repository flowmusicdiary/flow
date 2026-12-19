import React, { useState } from 'react';
import { Linking, Platform, Pressable, Share, Switch, View } from 'react-native';
import { Screen } from '../components/Screen';
import { Button, Chip, Field, Section, Txt } from '../components/ui';
import { INSTRUMENT_KEYS } from '../i18n';
import { useNav } from '../nav';
import { useStore } from '../store';
import { colors, space } from '../theme';

/** Correo de contacto para errores y sugerencias. Mientras esté vacío, se muestra «próximamente». */
export const CONTACT_EMAIL = '';
/** Enlace de donaciones (p. ej. Buy Me a Coffee). Mientras esté vacío, se muestra «próximamente». */
export const DONATE_URL = '';

export function Settings() {
  const { t, settings, sessions, updateSettings, instr } = useStore();
  const { back, push } = useNav();
  const [adding, setAdding] = useState(false);
  const [custom, setCustom] = useState('');
  const [exported, setExported] = useState(false);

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
    const json = JSON.stringify({ app: 'Flow', exportedAt: new Date().toISOString(), settings, sessions }, null, 2);
    if (Platform.OS === 'web') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.download = `flow-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
    } else {
      await Share.share({ message: json, title: 'Flow' });
    }
    setExported(true);
  };

  const available = INSTRUMENT_KEYS.filter((k) => !settings.instruments.includes(k));

  return (
    <Screen onBack={back} title={t.settings.title}>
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
      </Section>

      <Section title={t.settings.data}>
        <Txt v="muted">{t.settings.privacy}</Txt>
        <Button kind="secondary" label={t.settings.export} onPress={exportData} style={{ marginTop: space(3) }} />
        {exported && <Txt v="small" style={{ marginTop: space(2) }}>{t.settings.exported}</Txt>}
        <Txt style={{ marginTop: space(4) }}>{t.settings.backup}</Txt>
        <Txt v="small">{t.settings.backupSoon}</Txt>
      </Section>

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

      <View style={{ marginTop: space(12), borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space(4) }}>
        <Pressable onPress={() => push({ name: 'about' })} hitSlop={8} accessibilityRole="button">
          <Txt v="muted" style={{ textDecorationLine: 'underline' }}>{t.settings.about}</Txt>
        </Pressable>
      </View>
    </Screen>
  );
}
