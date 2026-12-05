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
  accent: string; // main action color (solid)
  accentText: string; // text on top of accent
  link: string; // secondary color for text links and highlights
  grad: [string, string]; // gradient from light to slightly dim
  glow: string; // soft glow color
  style: StyleKey;
};

export type StyleKey = 'regular' | 'glass' | 'mono';
export const styleNames: Record<StyleKey, string> = { regular: 'Regular', glass: 'Glass', mono: 'Black and white' };

type Base = Omit<Theme, 'accent' | 'accentText' | 'link' | 'grad' | 'glow' | 'style'>;

const darkBase: Base = { mode: 'dark', bg: '#0B0B0F', card: '#15151B', card2: '#1E1E26', border: '#272731', text: '#F5F5F7', muted: '#9A9AA8' };
const lightBase: Base = { mode: 'light', bg: '#FFFFFF', card: '#F2F6FC', card2: '#EAF1FF', border: '#E2EAF5', text: '#0E2240', muted: '#4A5F7C' };

const glassDark: Base = { mode: 'dark', bg: '#0A0816', card: 'rgba(255,255,255,0.07)', card2: 'rgba(255,255,255,0.12)', border: 'rgba(255,255,255,0.18)', text: '#F7F6FF', muted: '#A9A6C4' };
const glassLight: Base = { mode: 'light', bg: '#ECEEFF', card: 'rgba(255,255,255,0.62)', card2: 'rgba(255,255,255,0.85)', border: 'rgba(255,255,255,0.95)', text: '#14183A', muted: '#55598A' };
const monoDark: Base = { mode: 'dark', bg: '#000000', card: '#111111', card2: '#1C1C1C', border: '#2B2B2B', text: '#FFFFFF', muted: '#9C9C9C' };
const monoLight: Base = { mode: 'light', bg: '#FFFFFF', card: '#F3F3F3', card2: '#E8E8E8', border: '#DCDCDC', text: '#000000', muted: '#5C5C5C' };

export type AccentKey = 'blue' | 'violet' | 'emerald' | 'rose' | 'amber' | 'teal';
type Pal = { name: string; dark: [string, string]; light: [string, string]; onDark: string; onLight: string; linkDark: string; linkLight: string };

// Color themes the reader can pick. Each is a gradient from a light tone to a slightly dimmer one.
export const accents: Record<AccentKey, Pal> = {
  blue: { name: 'Ocean Blue', dark: ['#69B4FF', '#3563D8'], light: ['#3B8CF5', '#2850C8'], onDark: '#FFFFFF', onLight: '#FFFFFF', linkDark: '#FFC46B', linkLight: '#B4540A' },
  violet: { name: 'Violet', dark: ['#B39BFF', '#6D4AE0'], light: ['#8B6CF0', '#5B36CC'], onDark: '#FFFFFF', onLight: '#FFFFFF', linkDark: '#7FE0C0', linkLight: '#0F7A5C' },
  emerald: { name: 'Emerald', dark: ['#4EE0A2', '#14925F'], light: ['#1FB878', '#0E7A4E'], onDark: '#04130C', onLight: '#FFFFFF', linkDark: '#FFC46B', linkLight: '#B4540A' },
  rose: { name: 'Rose', dark: ['#FF8FAE', '#D93A68'], light: ['#EF5A86', '#C2285A'], onDark: '#FFFFFF', onLight: '#FFFFFF', linkDark: '#8FD3FF', linkLight: '#1857C2' },
  amber: { name: 'Sunset', dark: ['#FFC066', '#E8741A'], light: ['#F59A2B', '#D9631A'], onDark: '#1A0E02', onLight: '#FFFFFF', linkDark: '#7AD3F7', linkLight: '#1857C2' },
  teal: { name: 'Teal', dark: ['#4FE3DC', '#1A8F9E'], light: ['#18B7B0', '#0E7482'], onDark: '#03161A', onLight: '#FFFFFF', linkDark: '#FFC46B', linkLight: '#B4540A' },
};
export const accentKeys = Object.keys(accents) as AccentKey[];

