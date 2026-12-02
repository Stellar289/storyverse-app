// Free book catalogue: Gutendex (open source API over Project Gutenberg, public domain books).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { coverColors } from '../theme';
import { localFromUrl, localQuery, localReady } from './catalog';
import { HEADERS } from './net';

export type GBook = {
  id: number;
  title: string;
  authors: { name: string }[];
  summaries?: string[];
  subjects: string[];
  bookshelves: string[];
  languages: string[];
  download_count: number;
  formats: Record<string, string>;
};

export type Page = { count: number; next: string | null; results: GBook[] };

const BASE = 'https://gutendex.com/books/';
const mem = new Map<string, Page>();
const TTL = 12 * 3600 * 1000;
const MAX_CACHED = 24;

// Keep only what the app uses, so saved pages stay small.
function slim(b: GBook): GBook {
  const f: Record<string, string> = {};
  for (const [k, v] of Object.entries(b.formats ?? {})) {
    if (k === 'application/epub+zip' || k === 'image/jpeg' || k.startsWith('text/plain')) f[k] = v;
  }
  return {
    id: b.id, title: b.title, authors: (b.authors ?? []).slice(0, 2).map((x) => ({ name: x.name })),
    summaries: b.summaries?.slice(0, 1), subjects: (b.subjects ?? []).slice(0, 6),
    bookshelves: (b.bookshelves ?? []).slice(0, 6), languages: b.languages ?? [],
    download_count: b.download_count ?? 0, formats: f,
  };
}

async function readCache(url: string, anyAge: boolean): Promise<Page | null> {
  try {
    const raw = await AsyncStorage.getItem(`gx:${url}`);
    if (!raw) return null;
    const { t, page } = JSON.parse(raw) as { t: number; page: Page };
    return anyAge || Date.now() - t < TTL ? page : null;
  } catch {
    return null;
  }
}

async function writeCache(url: string, page: Page) {
  try {
    await AsyncStorage.setItem(`gx:${url}`, JSON.stringify({ t: Date.now(), page }));
    const raw = await AsyncStorage.getItem('gx:index');
    const idx: string[] = raw ? JSON.parse(raw) : [];
    const all = [url, ...idx.filter((x) => x !== url)];
    const drop = all.slice(MAX_CACHED);
    await AsyncStorage.setItem('gx:index', JSON.stringify(all.slice(0, MAX_CACHED)));
    if (drop.length) await AsyncStorage.multiRemove(drop.map((x) => `gx:${x}`));
  } catch { /* the cache is optional */ }
}

async function once(url: string, ms: number): Promise<Page> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctl.signal, headers: { ...HEADERS, Accept: 'application/json' } });
    if (!res.ok) throw new Error(`The catalogue answered with error ${res.status}.`);
    const page = (await res.json()) as Page;
    return { count: page.count, next: page.next, results: page.results.map(slim) };
  } catch (e: any) {
    if (e?.name === 'AbortError') throw new Error('The catalogue is slow right now. Please try again.');
    if (e instanceof Error && e.message.startsWith('The catalogue')) throw e;
    throw new Error('Could not reach the catalogue. Check your connection.');
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchUrl(url: string): Promise<Page> {
  if (url.startsWith('local:')) return localFromUrl(url);
  const hit = mem.get(url) ?? (await readCache(url, false));
  if (hit) { mem.set(url, hit); return hit; }
  try {
    // searches and genre lists are the slow queries: give them one longer try instead of two
    const slow = url.includes('search=') || url.includes('topic=');
    let page: Page;
    if (slow) page = await once(url, 25000);
    else { try { page = await once(url, 15000); } catch { page = await once(url, 15000); } }
    mem.set(url, page);
    writeCache(url, page);
    return page;
  } catch (e) {
    const old = await readCache(url, true); // better an old list than nothing
    if (old) return old;
    throw e;
  }
}

function onlineBooks(params: { search?: string; topic?: string; page?: number }): Promise<Page> {
  const q = new URLSearchParams({ languages: 'en' });
  if (params.search) q.set('search', params.search);
  if (params.topic) q.set('topic', params.topic);
  if (params.page && params.page > 1) q.set('page', String(params.page));
  return fetchUrl(`${BASE}?${q.toString()}`);
}

// Reads the bundled catalogue first (instant, works offline). A search that finds only a few books there
// also asks the online catalogue for rarer titles, but never waits for it for long.
export async function fetchBooks(params: { search?: string; topic?: string; page?: number }): Promise<Page> {
  const page = params.page ?? 1;
  if (!localReady()) return onlineBooks(params);
  const local = localQuery({ search: params.search, topic: params.topic, page });
  if (params.search && page === 1 && local.results.length < 8) {
    try {
      const online = await Promise.race([
        onlineBooks(params),
        new Promise<never>((_, no) => setTimeout(() => no(new Error('slow')), 12000)),
      ]);
      const have = new Set(local.results.map((b) => b.id));
      const extra = online.results.filter((b) => !have.has(b.id));
      return { count: local.count + extra.length, next: local.next, results: [...local.results, ...extra] };
    } catch { /* the bundled results are enough */ }
  }
  return local;
}

export const shortTitle = (t: string) => t.split(/[;:]/)[0].trim();

export function authorName(b: GBook): string {
  const raw = b.authors[0]?.name;
  if (!raw) return 'Unknown author';
  const i = raw.indexOf(',');
  return i < 0 ? raw : `${raw.slice(i + 1).trim()} ${raw.slice(0, i).trim()}`;
}

export const coverUrl = (b: GBook): string | undefined => b.formats['image/jpeg'];

export function colorFor(id: number): string {
  return coverColors[id % coverColors.length];
}

export function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
  return String(n);
}

export function tags(b: GBook): string[] {
  const shelves = b.bookshelves.map((s) => s.replace(/^Category:\s*/i, '')).filter(Boolean);
  const subj = b.subjects.map((s) => s.split(' -- ')[0]).filter(Boolean);
  return [...new Set([...shelves, ...subj])].slice(0, 3);
}

export function synopsis(b: GBook): string {
  const s = b.summaries?.[0]?.replace(/\(This is an automatically generated summary\.?\)/i, '').trim();
  if (s) return s;
  const topics = tags(b);
  return topics.length ? `A public domain classic. Subjects: ${topics.join(', ')}.` : 'A public domain classic from Project Gutenberg.';
}

export function epubUrl(b: GBook): string | undefined {
  return b.formats['application/epub+zip'];
}
export function txtUrl(b: GBook): string | undefined {
  const k = Object.keys(b.formats).find((x) => x.startsWith('text/plain'));
  return k ? b.formats[k] : undefined;
}
