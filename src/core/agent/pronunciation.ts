import type { ResponseOutcome } from '../types';
import type { PageReading } from './assessment';

/**
 * Scored read-aloud (D-044). In connected mode, with the grown-up's explicit
 * "cloud speech" consent, the gateway sends the child's short recording to a
 * pronunciation-assessment service (Azure AI Speech, the engine behind
 * Microsoft Reading Coach / Reading Progress) together with the expected
 * text, and returns ONLY per-word scores. The decision stays here, in tested
 * deterministic code — never in a model or a vendor:
 *
 * - Generous on success (like Google Read Along, which tunes for recall so a
 *   child is not wrongly told "no"): a word counts as read at accuracy ≥ 60.
 * - Strict on failure: "not yet" only when the recogniser is confident AND the
 *   word was attempted AND scored very low. Everything in between, every
 *   omission and every low-confidence capture is 'uncertain', which never
 *   counts against the child (non-negotiable 3).
 */

export interface ScoredWord {
  word: string;
  /** 0–100. */
  accuracy: number;
  error: 'None' | 'Omission' | 'Insertion' | 'Mispronunciation' | 'UnexpectedBreak' | 'MissingBreak' | 'Monotone';
}

export const READ_AT = 60;
export const NOT_YET_BELOW = 25;
export const CONFIDENT_AT = 0.8;

const norm = (w: string) => w.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]/gu, '');

/** One target word read aloud (lesson "say the word"). */
export function assessScoredWord(target: string, words: ScoredWord[], confidence: number): { outcome: ResponseOutcome; accuracy?: number } {
  const t = norm(target);
  const hit = words.find((w) => norm(w.word) === t && w.error !== 'Insertion');
  if (!hit) return { outcome: 'uncertain' };
  if (hit.error === 'Omission') return { outcome: 'uncertain', accuracy: 0 };
  if (hit.accuracy >= READ_AT) return { outcome: 'correct', accuracy: hit.accuracy };
  if (confidence >= CONFIDENT_AT && hit.error === 'Mispronunciation' && hit.accuracy < NOT_YET_BELOW) return { outcome: 'incorrect', accuracy: hit.accuracy };
  return { outcome: 'uncertain', accuracy: hit.accuracy };
}

/** A whole page read aloud (library "I'll read"): feedback only, never a mark. */
export function pageFromScores(text: string, words: ScoredWord[]): PageReading {
  const target = text.split(/\s+/).map(norm).filter(Boolean);
  const scored = words.filter((w) => w.error !== 'Insertion');
  const heard = target.map(() => false);
  let j = 0;
  target.forEach((w, i) => {
    for (let k = j; k < Math.min(scored.length, j + 3); k++) {
      if (norm(scored[k]!.word) === w) {
        heard[i] = scored[k]!.error !== 'Omission' && scored[k]!.accuracy >= READ_AT;
        j = k + 1;
        return;
      }
    }
  });
  const share = target.length ? heard.filter(Boolean).length / target.length : 0;
  return { heard, outcome: share >= 0.8 ? 'read' : share >= 0.4 ? 'partly' : 'unclear' };
}

/** Parse the Azure short-audio "detailed" response (pronunciation assessment on) into scored words. */
export function scoresFromAzure(json: unknown): { words: ScoredWord[]; confidence: number } {
  const best = (json as { NBest?: { Confidence?: number; Words?: { Word: string; AccuracyScore?: number; ErrorType?: string; PronunciationAssessment?: { AccuracyScore?: number; ErrorType?: string } }[] }[] })?.NBest?.[0];
  if (!best) return { words: [], confidence: 0 };
  const words = (best.Words ?? []).map((w) => ({
    word: String(w.Word ?? ''),
    accuracy: Number(w.PronunciationAssessment?.AccuracyScore ?? w.AccuracyScore ?? 0),
    error: (w.PronunciationAssessment?.ErrorType ?? w.ErrorType ?? 'None') as ScoredWord['error'],
  }));
  return { words, confidence: Number(best.Confidence ?? 0) };
}
