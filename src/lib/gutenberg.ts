// Free book catalogue: Gutendex (open source API over Project Gutenberg, public domain books).
import { coverColors } from '../theme';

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
const cache = new Map<string, Page>();

export async function fetchUrl(url: string): Promise<Page> {
  const hit = cache.get(url);
  if (hit) return hit;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20000);
  try {
    const res = await fetch(url, { signal: ctl.signal });
    if (!res.ok) throw new Error(`Catalogue error ${res.status}`);
    const page = (await res.json()) as Page;
    cache.set(url, page);
    return page;
  } catch (e: any) {
    if (e?.name === 'AbortError') throw new Error('The catalogue took too long to answer.');
    throw new Error('Could not reach the catalogue. Check your connection.');
  } finally {
    clearTimeout(timer);
  }
}

export function fetchBooks(params: { search?: string; topic?: string; page?: number }): Promise<Page> {
  const q = new URLSearchParams({ languages: 'en', copyright: 'false' });
  if (params.search) q.set('search', params.search);
  if (params.topic) q.set('topic', params.topic);
  if (params.page && params.page > 1) q.set('page', String(params.page));
  return fetchUrl(`${BASE}?${q.toString()}`);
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
