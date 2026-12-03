import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';

// Author pictures come from Wikipedia. Each one is downloaded once and kept on the phone.
const mem = new Map<string, string>();
const UA = { 'User-Agent': 'StoryVerse/0.6 (reading app; github.com/Stellar289/storyverse-app)', Accept: 'application/json' };

export async function authorPhoto(display: string): Promise<string> {
  const name = display.replace(/\(.*?\)/g, '').replace(/[0-9?]+/g, '').replace(/\s+/g, ' ').trim();
  if (!name) return '';
  if (mem.has(name)) return mem.get(name)!;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60);
  const dir = `${FileSystem.documentDirectory}authors/`;
  const file = `${dir}${slug}.jpg`;
  const done = async (uri: string) => { mem.set(name, uri); return uri; };
  try {
    const info = await FileSystem.getInfoAsync(file);
    if (info.exists && (info as any).size > 500) return done(file);
    const miss = await AsyncStorage.getItem(`apx:${slug}`);
    if (miss && Date.now() - Number(miss) < 7 * 86400000) return done('');
  } catch { /* ignore */ }
  try {
    const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name.replace(/ /g, '_'))}?redirect=true`, { headers: UA });
    if (r.status === 404) { AsyncStorage.setItem(`apx:${slug}`, String(Date.now())).catch(() => {}); return done(''); }
    if (!r.ok) return '';
    const j = await r.json();
    const src: string = j?.type === 'disambiguation' ? '' : j?.thumbnail?.source || '';
    if (!src) { AsyncStorage.setItem(`apx:${slug}`, String(Date.now())).catch(() => {}); return done(''); }
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
    const d = await FileSystem.downloadAsync(src, file, { headers: { 'User-Agent': UA['User-Agent'] } });
    if (d.status !== 200) { await FileSystem.deleteAsync(file, { idempotent: true }).catch(() => {}); return ''; }
    return done(file);
  } catch {
    return '';
  }
}
