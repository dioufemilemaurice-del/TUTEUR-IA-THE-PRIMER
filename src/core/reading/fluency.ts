import type { PageReading } from '../agent/assessment';

/**
 * Reading fluency (D-059): words read correctly per minute (WCPM) and
 * accuracy, measured when the child reads a page aloud ("I'll read").
 *
 * It is a parent-facing indicator, never a mark: it does not change mastery,
 * and a page the recogniser could not follow ("unclear") is not measured at
 * all, so a recogniser that struggles with a child's voice cannot lower it
 * (non-negotiable 3). The timer runs from the moment Leon starts listening to
 * the end of the capture, so it slightly under-estimates speed; the parent
 * space says "about".
 */

export interface FluencySample {
  at: string;
  bookId: string;
  /** Words on the page. */
  words: number;
  /** Words heard, in order. */
  correct: number;
  seconds: number;
  wcpm: number;
}

/** Shortest page and capture worth measuring: shorter ones say little about fluency. */
export const MIN_WORDS = 4;
export const MIN_SECONDS = 1.5;
const MAX_WCPM = 250;

export function fluencySample(reading: PageReading, seconds: number, bookId: string, at: Date): FluencySample | null {
  if (reading.outcome === 'unclear') return null;
  const words = reading.heard.length;
  if (words < MIN_WORDS || !(seconds >= MIN_SECONDS)) return null;
  const correct = reading.heard.filter(Boolean).length;
  const wcpm = Math.min(MAX_WCPM, Math.round((correct * 60) / seconds));
  return { at: at.toISOString(), bookId, words, correct, seconds: Math.round(seconds * 10) / 10, wcpm };
}

const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : Math.round((s[m - 1]! + s[m]!) / 2);
};

export interface FluencySummary {
  /** Median WCPM of the last 5 pages measured (null when fewer than 3). */
  wcpm: number | null;
  /** Share of words heard over the same pages, 0–100. */
  accuracy: number | null;
  /** Compared with the 5 pages before those. */
  trend: 'up' | 'steady' | 'down' | null;
  pages: number;
  /** Weekly medians, oldest first (for a small chart), at most 8 weeks. */
  weeks: { weekStart: string; wcpm: number }[];
}

export function fluencySummary(samples: FluencySample[]): FluencySummary {
  const s = [...samples].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const last = s.slice(-5);
  const before = s.slice(-10, -5);
  const wcpm = last.length >= 3 ? median(last.map((x) => x.wcpm)) : null;
  const words = last.reduce((a, x) => a + x.words, 0);
  const accuracy = last.length >= 3 && words ? Math.round((100 * last.reduce((a, x) => a + x.correct, 0)) / words) : null;
  const prev = before.length >= 3 ? median(before.map((x) => x.wcpm)) : null;
  // A change of under 10 % is within the noise of a phone microphone.
  const trend = wcpm == null || prev == null ? null : wcpm > prev * 1.1 ? 'up' : wcpm < prev * 0.9 ? 'down' : 'steady';
  const byWeek = new Map<number, number[]>();
  for (const x of s) {
    const t = Date.parse(x.at);
    const d = new Date(t);
    const start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - ((d.getUTCDay() + 6) % 7) * 86_400_000;
    byWeek.set(start, [...(byWeek.get(start) ?? []), x.wcpm]);
  }
  const weeks = [...byWeek.entries()]
    .sort((a, b) => a[0] - b[0])
    .slice(-8)
    .map(([k, v]) => ({ weekStart: new Date(k).toISOString().slice(0, 10), wcpm: median(v)! }));
  return { wcpm, accuracy, trend, pages: s.length, weeks };
}

/** Keep the record small: the last 200 pages. */
export const addSample = (list: FluencySample[] | undefined, x: FluencySample) => [...(list ?? []), x].slice(-200);
