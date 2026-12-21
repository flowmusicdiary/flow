import { AudioPlayer, createAudioPlayer } from 'expo-audio';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { deleteRecording, recordingUri, shareRecording } from '../recording/files';
import { useStore } from '../store';
import { colors, fonts, space } from '../theme';
import { formatClock } from '../time';
import { Recording } from '../types';
import { PauseIcon, PlayIcon, ShareIcon, StarIcon, TrashIcon } from './Icons';
import { Txt } from './ui';

/** Lista de tomas: reproducir, renombrar, marcar con estrella, compartir (.mp3) y borrar. */
export function RecordingList({ items, onChange }: { items: Recording[]; onChange: (next: Recording[]) => void }) {
  const { t, settings } = useStore();
  const player = useRef<AudioPlayer | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);

  const stop = () => {
    player.current?.remove();
    player.current = null;
    setPlaying(null);
  };
  useEffect(() => stop, []);

  const toggle = (r: Recording) => {
    if (playing === r.id) return stop();
    stop();
    const uri = recordingUri(r.id);
    if (!uri) return;
    const p = createAudioPlayer(uri);
    p.addListener('playbackStatusUpdate', (s) => { if (s.didJustFinish) stop(); });
    p.play();
    player.current = p;
    setPlaying(r.id);
  };
  const patch = (id: string, ch: Partial<Recording>) => onChange(items.map((r) => (r.id === id ? { ...r, ...ch } : r)));
  const remove = (id: string) => {
    if (playing === id) stop();
    deleteRecording(id);
    onChange(items.filter((r) => r.id !== id));
    setConfirm(null);
  };

  if (!items.length) return null;
  const keep = settings.recordings.keepDays;
  return (
    <View>
      {items.map((r) => {
        const missing = !recordingUri(r.id);
        return (
          <View key={r.id} style={{ paddingVertical: space(2), borderBottomWidth: 1, borderBottomColor: colors.line }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(2) }}>
              <Pressable onPress={() => toggle(r)} disabled={missing} hitSlop={8} accessibilityRole="button"
                accessibilityLabel={playing === r.id ? t.rec.pause : t.rec.play}
                style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', opacity: missing ? 0.4 : 1 }}>
                {playing === r.id ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
              </Pressable>
              <View style={{ flex: 1 }}>
                <TextInput
                  defaultValue={r.name}
                  onEndEditing={(e) => { const v = e.nativeEvent.text.trim(); if (v && v !== r.name) patch(r.id, { name: v }); }}
                  onBlur={(e) => { const v = ((e as unknown as { target: { value?: string } }).target?.value ?? '').trim(); if (v && v !== r.name) patch(r.id, { name: v }); }}
                  accessibilityLabel={t.rec.name}
                  style={{ fontFamily: fonts.medium, fontSize: 16, color: colors.ink, paddingVertical: 2 }}
                />
                <Txt v="small" style={{ color: colors.muted }}>
                  {formatClock(r.durationSec)} · {r.size < 1048576 ? `${Math.max(1, Math.round(r.size / 1024))} KB` : `${(r.size / 1048576).toFixed(1)} MB`}{missing ? ` · ${t.rec.missing}` : ''}
                </Txt>
              </View>
              <Pressable onPress={() => patch(r.id, { starred: !r.starred })} hitSlop={8} accessibilityRole="button" accessibilityLabel={t.rec.star} accessibilityState={{ selected: !!r.starred }}>
                <StarIcon size={22} color={r.starred ? colors.accent : colors.muted} filled={r.starred} />
              </Pressable>
              <Pressable onPress={() => shareRecording(r.id, r.name)} disabled={missing} hitSlop={8} accessibilityRole="button" accessibilityLabel={t.rec.share}>
                <ShareIcon size={22} color={colors.muted} />
              </Pressable>
              <Pressable onPress={() => setConfirm(r.id)} hitSlop={8} accessibilityRole="button" accessibilityLabel={t.rec.delete}>
                <TrashIcon size={22} color={colors.muted} />
              </Pressable>
            </View>
            {confirm === r.id && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(3), marginTop: space(2) }}>
                <Txt v="small" style={{ flex: 1 }}>{t.rec.deleteConfirm}</Txt>
                <Pressable onPress={() => setConfirm(null)} hitSlop={8}><Txt v="small">{t.cancel}</Txt></Pressable>
                <Pressable onPress={() => remove(r.id)} hitSlop={8}><Txt v="small" style={{ color: colors.danger }}>{t.rec.delete}</Txt></Pressable>
              </View>
            )}
          </View>
        );
      })}
      {keep > 0 && <Txt v="small" style={{ marginTop: space(2) }}>{t.rec.autoDeleteNote(keep)}</Txt>}
    </View>
  );
}
