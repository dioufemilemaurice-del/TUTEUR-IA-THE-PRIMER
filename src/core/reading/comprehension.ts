import { assessSpokenWord, normalizeWord, type SpeechHypothesis } from '../agent/assessment';
import type { ResponseOutcome } from '../types';

/**
 * Oral comprehension (Readability-style, D-061): after a book, Leon asks the
 * question aloud and the child may answer by voice. The answer is matched
 * deterministically against the choices of the question; the model is not
 * involved. A clear answer naming another choice is "incorrect"; anything
 * the recogniser could not pin down is "uncertain", and the screen then shows
 * the picture choices instead (non-negotiable 3).
 */
export function assessSpokenAnswer(
  answer: string,
  choices: string[],
  hypotheses: SpeechHypothesis[],
): { outcome: ResponseOutcome; choice?: string } {
  if (!hypotheses.length) return { outcome: 'uncertain' };
  const said = (h: SpeechHypothesis) => ` ${normalizeWord(h.transcript)} `;
  const names = (c: string) => ` ${normalizeWord(c)} `;
  // Any hypothesis naming the right answer (and no other choice) counts.
  for (const h of hypotheses) {
    const s = said(h);
    const hits = choices.filter((c) => s.includes(names(c)));
    if (hits.length === 1 && hits[0] === answer) return { outcome: 'correct', choice: answer };
  }
  const best = hypotheses.reduce((a, b) => (b.confidence > a.confidence ? b : a));
  const hits = choices.filter((c) => said(best).includes(names(c)));
  if (hits.length === 1 && best.confidence >= 0.75) return { outcome: 'incorrect', choice: hits[0] };
  // Single-word answers may be misheard slightly ("cap" for "cat"): let the word matcher decide.
  if (!answer.includes(' ') && assessSpokenWord(answer, [best]).outcome === 'correct') return { outcome: 'correct', choice: answer };
  return { outcome: 'uncertain' };
}

/** Open recall questions asked after a book, before the choice question (no right answer is scored). */
export function retellPrompt(locale: string): string {
  const l = locale.slice(0, 2);
  return l === 'fr'
    ? "Raconte-moi : qu'est-ce qui se passe dans l'histoire ?"
    : l === 'es'
      ? '¿Me cuentas qué pasa en el cuento?'
      : l === 'pt'
        ? 'Conta-me: o que acontece na história?'
        : 'Tell me: what happens in the story?';
}
