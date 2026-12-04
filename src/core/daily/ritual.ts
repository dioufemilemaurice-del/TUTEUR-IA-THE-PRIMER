import { generatedBooks } from '../curriculum/generated-books';
import { STORIES, type Story } from '../curriculum/content';
import { chooseNextSkill, reviewCandidates } from '../curriculum/engine';
import { getSkill, hasSkill } from '../curriculum/skills';
import { inventory, PROGRAMMES } from '../curriculum/programme';
import { traceableLetters } from '../writing/letters';
import type { LearnerMemory, LessonEpisode } from '../memory/schema';
import type { Subject } from '../types';

/**
 * "Today with Leon": a short daily ritual derived from the child's mastery,
 * not from a random draw. Duolingo separates the daily goal from the streak
 * and gives slack; for 4–7-year-olds LEON keeps the daily goal and replaces
 * the streak with a garden that only grows: a missed day costs nothing.
 *
 *   1. warm-up  — retrieval practice of due / fragile skills (skipped for a newcomer)
 *   2. reading  — the next step on the reading path
 *   3. numbers  — the next step on the numbers path
 *   + story     — a reward: a readable book not read yet (optional)
 */

export type StepKind = 'warmup' | 'reading' | 'numbers' | 'play' | 'story';
export interface DailyStep {
  kind: StepKind;
  done: boolean;
  /** The skill this step works on (for warm-up: the first one). */
  skillId?: string;
  storyId?: string;
  /** For the play step: trace a letter, or a game. */
  play?: { kind: 'trace' | 'game'; id: string };
}
export interface DailyPlan {
  steps: DailyStep[];
  /** The first step not done, or null when the day's ritual is complete. */
  next: DailyStep | null;
  /** All required steps (not the story) done today. */
  complete: boolean;
}

export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const sameDay = (iso: string | undefined, now: Date) => !!iso && dayKey(new Date(iso)) === dayKey(now);

const subjectOf = (e: LessonEpisode): Subject | null => {
  const id = e.skillIds.find((s) => hasSkill(s));
  return id ? getSkill(id).subject : null;
};

const doneToday = (m: LearnerMemory, now: Date, test: (e: LessonEpisode) => boolean) => m.episodes.some((e) => e.completed && sameDay(e.endedAt ?? e.startedAt, now) && test(e));

/** Readable stories (letters taught) the child has not read yet, in programme order. */
export function storyOfTheDay(m: LearnerMemory): Story | null {
  const read = new Set(m.storiesRead ?? []);
  const ok = (s: Story) => {
    const st = m.skills[s.requires];
    return s.locale === m.profile.locale && !s.id.startsWith('ai-') && !!st && (st.status === 'mastered' || st.status === 'review-due' || (st.independentCorrect >= 1 && st.pKnown >= 0.5));
  };
  const hand = STORIES.find((s) => ok(s) && !read.has(s.id));
  if (hand) return hand;
  // Then a generated practice book from the newest unit the child can read (D-042).
  const gen = generatedBooks(m.profile.locale).filter(ok);
  for (let i = gen.length - 1; i >= 0; i--) if (!read.has(gen[i]!.id)) return gen[i]!;
  return STORIES.find((s) => ok(s)) ?? gen[gen.length - 1] ?? null;
}

/** Games that need no letter knowledge, rotated by day. */
export const PLAY_GAMES = ['firefly-count', 'what-comes-next', 'stepping-stones', 'shape-hunt'] as const;

/**
 * The optional play step: on even days trace a letter the child has met (the
 * newest one, so the hand practises what the eyes just learned), on odd days a
 * logic or number game. Before any letter is met, always a game.
 */
export function playOfTheDay(m: LearnerMemory, now: Date): { kind: 'trace' | 'game'; id: string } {
  const day = Math.floor(new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() / 86_400_000);
  const p = PROGRAMMES.find((x) => x.locale === m.profile.locale);
  const met = p
    ? inventory(p)
        .map((g) => g.g)
        .filter((g) => !!m.skills[`${p.prefix}.ls.${g}`])
    : [];
  const letters = traceableLetters(met);
  if (letters.length && day % 2 === 0) return { kind: 'trace', id: letters[letters.length - 1]! };
  return { kind: 'game', id: PLAY_GAMES[Math.floor(day / 2) % PLAY_GAMES.length]! };
}

export function dailyPlan(m: LearnerMemory, now: Date): DailyPlan {
  const steps: DailyStep[] = [];
  const review = reviewCandidates(m, now);
  if (review.length) steps.push({ kind: 'warmup', skillId: review[0], done: doneToday(m, now, (e) => e.lessonId.startsWith('review-')) });
  steps.push({ kind: 'reading', skillId: chooseNextSkill(m, 'reading').skillId, done: doneToday(m, now, (e) => !e.lessonId.startsWith('review-') && subjectOf(e) === 'reading') });
  steps.push({ kind: 'numbers', skillId: chooseNextSkill(m, 'math').skillId, done: doneToday(m, now, (e) => !e.lessonId.startsWith('review-') && subjectOf(e) === 'math') });
  steps.push({ kind: 'play', play: playOfTheDay(m, now), done: (m.playLog ?? []).some((x) => sameDay(x.at, now)) });
  const story = storyOfTheDay(m);
  if (story) steps.push({ kind: 'story', storyId: story.id, done: (m.storyLog ?? []).some((x) => sameDay(x.at, now)) });
  // Play and story are rewards: the day is complete without them.
  const required = steps.filter((s) => s.kind !== 'story' && s.kind !== 'play');
  const complete = required.every((s) => s.done);
  return { steps, next: steps.find((s) => !s.done) ?? null, complete };
}

/** Days with at least one finished lesson or story (from recorded data only). */
export function learningDays(m: LearnerMemory): Set<string> {
  const days = new Set<string>();
  for (const e of m.episodes) if (e.completed) days.add(dayKey(new Date(e.endedAt ?? e.startedAt)));
  for (const s of m.storyLog ?? []) days.add(dayKey(new Date(s.at)));
  for (const p of m.playLog ?? []) if (p.kind === 'trace') days.add(dayKey(new Date(p.at)));
  return days;
}

export interface Garden {
  /** Monday → Sunday of this week: did a flower grow that day? null = day still to come. */
  week: (boolean | null)[];
  thisWeek: number;
  /** Flowers ever grown. Never goes down. */
  total: number;
  /** The family's gentle weekly aim (default 3 days), not a streak. */
  aim: number;
}

export function garden(m: LearnerMemory, now: Date, aim = 3): Garden {
  const days = learningDays(m);
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    if (dayKey(d) > dayKey(now)) return null;
    return days.has(dayKey(d));
  });
  return { week, thisWeek: week.filter(Boolean).length, total: days.size, aim };
}

/** Whole days since the last learning day before today (0 = active today, null = never). */
export function daysAway(m: LearnerMemory, now: Date): number | null {
  const days = [...learningDays(m)].filter((d) => d < dayKey(now)).sort();
  if (learningDays(m).has(dayKey(now))) return 0;
  const last = days.at(-1);
  if (!last) return null;
  const [y, mo, d] = last.split('-').map(Number);
  const then = new Date(y!, mo! - 1, d!);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today.getTime() - then.getTime()) / 86_400_000);
}
