import { Platform } from 'react-native';

import { reminderText } from '@/core/parent/reminder';
import type { Locale } from '@/core/types';

/**
 * Local daily reminder (expo-notifications). No push token, no server: the
 * notification is scheduled on this device only, and cancelled when the parent
 * turns it off. Not available on the web build.
 */
export const remindersAvailable = () => Platform.OS === 'ios' || Platform.OS === 'android';

const ID = 'leon-daily-reminder';

export async function setReminder(time: { hour: number; minute: number } | null, locale: Locale): Promise<'on' | 'off' | 'denied' | 'unavailable'> {
  if (!remindersAvailable()) return 'unavailable';
  const N = await import('expo-notifications');
  await N.cancelScheduledNotificationAsync(ID).catch(() => {});
  if (!time) return 'off';
  const perm = await N.requestPermissionsAsync();
  if (!perm.granted) return 'denied';
  if (Platform.OS === 'android') {
    await N.setNotificationChannelAsync('reminders', { name: 'Leon', importance: N.AndroidImportance.DEFAULT });
  }
  const text = reminderText(locale, new Date().getDate());
  await N.scheduleNotificationAsync({
    identifier: ID,
    content: { title: text.title, body: text.body, sound: false },
    trigger: { type: N.SchedulableTriggerInputTypes.DAILY, hour: time.hour, minute: time.minute, channelId: 'reminders' },
  });
  return 'on';
}
