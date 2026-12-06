import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { coverColors } from '../theme';
import { parseFile } from './importer';

export type Status = 'Idea' | 'Outline' | 'Draft';
export type ChapterStatus = 'Planned' | 'Writing' | 'Done';

export type SChapter = { id: string; title: string; text: string; status: ChapterStatus; publishAt?: number };
export type StoryDetails = {
  blurb: string; tags: string[]; language: string; rating: 'Everyone' | 'Teen' | 'Mature'; copyright: string; storyStatus: 'Ongoing' | 'Completed';
};
export const emptyDetails: StoryDetails = { blurb: '', tags: [], language: 'English', rating: 'Everyone', copyright: 'All rights reserved', storyStatus: 'Ongoing' };
export type Character = {
  id: string; name: string; role: string; kind: 'Main' | 'Supporting'; trait: string; notes: string;
  age?: string; appearance?: string; strengths?: string; weaknesses?: string; fears?: string; motivations?: string;
  backstory?: string; relationships?: string; secrets?: string; arc?: string; appearances?: string;
};
export type PlaceKind = 'Locations' | 'History' | 'Rules' | 'Technology' | 'Magic' | 'Politics' | 'Cultures';
export type Place = { id: string; name: string; kind: PlaceKind; desc: string; connected?: string; reference?: string };
export type SNote = { id: string; text: string; createdAt: number };
export type Overview = { logline: string; premise: string; themes: string; conflict: string; stakes: string; tone: string; ending: string };
export type Beat = { id: string; title: string; desc: string; act: 'Act 1' | 'Act 2' | 'Act 3'; done: boolean };
export type TEvent = { id: string; when: string; title: string; desc: string };
export type RefItem = { id: string; title: string; link: string; note: string };
export type Saved = { id: string; text: string; source: string; createdAt: number };
export const emptyOverview: Overview = { logline: '', premise: '', themes: '', conflict: '', stakes: '', tone: '', ending: '' };

export type Project = {
  id: string;
  title: string;
  genre: string;
  status: Status;
  color: string;
  cover?: string;
  goal: number;
  createdAt: number;
  updatedAt: number;
  chapters: SChapter[];
  characters: Character[];
  places: Place[];
  notes: SNote[];
  dismissed: string[]; // names the writer said "Not now" to
  overview: Overview;
  plot: Beat[];
  timeline: TEvent[];
  research: RefItem[];
  saved: Saved[]; // suggestions the writer chose to keep
  details?: StoryDetails;
  published?: { visibility: 'public' | 'private'; at: number }; // set once the story has been sent to the community
};

export type Summary = {
  id: string; title: string; genre: string; status: Status; color: string; cover?: string;
  words: number; chapters: number; updatedAt: number; goal: number;
};

export const DAILY_GOAL = 500;
const IDX = 'sv.projects';
const DAILY = 'sv.daily';
const dir = () => `${FileSystem.documentDirectory}studio/`;
const fileFor = (id: string) => `${dir()}${id}.json`;

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const wordCount = (raw: string) => {
  const s = raw.replace(/::(center|right)::/g, '').replace(/^\s*(#{1,3}|-|>|\d+\.)\s+/gm, '').replace(/\*\*|__/g, '').replace(/^\s*\* \* \*\s*$/gm, '');
  return s.trim() ? s.trim().split(/\s+/).length : 0;
};
export const totalWords = (p: Project) => p.chapters.reduce((n, c) => n + wordCount(c.text), 0);

export function ago(ts: number): string {
  const days = Math.floor((Date.now() - ts) / 86400000);
  if (days <= 0) return 'edited today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

const summarize = (p: Project): Summary => ({
  id: p.id, title: p.title, genre: p.genre, status: p.status, color: p.color, cover: p.cover,
  words: totalWords(p), chapters: p.chapters.length, updatedAt: p.updatedAt, goal: p.goal,
});

export async function listProjects(): Promise<Summary[]> {
  try {
    const raw = await AsyncStorage.getItem(IDX);
    const list = raw ? (JSON.parse(raw) as Summary[]) : [];
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export async function loadProject(id: string): Promise<Project | null> {
  try {
    const p = JSON.parse(await FileSystem.readAsStringAsync(fileFor(id))) as Project;
    p.dismissed = p.dismissed ?? [];
    p.overview = { ...emptyOverview, ...(p.overview ?? {}) };
    p.plot = p.plot ?? [];
    p.timeline = p.timeline ?? [];
    p.research = p.research ?? [];
    p.saved = p.saved ?? [];
    p.details = { ...emptyDetails, ...(p.details ?? {}) };
    return p;
  } catch {
    return null;
  }
}

export async function saveProject(p: Project) {
  p.updatedAt = Date.now();
  await FileSystem.makeDirectoryAsync(dir(), { intermediates: true });
  await FileSystem.writeAsStringAsync(fileFor(p.id), JSON.stringify(p));
  const list = (await listProjects()).filter((s) => s.id !== p.id);
  await AsyncStorage.setItem(IDX, JSON.stringify([summarize(p), ...list]));
}

export async function createProject(title: string, genre: string, status: Status): Promise<Project> {
  const p: Project = {
    id: uid(), title: title.trim() || 'Untitled story', genre, status,
    color: coverColors[Math.floor(Math.random() * coverColors.length)],
    goal: 60000, createdAt: Date.now(), updatedAt: Date.now(),
    chapters: [{ id: uid(), title: 'Chapter 1', text: '', status: 'Writing' }],
    characters: [], places: [], notes: [], dismissed: [],
    overview: { ...emptyOverview }, plot: [], timeline: [], research: [], saved: [],
  };
  await saveProject(p);
  return p;
}

// Turns an existing document (DOCX, DOC, ODT, RTF, TXT, EPUB, Markdown, HTML) into a Studio project so the writer can continue it.
export async function importProject(uri: string, name: string): Promise<Project> {
  const parsed = await parseFile(uri, name);
  const chapters: SChapter[] = parsed.chapters.map((c, i, all) => ({
    id: uid(),
    title: c.title || `Chapter ${i + 1}`,
    text: c.paras.join('\n\n'),
    status: i === all.length - 1 ? 'Writing' : 'Done',
  }));
  const p: Project = {
    id: uid(), title: parsed.title || 'Imported story', genre: 'General', status: 'Draft',
    color: coverColors[Math.floor(Math.random() * coverColors.length)],
    goal: 60000, createdAt: Date.now(), updatedAt: Date.now(),
    chapters, characters: [], places: [], notes: [], dismissed: [],
    overview: { ...emptyOverview }, plot: [], timeline: [], research: [], saved: [],
  };
  await saveProject(p);
  return p;
}

export async function deleteProject(id: string) {
  const list = (await listProjects()).filter((s) => s.id !== id);
  await AsyncStorage.setItem(IDX, JSON.stringify(list));
  await FileSystem.deleteAsync(fileFor(id), { idempotent: true });
}

// ----- writing goal for today -----

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

export async function getDaily(): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(DAILY);
    const v = raw ? (JSON.parse(raw) as { date: string; words: number }) : null;
    return v && v.date === today() ? v.words : 0;
  } catch {
    return 0;
  }
}

export async function addDaily(delta: number) {
  const next = Math.max(0, (await getDaily()) + delta);
  await AsyncStorage.setItem(DAILY, JSON.stringify({ date: today(), words: next }));
}
