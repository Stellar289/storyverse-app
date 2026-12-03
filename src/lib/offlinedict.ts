// Offline dictionary pack: Webster's 1913 dictionary (public domain), downloaded once in 26 small files.
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Entry } from './dictionary';

const BASE = 'https://github.com/Stellar289/storyverse-app/releases/download/dictionary';
const DIR = `${FileSystem.documentDirectory}dictpack/`;
const FLAG = 'dictpack.ready';
const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');
const shards = new Map<string, Record<string, string>>();
let ready: boolean | null = null;

export async function dictReady(): Promise<boolean> {
  if (ready !== null) return ready;
  try { ready = (await AsyncStorage.getItem(FLAG)) === '1'; } catch { ready = false; }
  return ready;
}

export async function downloadDict(onProgress: (p: number) => void): Promise<void> {
  await FileSystem.makeDirectoryAsync(DIR, { intermediates: true }).catch(() => {});
  for (let i = 0; i < LETTERS.length; i++) {
    const l = LETTERS[i];
    const dest = `${DIR}dict-${l}.json`;
    const info = await FileSystem.getInfoAsync(dest);
    if (!info.exists || (info as any).size < 100) {
      const r = await FileSystem.downloadAsync(`${BASE}/dict-${l}.json`, dest);
      if (r.status !== 200) {
        await FileSystem.deleteAsync(dest, { idempotent: true }).catch(() => {});
        throw new Error(`Could not download part ${l.toUpperCase()} (error ${r.status}). Check your connection and try again.`);
      }
    }
    onProgress((i + 1) / LETTERS.length);
  }
  await AsyncStorage.setItem(FLAG, '1');
  ready = true;
}

export async function removeDict(): Promise<void> {
  await FileSystem.deleteAsync(DIR, { idempotent: true }).catch(() => {});
  await AsyncStorage.removeItem(FLAG).catch(() => {});
  shards.clear();
  ready = false;
}

async function shard(letter: string): Promise<Record<string, string>> {
  const hit = shards.get(letter);
  if (hit) return hit;
  try {
    const raw = await FileSystem.readAsStringAsync(`${DIR}dict-${letter}.json`);
    const j = JSON.parse(raw) as Record<string, string>;
    shards.set(letter, j);
    return j;
  } catch {
    return {};
  }
}

const tidy = (d: string) => d.replace(/^Defn:\s*/i, '').replace(/\s*Defn:\s*/g, ' · ').replace(/\s+/g, ' ').trim();

export async function localLookup(word: string): Promise<Entry | null> {
  if (!(await dictReady()) || !word) return null;
  const s = await shard(word[0]);
  const raw = s[word];
  if (!raw) return null;
  const parts = tidy(raw).split(/ · /).map((x) => x.trim()).filter(Boolean).slice(0, 3);
  return { word, meanings: [{ pos: '', defs: parts.map((def) => ({ def })), synonyms: [] }] };
}
