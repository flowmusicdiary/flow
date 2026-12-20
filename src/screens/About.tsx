import React from 'react';
import { Linking, Pressable, View } from 'react-native';
import app from '../../app.json';
import { FlowLogo } from '../components/FlowLogo';
import { Section, Txt } from '../components/ui';
import { useStore } from '../store';
import { space } from '../theme';

export const REPO_URL = 'https://github.com/flowmusicdiary/flow';

/** «Sobre Flow»: se muestra directamente al abrir el apartado Sobre Flow y ayuda de Ajustes. */
export function AboutContent() {
  const { t } = useStore();
  return (
    <>
      <View style={{ alignItems: 'center', marginTop: space(4) }}>
        <FlowLogo size={88} />
      </View>
      <Txt v="muted" style={{ fontStyle: 'italic', marginTop: space(3), textAlign: 'center' }}>{t.tagline} {t.taglineSub}</Txt>
      <Section title={t.about.abstractTitle}>
        <Txt>{t.about.abstract}</Txt>
      </Section>
      <Section title={t.about.openSource}>
        <Pressable onPress={() => Linking.openURL(REPO_URL)} hitSlop={8}>
          <Txt style={{ textDecorationLine: 'underline' }}>{REPO_URL}</Txt>
        </Pressable>
        <Txt v="small" style={{ marginTop: space(3) }}>{t.about.noSpam}</Txt>
      </Section>
    </>
  );
}

export const appVersion = app.expo.version;
