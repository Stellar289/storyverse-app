import AsyncStorage from '@react-native-async-storage/async-storage';

// Author pictures come from Wikipedia (thumbnails, fetched once and remembered).
const mem = new Map<string, string>();

export async function authorPhoto(display: string): Promise<string> {
  const name = display.replace(/\(.*?\)/g, '').replace(/[0-9\-?]+/g, '').replace(/\s+/g, ' ').trim();
  if (!name) return '';
  if (mem.has(name)) return mem.get(name)!;
  const key = `ap:${name}`;
  try {
    const hit = await AsyncStorage.getItem(key);
    if (hit !== null) { mem.set(name, hit); return hit; }
  } catch { /* ignore */ }
  let url = '';
  try {
    const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name.replace(/ /g, '_'))}`, {
      headers: { 'User-Agent': 'StoryVerse/0.6 (reading app)', Accept: 'application/json' },
    });
    if (r.ok) {
      const j = await r.json();
      if (j?.type !== 'disambiguation') url = j?.thumbnail?.source || '';
    } else if (r.status !== 404) {
      return ''; // temporary problem: try again next time
    }
  } catch {
    return '';
  }
  mem.set(name, url);
  AsyncStorage.setItem(key, url).catch(() => {});
  return url;
}
