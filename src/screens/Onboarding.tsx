import React, { useState } from 'react';
import { View } from 'react-native';
import { Screen } from '../components/Screen';
import { Button, Chip, Field, Section, Txt } from '../components/ui';
import { INSTRUMENT_KEYS } from '../i18n';
import { useStore } from '../store';
import { space } from '../theme';

/** Primer arranque: idioma e instrumento principal. Nada más. */
export function Onboarding() {
  const { t, settings, updateSettings, instr } = useStore();
  const [picked, setPicked] = useState<string | null>(null);
  const [other, setOther] = useState(false);
  const [custom, setCustom] = useState('');

  const instrument = other ? custom.trim() : picked;

  const finish = () => {
    if (!instrument) return;
    updateSettings({ onboarded: true, instruments: [instrument], defaultInstrument: instrument });
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <Txt v="title" style={{ marginTop: space(8) }}>{t.onboarding.welcome}</Txt>
      <Txt v="muted" style={{ marginTop: space(1) }}>{t.tagline} {t.taglineSub}</Txt>

      <Section title={t.onboarding.chooseLang}>
        <View style={{ flexDirection: 'row', gap: space(2) }}>
          <Chip label="Español" selected={settings.language === 'es'} onPress={() => updateSettings({ language: 'es' })} />
          <Chip label="English" selected={settings.language === 'en'} onPress={() => updateSettings({ language: 'en' })} />
        </View>
      </Section>

      <Section title={t.onboarding.chooseInstrument}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(2) }}>
          {INSTRUMENT_KEYS.map((k) => (
            <Chip key={k} label={instr(k)} selected={!other && picked === k} onPress={() => { setOther(false); setPicked(k); }} />
          ))}
          <Chip label={t.onboarding.other} selected={other} onPress={() => setOther(true)} />
        </View>
        {other && (
          <Field autoFocus value={custom} onChangeText={setCustom} placeholder={t.onboarding.otherPlaceholder} style={{ marginTop: space(3) }} maxLength={40} />
        )}
        <Txt v="small" style={{ marginTop: space(3) }}>{t.onboarding.instrumentHint}</Txt>
      </Section>

      <Button big label={t.onboarding.start} onPress={finish} disabled={!instrument} style={{ marginTop: space(8) }} />
    </Screen>
  );
}
