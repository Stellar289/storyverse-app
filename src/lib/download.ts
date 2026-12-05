import * as FileSystem from 'expo-file-system';
import { GBook, authorName, coverUrl, synopsis, epubUrl, shortTitle, txtUrl } from './gutenberg';
import { makeBook, parseFile } from './importer';
import { HEADERS } from './net';
import { Book, addBook, loadBooks } from './store';
import { mirrorBook } from './catalog';

export async function findLocal(gid: number): Promise<Book | undefined> {
  const books = await loadBooks();
  return books.find((b) => b.sourceId === `pg${gid}`);
}

type Source = { url: string; ext: 'epub' | 'txt' };

// Project Gutenberg's main site sometimes refuses apps (error 503), so the same book is also
// tried from the public mirror sites, as plain text.
export const MIRRORS = [
  'https://gutenberg.pglaf.org',
  'https://mirror.csclub.uwaterloo.ca/gutenberg',
  'https://www.mirrorservice.org/sites/ftp.ibiblio.org/pub/docs/books/gutenberg',
];

export const mirrorDir = (id: number) =>
  id < 10 ? `0/${id}` : `${String(id).slice(0, -1).split('').join('/')}/${id}`;

function sources(g: GBook): Source[] {
  const id = g.id;
  const list: Source[] = [];
  const own = mirrorBook(id);
  if (own) list.push({ url: own, ext: 'epub' });
  list.push({ url: `https://www.gutenberg.org/ebooks/${id}.epub.noimages`, ext: 'epub' });
  const e = epubUrl(g);
  if (e) list.push({ url: e, ext: 'epub' });
  list.push({ url: `https://www.gutenberg.org/cache/epub/${id}/pg${id}.epub`, ext: 'epub' });
  for (const m of MIRRORS) {
    for (const f of [`${id}-0.txt`, `${id}.txt`, `${id}-8.txt`]) {
      list.push({ url: `${m}/${mirrorDir(id)}/${f}`, ext: 'txt' });
    }
  }
  const tx = txtUrl(g);
  if (tx) list.push({ url: tx, ext: 'txt' });
  list.push({ url: `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`, ext: 'txt' });
  return list.filter((s, i) => list.findIndex((x) => x.url === s.url) === i);
}

const host = (u: string) => u.replace(/^https?:\/\//, '').split('/')[0];

export async function looksRight(uri: string, ext: 'epub' | 'txt'): Promise<boolean> {
  try {
    if (ext === 'epub') {
      const head = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64, position: 0, length: 4 });
      return head.startsWith('UEs'); // "PK", the start of every zip/EPUB file
    }
    const head = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.UTF8, position: 0, length: 300 });
    return !/<html|<!doctype/i.test(head);
  } catch {
    return false;
  }
}

// Download with a time limit, so one dead server cannot hold everything up.
export async function fetchTo(url: string, dest: string, onProgress?: (p: number) => void): Promise<number | null> {
  const dl = FileSystem.createDownloadResumable(url, dest, { headers: HEADERS }, (p) => {
    if (onProgress && p.totalBytesExpectedToWrite > 0) onProgress(p.totalBytesWritten / p.totalBytesExpectedToWrite);
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<null>((resolve) => {
    timer = setTimeout(() => { dl.pauseAsync().catch(() => {}); resolve(null); }, 40000);
  });
  try {
    const res = await Promise.race([dl.downloadAsync().then((r) => (r ? r.status : -1)), limit]);
    return res;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// Downloads a Project Gutenberg book, stores it on the phone and returns it.
export async function downloadBook(g: GBook, onProgress?: (p: number) => void): Promise<Book> {
  const existing = await findLocal(g.id);
  if (existing) return existing;

  const problems: string[] = [];
  const refused = new Set<string>(); // hosts that already said no
  for (const src of sources(g)) {
    const h = host(src.url);
    if (refused.has(h)) continue;
    const dest = `${FileSystem.cacheDirectory}pg${g.id}.${src.ext}`;
    try {
      onProgress?.(0);
      const status = await fetchTo(src.url, dest, onProgress);
      if (status === null) { problems.push(`${h}: no answer`); refused.add(h); continue; }
      if (status !== 200) {
        problems.push(`${h}: error ${status}`);
        if (status !== 404) refused.add(h); // 404 only means this file name is not there
        continue;
      }
      if (!(await looksRight(dest, src.ext))) { problems.push(`${h}: not a book file`); continue; }

      const parsed = await parseFile(dest, `pg${g.id}.${src.ext}`);
      parsed.title = shortTitle(g.title);
      parsed.author = authorName(g);
      const book = makeBook(parsed);
      book.sourceId = `pg${g.id}`;
      book.coverUrl = coverUrl(g);
      book.synopsis = synopsis(g);
      await addBook(book, parsed.chapters);
      return book;
    } catch (e: any) {
      problems.push(`${h}: ${String(e?.message ?? e).slice(0, 60)}`);
    } finally {
      FileSystem.deleteAsync(dest, { idempotent: true }).catch(() => {});
    }
  }
  throw new Error(`Could not download this book.\n\n${[...new Set(problems)].slice(0, 5).join('\n')}\n\nOpen Settings, then Connection test, and share the result.`);
}
