import { useSyncExternalStore } from 'react';
import { useColorScheme } from 'react-native';

export type Theme = {
  mode: 'dark' | 'light';
  bg: string;
  card: string;
  card2: string;
  border: string;
  text: string;
  muted: string;
  accent: string; // main action color (amber in dark, orange in light)
  accentText: string; // text on top of accent
  link: string; // sky blue in dark, blue in light
};

export const dark: Theme = {
  mode: 'dark',
  bg: '#0A1830',
  card: '#10294A',
  card2: '#14315A',
  border: '#1B3558',
  text: '#F4F8FC',
  muted: '#9DB2CC',
  accent: '#F4A857',
  accentText: '#0A1830',
  link: '#7AD3F7',
};

export const light: Theme = {
  mode: 'light',
  bg: '#FFFFFF',
  card: '#F2F6FC',
  card2: '#EAF1FF',
  border: '#E2EAF5',
  text: '#0E2240',
  muted: '#4A5F7C',
  accent: '#F28C28',
  accentText: '#0E2240',
  link: '#1857C2',
};

export type Appearance = 'System' | 'Dark' | 'Light';
let appearance: Appearance = 'System';
const subs = new Set<() => void>();
export const getAppearance = () => appearance;
export function setAppearance(a: Appearance) {
  appearance = a;
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => { subs.delete(f); };
};

export const useTheme = (): Theme => {
  const system = useColorScheme();
  const pref = useSyncExternalStore(subscribe, getAppearance);
  const isLight = pref === 'Light' || (pref === 'System' && system === 'light');
  return isLight ? light : dark;
};

// Placeholder cover colors until real artwork exists.
export const coverColors = [
  '#B4452F', '#2E5AA8', '#6B3A82', '#1F6F6B', '#8A2F4B', '#3A7D44',
];

// Font families loaded in App.tsx.
export const F = {
  reg: 'Rubik_400Regular',
  med: 'Rubik_500Medium',
  semi: 'Rubik_600SemiBold',
  serif: 'Literata_400Regular',
  serifMed: 'Literata_500Medium',
};

// Reader page themes, from the approved reader designs.
export const readerThemes = {
  night: { bg: '#0A1830', text: '#DCE6F2', head: '#F4F8FC', label: '#7AD3F7', bar: '#0E2340', border: '#1B3558', track: '#1B3558', fill: '#F4A857', muted: '#9DB2CC', btn: '#F4A857', btnText: '#0A1830', ring: '#2B4468', accent: '#F4A857', sheet: '#10294A', chip: '#14315A' },
  sepia: { bg: '#F3E9D2', text: '#3B2F1E', head: '#3B2F1E', label: '#8A4B12', bar: '#EADDBF', border: '#D6C6A0', track: '#D6C6A0', fill: '#8A4B12', muted: '#5A4A33', btn: '#8A4B12', btnText: '#F3E9D2', ring: '#B9A57A', accent: '#8A4B12', sheet: '#EADDBF', chip: '#E0D1AB' },
  paper: { bg: '#FFFFFF', text: '#1B2430', head: '#0E2240', label: '#1857C2', bar: '#F2F6FC', border: '#E2EAF5', track: '#E2EAF5', fill: '#F28C28', muted: '#4A5F7C', btn: '#F28C28', btnText: '#0E2240', ring: '#C9D6E8', accent: '#F28C28', sheet: '#F2F6FC', chip: '#EAF1FF' },
} as const;
