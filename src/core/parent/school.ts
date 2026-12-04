import type { LearnerMemory } from '../memory/schema';
import { finishedLessons } from '../world/island';

/**
 * What a family may share with a class (D-025): four counts, computed on the
 * device from recorded episodes. The gateway refuses any other field.
 */
export interface ClassSummary {
  lessons: number;
  mastered: number;
  focus: 'reading' | 'math';
  language: LearnerMemory['profile']['locale'];
}

export function classSummary(m: LearnerMemory): ClassSummary {
  const mastered = Object.values(m.skills).filter((s) => s.status === 'mastered' || s.status === 'review-due').length;
  const last = [...m.episodes].reverse().find((e) => e.observations.length);
  const lastSkill = last?.observations[last.observations.length - 1]?.skillId ?? '';
  return { lessons: finishedLessons(m), mastered, focus: lastSkill.startsWith('math.') ? 'math' : 'reading', language: m.profile.locale };
}

/** Aliases: letters, digits and spaces, 1–16 characters (same rule as the gateway). */
export const isValidAlias = (a: string) => /^[\p{L}\p{N} ]{1,16}$/u.test(a);
