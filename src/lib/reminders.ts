// Reminders and notification preferences, scheduled on the phone itself (no server).
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export type Repeat = 'once' | 'daily' | 'weekly';
export type Rem = { id: string; label: string; repeat: Repeat; hour: number; minute: number; at: number; on: boolean; quiet: boolean };
export type NotifPrefs = { reminders: boolean; news: boolean; trending: boolean; sound: boolean };

const KEY = 'sv.reminders';
const OLD = 'sv.reminder';
const PREFS = 'sv.notifprefs';
export const defaultPrefs: NotifPrefs = { reminders: true, news: true, trending: true, sound: true };

const MESSAGES = [
  'A few pages tonight? Your story is waiting.',
  'Ten quiet minutes with a book can change the whole day.',
  'Your characters miss you. Write a few lines today.',
  'Keep your streak alive: read or write for a little while.',
];

export async function loadPrefs(): Promise<NotifPrefs> {
  try { const raw = await AsyncStorage.getItem(PREFS); return raw ? { ...defaultPrefs, ...JSON.parse(raw) } : defaultPrefs; } catch { return defaultPrefs; }
}
export async function savePrefs(p: NotifPrefs) {
  await AsyncStorage.setItem(PREFS, JSON.stringify(p));
  await rescheduleAll();
}

export async function loadReminders(): Promise<Rem[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Rem[];
    // Bring over the single daily reminder of older versions.
    const old = await AsyncStorage.getItem(OLD);
    if (old) {
      const o = JSON.parse(old);
      if (o?.on) return [{ id: 'daily', label: 'Daily reading time', repeat: 'daily', hour: o.hour ?? 20, minute: o.minute ?? 0, at: Date.now(), on: true, quiet: false }];
    }
  } catch { /* fall through */ }
  return [];
}

export async function saveReminders(list: Rem[]): Promise<boolean> {
  await AsyncStorage.setItem(KEY, JSON.stringify(list));
  return rescheduleAll();
}

async function ensureChannels() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('reminders', { name: 'Reminders', importance: Notifications.AndroidImportance.HIGH, sound: 'default', vibrationPattern: [0, 250, 150, 250] });
  await Notifications.setNotificationChannelAsync('reminders-quiet', { name: 'Quiet reminders', importance: Notifications.AndroidImportance.LOW, sound: null });
}

// Rebuilds every scheduled notification from the saved list. Returns false when the phone refused permission.
export async function rescheduleAll(): Promise<boolean> {
  const list = await loadReminders();
  const prefs = await loadPrefs();
  await Notifications.cancelAllScheduledNotificationsAsync();
  const active = prefs.reminders ? list.filter((r) => r.on) : [];
  if (!active.length) return true;
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return false;
  await ensureChannels();
  const T = Notifications.SchedulableTriggerInputTypes;
  for (const r of active) {
    const channelId = r.quiet || !prefs.sound ? 'reminders-quiet' : 'reminders';
    const content = { title: r.label || 'Sxiri', body: MESSAGES[(r.hour + r.minute) % MESSAGES.length] };
    try {
      if (r.repeat === 'daily') {
        await Notifications.scheduleNotificationAsync({ content, trigger: { type: T.DAILY, hour: r.hour, minute: r.minute, channelId } });
      } else if (r.repeat === 'weekly') {
        await Notifications.scheduleNotificationAsync({ content, trigger: { type: T.WEEKLY, weekday: new Date(r.at).getDay() + 1, hour: r.hour, minute: r.minute, channelId } });
      } else if (r.at > Date.now()) {
        await Notifications.scheduleNotificationAsync({ content, trigger: { type: T.DATE, date: new Date(r.at), channelId } });
      }
    } catch { /* one bad reminder must not stop the rest */ }
  }
  return true;
}

export const fmtTime = (h: number, m: number) => {
  const d = new Date(); d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};
export const fmtDate = (ms: number) => new Date(ms).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
