import type { BktParams, Observation, SkillDefinition, SkillState } from '../types';

/**
 * Bayesian Knowledge Tracing (Corbett & Anderson, 1995), extended with three
 * LEON-specific rules:
 *
 * 1. `uncertain` observations (e.g. a speech capture we could not trust) never
 *    change the knowledge estimate. A recognition error is not a learning error.
 * 2. Assisted successes count as weak evidence: we inflate the guess parameter,
 *    because a scaffolded answer says less about independent knowledge.
 * 3. Mastery requires both a probability threshold AND a minimum number of
 *    independent correct answers, so a lucky streak with hints never "masters".
 */

export function clampProbability(p: number): number {
  if (Number.isNaN(p)) return 0;
  return Math.min(0.9999, Math.max(0.0001, p));
}

export function bktPosterior(pKnown: number, correct: boolean, params: BktParams): number {
  const { pSlip, pGuess } = params;
  const known = clampProbability(pKnown);
  if (correct) {
    const num = known * (1 - pSlip);
    return num / (num + (1 - known) * pGuess);
  }
  const num = known * pSlip;
  return num / (num + (1 - known) * (1 - pGuess));
}

export function bktUpdate(pKnown: number, correct: boolean, params: BktParams): number {
  const posterior = bktPosterior(pKnown, correct, params);
  return clampProbability(posterior + (1 - posterior) * params.pLearn);
}

export function initialSkillState(skill: SkillDefinition): SkillState {
  return {
    skillId: skill.id,
    pKnown: skill.bkt.pInit,
    attempts: 0,
    independentCorrect: 0,
    assistedCorrect: 0,
    incorrect: 0,
    hintsUsed: 0,
    status: 'discovered',
    reviewStreak: 0,
    errorPatterns: {},
    explanationsThatWorked: [],
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function applyObservation(
  state: SkillState,
  skill: SkillDefinition,
  obs: Observation,
): SkillState {
  const next: SkillState = {
    ...state,
    errorPatterns: { ...state.errorPatterns },
    explanationsThatWorked: [...state.explanationsThatWorked],
  };
  next.firstSeenAt ??= obs.at;

  // Rule 1: uncertain captures are logged nowhere in the knowledge estimate.
  if (obs.outcome === 'uncertain') {
    return next;
  }

  next.attempts += 1;
  next.hintsUsed += obs.hintsUsed;
  next.lastPracticedAt = obs.at;

  const correct = obs.outcome === 'correct';
  const params: BktParams = obs.assisted
    ? // Rule 2: assisted success is weak evidence.
      { ...skill.bkt, pGuess: Math.min(0.6, skill.bkt.pGuess + 0.3) }
    : skill.bkt;

  next.pKnown = bktUpdate(state.pKnown, correct, params);

  if (correct && !obs.assisted) {
    next.independentCorrect += 1;
    if (obs.explanationId && !next.explanationsThatWorked.includes(obs.explanationId)) {
      next.explanationsThatWorked.push(obs.explanationId);
    }
  } else if (correct) {
    next.assistedCorrect += 1;
  } else {
    next.incorrect += 1;
    if (obs.errorTag) {
      next.errorPatterns[obs.errorTag] = (next.errorPatterns[obs.errorTag] ?? 0) + 1;
    }
  }

  // Rule 3: mastery needs probability AND independent evidence.
  const wasMastered = state.status === 'mastered' || state.status === 'review-due';
  const meetsMastery =
    next.pKnown >= skill.mastery.pKnown &&
    next.independentCorrect >= skill.mastery.minIndependentCorrect;

  if (wasMastered) {
    if (correct && !obs.assisted) {
      next.reviewStreak += 1;
      next.status = 'mastered';
      const days = skill.reviewIntervalDays * 2 ** next.reviewStreak;
      next.nextReviewAt = new Date(Date.parse(obs.at) + days * DAY_MS).toISOString();
    } else if (!correct) {
      // Forgetting detected: back to learning, keep history.
      next.status = 'learning';
      next.reviewStreak = 0;
      next.nextReviewAt = undefined;
    }
  } else if (meetsMastery) {
    next.status = 'mastered';
    next.masteredAt = obs.at;
    next.reviewStreak = 0;
    next.nextReviewAt = new Date(
      Date.parse(obs.at) + skill.reviewIntervalDays * DAY_MS,
    ).toISOString();
  } else {
    next.status = 'learning';
  }
  return next;
}

/** Marks mastered skills whose review date has passed as due. Pure. */
export function refreshReviewStatus(state: SkillState, now: Date): SkillState {
  if (state.status === 'mastered' && state.nextReviewAt && Date.parse(state.nextReviewAt) <= now.getTime()) {
    return { ...state, status: 'review-due' };
  }
  return state;
}
