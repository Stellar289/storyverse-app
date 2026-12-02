// More free books, from Open Library and the Internet Archive. Only titles that Open Library marks as publicly
// available (public-domain or openly licensed scans) are requested, never borrow-only or paid books.
import * as FileSystem from 'expo-file-system';
import { fetchTo, looksRight } from './download';
import { makeBook, parseFile } from './importer';
import { HEADERS } from './net';
import { Book, addBook, loadBooks } from './store';

export type ArchiveBook = { ia: string; title: string; author: string; year?: number; cover?: string };

export async function searchArchive(q: string, page = 1): Promise<ArchiveBook[]> {
  const params = new URLSearchParams({
    q, page: String(page), limit: '20', language: 'eng', has_fulltext: 'true', ebook_access: 'public',
    fields: 'title,author_name,cover_i,ia,first_publish_year',
  });
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20000);
  try {
    const res = await fetch(`https://openlibrary.org/search.json?${params}`, { signal: ctl.signal, headers: HEADERS });
    if (!res.ok) throw new Error(`Open Library answered with error ${res.status}.`);
    const j = await res.json();
    const out: ArchiveBook[] = [];
    for (const d of j.docs ?? []) {
      const ia = (d.ia ?? []).find((x: string) => /^[A-Za-z0-9._-]+$/.test(x));
      if (!ia || !d.title) continue;
      out.push({
        ia, title: String(d.title), author: (d.author_name ?? ['Unknown author'])[0], year: d.first_publish_year,
        cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg?default=false` : undefined,
      });
    }
    return out;
  } catch (e: any) {
    if (e?.name === 'AbortError') throw new Error('Open Library took too long to answer.');
    throw e instanceof Error ? e : new Error('Could not reach Open Library.');
  } finally {
    clearTimeout(timer);
  }
}

export async function findArchiveLocal(ia: string): Promise<Book | undefined> {
  return (await loadBooks()).find((b) => b.sourceId === `ia:${ia}`);
}

export async function downloadArchive(b: ArchiveBook, onProgress?: (p: number) => void): Promise<Book> {
  const existing = await findArchiveLocal(b.ia);
  if (existing) return existing;
  const tries: { url: string; ext: 'epub' | 'txt' }[] = [
    { url: `https://archive.org/download/${b.ia}/${b.ia}.epub`, ext: 'epub' },
    { url: `https://archive.org/download/${b.ia}/${b.ia}_djvu.txt`, ext: 'txt' },
  ];
  const problems: string[] = [];
  for (const src of tries) {
    const dest = `${FileSystem.cacheDirectory}ia-${Date.now()}.${src.ext}`;
    try {
      const status = await fetchTo(src.url, dest, onProgress);
      if (status !== 200) { problems.push(`${src.ext}: ${status === null ? 'no answer' : `error ${status}`}`); continue; }
      if (!(await looksRight(dest, src.ext))) { problems.push(`${src.ext}: not a book file`); continue; }
      const parsed = await parseFile(dest, `${b.ia}.${src.ext}`);
      parsed.title = b.title.split(/[:;]/)[0].trim();
      parsed.author = b.author;
      const book = makeBook(parsed);
      book.sourceId = `ia:${b.ia}`;
      book.coverUrl = b.cover;
      await addBook(book, parsed.chapters);
      return book;
    } catch (e: any) {
      problems.push(`${src.ext}: ${String(e?.message ?? e).slice(0, 60)}`);
    } finally {
      FileSystem.deleteAsync(dest, { idempotent: true }).catch(() => {});
    }
  }
  throw new Error(`Could not download this book (${problems.join(', ')}). Some scans have no readable text file.`);
}
