// Comic books in CBZ format (a ZIP of page pictures). Pages are unpacked once and kept on the phone.
import * as FileSystem from 'expo-file-system';
import JSZip from 'jszip';
import { coverColors } from '../theme';
import { Book, addBook } from './store';

export const isComicFile = (name: string) => /\.cbz$/i.test(name);
export const comicDir = (id: string) => `${FileSystem.documentDirectory}comics/${id}/`;

const natural = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });

export async function importComic(uri: string, fileName: string): Promise<Book> {
  const b64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  const zip = await JSZip.loadAsync(b64, { base64: true });
  const names = Object.keys(zip.files)
    .filter((n) => !zip.files[n].dir && /\.(jpe?g|png|webp|gif)$/i.test(n) && !/(^|\/)(__MACOSX|\.)/.test(n))
    .sort(natural);
  if (!names.length) throw new Error('This comic file has no readable pages.');
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const dir = comicDir(id);
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  for (let i = 0; i < names.length; i++) {
    const ext = (/\.(\w+)$/.exec(names[i])?.[1] ?? 'jpg').toLowerCase();
    const data = await zip.files[names[i]].async('base64');
    await FileSystem.writeAsStringAsync(`${dir}${String(i).padStart(4, '0')}.${ext}`, data, { encoding: FileSystem.EncodingType.Base64 });
  }
  const title = fileName.replace(/\.cbz$/i, '').replace(/[_]+/g, ' ').trim() || 'Comic';
  let h = 0;
  for (const ch of title) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const first = (await FileSystem.readDirectoryAsync(dir)).sort()[0];
  const book: Book = {
    id, title, author: 'Comic', chapterCount: names.length, words: 0, color: coverColors[h % coverColors.length],
    addedAt: Date.now(), chapter: 0, scroll: 0, bookmarks: [], category: 'Comic', comicPages: names.length, coverUrl: `${dir}${first}`,
  };
  await addBook(book, [{ title: 'Pages', paras: [] }]);
  return book;
}

export async function comicPages(id: string): Promise<string[]> {
  const dir = comicDir(id);
  const files = (await FileSystem.readDirectoryAsync(dir)).sort();
  return files.map((f) => dir + f);
}
