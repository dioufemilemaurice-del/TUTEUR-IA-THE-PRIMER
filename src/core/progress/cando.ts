import { mathTitle } from '../curriculum/math';
import { heartWordsFor, wordsFor } from '../curriculum/programme';
import { hasSkill } from '../curriculum/skills';
import type { LearnerMemory } from '../memory/schema';
import { skillPhrase } from '../personality/voice';
import { tr, type Locale } from '../types';

/**
 * "Can do" statements: what the child is now able to do, in words a child and
 * a parent understand. Built only from the skill definition and its own word
 * lists, never from a model.
 */
export function canDo(skillId: string, locale: Locale): string {
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  if (/\.dec\./.test(skillId)) {
    const ws = wordsFor(skillId).slice(0, 3).map((w) => w.word);
    if (ws.length) return T({ en: `You can read words like ${ws.join(', ')}!`, fr: `Tu sais lire des mots comme ${ws.join(', ')} !`, es: `¡Sabes leer palabras como ${ws.join(', ')}!`, pt: `Você sabe ler palavras como ${ws.join(', ')}!` });
  }
  if (/\.hw\./.test(skillId)) {
    const ws = heartWordsFor(skillId).slice(0, 4).join(', ');
    if (ws) return T({ en: `You can read ${ws} at a glance!`, fr: `Tu reconnais ${ws} d’un coup d’œil !`, es: `¡Reconoces ${ws} de un vistazo!`, pt: `Você reconhece ${ws} num piscar de olhos!` });
  }
  if (/\.comp\./.test(skillId)) return T({ en: 'You can answer questions about a story!', fr: 'Tu sais répondre à des questions sur une histoire !', es: '¡Sabes responder preguntas sobre un cuento!', pt: 'Você sabe responder perguntas sobre uma história!' });
  if (/\.ls\./.test(skillId)) {
    const p = skillPhrase(skillId, locale);
    return T({ en: `You know ${p}!`, fr: `Tu connais ${p} !`, es: `¡Conoces ${p}!`, pt: `Você conhece ${p}!` });
  }
  if (skillId.startsWith('math.')) {
    const p = hasSkill(skillId) ? mathTitle(skillId, locale) : skillPhrase(skillId, locale);
    return T({ en: `You can: ${p.toLowerCase()}!`, fr: `Tu sais : ${p.toLowerCase()} !`, es: `Sabes: ${p.toLowerCase()}.`, pt: `Você sabe: ${p.toLowerCase()}!` });
  }
  const p = skillPhrase(skillId, locale);
  return T({ en: `You can: ${p}!`, fr: `Tu sais : ${p} !`, es: `Sabes: ${p}.`, pt: `Você sabe: ${p}!` });
}

export interface LessonSummary {
  answered: number;
  firstTry: number;
  /** Skills that became mastered in this lesson (real BKT + independent evidence). */
  newlyMastered: string[];
  /** Skills practised that are not mastered yet. */
  growing: string[];
  sparks: number;
}

/** What happened in one lesson, from the recorded episode and the skill states before and after. */
export function lessonSummary(before: LearnerMemory, after: LearnerMemory, episodeId: string): LessonSummary {
  const ep = after.episodes.find((e) => e.id === episodeId);
  const obs = (ep?.observations ?? []).filter((o) => o.outcome !== 'uncertain');
  const ids = [...new Set(obs.map((o) => o.skillId))];
  const mastered = (m: LearnerMemory, id: string) => ['mastered', 'review-due'].includes(m.skills[id]?.status ?? '');
  const newlyMastered = ids.filter((id) => !mastered(before, id) && mastered(after, id));
  return {
    answered: obs.length,
    firstTry: obs.filter((o) => o.outcome === 'correct' && !o.assisted).length,
    newlyMastered,
    growing: ids.filter((id) => !mastered(after, id)),
    // Same rule as the island (D-022): effort, not accuracy.
    sparks: (ep?.completed ? 3 : 0) + obs.length,
  };
}
