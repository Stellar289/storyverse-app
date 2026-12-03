// Word lookup. Definitions come from the free Dictionary API (api.dictionaryapi.dev) and are kept on the phone,
// so a word that was looked up once keeps working offline.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HEADERS } from './net';
import { dictReady, localLookup } from './offlinedict';

export type Meaning = { pos: string; defs: { def: string; example?: string }[]; synonyms: string[] };
export type Entry = { word: string; phonetic?: string; audio?: string; meanings: Meaning[] };

export const cleanWord = (w: string) =>
  w.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, '').replace(/['’]s$/, '');

const CACHE = 'dict:';

async function fetchEntry(word: string, ms = 12000): Promise<Entry | null> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, { signal: ctl.signal, headers: HEADERS });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Dictionary error ${res.status}`);
    const j = (await res.json()) as any[];
    const first = j[0];
    if (!first) return null;
    const ph = (first.phonetics ?? []).find((p: any) => p.text) ?? {};
    const audio = (first.phonetics ?? []).find((p: any) => p.audio)?.audio as string | undefined;
    const meanings: Meaning[] = [];
    for (const e of j) {
      for (const m of e.meanings ?? []) {
        const syn = new Set<string>(m.synonyms ?? []);
        const defs = (m.definitions ?? []).slice(0, 3).map((d: any) => {
          (d.synonyms ?? []).forEach((x: string) => syn.add(x));
          return { def: String(d.definition), example: d.example ? String(d.example) : undefined };
        });
        meanings.push({ pos: String(m.partOfSpeech ?? ''), defs, synonyms: [...syn].slice(0, 8) });
      }
    }
    return { word: first.word ?? word, phonetic: first.phonetic ?? ph.text, audio, meanings: meanings.slice(0, 4) };
  } finally {
    clearTimeout(timer);
  }
}

// Plain endings that the dictionary does not list on their own ("walked", "boxes", "quickly").
function variants(w: string): string[] {
  const out = [w];
  if (w.endsWith('ies')) out.push(`${w.slice(0, -3)}y`);
  if (w.endsWith('es')) out.push(w.slice(0, -2));
  if (w.endsWith('s')) out.push(w.slice(0, -1));
  if (w.endsWith('ed')) out.push(w.slice(0, -2), w.slice(0, -1));
  if (w.endsWith('ing')) out.push(w.slice(0, -3), `${w.slice(0, -3)}e`);
  if (w.endsWith('ly')) out.push(w.slice(0, -2));
  return [...new Set(out)].filter((x) => x.length > 2);
}

export type LookupResult = { entry: Entry | null; offline: boolean };

export async function lookup(raw: string): Promise<LookupResult> {
  const word = cleanWord(raw);
  if (!word) return { entry: null, offline: false };
  try {
    const hit = await AsyncStorage.getItem(CACHE + word);
    if (hit) return { entry: JSON.parse(hit) as Entry, offline: false };
  } catch { /* fall through to the network */ }
  let offline = false;
  const pack = await dictReady();
  for (const v of variants(word)) {
    try {
      const e = await fetchEntry(v, pack ? 4000 : 12000);
      if (e) {
        AsyncStorage.setItem(CACHE + word, JSON.stringify(e)).catch(() => {});
        return { entry: e, offline: false };
      }
    } catch {
      offline = true;
      break;
    }
  }
  if (pack) {
    for (const v of variants(word)) {
      const e = await localLookup(v);
      if (e) return { entry: e, offline: false };
    }
  }
  return { entry: null, offline };
}
