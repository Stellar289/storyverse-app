import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { coverColors } from '../theme';

export type Status = 'Idea' | 'Outline' | 'Draft';
export type ChapterStatus = 'Planned' | 'Writing' | 'Done';

export type SChapter = { id: string; title: string; text: string; status: ChapterStatus };
export type Character = { id: string; name: string; role: string; kind: 'Main' | 'Supporting'; trait: string; notes: string };
export type Place = { id: string; name: string; kind: 'Locations' | 'History' | 'Rules' | 'Cultures'; desc: string };
export type SNote = { id: string; text: string; createdAt: number };

export type Project = {
  id: string;
  title: string;
  genre: string;
  status: Status;
  color: string;
  goal: number;
  createdAt: number;
  updatedAt: number;
  chapters: SChapter[];
  characters: Character[];
  places: Place[];
  notes: SNote[];
  dismissed: string[]; // names the writer said "Not now" to
};

export type Summary = {
  id: string; title: string; genre: string; status: Status; color: string;
  words: number; chapters: number; updatedAt: number; goal: number;
};

export const DAILY_GOAL = 500;
const IDX = 'sv.projects';
const DAILY = 'sv.daily';
const dir = () => `${FileSystem.documentDirectory}studio/`;
const fileFor = (id: string) => `${dir()}${id}.json`;

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const wordCount = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);
export const totalWords = (p: Project) => p.chapters.reduce((n, c) => n + wordCount(c.text), 0);

export function ago(ts: number): string {
  const days = Math.floor((Date.now() - ts) / 86400000);
  if (days <= 0) return 'edited today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

const summarize = (p: Project): Summary => ({
  id: p.id, title: p.title, genre: p.genre, status: p.status, color: p.color,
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
