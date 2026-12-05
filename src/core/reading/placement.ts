import { assessSpokenWord, type SpeechHypothesis } from '../agent/assessment';
import { EN_WORDS } from '../curriculum/content';
import { skillsFor } from '../curriculum/engine';
import { wordsFor } from '../curriculum/programme';
import { SKILLS } from '../curriculum/skills';
import { applyObservation, initialSkillState } from '../knowledge/bkt';
import type { LearnerMemory } from '../memory/schema';
import type { Locale, Observation, ResponseOutcome } from '../types';

/**
 * Placement by reading aloud (Ello-style, D-060). The child reads two words
 * from each decoding step, easiest first; Leon stops at the first step the
 * child cannot read yet. Nothing is guessed:
 *  - each word read becomes a real speech observation on its decoding skill;
 *  - a word read correctly is also evidence for the letter-sounds in it (one
 *    cannot decode "map" without m, a and p), so those letter skills get the
 *    same observation;
 *  - "uncertain" (the recogniser could not tell) changes nothing
 *    (non-negotiable 3), and three uncertain words in a row end the check
 *    without any conclusion.
 */

export interface ReadProbe {
  skillId: string;
  words: { word: string; graphemes: string[] }[];
}

const V1_WORDS: Record<string, { word: string; graphemes: string[] }[]> = {
  'fr.dec.mots': [
    { word: 'lama', graphemes: ['l', 'a', 'm', 'a'] },
    { word: 'ami', graphemes: ['a', 'm', 'i'] },
  ],
};

function wordsOf(skillId: string) {
  const v1 = EN_WORDS.filter((w) => w.skillId === skillId).map((w) => ({ word: w.word, graphemes: w.graphemes }));
  if (v1.length) return v1;
  return V1_WORDS[skillId] ?? wordsFor(skillId);
}

/** Two words per decoding step, in teaching order. Short words first: they say most about decoding. */
export function readProbes(locale: Locale): ReadProbe[] {
  return skillsFor(locale, 'reading')
    .filter((s) => s.id.includes('.dec.'))
    .map((s) => {
      const ws = wordsOf(s.id).filter((w) => w.word.length >= 2);
      const pick = [...ws].sort((a, b) => a.word.length - b.word.length || a.word.localeCompare(b.word));
      // The shortest and a middle one, so both easy and typical words are seen.
      const two = pick.length > 2 ? [pick[0]!, pick[Math.floor(pick.length / 2)]!] : pick;
      return { skillId: s.id, words: two };
    })
    .filter((p) => p.words.length > 0);
}

export interface ReadAttempt {
  skillId: string;
  word: string;
  outcome: ResponseOutcome;
}

export type CheckState =
  | { kind: 'next'; probe: number; word: number }
  | { kind: 'done'; reason: 'not-yet' | 'all-read' | 'unclear'; reachedSkillId?: string };

/** What to ask next, given the attempts so far (pure: the screen replays it). */
export function nextStep(probes: ReadProbe[], attempts: ReadAttempt[]): CheckState {
  let uncertainRun = 0;
  for (const a of attempts) uncertainRun = a.outcome === 'uncertain' ? uncertainRun + 1 : 0;
  if (uncertainRun >= 3) return { kind: 'done', reason: 'unclear', reachedSkillId: lastPassed(probes, attempts) };
  for (let i = 0; i < probes.length; i++) {
    const p = probes[i]!;
    const mine = attempts.filter((a) => a.skillId === p.skillId);
    const wrong = mine.filter((a) => a.outcome === 'incorrect').length;
    // A confident miss on both words, or on one with the other unclear: this is where to start.
    if (mine.length >= p.words.length && wrong >= 1 && mine.filter((a) => a.outcome === 'correct').length === 0) {
      return { kind: 'done', reason: 'not-yet', reachedSkillId: lastPassed(probes, attempts) };
    }
    if (mine.length >= 2 && wrong >= 2) return { kind: 'done', reason: 'not-yet', reachedSkillId: lastPassed(probes, attempts) };
    if (mine.length < p.words.length) return { kind: 'next', probe: i, word: mine.length };
  }
  return { kind: 'done', reason: 'all-read', reachedSkillId: lastPassed(probes, attempts) };
}

function lastPassed(probes: ReadProbe[], attempts: ReadAttempt[]): string | undefined {
  let last: string | undefined;
  for (const p of probes) {
    const mine = attempts.filter((a) => a.skillId === p.skillId);
    if (mine.some((a) => a.outcome === 'correct') && !mine.some((a) => a.outcome === 'incorrect')) last = p.skillId;
  }
  return last;
}

export function assessProbeWord(probe: ReadProbe, wordIndex: number, hypotheses: SpeechHypothesis[]): ReadAttempt {
  const w = probe.words[wordIndex]!;
  return { skillId: probe.skillId, word: w.word, outcome: assessSpokenWord(w.word, hypotheses).outcome };
}

const LETTER = (skillId: string, g: string) => `${skillId.split('.')[0]}.ls.${g.toLowerCase()}`;

/** Apply the check to the learner's memory: real observations only (see header). */
export function applyReadCheck(memory: LearnerMemory, probes: ReadProbe[], attempts: ReadAttempt[], at: Date): LearnerMemory {
  const skills = { ...memory.skills };
  const observe = (skillId: string, outcome: ResponseOutcome) => {
    const def = SKILLS.find((s) => s.id === skillId);
    if (!def) return;
    const obs: Observation = { skillId, outcome, assisted: false, hintsUsed: 0, modality: 'speech', captureConfidence: 0.8, at: at.toISOString(), explanationId: undefined };
    skills[skillId] = applyObservation(skills[skillId] ?? initialSkillState(def), def, obs);
  };
  for (const a of attempts) {
    if (a.outcome === 'uncertain') continue;
    observe(a.skillId, a.outcome);
    if (a.outcome !== 'correct') continue;
    const w = probes.find((p) => p.skillId === a.skillId)?.words.find((x) => x.word === a.word);
    for (const g of new Set(w?.graphemes ?? [])) observe(LETTER(a.skillId, g), 'correct');
  }
  const read = attempts.filter((a) => a.outcome === 'correct').length;
  return {
    ...memory,
    skills,
    audit: [...memory.audit, { at: at.toISOString(), action: 'read-check', detail: `${attempts.length} words, ${read} read` }],
  };
}
