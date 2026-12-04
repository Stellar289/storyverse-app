// Free cloud sync: keeps your library data, notes, vocabulary and stories in a private GitHub Gist that only you can open.
// You make a free GitHub token (with the "gist" permission) once and paste it into the app.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';

const TOKEN = 'cloud.token';
const GIST = 'cloud.gist';
const LAST = 'cloud.last';
const API = 'https://api.github.com';
const MAX_FILE = 1_500_000; // bigger files are skipped to keep the sync light

export type CloudState = { token: string; gist: string; last: number };

export async function cloudState(): Promise<CloudState> {
  const [[, token], [, gist], [, last]] = await AsyncStorage.multiGet([TOKEN, GIST, LAST]);
  return { token: token ?? '', gist: gist ?? '', last: Number(last) || 0 };
}
export async function saveToken(token: string) { await AsyncStorage.setItem(TOKEN, token.trim()); }
export async function signOut() { await AsyncStorage.multiRemove([TOKEN, GIST, LAST]); }

const head = (token: string) => ({
  Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'User-Agent': 'StoryVerse',
});

async function call(token: string, path: string, init?: RequestInit) {
  const res = await fetch(API + path, { ...init, headers: { ...head(token), ...(init?.headers as any) } });
  if (res.status === 401) throw new Error('GitHub did not accept that token. Make a new one with the "gist" permission.');
  if (res.status === 404) throw new Error('The cloud copy was not found. Try backing up again.');
  if (!res.ok) throw new Error(`GitHub answered with error ${res.status}.`);
  return res.json();
}

export async function checkToken(token: string): Promise<string> {
  const j = await call(token, '/user');
  return String(j.login ?? '');
}

async function collect(): Promise<Record<string, { content: string }>> {
  const files: Record<string, { content: string }> = {};
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('sv.'));
  const data: Record<string, string> = {};
  (await AsyncStorage.multiGet(keys)).forEach(([k, v]) => { if (v != null) data[k] = v; });
  files['data.json'] = { content: JSON.stringify({ app: 'storyverse', at: Date.now(), data }) };
  for (const d of ['studio', 'books']) {
    const base = `${FileSystem.documentDirectory}${d}/`;
    try {
      for (const f of await FileSystem.readDirectoryAsync(base)) {
        if (!f.endsWith('.json')) continue;
        const text = await FileSystem.readAsStringAsync(base + f);
        if (text.length > MAX_FILE) continue;
        // Library books that can be downloaded again are not copied; only stories and imported books are.
        if (d === 'books' && /"sourceId":"(pg|ia-)/.test(text.slice(0, 600))) continue;
        files[`${d}__${f}`] = { content: text };
      }
    } catch { /* folder missing */ }
  }
  return files;
}

export async function backUp(): Promise<number> {
  const s = await cloudState();
  if (!s.token) throw new Error('Add your GitHub token first.');
  const files = await collect();
  let id = s.gist;
  if (id) {
    await call(s.token, `/gists/${id}`, { method: 'PATCH', body: JSON.stringify({ files }) });
  } else {
    const j = await call(s.token, '/gists', { method: 'POST', body: JSON.stringify({ description: 'Sxiri sync (private)', public: false, files }) });
    id = String(j.id);
    await AsyncStorage.setItem(GIST, id);
  }
  await AsyncStorage.setItem(LAST, String(Date.now()));
  return Object.keys(files).length;
}

export async function restore(): Promise<number> {
  const s = await cloudState();
  if (!s.token) throw new Error('Add your GitHub token first.');
  if (!s.gist) throw new Error('There is no cloud copy yet. Back up on your other device first, then paste the same token here.');
  const j = await call(s.token, `/gists/${s.gist}`);
  let n = 0;
  for (const [name, f] of Object.entries<any>(j.files ?? {})) {
    let content: string = f.content ?? '';
    if (f.truncated || !content) content = await (await fetch(f.raw_url)).text();
    if (name === 'data.json') {
      const parsed = JSON.parse(content);
      const entries = Object.entries(parsed.data as Record<string, string>).filter(([k, v]) => k.startsWith('sv.') && typeof v === 'string');
      await AsyncStorage.multiSet(entries);
      n++;
    } else {
      const m = /^(studio|books)__([A-Za-z0-9._-]+\.json)$/.exec(name);
      if (!m) continue;
      await FileSystem.makeDirectoryAsync(`${FileSystem.documentDirectory}${m[1]}/`, { intermediates: true });
      await FileSystem.writeAsStringAsync(`${FileSystem.documentDirectory}${m[1]}/${m[2]}`, content);
      n++;
    }
  }
  await AsyncStorage.setItem(LAST, String(Date.now()));
  return n;
}

// On another phone you only have the token: this finds the existing private sync copy.
export async function findExisting(token: string): Promise<boolean> {
  const list: any[] = await call(token, '/gists?per_page=100');
  const hit = list.find((g) => (g.description === 'Sxiri sync (private)' || g.description === 'Story Verse sync (private)'));
  if (!hit) return false;
  await AsyncStorage.setItem(GIST, String(hit.id));
  return true;
}
