import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';

export type Chapter = { title: string; paras: string[] };

export type Bookmark = { chapter: number; scroll: number };

export type Book = {
  id: string;
  title: string;
  author: string;
  chapterCount: number;
  words: number;
  color: string;
  addedAt: number;
  lastReadAt?: number;
  chapter: number; // current chapter index
  scroll: number; // 0 to 1 inside the current chapter
  finished?: boolean;
  sourceId?: string; // for example pg84 for Project Gutenberg book 84
  coverUrl?: string;
  bookmarks: Bookmark[];
};

export type ReaderSettings = {
  fontSize: number; // 14 to 26
  font: 'Literata' | 'Rubik' | 'Serif';
  theme: 'night' | 'sepia' | 'paper';
};

export const defaultSettings: ReaderSettings = { fontSize: 17, font: 'Literata', theme: 'night' };

const BOOKS_KEY = 'sv.books';
const SETTINGS_KEY = 'sv.reader';
const STATS_KEY = 'sv.stats';

const dir = () => `${FileSystem.documentDirectory}books/`;
const fileFor = (id: string) => `${dir()}${id}.json`;

export async function loadBooks(): Promise<Book[]> {
  try {
    const raw = await AsyncStorage.getItem(BOOKS_KEY);
    return raw ? (JSON.parse(raw) as Book[]) : [];
  } catch {
    return [];
  }
}

async function saveBooks(books: Book[]) {
  await AsyncStorage.setItem(BOOKS_KEY, JSON.stringify(books));
}

export async function addBook(book: Book, chapters: Chapter[]) {
  await FileSystem.makeDirectoryAsync(dir(), { intermediates: true });
  await FileSystem.writeAsStringAsync(fileFor(book.id), JSON.stringify(chapters));
  const books = await loadBooks();
  await saveBooks([book, ...books]);
}

export async function loadChapters(id: string): Promise<Chapter[]> {
  const raw = await FileSystem.readAsStringAsync(fileFor(id));
  return JSON.parse(raw) as Chapter[];
}

export async function updateBook(id: string, patch: Partial<Book>) {
  const books = await loadBooks();
  await saveBooks(books.map((b) => (b.id === id ? { ...b, ...patch } : b)));
}

export async function deleteBook(id: string) {
  const books = await loadBooks();
  await saveBooks(books.filter((b) => b.id !== id));
  await FileSystem.deleteAsync(fileFor(id), { idempotent: true });
}

export async function loadSettings(): Promise<ReaderSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    return raw ? { ...defaultSettings, ...JSON.parse(raw) } : defaultSettings;
  } catch {
    return defaultSettings;
  }
}

export async function saveSettings(s: ReaderSettings) {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

export async function getReadingMinutes(): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(STATS_KEY);
    return raw ? (JSON.parse(raw).minutes as number) : 0;
  } catch {
    return 0;
  }
}

const DAYS_KEY = 'sv.readdays';

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

async function loadDays(): Promise<Record<string, number>> {
  try {
    const raw = await AsyncStorage.getItem(DAYS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export async function addReadingMinutes(m: number) {
  const total = (await getReadingMinutes()) + m;
  await AsyncStorage.setItem(STATS_KEY, JSON.stringify({ minutes: total }));
  const days = await loadDays();
  const k = dayKey();
  days[k] = (days[k] ?? 0) + m;
  const keep = Object.keys(days).sort().slice(-120); // about the last four months
  const trimmed: Record<string, number> = {};
  keep.forEach((x) => { trimmed[x] = days[x]; });
  await AsyncStorage.setItem(DAYS_KEY, JSON.stringify(trimmed));
}

export async function readingToday(): Promise<number> {
  return (await loadDays())[dayKey()] ?? 0;
}

// Days in a row with some reading, counting back from today (or yesterday if you have not read yet today).
export async function readingStreak(): Promise<number> {
  const days = await loadDays();
  const d = new Date();
  if ((days[dayKey(d)] ?? 0) < 1) d.setDate(d.getDate() - 1);
  let n = 0;
  while ((days[dayKey(d)] ?? 0) >= 1) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// Last seven days (oldest first) with minutes read, for the weekly streak row.
export async function lastDays(n = 7): Promise<{ label: string; minutes: number; today: boolean }[]> {
  const days = await loadDays();
  const out: { label: string; minutes: number; today: boolean }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push({ label: 'SMTWTFS'.charAt(d.getDay()), minutes: days[dayKey(d)] ?? 0, today: i === 0 });
  }
  return out;
}
