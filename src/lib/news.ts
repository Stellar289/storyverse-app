import AsyncStorage from '@react-native-async-storage/async-storage';

export type NewsItem = { title: string; link: string; date: number; snippet: string; image: string; source: string; topic: string };
const BUNDLED = require('../../assets/news.json') as { updated: number; items: NewsItem[] };
const URL = 'https://raw.githubusercontent.com/Stellar289/storyverse-app/main/assets/news.json';
const KEY = 'sv.news';

// Newest copy from the repo (refreshed every few hours), then the last copy saved on the phone, then the copy built into the app.
export async function loadNews(): Promise<{ items: NewsItem[]; fresh: boolean }> {
  try {
    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(`${URL}?t=${Math.floor(Date.now() / 600000)}`, { signal: ctl.signal });
    clearTimeout(to);
    if (r.ok) {
      const j = await r.json();
      if (j?.items?.length) { await AsyncStorage.setItem(KEY, JSON.stringify(j)); return { items: j.items, fresh: true }; }
    }
  } catch { /* offline */ }
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) { const j = JSON.parse(raw); if (j?.items?.length) return { items: j.items, fresh: false }; }
  } catch { /* ignore */ }
  return { items: BUNDLED.items ?? [], fresh: false };
}
