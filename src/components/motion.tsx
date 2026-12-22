import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, View, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, fonts, space } from '../theme';

const native = Platform.OS !== 'web';

/** true si el sistema pide reducir el movimiento: entonces las animaciones van directas al final. */
export function useReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

/** Valor que pasa de 0 a 1 al aparecer el componente (o al cambiar `key`). */
export function useEntrance(duration = 500, delay = 0) {
  const v = useRef(new Animated.Value(0)).current;
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) { v.setValue(1); return; }
    Animated.timing(v, { toValue: 1, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, [v, duration, delay, reduce]);
  return v;
}

/** Fundido suave al aparecer (para el calendario al cambiar de semana o mes). */
export function FadeIn({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const v = useEntrance(260);
  return <Animated.View style={[style, { opacity: v }]}>{children}</Animated.View>;
}

/** Barra que crece desde la base (vertical) o desde la izquierda (horizontal). */
export function GrowBar({ style, horizontal, delay = 0 }: { style: ViewStyle; horizontal?: boolean; delay?: number }) {
  const v = useEntrance(650, delay);
  return (
    <Animated.View
      style={[style, horizontal
        ? { transformOrigin: 'left', transform: [{ scaleX: v }] }
        : { transformOrigin: 'bottom', transform: [{ scaleY: v }] }]}
    />
  );
}

/** Punto que «respira» mientras el modo Automático te oye tocar. */
export function BreathingDot({ active }: { active: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!active || reduce) { v.setValue(active ? 1 : 0); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      Animated.timing(v, { toValue: 0.25, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [active, reduce, v]);
  return (
    <Animated.View
      style={{
        width: 10, height: 10, borderRadius: 5, backgroundColor: active ? colors.accent : colors.line,
        opacity: active ? v.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) : 1,
        transform: [{ scale: active ? v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.25] }) : 1 }],
      }}
    />
  );
}

/** Punto del metrónomo: late (crece y vuelve) cada vez que le toca el pulso. */
export function BeatDot({ on, accent, tick }: { on: boolean; accent: boolean; tick: number }) {
  const v = useRef(new Animated.Value(1)).current;
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!on || reduce) return;
    v.setValue(1.25); // latido suave
    Animated.timing(v, { toValue: 1, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: native }).start();
  }, [on, tick, reduce, v]);
  return (
    <Animated.View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: on ? (accent ? colors.accent : colors.ink) : colors.line, transform: [{ scale: v }] }} />
  );
}

/** Halo que late despacio alrededor del botón de grabar mientras graba. */
export function PulseRing({ active, size, color }: { active: boolean; size: number; color: string }) {
  const v = useRef(new Animated.Value(0)).current;
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!active || reduce) { v.setValue(0); return; }
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: native }));
    loop.start();
    return () => { loop.stop(); v.setValue(0); };
  }, [active, reduce, v]);
  if (!active) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: color,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }) }],
      }}
    />
  );
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** La onda de tinta de la pantalla de inicio, dibujándose una vez (al cumplir el objetivo). */
export function InkWave({ width = 120 }: { width?: number }) {
  const H = 14, A = 4, L = 24;
  let d = '';
  for (let x = 0; x <= width; x += 2) d += `${x === 0 ? 'M' : 'L'}${x} ${(H / 2 + Math.sin((x / L) * Math.PI * 2) * A * Math.min(1, x / 16)).toFixed(2)}`;
  const length = width * 1.35;
  const v = useEntrance(1100, 150);
  return (
    <Svg width={width} height={H}>
      <AnimatedPath
        d={d}
        stroke={colors.accent}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${length}`}
        strokeDashoffset={v.interpolate({ inputRange: [0, 1], outputRange: [length, 0] })}
      />
    </Svg>
  );
}

/* ---------- Onda de tinta como barra ---------- */

const WAVE_LEN = 22;
/**
 * La onda cabe entera en su caja: deja margen para el trazo y se aplana suavemente en los
 * dos extremos, así no se ve cortada. `phase` (0…1) la desplaza para animarla.
 */
function wavePath(width: number, h: number, amp: number, stroke: number, phase: number) {
  const pad = stroke / 2 + 0.5;
  const len = Math.max(0, width - pad * 2);
  const taper = WAVE_LEN * 0.8;
  let d = '';
  for (let x = 0; x <= len + 0.01; x += 2) {
    const k = Math.min(1, x / taper, (len - x) / taper);
    const ease = k <= 0 ? 0 : k * k * (3 - 2 * k);
    const y = h / 2 + Math.sin((x / WAVE_LEN - phase) * Math.PI * 2) * amp * ease;
    d += `${x === 0 ? 'M' : 'L'}${(pad + x).toFixed(1)} ${y.toFixed(2)}`;
  }
  return d;
}

/** Fase de la onda que avanza mientras `moving` (unas 30 imágenes por segundo, solo entonces). */
function useWavePhase(moving: boolean) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (!moving || reduce) return;
    let raf = 0, last = 0;
    const start = Date.now();
    const tick = () => {
      const now = Date.now();
      if (now - last > 33) { last = now; setPhase(((now - start) / 1400) % 1); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [moving, reduce]);
  return phase;
}

/**
 * Onda de tinta como la de la pantalla de entrada. La parte hecha va en color y la onda
 * avanza despacio mientras `moving` es true.
 */
export function WaveLine({ ratio, moving, width, height = 12, amp = 3, stroke = 2 }: { ratio: number; moving: boolean; width: number; height?: number; amp?: number; stroke?: number }) {
  const reduce = useReducedMotion();
  const fill = useRef(new Animated.Value(ratio)).current;
  const phase = useWavePhase(moving);
  useEffect(() => {
    const to = Math.min(1, Math.max(0, ratio));
    if (reduce) fill.setValue(to);
    else Animated.timing(fill, { toValue: to, duration: 240, easing: Easing.linear, useNativeDriver: false }).start();
  }, [ratio, reduce, fill]);
  if (!width) return <View style={{ height }} />;
  const d = wavePath(width, height, amp, stroke, phase);
  const layer = (color: string) => (
    <Svg width={width} height={height}><Path d={d} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
  );
  return (
    <View style={{ width, height }}>
      {layer(colors.line)}
      <Animated.View style={{ position: 'absolute', left: 0, top: 0, height, overflow: 'hidden', width: fill.interpolate({ inputRange: [0, 1], outputRange: [0, width] }) }}>
        {layer(colors.accent)}
      </Animated.View>
    </View>
  );
}

/* ---------- Aviso breve («Sesión guardada») ---------- */

const ToastCtx = createContext<(text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [text, setText] = useState<string | null>(null);
  const v = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((t: string) => {
    setText(t);
    if (timer.current) clearTimeout(timer.current);
    Animated.timing(v, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
    timer.current = setTimeout(() => {
      Animated.timing(v, { toValue: 0, duration: 260, useNativeDriver: native }).start(() => setText(null));
    }, 2000);
  }, [v]);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {text !== null && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 96, alignItems: 'center' }}>
          <Animated.View
            accessibilityLiveRegion="polite"
            style={{
              backgroundColor: colors.ink, borderRadius: 20, paddingHorizontal: space(5), paddingVertical: space(2),
              opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
            }}
          >
            <Animated.Text style={{ color: colors.paper, fontFamily: fonts.medium, fontSize: 15 }}>{text}</Animated.Text>
          </Animated.View>
        </View>
      )}
    </ToastCtx.Provider>
  );
}
