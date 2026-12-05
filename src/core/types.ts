/**
 * LEON core domain types.
 *
 * Everything in src/core is pure TypeScript with no React Native imports, so the
 * pedagogical engine can be unit-tested, reused on the server, and survive a
 * change of UI framework or AI provider.
 */

export type Locale = 'en-US' | 'fr-FR' | 'es-ES' | 'pt-BR';

export const LOCALES: Locale[] = ['en-US', 'fr-FR', 'es-ES', 'pt-BR'];

/** Short language code for a locale. */
export const lang = (l: Locale) => l.slice(0, 2) as 'en' | 'fr' | 'es' | 'pt';

/** Picks the line for a locale. Spanish and Portuguese fall back to English only where a line is missing. */
export function tr(l: Locale, lines: { en: string; fr: string; es?: string; pt?: string }): string {
  return lines[lang(l)] ?? lines.en;
}
export type Subject = 'reading' | 'math';
export type AgeBand = '4-5' | '6-7' | '8-11' | '12-17' | '18+';

/** Where a piece of information came from. Never treat 'model' as verified. */
export type Provenance =
  | 'observed' // directly measured from a learner action (tap, drag, recognized speech)
  | 'parent' // entered by a parent in the parent space
  | 'learner' // stated by the learner (e.g. "I like dinosaurs")
  | 'system' // computed deterministically by LEON (e.g. BKT update)
  | 'model'; // produced by an AI model — an estimate, never a fact

export interface SkillDefinition {
  id: string;
  subject: Subject;
  locale: Locale | 'any';
  title: string;
  /** Pedagogical objective, written for parents and specialists. */
  objective: string;
  prerequisites: string[];
  /** Ordered progression stage inside the subject (lower = earlier). */
  stage: number;
  activities: string[];
  typicalErrors: string[];
  /** Alternative explanation strategies, in the order LEON tries them. */
  alternativeExplanations: string[];
  /** Mastery criteria the assessment engine applies. */
  mastery: {
    /** Probability threshold from knowledge tracing. */
    pKnown: number;
    /** Minimum independent (unassisted) correct responses. */
    minIndependentCorrect: number;
  };
  /** Days before first review after mastery, doubling on each successful review. */
  reviewIntervalDays: number;
  /** BKT parameters. */
  bkt: BktParams;
}

export interface BktParams {
  pInit: number;
  pLearn: number;
  pSlip: number;
  pGuess: number;
}

export type SkillStatus = 'locked' | 'discovered' | 'learning' | 'mastered' | 'review-due';

export interface SkillState {
  skillId: string;
  pKnown: number;
  attempts: number;
  independentCorrect: number;
  assistedCorrect: number;
  incorrect: number;
  /** Number of hints needed in total. */
  hintsUsed: number;
  status: SkillStatus;
  firstSeenAt?: string;
  lastPracticedAt?: string;
  masteredAt?: string;
  nextReviewAt?: string;
  reviewStreak: number;
  /** Error tags observed (e.g. 'b-d-reversal'), with counts. */
  errorPatterns: Record<string, number>;
  /** Explanation ids that led to an independent success afterwards. */
  explanationsThatWorked: string[];
}

export type ResponseOutcome = 'correct' | 'incorrect' | 'uncertain';

export interface Observation {
  skillId: string;
  outcome: ResponseOutcome;
  /** True when the learner succeeded only after a hint / model / scaffold. */
  assisted: boolean;
  hintsUsed: number;
  errorTag?: string;
  explanationId?: string;
  /** How the response was captured. Speech is less reliable than touch. */
  modality: 'touch' | 'drag' | 'speech' | 'parent-report';
  /** Confidence of the capture itself (e.g. speech recognizer confidence). */
  captureConfidence: number;
  at: string;
  /** Where the evidence came from: a lesson, or using the skill in the child's world (transfer, D-074). Absent = lesson. */
  context?: 'lesson' | 'world';
}
