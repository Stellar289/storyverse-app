// Full backup and restore: one JSON file with the library, notes, vocabulary, stories and settings.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { APP_VERSION } from './settings';

const DIRS = ['books', 'studio'];

export async function createBackup(): Promise<{ uri: string; books: number }> {
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('sv.'));
  const pairs = await AsyncStorage.multiGet(keys);
  const data: Record<string, string> = {};
  pairs.forEach(([k, v]) => { if (v != null) data[k] = v; });
  const files: Record<string, string> = {};
  for (const d of DIRS) {
    const base = `${FileSystem.documentDirectory}${d}/`;
    try {
      for (const f of await FileSystem.readDirectoryAsync(base)) {
        if (f.endsWith('.json')) files[`${d}/${f}`] = await FileSystem.readAsStringAsync(base + f);
      }
    } catch { /* folder does not exist yet */ }
  }
  const day = new Date().toISOString().slice(0, 10);
  const uri = `${FileSystem.cacheDirectory}storyverse-backup-${day}.json`;
  await FileSystem.writeAsStringAsync(uri, JSON.stringify({ app: 'storyverse', version: 1, appVersion: APP_VERSION, createdAt: Date.now(), data, files }));
  return { uri, books: Object.keys(files).filter((f) => f.startsWith('books/')).length };
}

export async function shareBackup(): Promise<number> {
  const { uri, books } = await createBackup();
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Save your Sxiri backup' });
  return books;
}

// Returns the number of files restored, or null if the person cancelled.
export async function restoreBackup(): Promise<number | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.length) return null;
  let j: any;
  try {
    j = JSON.parse(await FileSystem.readAsStringAsync(res.assets[0].uri));
  } catch {
    throw new Error('That file is not a Sxiri backup.');
  }
  if ((j?.app !== 'storyverse' && j?.app !== 'sxiri') || typeof j.data !== 'object' || typeof j.files !== 'object') throw new Error('That file is not a Sxiri backup.');
  const entries = Object.entries(j.data as Record<string, string>).filter(([k, v]) => k.startsWith('sv.') && typeof v === 'string');
  await AsyncStorage.multiSet(entries);
  let n = 0;
  for (const [rel, content] of Object.entries(j.files as Record<string, string>)) {
    const m = /^(books|studio)\/[A-Za-z0-9._-]+\.json$/.exec(rel);
    if (!m || typeof content !== 'string') continue;
    await FileSystem.makeDirectoryAsync(`${FileSystem.documentDirectory}${m[1]}/`, { intermediates: true });
    await FileSystem.writeAsStringAsync(`${FileSystem.documentDirectory}${rel}`, content);
    n++;
  }
  return n;
}
