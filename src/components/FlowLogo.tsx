import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../theme';

/** Onda del logo (misma geometría que assets/logo/*.svg), en coordenadas 0–1024. */
function wave(x0: number, x1: number, cy: number, amp: number, periods = 1.5, steps = 120) {
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const env = 0.35 + 0.65 * Math.sin(Math.PI * t);
    const y = cy - Math.sin(t * periods * 2 * Math.PI) * amp * env;
    d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
  }
  return d;
}
const D = wave(250, 774, 512, 150);

/** Logo de Flow. Usa los colores del tema activo: versión A en claro y D en oscuro. */
export function FlowLogo({ size = 72 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024" accessibilityLabel="Flow">
      <Rect width={1024} height={1024} rx={230} fill={colors.paper} stroke={colors.line} strokeWidth={12} />
      <Path d={D} stroke={colors.ink} strokeWidth={64} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={774} cy={512} r={46} fill={colors.accent} />
    </Svg>
  );
}
