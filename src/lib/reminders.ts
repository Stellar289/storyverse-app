// Gentle daily reminders, scheduled on the phone itself (no server).
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export type Reminder = { on: boolean; hour: number; minute: number };
const KEY = 'sv.reminder';
export const defaultReminder: Reminder = { on: false, hour: 20, minute: 0 };

export async function loadReminder(): Promise<Reminder> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...defaultReminder, ...JSON.parse(raw) } : defaultReminder;
  } catch {
    return defaultReminder;
  }
}

const MESSAGES = [
  'A few pages tonight? Your story is waiting.',
  'Ten quiet minutes with a book can change the whole day.',
  'Your characters miss you. Write a few lines today.',
  'Keep your streak alive: read or write for a little while.',
];

export async function setReminder(r: Reminder): Promise<boolean> {
  await AsyncStorage.setItem(KEY, JSON.stringify(r));
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!r.on) return true;
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) {
    await AsyncStorage.setItem(KEY, JSON.stringify({ ...r, on: false }));
    return false;
  }
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', { name: 'Daily reminders', importance: Notifications.AndroidImportance.DEFAULT });
  }
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Story Verse', body: MESSAGES[new Date().getDate() % MESSAGES.length] },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: r.hour, minute: r.minute, channelId: 'reminders' },
  });
  return true;
}
