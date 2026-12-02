// The offline book list bundled with the app (assets/catalog.json, built on GitHub by update-catalog.yml).
// Browsing, genres and search read from it, so they are instant and work without internet.
import type { GBook, Page } from './gutenberg';

// id, title, author ("Last, First"), downloads, subjects, bookshelves, short summary
type Row = [number, string, string, number, string[], string[], string];

export type Mirror = { base: string; coverBase: string; covers: Set<number>; books: Set<number> };
let mir: Mirror | null = null;
// Covers and books copied to this app's own GitHub release (see scripts/mirror-content.mjs).
export function mirror(): Mirror {
  if (mir) return mir;
  try {
    const j = require('../../assets/mirror.json');
    mir = { base: String(j.base || ''), coverBase: String(j.coverBase || ''), covers: new Set<number>(j.covers || []), books: new Set<number>(j.books || []) };
  } catch {
    mir = { base: '', coverBase: '', covers: new Set(), books: new Set() };
  }
  return mir;
}
export const mirrorCover = (id: number) => { const m = mirror(); return m.coverBase && m.covers.has(id) ? `${m.coverBase}/c${id}.jpg` : undefined; };
export const mirrorBook = (id: number) => { const m = mirror(); return m.base && m.books.has(id) ? `${m.base}/b${id}.epub` : undefined; };

const PAGE_SIZE = 32;
let rows: Row[] | null = null;
let hay: string[] = [];
let kw: string[] = [];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

function load(): Row[] {
  if (rows) return rows;
  try {
    const j = require('../../assets/catalog.json');
    rows = Array.isArray(j?.b) ? (j.b as Row[]) : [];
  } catch {
    rows = [];
  }
  hay = rows.map((r) => norm(`${r[1]} ${r[2]}`));
  kw = rows.map((r) => `${r[4].join(' ')} ${r[5].join(' ')}`.toLowerCase());
  return rows;
}

export const localReady = () => load().length >= 100;

const GENRE_PATTERNS: Record<string, RegExp> = {
  fantasy: /fantasy|fairy|myth|legend|magic|folklore/,
  romance: /love stor|romance|courtship|marriage/,
  'science fiction': /science fiction|interplanetary|time travel|utopia|robot|space/,
  mystery: /mystery|detective|crime|murder|sherlock|ghost stor/,
  adventure: /adventure|sea stor|pirate|voyage|explor|western/,
  humor: /humor|humour|satire|comic|wit and/,
  horror: /horror|ghost|gothic|vampire|supernatural|monster|weird/,
  'historical fiction': /historical fiction|historical|war stor|civil war|napoleonic/,
  drama: /drama|plays|tragedy|theater|theatre/,
  poetry: /poetry|poems|poets|verse|sonnet/,
};

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const patternFor = (topic: string) => GENRE_PATTERNS[topic.toLowerCase()] ?? new RegExp(escape(topic.toLowerCase()));

function toBook(r: Row): GBook {
  const [id, title, author, downloads, subjects, shelves, summary] = r;
  return {
    id, title, authors: author ? [{ name: author }] : [], summaries: summary ? [summary] : undefined,
    subjects, bookshelves: shelves, languages: ['en'], download_count: downloads,
    formats: {
      'image/jpeg': mirrorCover(id) ?? `https://www.gutenberg.org/cache/epub/${id}/pg${id}.cover.medium.jpg`,
      'application/epub+zip': `https://www.gutenberg.org/ebooks/${id}.epub3.images`,
    },
  };
}

export type LocalQuery = { search?: string; topic?: string; page: number };

export function localQuery(q: LocalQuery): Page {
  const all = load();
  let idx: number[] = [];
  for (let i = 0; i < all.length; i++) idx.push(i);

  if (q.topic) {
    const re = patternFor(q.topic);
    idx = idx.filter((i) => re.test(kw[i]));
  }

  const query = q.search ? norm(q.search) : '';
  if (query) {
    const tokens = query.split(' ');
    const scored: [number, number][] = [];
    for (const i of idx) {
      const h = hay[i];
      if (!tokens.every((t) => h.includes(t))) continue;
      const title = norm(all[i][1]);
      let score = 0;
      if (title === query) score += 6;
      else if (title.startsWith(query)) score += 4;
      else if (title.includes(query)) score += 2;
      scored.push([i, score]);
    }
    // best match first; ties keep the popularity order the list already has
    scored.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    idx = scored.map((s) => s[0]);
  }

  const start = (q.page - 1) * PAGE_SIZE;
  const slice = idx.slice(start, start + PAGE_SIZE);
  const more = start + PAGE_SIZE < idx.length;
  return {
    count: idx.length,
    next: more ? `local:${encodeURIComponent(JSON.stringify({ search: q.search, topic: q.topic, page: q.page + 1 }))}` : null,
    results: slice.map((i) => toBook(all[i])),
  };
}

export function localFromUrl(url: string): Page {
  return localQuery(JSON.parse(decodeURIComponent(url.slice(6))) as LocalQuery);
}

export type AuthorInfo = { name: string; display: string; books: number; reads: number };

// The most-read authors in the bundled list, for the Home "Authors" row.
export function topAuthors(n = 12): AuthorInfo[] {
  const all = load();
  const map = new Map<string, AuthorInfo>();
  for (const r of all) {
    const raw = r[2];
    if (!raw || /unknown|anonymous|various/i.test(raw)) continue;
    const cur = map.get(raw) ?? { name: raw, display: raw.includes(',') ? raw.split(',').reverse().map((x) => x.trim()).join(' ') : raw, books: 0, reads: 0 };
    cur.books += 1;
    cur.reads += r[3];
    map.set(raw, cur);
  }
  return [...map.values()].sort((a, b) => b.reads - a.reads).slice(0, n);
}
