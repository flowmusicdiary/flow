import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { colors } from '../theme';

type P = { size?: number; color?: string; strong?: boolean };

// Iconos de trazo fino, dibujados a mano para mantener el aire de tinta sobre papel.
const base = ({ size = 26, color = colors.ink, strong }: P) => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none' as const,
  stroke: color, strokeWidth: strong ? 2 : 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
});

/** Cronómetro: Practicar. */
export function StopwatchIcon(p: P) {
  return (
    <Svg {...base(p)}>
      <Circle cx={12} cy={13.5} r={7.5} />
      <Line x1={10} y1={2.5} x2={14} y2={2.5} />
      <Line x1={12} y1={2.5} x2={12} y2={6} />
      <Line x1={18.2} y1={6.8} x2={19.6} y2={5.4} />
      <Line x1={12} y1={13.5} x2={15} y2={10.5} />
    </Svg>
  );
}

/** Agenda: Historial. */
export function AgendaIcon(p: P) {
  return (
    <Svg {...base(p)}>
      <Rect x={5} y={3} width={14} height={18} rx={1.8} />
      <Line x1={8} y1={3} x2={8} y2={21} />
      <Line x1={11} y1={8} x2={16} y2={8} />
      <Line x1={11} y1={11.5} x2={16} y2={11.5} />
      <Line x1={11} y1={15} x2={14} y2={15} />
    </Svg>
  );
}

/** Gráfico de tres barras: Progreso. */
export function BarsIcon(p: P) {
  return (
    <Svg {...base(p)}>
      <Line x1={3.5} y1={20.5} x2={20.5} y2={20.5} />
      <Rect x={5} y={12} width={3.5} height={8.5} rx={0.6} />
      <Rect x={10.25} y={7} width={3.5} height={13.5} rx={0.6} />
      <Rect x={15.5} y={3.5} width={3.5} height={17} rx={0.6} />
    </Svg>
  );
}

/** Engranaje: Ajustes. */
export function GearIcon(p: P) {
  return (
    <Svg {...base(p)}>
      <Circle cx={12} cy={12} r={3} />
      <Path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </Svg>
  );
}

/** Reproducir. */
export function PlayIcon(p: P) {
  return (<Svg {...base(p)}><Path d="M8 5.5v13l10.5-6.5z" /></Svg>);
}
/** Pausa. */
export function PauseIcon(p: P) {
  return (<Svg {...base(p)}><Line x1={9} y1={6} x2={9} y2={18} /><Line x1={15} y1={6} x2={15} y2={18} /></Svg>);
}
/** Estrella (rellena si `filled`). */
export function StarIcon(p: P & { filled?: boolean }) {
  return (
    <Svg {...base(p)}>
      <Path d="M12 3.8l2.5 5.2 5.6.7-4.1 3.9 1 5.6L12 16.5l-5 2.7 1-5.6-4.1-3.9 5.6-.7z" fill={p.filled ? (p.color ?? colors.accent) : 'none'} />
    </Svg>
  );
}
/** Compartir o descargar. */
export function ShareIcon(p: P) {
  return (<Svg {...base(p)}><Path d="M12 3.5v11" /><Path d="M8 7.5l4-4 4 4" /><Path d="M5.5 12.5v6.5a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-6.5" /></Svg>);
}
/** Papelera. */
export function TrashIcon(p: P) {
  return (<Svg {...base(p)}><Path d="M4.5 7h15" /><Path d="M9.5 7V4.5h5V7" /><Path d="M6.5 7l1 13h9l1-13" /></Svg>);
}
