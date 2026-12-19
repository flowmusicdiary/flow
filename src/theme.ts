// Estética de tinta electrónica cálida: papel crema, tinta marrón oscura, un solo acento.
// Tipografía de palo seco (Bricolage Grotesque, la misma familia que usa la web de Zen Browser).
export type Scheme = 'light' | 'dark';

const light = {
  paper: '#EFE9DC',
  paperDeep: '#E6DFCF',
  ink: '#2A2722',
  muted: '#6F685C',
  line: '#D6CEBD',
  accent: '#8A5A2B',
  accentSoft: '#E3D3BE',
  danger: '#9A3B2B',
  heat1: '#E3D3BE',
  heat2: '#C9A77F',
  heat3: '#A77945',
};

// Modo oscuro: la misma tinta cálida, de noche (papel tostado oscuro y tinta crema).
const dark: typeof light = {
  paper: '#1F1D1A',
  paperDeep: '#282521',
  ink: '#ECE5D6',
  muted: '#A59D8D',
  line: '#3A362F',
  accent: '#D9A66B',
  accentSoft: '#4A3B2B',
  danger: '#E2876F',
  heat1: '#4A3B2B',
  heat2: '#7A5A38',
  heat3: '#A97C4C',
};

/** Paleta activa. Se sustituye entera al cambiar de modo y la app se vuelve a pintar. */
export const colors = { ...light };
let version = 0;
export function applyScheme(scheme: Scheme) {
  Object.assign(colors, scheme === 'dark' ? dark : light);
  version++;
}

/** Como StyleSheet.create, pero recalcula los estilos cuando cambia el modo claro/oscuro. */
export function themed<T extends Record<string, object>>(make: () => T): T {
  let cache: T | null = null;
  let v = -1;
  return new Proxy({} as T, {
    get(_, key) {
      if (!cache || v !== version) { cache = make(); v = version; }
      return cache[key as keyof T];
    },
  });
}

export const fonts = {
  regular: 'BricolageGrotesque_400Regular',
  medium: 'BricolageGrotesque_500Medium',
  semibold: 'BricolageGrotesque_600SemiBold',
};

export const space = (n: number) => n * 4;
export const radius = 8;
export const MAX_YEAR = 2099;
export const MIN_YEAR = 2000;
