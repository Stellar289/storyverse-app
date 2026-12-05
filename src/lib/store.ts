import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';

export type Chapter = { title: string; paras: string[] };

export type Bookmark = { chapter: number; scroll: number };

// A marker on one paragraph of a book, with a color and an optional label.
export type Marker = { id: string; chapter: number; para: number; color: string; label?: string; text: string; createdAt: number };
export const MARKER_COLORS = ['#FFD54A', '#69B4FF', '#5CD68F', '#FF8FAE', '#B39BFF'];

export const CATEGORIES = ['Novel', 'Short story', 'Poetry', 'Comic', 'Novella', 'Document'] as const;
export type Category = (typeof CATEGORIES)[number];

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
  synopsis?: string;
  _cover?: { b64: string; ext: string }; // only while importing; saved to a file by addBook
  bookmarks: Bookmark[];
  markers?: Marker[];
  category?: Category;
  favorite?: boolean;
  later?: boolean; // saved for later
  collections?: string[];
  comicPages?: number; // set for comics (CBZ): the number of page pictures
};

// A rough guess from length and subjects, so imports land on the right shelf. The reader can change it.
export function guessCategory(words: number, hint = ''): Category {
  const h = hint.toLowerCase();
  if (/poetry|poems|verse|sonnet/.test(h)) return 'Poetry';
  if (/comic|graphic novel/.test(h)) return 'Comic';
  if (words < 1500) return 'Document';
  if (words < 17000) return 'Short story';
  if (words < 40000) return 'Novella';
  return 'Novel';
}

export type ReaderSettings = {
  fontSize: number; // 14 to 28
  font: 'Literata' | 'Rubik' | 'Serif' | 'Sans';
  theme: 'night' | 'midnight' | 'sepia' | 'classic' | 'paper' | 'custom';
  weight: 'Regular' | 'Medium' | 'Bold';
  lineHeight: number; // 1.3 to 2.3
  paraSpacing: number; // 6 to 36
  opacity: number; // 0.5 to 1
  customBg: string; // hex, used by the Personal theme
  customText: string; // hex, used by the Personal theme
  bgImage?: string; // picture behind the text (Personal theme)
  align?: 'left' | 'justify';
  bgGradient?: [string, string]; // two colors fading top to bottom behind the text (Personal theme)
  brightness?: number; // 0.3 to 1, dims the reading page
  exactSelect?: boolean; // drag native handles for exact letters (default on)
  bgDim: number; // 0 to 0.85, darkens the picture so the text stays readable
};

export const defaultSettings: ReaderSettings = {
  fontSize: 17, font: 'Literata', theme: 'night', weight: 'Regular', lineHeight: 1.75, paraSpacing: 18, opacity: 1,
  customBg: '#14213D', customText: '#F1F1F1', bgDim: 0.35,
};

const BOOKS_KEY = 'sv.books';
const SETTINGS_KEY = 'sv.reader';
const STATS_KEY = 'sv.stats';
const NOTES_KEY = 'sv.notes';
const VOCAB_KEY = 'sv.vocab';
const COLL_KEY = 'sv.collections';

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

export async function saveCoverFile(id: string, b64: string, ext: string): Promise<string> {
  const d = `${FileSystem.documentDirectory}covers/`;
  await FileSystem.makeDirectoryAsync(d, { intermediates: true });
  const uri = `${d}${id}-${Date.now().toString(36)}.${ext}`;
  await FileSystem.writeAsStringAsync(uri, b64, { encoding: FileSystem.EncodingType.Base64 });
  return uri;
}

export async function addBook(input: Book, chapters: Chapter[]) {
  const { _cover, ...book } = input;
  if (_cover) {
    try { book.coverUrl = await saveCoverFile(book.id, _cover.b64, _cover.ext); } catch { /* keep the generated cover */ }
  }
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


// ---------- saved passages and notes ----------

export type Note = {
  id: string;
  bookId: string;
  bookTitle: string;
  chapter: number;
  chapterTitle: string;
  kind: 'quote' | 'note' | 'favorite';
  text: string; // the passage
  note?: string; // the reader's own words
  createdAt: number;
};

export async function loadNotes(): Promise<Note[]> {
  try {
    const raw = await AsyncStorage.getItem(NOTES_KEY);
    return raw ? (JSON.parse(raw) as Note[]) : [];
  } catch {
    return [];
  }
}

export async function addNote(n: Omit<Note, 'id' | 'createdAt'>): Promise<Note> {
  const note: Note = { ...n, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), createdAt: Date.now() };
  const all = await loadNotes();
  await AsyncStorage.setItem(NOTES_KEY, JSON.stringify([note, ...all]));
  return note;
}

export async function removeNote(id: string) {
  const all = await loadNotes();
  await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(all.filter((n) => n.id !== id)));
}

export async function updateNote(id: string, patch: Partial<Note>) {
  const all = await loadNotes();
  await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(all.map((n) => (n.id === id ? { ...n, ...patch } : n))));
}

// ---------- vocabulary ----------

export type VocabWord = {
  word: string;
  phonetic?: string;
  definition: string;
  partOfSpeech?: string;
  example?: string;
  synonyms: string[];
  context?: string; // the sentence it was saved from
  bookTitle?: string;
  savedAt: number;
};

export async function loadVocab(): Promise<VocabWord[]> {
  try {
    const raw = await AsyncStorage.getItem(VOCAB_KEY);
    return raw ? (JSON.parse(raw) as VocabWord[]) : [];
  } catch {
    return [];
  }
}

export async function saveWord(w: Omit<VocabWord, 'savedAt'>) {
  const all = (await loadVocab()).filter((x) => x.word.toLowerCase() !== w.word.toLowerCase());
  await AsyncStorage.setItem(VOCAB_KEY, JSON.stringify([{ ...w, savedAt: Date.now() }, ...all]));
}

export async function removeWord(word: string) {
  const all = await loadVocab();
  await AsyncStorage.setItem(VOCAB_KEY, JSON.stringify(all.filter((x) => x.word.toLowerCase() !== word.toLowerCase())));
}

// ---------- collections ----------

export async function loadCollections(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(COLL_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export async function saveCollections(names: string[]) {
  await AsyncStorage.setItem(COLL_KEY, JSON.stringify(names));
}
