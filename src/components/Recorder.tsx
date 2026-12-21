import React from 'react';
import { Pressable, View } from 'react-native';
import { useStore } from '../store';
import { colors, space } from '../theme';
import { formatClock } from '../time';
import { Recording } from '../types';
import { PulseRing } from './motion';
import { RecordingList } from './Recordings';
import { Txt } from './ui';

/** Panel «Grabar» de la sesión: un solo botón redondo y, debajo, las tomas de esta sesión. */
export function RecorderPanel({ recording, seconds, error, onToggle, items, onChange }: {
  recording: boolean; seconds: number; error: string | null; onToggle: () => void;
  items: Recording[]; onChange: (next: Recording[]) => void;
}) {
  const { t } = useStore();
  return (
    <View>
      <View style={{ alignItems: 'center', gap: space(2) }}>
        <View style={{ width: 72, height: 72, alignItems: 'center', justifyContent: 'center' }}>
        <PulseRing active={recording} size={72} color={colors.danger} />
        <Pressable
          onPress={onToggle}
          disabled={!!error && !recording}
          accessibilityRole="button"
          accessibilityLabel={recording ? t.rec.stop : t.rec.record}
          style={{ width: 72, height: 72, borderRadius: 36, borderWidth: 2, borderColor: recording ? colors.danger : colors.line, alignItems: 'center', justifyContent: 'center', opacity: error && !recording ? 0.4 : 1 }}
        >
          <View style={recording
            ? { width: 24, height: 24, borderRadius: 4, backgroundColor: colors.danger }
            : { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.danger }} />
        </Pressable>
        </View>
        <Txt v="small" style={{ color: recording ? colors.danger : colors.muted }} accessibilityLiveRegion="polite">
          {error ? error : recording ? `● ${t.rec.recording} ${formatClock(seconds)}` : t.rec.hint}
        </Txt>
      </View>
      {items.length > 0 && <View style={{ marginTop: space(3) }}><RecordingList items={items} onChange={onChange} /></View>}
    </View>
  );
}
