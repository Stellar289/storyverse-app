import * as FileSystem from 'expo-file-system';
import { GBook, authorName, coverUrl, epubUrl, shortTitle, txtUrl } from './gutenberg';
import { makeBook, parseFile } from './importer';
import { Book, addBook, loadBooks } from './store';

export async function findLocal(gid: number): Promise<Book | undefined> {
  const books = await loadBooks();
  return books.find((b) => b.sourceId === `pg${gid}`);
}

// Downloads a Project Gutenberg book, stores it on the phone and returns it.
export async function downloadBook(g: GBook, onProgress?: (p: number) => void): Promise<Book> {
  const existing = await findLocal(g.id);
  if (existing) return existing;

  const epub = epubUrl(g);
  const url = epub ?? txtUrl(g);
  if (!url) throw new Error('No readable file is available for this book.');
  const name = `pg${g.id}.${epub ? 'epub' : 'txt'}`;
  const dest = `${FileSystem.cacheDirectory}${name}`;

  const dl = FileSystem.createDownloadResumable(url, dest, {}, (p) => {
    if (onProgress && p.totalBytesExpectedToWrite > 0) {
      onProgress(p.totalBytesWritten / p.totalBytesExpectedToWrite);
    }
  });
  const res = await dl.downloadAsync();
  if (!res || res.status !== 200) throw new Error('The download failed. Please try again.');

  try {
    const parsed = await parseFile(res.uri, name);
    parsed.title = shortTitle(g.title);
    parsed.author = authorName(g);
    const book = makeBook(parsed);
    book.sourceId = `pg${g.id}`;
    book.coverUrl = coverUrl(g);
    await addBook(book, parsed.chapters);
    return book;
  } finally {
    FileSystem.deleteAsync(dest, { idempotent: true }).catch(() => {});
  }
}
