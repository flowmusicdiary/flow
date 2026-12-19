import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { colors, fonts } from '../theme';

/** Animación de entrada: el nombre aparece y una línea de tinta se dibuja debajo. */
export function Splash({ onDone, ready }: { onDone: () => void; ready: boolean }) {
  const fade = useRef(new Animated.Value(0)).current;
  const line = useRef(new Animated.Value(0)).current;
  const out = useRef(new Animated.Value(1)).current;
  const intro = useRef(false);

  useEffect(() => {
    Animated.sequence([
      Animated.timing(fade, { toValue: 1, duration: 700, easing: Easing.out(Easing.quad), useNativeDriver: false }),
      Animated.timing(line, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
    ]).start(() => { intro.current = true; });
  }, [fade, line]);

  useEffect(() => {
    if (!ready) return;
    const id = setInterval(() => {
      if (!intro.current) return;
      clearInterval(id);
      Animated.timing(out, { toValue: 0, duration: 350, useNativeDriver: false }).start(onDone);
    }, 50);
    return () => clearInterval(id);
  }, [ready, out, onDone]);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, s.root, { opacity: out }]}>
      <Animated.Text style={[s.title, { opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}>
        Flow
      </Animated.Text>
      <View style={s.lineBox}>
        <Animated.View style={[s.line, { width: line.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
      </View>
      <Animated.Text style={[s.sub, { opacity: line }]}>Just you and your instrument.</Animated.Text>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  root: { backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 64, color: colors.ink, fontWeight: '600' },
  lineBox: { width: 120, height: 2, marginTop: 6, alignItems: 'flex-start' },
  line: { height: 2, backgroundColor: colors.accent },
  sub: { fontFamily: fonts.regular, fontSize: 15, color: colors.muted, marginTop: 14, fontStyle: 'italic' },
});
