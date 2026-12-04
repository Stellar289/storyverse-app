// Free comics from the Internet Archive (public domain and openly shared comic books in CBZ format).
import * as FileSystem from 'expo-file-system';
import { Book, loadBooks, updateBook } from './store';
import { importComic } from './comics';

export type FreeComic = { id: string; title: string; creator: string; year: string; cover: string; file: string; size: number; cat: string };

export const COMIC_SHELVES = ['All', 'Western', 'Superhero', 'Adventure', 'Sci-Fi', 'Horror', 'Funny', 'Classic'];

const HEAD = { 'User-Agent': 'StoryVerse/0.6 (free reading app)' };

let cached: FreeComic[] | null = null;
// The list is bundled with the app (built from the Internet Archive, only items with a CBZ file), so it opens instantly and works offline.
export function allComics(): FreeComic[] {
  if (cached) return cached;
  const rows: any[][] = require('../../assets/comics.json');
  cached = rows.map((r) => ({
    id: r[0], title: r[1], creator: r[2], year: r[3], file: r[4], size: r[5], cat: r[6],
    cover: `https://archive.org/services/img/${r[0]}`,
  }));
  return cached;
}

export function searchComics(text: string, shelf: string): FreeComic[] {
  const q = text.trim().toLowerCase();
  return allComics().filter((c) => (shelf === 'All' || c.cat === shelf) && (!q || `${c.title} ${c.creator} ${c.year}`.toLowerCase().includes(q)));
}

// Finds the CBZ file of an item, downloads it with progress, unpacks it and adds it to the library.
export async function downloadComic(c: FreeComic, onProgress?: (p: number) => void): Promise<Book> {
  const have = (await loadBooks()).find((b) => b.sourceId === `ia-${c.id}`);
  if (have) return have;
  const url = `https://archive.org/download/${encodeURIComponent(c.id)}/${c.file.split('/').map(encodeURIComponent).join('/')}`;
  const dir = `${FileSystem.documentDirectory}tmp/`;
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  const dest = `${dir}comic-${Date.now()}.cbz`;
  try {
    // Saved in app storage (not the cache, which Android can clear mid-download). Checked after every try, retried once.
    let ok = false; let lastErr = '';
    for (let attempt = 0; attempt < 2 && !ok; attempt++) {
      try {
        const dl = FileSystem.createDownloadResumable(url, dest, { headers: HEAD }, (p) => {
          if (onProgress && p.totalBytesExpectedToWrite > 0) onProgress(p.totalBytesWritten / p.totalBytesExpectedToWrite);
        });
        const r = await dl.downloadAsync();
        if (!r || r.status !== 200) { lastErr = `The server answered with error ${r?.status ?? 'none'}.`; continue; }
        const info = await FileSystem.getInfoAsync(dest);
        if (!info.exists || (info as any).size < 2000) { lastErr = 'The file did not finish saving. Check your connection and try again.'; continue; }
        ok = true;
      } catch (e: any) {
        lastErr = /Network|timed out|connection|ENOENT|ECONN/i.test(String(e?.message)) ? 'The connection dropped during the download. Try again on a steadier network.' : String(e?.message ?? e);
      }
    }
    if (!ok) throw new Error(lastErr || 'The download failed.');
    const book = await importComic(dest, c.title + '.cbz');
    const patch = { title: c.title, author: c.creator || 'Comic', sourceId: `ia-${c.id}` };
    await updateBook(book.id, patch);
    return { ...book, ...patch };
  } finally {
    FileSystem.deleteAsync(dest, { idempotent: true }).catch(() => {});
  }
}
