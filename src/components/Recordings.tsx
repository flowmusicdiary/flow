import { AudioPlayer, createAudioPlayer } from 'expo-audio';
import { audioForPlayback } from '../audioMode';
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';
import { deleteRecording, recordingUri, shareRecording } from '../recording/files';
import { useStore } from '../store';
import { colors, fonts, space } from '../theme';
import { formatClock } from '../time';
import { Recording } from '../types';
import { PauseIcon, PlayIcon, ShareIcon, StarIcon, TrashIcon } from './Icons';
import { useToast } from './motion';
import { TaskProgress, WaveSeek } from './Progress';
import { Txt } from './ui';

/** Lista de tomas: reproducir, renombrar, marcar con estrella, compartir (.mp3) y borrar. */
export function RecordingList({ items, onChange }: { items: Recording[]; onChange: (next: Recording[]) => void }) {
  const { t, settings } = useStore();
  const toast = useToast();
  const player = useRef<AudioPlayer | null>(null);
  // Toma cargada en el reproductor (sonando o en pausa) y su posición.
  const [current, setCurrent] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState({ at: 0, dur: 0 });
  const [confirm, setConfirm] = useState<string | null>(null);
  const [sharing, setSharing] = useState<string | null>(null);

  const stop = () => {
    player.current?.remove();
    player.current = null;
    setCurrent(null);
    setPlaying(false);
    setPos({ at: 0, dur: 0 });
  };
  useEffect(() => stop, []);
  // Mientras suena, se lee la posición para el contador y la barra.
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      const p = player.current;
      if (p) setPos({ at: p.currentTime || 0, dur: p.duration || 0 });
    }, 200);
    return () => clearInterval(id);
  }, [playing]);

  const toggle = (r: Recording) => {
    const p = player.current;
    if (current === r.id && p) {
      if (playing) { p.pause(); setPlaying(false); }
      else { if (pos.dur && pos.at >= pos.dur - 0.05) p.seekTo(0); p.play(); setPlaying(true); }
      return;
    }
    stop();
    const uri = recordingUri(r.id);
    if (!uri) return;
    audioForPlayback();
    const np = createAudioPlayer(uri);
    np.addListener('playbackStatusUpdate', (st) => {
      if (st.didJustFinish) { setPlaying(false); setPos((x) => ({ at: x.dur || r.durationSec, dur: x.dur || r.durationSec })); }
    });
    np.play();
    player.current = np;
    setCurrent(r.id);
    setPlaying(true);
    setPos({ at: 0, dur: r.durationSec });
  };
  const seek = (r: Recording, ratio: number) => {
    const p = player.current;
    if (current !== r.id || !p) return;
    const dur = pos.dur || r.durationSec;
    p.seekTo(ratio * dur);
    setPos({ at: ratio * dur, dur });
  };
  const patch = (id: string, ch: Partial<Recording>) => onChange(items.map((r) => (r.id === id ? { ...r, ...ch } : r)));
  const remove = (id: string) => {
    if (current === id) stop();
    deleteRecording(id);
    onChange(items.filter((r) => r.id !== id));
    setConfirm(null);
    toast(t.rec.deleted);
  };
  const share = async (r: Recording) => {
    setSharing(r.id);
    const started = Date.now();
    try {
      await shareRecording(r.id, r.name);
      // La barra se ve al menos un instante, aunque copiar el archivo sea inmediato.
      await new Promise((res) => setTimeout(res, Math.max(0, 600 - (Date.now() - started))));
      toast(Platform.OS === 'web' ? t.rec.downloaded : t.rec.exported);
    } finally {
      setSharing(null);
    }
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
                accessibilityLabel={current === r.id && playing ? t.rec.pause : t.rec.play}
                style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', opacity: missing ? 0.4 : 1 }}>
                {current === r.id && playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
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
              <Pressable onPress={() => share(r)} disabled={missing || !!sharing} hitSlop={8} accessibilityRole="button" accessibilityLabel={t.rec.share}>
                <ShareIcon size={22} color={colors.muted} />
              </Pressable>
              <Pressable onPress={() => setConfirm(r.id)} hitSlop={8} accessibilityRole="button" accessibilityLabel={t.rec.delete}>
                <TrashIcon size={22} color={colors.muted} />
              </Pressable>
            </View>
            {current === r.id && (() => {
              const dur = pos.dur || r.durationSec;
              return (
                <View style={{ marginTop: space(2) }}>
                  <WaveSeek ratio={dur ? pos.at / dur : 0} moving={playing} onSeek={(x) => seek(r, x)} label={t.rec.position} />
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Txt v="small" style={{ fontVariant: ['tabular-nums'] }}>{formatClock(pos.at)}</Txt>
                    <Txt v="small" style={{ fontVariant: ['tabular-nums'] }}>−{formatClock(Math.max(0, dur - pos.at))}</Txt>
                  </View>
                </View>
              );
            })()}
            {sharing === r.id && <TaskProgress label={Platform.OS === 'web' ? t.rec.downloading : t.rec.preparing} />}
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
