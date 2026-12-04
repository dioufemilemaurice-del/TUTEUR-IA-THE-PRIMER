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

const TRIAL_ID = 'leon-trial-reminder';

/** One local notification two days before a free trial turns into a paid subscription (D-049). */
export async function scheduleTrialReminder(at: Date, locale: Locale): Promise<boolean> {
  if (!remindersAvailable()) return false;
  try {
    const N = await import('expo-notifications');
    await N.cancelScheduledNotificationAsync(TRIAL_ID).catch(() => {});
    const perm = await N.requestPermissionsAsync();
    if (!perm.granted || at.getTime() <= Date.now()) return false;
    if (Platform.OS === 'android') await N.setNotificationChannelAsync('reminders', { name: 'Leon', importance: N.AndroidImportance.DEFAULT });
    const { trialReminderText } = await import('@/core/parent/reminder');
    const text = trialReminderText(locale);
    await N.scheduleNotificationAsync({
      identifier: TRIAL_ID,
      content: { title: text.title, body: text.body, sound: false },
      trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'reminders' },
    });
    return true;
  } catch {
    return false;
  }
}
