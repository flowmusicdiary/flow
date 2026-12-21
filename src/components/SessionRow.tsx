import React from 'react';
import { Pressable, View } from 'react-native';
import { useNav } from '../nav';
import { useStore } from '../store';
import { colors, space } from '../theme';
import { formatDate, formatDuration, formatTime, sessionTitle } from '../time';
import { Session } from '../types';
import { ModeTag, Txt } from './ui';

export function SessionRow({ s }: { s: Session }) {
  const { push } = useNav();
  const { t, settings, instr } = useStore();
  const d = new Date(s.startedAt);
  return (
    <Pressable
      onPress={() => push({ name: 'session', id: s.id })}
      accessibilityRole="button"
      style={({ pressed }) => [{ paddingVertical: space(3), borderBottomWidth: 1, borderBottomColor: colors.line, borderStyle: 'dashed' }, pressed && { opacity: 0.6 }]}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space(3) }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
          <Txt v="h2" style={{ flexShrink: 1, fontSize: 17 }} numberOfLines={1}>{sessionTitle(s, t.form.titlePlaceholder)}</Txt>
          {s.recordings?.length ? (
            <View accessibilityLabel={t.rec.hasRecordings} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.danger }} />
          ) : null}
        </View>
        <Txt v="h2" style={{ fontSize: 17 }}>{formatDuration(s.durationSec)}</Txt>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2), marginTop: 2, flexWrap: 'wrap' }}>
        <ModeTag mode={s.mode} />
        <Txt v="small">{formatDate(d, settings.language)} · {formatTime(d)} · {instr(s.instrument)}</Txt>
        {s.score !== undefined && <Txt v="small" style={{ marginLeft: 'auto', color: colors.accent }}>{s.score}/20</Txt>}
      </View>
      {s.pieces?.length ? <Txt v="small" numberOfLines={1} style={{ marginTop: 2 }}>{s.pieces.join(' · ')}</Txt> : null}
    </Pressable>
  );
}
