import { dayKey } from '../daily/ritual';
import type { LearnerMemory } from '../memory/schema';

/**
 * Privacy-preserving product analytics. Events stay on this device (in the
 * household record), carry no names, no answers, no audio and no free text —
 * only an event name, a time, a local learner id and an activity kind. They
 * are never sent anywhere; a parent sees the numbers in the parent space and
 * can delete them with everything else. Real retention figures can only come
 * from real families who agree to share them (none are fabricated here).
 */

export type EventName = 'app_open' | 'onboarding_done' | 'activity_start' | 'activity_done' | 'activity_abandon' | 'daily_complete' | 'story_read' | 'onboarding_step' | 'paywall_view' | 'plus_started';
export type ActivityKind = 'warmup' | 'reading' | 'numbers' | 'story' | 'practice' | 'game' | 'trace' | 'song' | 'placement';
export interface AppEvent {
  e: EventName;
  at: string;
  /** Local learner id, never a name. */
  l?: string;
  k?: ActivityKind | string;
  /** The activity was extra: started after the day's ritual was complete. */
  x?: boolean;
}

export const MAX_EVENTS = 1500;

export function logEvent(events: AppEvent[] | undefined, ev: AppEvent): AppEvent[] {
  const next = [...(events ?? []), ev];
  return next.length > MAX_EVENTS ? next.slice(next.length - MAX_EVENTS) : next;
}

export interface Metrics {
  activated: boolean;
  secondsToFirstActivity: number | null;
  /** Finished / started activities (lessons, stories), 0–1, null if none started. */
  completionRate: number | null;
  abandonsByKind: Record<string, number>;
  /** Active on day N after the first open (D1, D7, D30); null = that day has not come yet. */
  retention: { d1: boolean | null; d7: boolean | null; d30: boolean | null };
  activeDaysLast7: number;
  dailyCompletions: number;
  /** Activities started after the day's ritual was already complete (voluntary extra learning). */
  voluntaryExtras: number;
  /** Central metric: days in the last 28 with a finished activity AND at least one independent correct answer. */
  realLearningDays28: number;
  skillsMastered: number;
  /** Mastered skills still remembered (not fallen back to learning). */
  stillRemembered: { kept: number; ofMastered: number };
}

export function metrics(events: AppEvent[], learner: LearnerMemory | null, now: Date): Metrics {
  const lid = learner?.profile.id;
  const mine = events.filter((x) => !x.l || x.l === lid);
  const opens = mine.filter((x) => x.e === 'app_open');
  const onboard = mine.find((x) => x.e === 'onboarding_done');
  const firstStart = mine.find((x) => x.e === 'activity_start');
  const starts = mine.filter((x) => x.e === 'activity_start').length;
  const dones = mine.filter((x) => x.e === 'activity_done').length;
  const abandonsByKind: Record<string, number> = {};
  for (const x of mine.filter((y) => y.e === 'activity_abandon')) abandonsByKind[x.k ?? 'other'] = (abandonsByKind[x.k ?? 'other'] ?? 0) + 1;

  const openDays = new Set(opens.map((x) => dayKey(new Date(x.at))));
  const first = opens[0] ? new Date(opens[0].at) : null;
  const dayN = (n: number): boolean | null => {
    if (!first) return null;
    const d = new Date(first.getFullYear(), first.getMonth(), first.getDate() + n);
    if (dayKey(d) > dayKey(now)) return null;
    return openDays.has(dayKey(d));
  };
  const last7 = Array.from({ length: 7 }, (_, i) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)));

  // Central metric, from the learning record itself (not from events).
  const real = new Set<string>();
  const since = now.getTime() - 28 * 86_400_000;
  for (const ep of learner?.episodes ?? []) {
    if (!ep.completed || Date.parse(ep.startedAt) < since) continue;
    if (ep.observations.some((o) => o.outcome === 'correct' && !o.assisted)) real.add(dayKey(new Date(ep.startedAt)));
  }
  const states = Object.values(learner?.skills ?? {});
  const everMastered = states.filter((s) => s.masteredAt);
  return {
    activated: !!onboard,
    secondsToFirstActivity: onboard && firstStart ? Math.max(0, Math.round((Date.parse(firstStart.at) - Date.parse(onboard.at)) / 1000)) : null,
    completionRate: starts ? Math.min(1, dones / starts) : null,
    abandonsByKind,
    retention: { d1: dayN(1), d7: dayN(7), d30: dayN(30) },
    activeDaysLast7: last7.filter((d) => openDays.has(d)).length,
    dailyCompletions: mine.filter((x) => x.e === 'daily_complete').length,
    voluntaryExtras: mine.filter((x) => x.e === 'activity_start' && x.x).length,
    realLearningDays28: real.size,
    skillsMastered: states.filter((s) => s.status === 'mastered' || s.status === 'review-due').length,
    stillRemembered: { kept: everMastered.filter((s) => s.status !== 'learning').length, ofMastered: everMastered.length },
  };
}
