import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';

// Lets the reader pick a picture and keeps a private copy inside the app.
export async function pickPicture(name: string): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true });
  if (r.canceled || !r.assets?.[0]) return null;
  const a = r.assets[0];
  const ext = (a.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const dir = `${FileSystem.documentDirectory}profile/`;
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
  const to = `${dir}${name}-${Date.now()}.${ext}`;
  await FileSystem.copyAsync({ from: a.uri, to });
  return to;
}

// Picks a picture and returns its location without copying it (the cover editor makes the final copy).
export async function pickRaw(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: 'image/*', copyToCacheDirectory: true });
  return r.canceled || !r.assets?.[0] ? null : r.assets[0].uri;
}
