import type { ResponseOutcome } from '../types';

/**
 * Assessment engine — deterministic, never delegated to a model.
 *
 * Speech: a recogniser mistake must never become a learning mistake. We only
 * call a spoken answer "incorrect" when the recogniser is confident AND the
 * transcript is clearly another word. Everything in between is "uncertain",
 * which triggers a clarification or a touch alternative and leaves the
 * learner's knowledge estimate untouched.
 */

const ACCEPTED_VARIANTS: Record<string, string[]> = {
  mat: ['mat', 'matt', 'mats'],
  sat: ['sat', 'sath'],
  sam: ['sam', 'sam\'s', 'sams', 'psalm'],
  am: ['am', 'um', 'em'],
  at: ['at', 'add'],
  map: ['map', 'maps'],
  pan: ['pan', 'pam'],
  ant: ['ant', 'aunt', 'and'],
  pin: ['pin', 'pen'],
  pig: ['pig'],
};

export function normalizeWord(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z' ]/g, '')
    .trim();
}

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)] as number[]);
  for (let j = 1; j <= b.length; j++) dp[0]![j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i]![j] = Math.min(
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
        dp[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[a.length]![b.length]!;
}

export interface SpeechHypothesis {
  transcript: string;
  confidence: number; // 0..1 as reported by the recogniser (0 if unknown)
}

export function assessSpokenWord(target: string, hypotheses: SpeechHypothesis[]): { outcome: ResponseOutcome; heard?: string } {
  const t = normalizeWord(target);
  const accepted = new Set(ACCEPTED_VARIANTS[t] ?? [t]);
  if (hypotheses.length === 0) return { outcome: 'uncertain' };

  // Accept if ANY plausible hypothesis matches: children's speech is hard to recognise.
  for (const h of hypotheses) {
    const words = normalizeWord(h.transcript).split(/\s+/).filter(Boolean);
    if (words.some((w) => accepted.has(w))) return { outcome: 'correct', heard: h.transcript };
  }
  const best = hypotheses.reduce((a, b) => (b.confidence > a.confidence ? b : a));
  const heard = normalizeWord(best.transcript);
  if (!heard) return { outcome: 'uncertain' };
  // Single short word, confident, and clearly different → real error.
  const single = heard.split(/\s+/).length === 1;
  if (single && best.confidence >= 0.75 && editDistance(heard, t) >= 1 && heard.length <= t.length + 2) {
    return { outcome: 'incorrect', heard: best.transcript };
  }
  return { outcome: 'uncertain', heard: best.transcript };
}

export function assessChoice(answer: string, choiceId: string): ResponseOutcome {
  return choiceId === answer ? 'correct' : 'incorrect';
}

const norm = (w: string) => w.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]/gu, '');

export interface PageReading {
  /** For each word of the page: was it heard, in order? */
  heard: boolean[];
  /** read: most words heard; partly: some; unclear: too little to say anything. */
  outcome: 'read' | 'partly' | 'unclear';
}

/**
 * A child reads a whole story page aloud (Ello-style). Words are matched in
 * order against each recogniser hypothesis, allowing small skips. This is
 * feedback only: it never updates mastery, so recogniser mistakes with
 * children's voices cannot count against the child (non-negotiable 3).
 */
export function matchPageReading(text: string, hypotheses: SpeechHypothesis[]): PageReading {
  const words = text.split(/\s+/).map(norm).filter(Boolean);
  let best: boolean[] = words.map(() => false);
  for (const h of hypotheses) {
    const said = h.transcript.split(/\s+/).map(norm).filter(Boolean);
    const got = words.map(() => false);
    let j = 0;
    words.forEach((w, i) => {
      for (let k = j; k < Math.min(said.length, j + 3); k++) {
        if (said[k] === w) {
          got[i] = true;
          j = k + 1;
          return;
        }
      }
    });
    if (got.filter(Boolean).length > best.filter(Boolean).length) best = got;
  }
  const share = words.length ? best.filter(Boolean).length / words.length : 0;
  return { heard: best, outcome: share >= 0.8 ? 'read' : share >= 0.4 ? 'partly' : 'unclear' };
}
