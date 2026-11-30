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

export const useTheme = (): Theme =>
  useColorScheme() === 'light' ? light : dark;

// Placeholder cover colors until real artwork exists.
export const coverColors = [
  '#B4452F', '#2E5AA8', '#6B3A82', '#1F6F6B', '#8A2F4B', '#3A7D44',
];
