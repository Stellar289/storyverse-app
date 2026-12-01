import * as FileSystem from 'expo-file-system';
import { GBook, authorName, coverUrl, epubUrl, shortTitle, txtUrl } from './gutenberg';
import { makeBook, parseFile } from './importer';
import { HEADERS } from './net';
import { Book, addBook, loadBooks } from './store';

export async function findLocal(gid: number): Promise<Book | undefined> {
  const books = await loadBooks();
  return books.find((b) => b.sourceId === `pg${gid}`);
}

type Source = { url: string; ext: 'epub' | 'txt' };

// Several places to try, smallest first. The "noimages" EPUB is much smaller and the app only reads text anyway.
function sources(g: GBook): Source[] {
  const id = g.id;
  const list: Source[] = [{ url: `https://www.gutenberg.org/ebooks/${id}.epub.noimages`, ext: 'epub' }];
  const e = epubUrl(g);
  if (e) list.push({ url: e, ext: 'epub' });
  list.push({ url: `https://www.gutenberg.org/cache/epub/${id}/pg${id}.epub`, ext: 'epub' });
  const tx = txtUrl(g);
  if (tx) list.push({ url: tx, ext: 'txt' });
  list.push({ url: `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`, ext: 'txt' });
  return list.filter((s, i) => list.findIndex((x) => x.url === s.url) === i);
}

const host = (u: string) => u.replace(/^https?:\/\//, '').split('/')[0];

async function looksRight(uri: string, ext: 'epub' | 'txt'): Promise<boolean> {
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

// Downloads a Project Gutenberg book, stores it on the phone and returns it.
export async function downloadBook(g: GBook, onProgress?: (p: number) => void): Promise<Book> {
  const existing = await findLocal(g.id);
  if (existing) return existing;

  const problems: string[] = [];
  for (const src of sources(g)) {
    const dest = `${FileSystem.cacheDirectory}pg${g.id}.${src.ext}`;
    try {
      onProgress?.(0);
      const dl = FileSystem.createDownloadResumable(src.url, dest, { headers: HEADERS }, (p) => {
        if (onProgress && p.totalBytesExpectedToWrite > 0) onProgress(p.totalBytesWritten / p.totalBytesExpectedToWrite);
      });
      const res = await dl.downloadAsync();
      if (!res || res.status !== 200) { problems.push(`${host(src.url)}: error ${res?.status ?? 'none'}`); continue; }
      if (!(await looksRight(res.uri, src.ext))) { problems.push(`${host(src.url)}: not a book file`); continue; }

      const parsed = await parseFile(res.uri, `pg${g.id}.${src.ext}`);
      parsed.title = shortTitle(g.title);
      parsed.author = authorName(g);
      const book = makeBook(parsed);
      book.sourceId = `pg${g.id}`;
      book.coverUrl = coverUrl(g);
      await addBook(book, parsed.chapters);
      return book;
    } catch (e: any) {
      problems.push(`${host(src.url)}: ${String(e?.message ?? e).slice(0, 60)}`);
    } finally {
      FileSystem.deleteAsync(dest, { idempotent: true }).catch(() => {});
    }
  }
  throw new Error(`Could not download this book.\n\n${[...new Set(problems)].slice(0, 4).join('\n')}\n\nTry again, or open Settings, then Connection test.`);
}
