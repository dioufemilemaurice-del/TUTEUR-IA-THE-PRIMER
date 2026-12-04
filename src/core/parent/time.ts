import type { LearnerMemory } from '../memory/schema';

/**
 * Daily play time, set by a grown-up (off by default). Time is counted from
 * recorded lesson episodes only: start to end, or to the last answer when a
 * lesson was left open. Nothing is tracked in the background.
 */

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function minutesToday(m: LearnerMemory, now: Date): number {
  const today = dayKey(now);
  let ms = 0;
  for (const e of m.episodes) {
    const start = new Date(e.startedAt);
    if (dayKey(start) !== today) continue;
    const endIso = e.endedAt ?? e.observations.at(-1)?.at;
    if (!endIso) continue;
    // A lesson left open for hours counts for at most 30 minutes.
    ms += Math.min(30 * 60_000, Math.max(0, new Date(endIso).getTime() - start.getTime()));
  }
  return Math.round(ms / 60_000);
}

export interface DailyTime {
  /** Minutes allowed today, including extra time a grown-up gave. 0 = no limit. */
  limit: number;
  used: number;
  restNow: boolean;
}

export function dailyTime(m: LearnerMemory, settings: { dailyMinutes?: number; extraToday?: { date: string; minutes: number } }, now: Date): DailyTime {
  const base = settings.dailyMinutes ?? 0;
  const used = minutesToday(m, now);
  if (!base) return { limit: 0, used, restNow: false };
  const extra = settings.extraToday?.date === dayKey(now) ? settings.extraToday.minutes : 0;
  const limit = base + extra;
  return { limit, used, restNow: used >= limit };
}

/** A grown-up adds ten minutes for today (behind the parental gate in the app). */
export function addTenMinutes(settings: { extraToday?: { date: string; minutes: number } }, now: Date): { date: string; minutes: number } {
  const today = dayKey(now);
  const before = settings.extraToday?.date === today ? settings.extraToday.minutes : 0;
  return { date: today, minutes: before + 10 };
}

export const DAILY_CHOICES = [0, 10, 15, 20, 30] as const;
