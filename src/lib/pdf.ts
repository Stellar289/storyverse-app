import * as FileSystem from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';

// Opens a PDF in the phone's own PDF app (Google Drive PDF viewer, Files, etc).
export async function openPdf(uri: string): Promise<void> {
  const content = await FileSystem.getContentUriAsync(uri);
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: content,
    flags: 1,
    type: 'application/pdf',
  });
}
