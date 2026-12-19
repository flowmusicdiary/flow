import React from 'react';
import { Screen } from '../components/Screen';
import { Section, Txt } from '../components/ui';
import { useNav } from '../nav';
import { PRIVACY_UPDATED, privacyText } from '../privacyText';
import { useStore } from '../store';
import { space } from '../theme';
import { formatDate } from '../time';

export function Privacy() {
  const { settings } = useStore();
  const { back } = useNav();
  const doc = privacyText[settings.language];
  const [y, m, d] = PRIVACY_UPDATED.split('-').map(Number);
  return (
    <Screen onBack={back} title={doc.title}>
      <Txt v="small">{formatDate(new Date(y, m - 1, d), settings.language)}</Txt>
      {doc.body.map((b) => (
        <Section key={b.h} title={b.h}><Txt>{b.p}</Txt></Section>
      ))}
      <Txt v="small" style={{ marginTop: space(8) }}> </Txt>
    </Screen>
  );
}
