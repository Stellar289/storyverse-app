import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { AccentKey, Appearance, StyleKey, setAccent, setAppearance, setStyle } from '../theme';

export const APP_VERSION = '1.2.0';

export type AppSettings = {
  appearance: Appearance;
  name: string;
  dailyMinutes: number; // reading goal
  dailyWords: number; // writing goal
  genres: string[]; // favorite genre names
  onboarded: boolean;
  since: number; // when the app was first used
  accent: AccentKey; // chosen color theme
  style: StyleKey; // regular, glass, or black and white
  avatar?: string; // profile picture (local file)
  cover?: string; // profile cover picture (local file)
  bio: string;
  handle: string;
  lock: boolean; // ask for fingerprint, face or phone passcode when opening the app
};

export const defaultApp: AppSettings = {
  appearance: 'System', name: 'Reader', dailyMinutes: 30, dailyWords: 500, genres: [], onboarded: false, since: 0, accent: 'blue', style: 'regular', bio: '', handle: '', lock: false,
};

const KEY = 'sv.app';

export async function loadApp(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const s = { ...defaultApp, ...(raw ? JSON.parse(raw) : {}) } as AppSettings;
    setAppearance(s.appearance);
    setAccent(s.accent);
    setStyle(s.style ?? 'regular');
    return s;
  } catch {
    return defaultApp;
  }
}

export async function saveApp(patch: Partial<AppSettings>): Promise<AppSettings> {
  const next = { ...(await loadApp()), ...patch };
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  if (patch.appearance) setAppearance(patch.appearance);
  if (patch.accent) setAccent(patch.accent);
  if (patch.style) setStyle(patch.style);
  return next;
}

async function dirSize(dir: string): Promise<number> {
  try {
    let n = 0;
    for (const f of await FileSystem.readDirectoryAsync(dir)) {
      const i = await FileSystem.getInfoAsync(dir + f);
      if (i.exists) n += i.size;
    }
    return n;
  } catch {
    return 0;
  }
}

export async function storageUsed(): Promise<number> {
  const base = FileSystem.documentDirectory;
  return (await dirSize(`${base}books/`)) + (await dirSize(`${base}studio/`));
}

export function formatBytes(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)} GB`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)} MB`;
  if (n >= 1e3) return `${Math.round(n / 1e3)} KB`;
  return `${n} B`;
}