const cache = new Map<string, Theme>();
function build(mode: 'dark' | 'light', key: AccentKey, style: StyleKey = 'regular'): Theme {
  const id = mode + key + style;
  const hit = cache.get(id);
  if (hit) return hit;
  const dk = mode === 'dark';
  let th: Theme;
  if (style === 'mono') {
    th = {
      ...(dk ? monoDark : monoLight),
      accent: dk ? '#FFFFFF' : '#000000', accentText: dk ? '#000000' : '#FFFFFF', link: dk ? '#D8D8D8' : '#1A1A1A',
      grad: dk ? ['#FFFFFF', '#C4C4C4'] : ['#3A3A3A', '#000000'], glow: dk ? '#FFFFFF33' : '#00000022', style,
    };
  } else {
    const pal = accents[key];
    const grad = dk ? pal.dark : pal.light;
    th = {
      ...(style === 'glass' ? (dk ? glassDark : glassLight) : dk ? darkBase : lightBase),
      accent: dk ? grad[0] : grad[1], accentText: dk ? pal.onDark : pal.onLight, link: dk ? pal.linkDark : pal.linkLight, grad, glow: grad[0] + '55', style,
    };
  }
  cache.set(id, th);
  return th;
}

export const dark: Theme = build('dark', 'blue');
export const light: Theme = build('light', 'blue');

let accentKey: AccentKey = 'blue';
export const getAccent = () => accentKey;
export function setAccent(k: AccentKey) {
  if (!accents[k]) return;
  accentKey = k;
  subs.forEach((f) => f());
}

export type Appearance = 'System' | 'Dark' | 'Light';
let appearance: Appearance = 'System';
let styleKey: StyleKey = 'regular';
export const getStyle = () => styleKey;
export function setStyle(k: StyleKey) {
  if (!styleNames[k]) return;
  styleKey = k;
  subs.forEach((f) => f());
}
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
  const key = useSyncExternalStore(subscribe, getAccent);
  const st = useSyncExternalStore(subscribe, getStyle);
  const isLight = pref === 'Light' || (pref === 'System' && system === 'light');
  return build(isLight ? 'light' : 'dark', key, st);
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

export type ReaderTheme = {
  name: string;
  bg: string; text: string; head: string; label: string; bar: string; border: string; track: string;
  fill: string; muted: string; btn: string; btnText: string; ring: string; accent: string; sheet: string; chip: string;
  dark: boolean;
};

const darkReader = (name: string, bg: string): ReaderTheme => ({
  name, bg, text: '#D6D6DE', head: '#F5F5F7', label: '#FFC46B', bar: bg === '#000000' ? '#0A0A0A' : '#121217', border: '#26262F',
  track: '#26262F', fill: '#69B4FF', muted: '#9A9AA8', btn: '#69B4FF', btnText: '#06121F', ring: '#3A3A46', accent: '#69B4FF',
  sheet: '#15151B', chip: '#1E1E26', dark: true,
});

const lightReader = (name: string, bg: string, text: string, accent: string, bar: string, border: string, muted: string, sheet: string, chip: string): ReaderTheme => ({
  name, bg, text, head: text, label: accent, bar, border, track: border, fill: accent, muted, btn: accent, btnText: '#FFFFFF', ring: border, accent, sheet, chip, dark: false,
});

// Reader page presets. "custom" starts from night and lets the reader pick their own colors and picture.
export const readerThemes = {
  night: darkReader('Dark', '#0B0B0F'),
  midnight: darkReader('Midnight', '#000000'),
  sepia: lightReader('Sepia', '#F3E9D2', '#3B2F1E', '#8A4B12', '#EADDBF', '#D6C6A0', '#5A4A33', '#EADDBF', '#E0D1AB'),
  classic: lightReader('Classic Paper', '#F6F0E1', '#2B2417', '#7A3E1D', '#EFE6D0', '#DDD1B4', '#6A5C42', '#EFE6D0', '#E6DABB'),
  paper: lightReader('Daylight', '#FFFFFF', '#1B2430', '#D9731A', '#F4F4F6', '#E4E4EA', '#5A6270', '#F4F4F6', '#ECECF1'),
  custom: darkReader('Personal', '#0B0B0F'),
} as const;

export type ReaderThemeKey = keyof typeof readerThemes;

const isDarkHex = (hex: string) => {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0').slice(0, 6), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) < 140;
};

// Resolves the page colors, including the Personal theme with the reader's own colors.
export function resolveReader(s: { theme: ReaderThemeKey; customBg: string; customText: string }): ReaderTheme {
  if (s.theme !== 'custom') return readerThemes[s.theme];
  const dark = isDarkHex(s.customBg);
  const base = dark ? darkReader('Personal', s.customBg) : lightReader('Personal', s.customBg, s.customText, '#C2570C', s.customBg, 'rgba(0,0,0,0.15)', s.customText, s.customBg, 'rgba(0,0,0,0.08)');
  return { ...base, text: s.customText, head: s.customText, bar: dark ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.7)', sheet: dark ? '#15151B' : '#FFFFFF', chip: dark ? '#1E1E26' : '#ECECF1', dark };
}
