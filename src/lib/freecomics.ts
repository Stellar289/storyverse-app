// Free comics from the Internet Archive (public domain and openly shared comic books in CBZ format).
import * as FileSystem from 'expo-file-system';
import { Book, loadBooks, updateBook } from './store';
import { importComic } from './comics';

export type FreeComic = { id: string; title: string; creator: string; year: string; downloads: number; cover: string };

export const COMIC_SHELVES = [
  { name: 'Popular', q: '' },
  { name: 'Golden Age', q: 'golden age' },
  { name: 'Superhero', q: 'superhero' },
  { name: 'Adventure', q: 'adventure' },
  { name: 'Horror', q: 'horror' },
  { name: 'Western', q: 'western' },
  { name: 'Sci-Fi', q: 'science fiction' },
  { name: 'Romance', q: 'romance' },
  { name: 'Funny', q: 'funny animals' },
  { name: 'War', q: 'war' },
];

const COLLECTIONS = 'collection:(digitalcomicmuseum)';
const PAGE = 24;
const HEAD = { 'User-Agent': 'StoryVerse/0.6 (free reading app)' };
const clean = (s: string) => s.replace(/["\\()]/g, ' ').replace(/\s+/g, ' ').trim();
const one = (v: any): string => (Array.isArray(v) ? String(v[0] ?? '') : v == null ? '' : String(v));

async function ask(q: string, page: number, sort: string): Promise<FreeComic[]> {
  const url = 'https://archive.org/advancedsearch.php?q=' + encodeURIComponent(q) +
    '&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=year&fl[]=downloads' +
    `&sort[]=${encodeURIComponent(sort)}&rows=${PAGE}&page=${page}&output=json`;
  const res = await fetch(url, { headers: HEAD });
  if (!res.ok) throw new Error(`The comics library answered with error ${res.status}.`);
  const j = await res.json();
  const docs: any[] = j?.response?.docs ?? [];
  return docs.map((d) => ({
    id: one(d.identifier), title: one(d.title) || one(d.identifier), creator: one(d.creator), year: one(d.year),
    downloads: Number(d.downloads) || 0, cover: `https://archive.org/services/img/${one(d.identifier)}`,
  })).filter((d) => d.id);
}

// Searches free comics. Only items that have a CBZ file are asked for; if that filter finds nothing, a wider search is used.
export async function searchComics(text: string, page = 1): Promise<FreeComic[]> {
  const t = clean(text);
  const words = t ? ` AND (title:(${t}) OR creator:(${t}) OR subject:(${t}))` : '';
  const sort = t ? 'downloads desc' : 'downloads desc';
  const strict = `${COLLECTIONS} AND format:("Comic Book ZIP")${words}`;
  const out = await ask(strict, page, sort);
  if (out.length || page > 1) return out;
  return ask(`${COLLECTIONS}${words}`, page, sort);
}

const MAX = 90 * 1024 * 1024;

// Finds the CBZ file of an item, downloads it with progress, unpacks it and adds it to the library.
export async function downloadComic(c: FreeComic, onProgress?: (p: number) => void): Promise<Book> {
  const have = (await loadBooks()).find((b) => b.sourceId === `ia-${c.id}`);
  if (have) return have;
  const mres = await fetch(`https://archive.org/metadata/${encodeURIComponent(c.id)}`, { headers: HEAD });
  if (!mres.ok) throw new Error(`Could not read this comic's details (error ${mres.status}).`);
  const meta = await mres.json();
  const files: { name: string; size?: string }[] = (meta?.files ?? []).filter((f: any) => /\.cbz$/i.test(f.name));
  if (!files.length) throw new Error('This item has no CBZ file the app can open yet. Try another one.');
  files.sort((a, b) => Number(a.size || 0) - Number(b.size || 0));
  const f = files[0];
  if (Number(f.size || 0) > MAX) throw new Error('This comic file is very large for a phone (over 90 MB). Try another one.');
  const url = `https://archive.org/download/${encodeURIComponent(c.id)}/${f.name.split('/').map(encodeURIComponent).join('/')}`;
  const dest = `${FileSystem.cacheDirectory}comic-${Date.now()}.cbz`;
  try {
    const dl = FileSystem.createDownloadResumable(url, dest, { headers: HEAD }, (p) => {
      if (onProgress && p.totalBytesExpectedToWrite > 0) onProgress(p.totalBytesWritten / p.totalBytesExpectedToWrite);
    });
    const r = await dl.downloadAsync();
    if (!r || r.status !== 200) throw new Error(`The download failed (error ${r?.status ?? 'none'}).`);
    const book = await importComic(dest, c.title + '.cbz');
    const patch = { title: c.title, author: c.creator || 'Comic', sourceId: `ia-${c.id}` };
    await updateBook(book.id, patch);
    return { ...book, ...patch };
  } finally {
    FileSystem.deleteAsync(dest, { idempotent: true }).catch(() => {});
  }
}
