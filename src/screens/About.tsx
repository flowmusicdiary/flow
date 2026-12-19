import React from 'react';
import { Linking, Pressable } from 'react-native';
import app from '../../app.json';
import { Screen } from '../components/Screen';
import { Section, Txt } from '../components/ui';
import { useNav } from '../nav';
import { useStore } from '../store';
import { space } from '../theme';

export const REPO_URL = 'https://github.com/flowmusicdiary/flow';

export function About() {
  const { t } = useStore();
  const { back, push } = useNav();
  return (
    <Screen onBack={back} title={t.about.title}>
      <Txt v="muted" style={{ fontStyle: 'italic' }}>{t.tagline} {t.taglineSub}</Txt>
      <Section title="Abstract">
        <Txt>{t.about.abstract}</Txt>
      </Section>
      <Section title={t.about.openSource}>
        <Pressable onPress={() => Linking.openURL(REPO_URL)} hitSlop={8}>
          <Txt style={{ textDecorationLine: 'underline' }}>{REPO_URL}</Txt>
        </Pressable>
        <Pressable onPress={() => push({ name: 'privacy' })} hitSlop={8} style={{ marginTop: space(3) }}>
          <Txt style={{ textDecorationLine: 'underline' }}>{t.settings.privacyPolicy}</Txt>
        </Pressable>
        <Txt v="small" style={{ marginTop: space(4) }}>{t.about.noSpam}</Txt>
      </Section>
      <Txt v="small" style={{ marginTop: space(8) }}>{t.about.version} {app.expo.version}</Txt>
    </Screen>
  );
}
