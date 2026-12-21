import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import type { WidgetData } from './data';

type Hex = `#${string}`;
const PALETTE: Record<'light' | 'dark', { bg: Hex; ink: Hex; muted: Hex; line: Hex; accent: Hex }> = {
  light: { bg: '#EFE9DC', ink: '#2A2722', muted: '#6F685C', line: '#D6CEBD', accent: '#8A5A2B' },
  dark: { bg: '#1F1D1A', ink: '#ECE5D6', muted: '#A59D8D', line: '#3A362F', accent: '#D9A66B' },
};

/** Widget de inicio: tiempo de hoy, racha y, si hay objetivo, su barra. Al tocarlo se abre Flow. */
export function FlowWidget({ data, theme }: { data: WidgetData; theme: 'light' | 'dark' }) {
  const c = PALETTE[theme];
  const pct = data.goalRatio === null ? 0 : Math.round(data.goalRatio * 100);
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{ height: 'match_parent', width: 'match_parent', backgroundColor: c.bg, borderRadius: 22, padding: 16, flexDirection: 'column', justifyContent: 'space-between' }}
    >
      <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', width: 'match_parent' }}>
        <TextWidget text={data.todayLabel} style={{ fontSize: 13, color: c.muted, fontFamily: 'BricolageGrotesque' }} />
        <TextWidget text="Flow" style={{ fontSize: 13, color: c.accent, fontFamily: 'BricolageGrotesqueSemiBold' }} />
      </FlexWidget>
      <TextWidget text={data.today} style={{ fontSize: 30, color: c.ink, fontFamily: 'BricolageGrotesqueSemiBold' }} />
      {data.goalRatio !== null ? (
        <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', height: 6, backgroundColor: c.line, borderRadius: 3 }}>
          <FlexWidget style={{ flex: Math.max(pct, 1), height: 6, backgroundColor: c.accent, borderRadius: 3 }} />
          <FlexWidget style={{ flex: Math.max(100 - pct, 0), height: 6 }} />
        </FlexWidget>
      ) : (
        <FlexWidget style={{ height: 6 }} />
      )}
      <TextWidget text={`${data.streakLabel}: ${data.streak}`} style={{ fontSize: 13, color: c.muted, fontFamily: 'BricolageGrotesque' }} />
    </FlexWidget>
  );
}
