import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, Pressable, View } from 'react-native';
import { colors, space } from '../theme';
import { useReducedMotion, WaveLine } from './motion';
import { Txt } from './ui';

/** Barra fina que avanza con suavidad hasta `ratio` (0–1). Si se da `onSeek`, tocarla salta a ese punto. */
export function SmoothBar({ ratio, onSeek, height = 4, label }: { ratio: number; onSeek?: (r: number) => void; height?: number; label?: string }) {
  const reduce = useReducedMotion();
  const v = useRef(new Animated.Value(ratio)).current;
  const [w, setW] = useState(0);
  useEffect(() => {
    const to = Math.min(1, Math.max(0, ratio));
    if (reduce) v.setValue(to);
    else Animated.timing(v, { toValue: to, duration: 240, easing: Easing.linear, useNativeDriver: false }).start();
  }, [ratio, reduce, v]);
  const bar = (
    <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ height, borderRadius: height / 2, backgroundColor: colors.line, overflow: 'hidden' }}>
      <Animated.View style={{ height: '100%', borderRadius: height / 2, backgroundColor: colors.accent, width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
    </View>
  );
  if (!onSeek) return bar;
  return (
    <Pressable
      onPress={(e) => w && onSeek(Math.min(1, Math.max(0, e.nativeEvent.locationX / w)))}
      hitSlop={{ top: 12, bottom: 12 }}
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      style={{ paddingVertical: space(2) }}
    >
      {bar}
    </Pressable>
  );
}

/** Barra de reproducción ondulada: tocarla salta a ese punto. */
export function WaveSeek({ ratio, moving, onSeek, label }: { ratio: number; moving: boolean; onSeek: (r: number) => void; label?: string }) {
  const [w, setW] = useState(0);
  return (
    <Pressable
      onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}
      onPress={(e) => w && onSeek(Math.min(1, Math.max(0, e.nativeEvent.locationX / w)))}
      hitSlop={{ top: 12, bottom: 12 }}
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      style={{ paddingVertical: space(1) }}
    >
      <WaveLine ratio={ratio} moving={moving} width={w} />
    </Pressable>
  );
}

/** Barra de tarea en curso con su texto. Sin `ratio` muestra un tramo que va y viene (progreso aproximado). */
export function TaskProgress({ label, ratio }: { label: string; ratio?: number | null }) {
  const reduce = useReducedMotion();
  const x = useRef(new Animated.Value(0)).current;
  const indeterminate = ratio === undefined || ratio === null;
  useEffect(() => {
    if (!indeterminate || reduce) return;
    const loop = Animated.loop(Animated.timing(x, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }));
    loop.start();
    return () => loop.stop();
  }, [indeterminate, reduce, x]);
  return (
    <View style={{ marginTop: space(3) }} accessibilityLiveRegion="polite">
      <Txt v="small" style={{ marginBottom: space(1) }}>{label}{!indeterminate ? ` ${Math.round((ratio as number) * 100)} %` : ''}</Txt>
      {indeterminate ? (
        <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.line, overflow: 'hidden' }}>
          <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, width: '35%', borderRadius: 2, backgroundColor: colors.accent,
            left: x.interpolate({ inputRange: [0, 1], outputRange: ['-35%', '100%'] }) }} />
        </View>
      ) : (
        <SmoothBar ratio={ratio as number} />
      )}
    </View>
  );
}
