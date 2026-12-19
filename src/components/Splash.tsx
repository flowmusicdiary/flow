import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors, fonts, themed } from '../theme';

const W = 180;
const H = 44;
const AMP = 9;
const WAVELENGTH = 46;
const DRAW_MS = 1500;

/** Onda de tinta: se dibuja de izquierda a derecha mientras serpentea. */
function wavePath(progress: number, phase: number) {
  const end = Math.max(1, progress * W);
  let d = '';
  for (let x = 0; x <= end; x += 2) {
    // La amplitud crece al principio para que la línea "despegue" con suavidad.
    const ramp = Math.min(1, x / 30);
    const y = H / 2 + Math.sin((x / WAVELENGTH) * Math.PI * 2 - phase) * AMP * ramp;
    d += `${x === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(2)}`;
  }
  const ramp = Math.min(1, end / 30);
  const tipY = H / 2 + Math.sin((end / WAVELENGTH) * Math.PI * 2 - phase) * AMP * ramp;
  return { d, tipX: end, tipY };
}

/** Animación de entrada: aparece «Flow» y una onda de tinta serpentea debajo mientras carga. */
export function Splash({ onDone, ready }: { onDone: () => void; ready: boolean }) {
  const fade = useRef(new Animated.Value(0)).current;
  const sub = useRef(new Animated.Value(0)).current;
  const out = useRef(new Animated.Value(1)).current;
  const [frame, setFrame] = useState({ progress: 0, phase: 0 });
  const drawn = useRef(false);
  const leaving = useRef(false);

  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 700, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
    const t0 = Date.now();
    let raf = 0;
    const tick = () => {
      const elapsed = Date.now() - t0;
      const lin = Math.min(1, elapsed / DRAW_MS);
      const progress = 1 - Math.pow(1 - lin, 3); // ease-out
      if (lin >= 1 && !drawn.current) {
        drawn.current = true;
        Animated.timing(sub, { toValue: 1, duration: 400, useNativeDriver: false }).start();
      }
      setFrame({ progress, phase: elapsed / 160 });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [fade, sub]);

  useEffect(() => {
    if (!ready) return;
    const id = setInterval(() => {
      if (!drawn.current || leaving.current) return;
      leaving.current = true;
      clearInterval(id);
      // Un instante para ver la onda completa ondulando antes de salir.
      setTimeout(() => Animated.timing(out, { toValue: 0, duration: 380, useNativeDriver: false }).start(onDone), 350);
    }, 50);
    return () => clearInterval(id);
  }, [ready, out, onDone]);

  const { d, tipX, tipY } = wavePath(frame.progress, frame.phase);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, s.root, { opacity: out }]}>
      <Animated.Text style={[s.title, { opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>
        Flow
      </Animated.Text>
      <Svg width={W + 8} height={H} viewBox={`-4 0 ${W + 8} ${H}`} style={{ marginTop: 2 }}>
        <Path d={d} stroke={colors.accent} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx={tipX} cy={tipY} r={3.2} fill={colors.accent} />
      </Svg>
      <Animated.Text style={[s.sub, { opacity: sub }]}>Just you and your instrument.</Animated.Text>
    </Animated.View>
  );
}

const s = themed(() => StyleSheet.create({
  root: { backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.semibold, fontSize: 64, color: colors.ink, fontWeight: '600' },
  sub: { fontFamily: fonts.regular, fontSize: 15, color: colors.muted, marginTop: 10, fontStyle: 'italic' },
}));
