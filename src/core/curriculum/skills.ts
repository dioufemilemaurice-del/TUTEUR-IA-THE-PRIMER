import type { BktParams, Locale, SkillDefinition } from '../types';
import { MATH_SKILLS, mathTitle } from './math';
import { PROGRAMMES, programmeSkills } from './programme';

/**
 * LEON skill graph v1.
 *
 * English (en-US) reading follows the evidence base summarised in the IES
 * practice guide "Foundational Skills to Support Reading for Understanding in
 * Kindergarten Through 3rd Grade" (phonological awareness → letter–sound
 * correspondences → decoding → fluency with connected text → comprehension).
 * The sequence and all wording here are original to LEON; no third-party
 * curriculum material is copied. Letter order favours high-utility,
 * continuous consonants and an early short vowel so real words can be decoded
 * after only four correspondences (m, a, s, t → am, at, mat, sat, Sam).
 *
 * It is a working draft that MUST be reviewed by reading specialists before
 * commercial release (see docs/CURRICULUM.md).
 */

export const CURRICULUM_VERSION = '1.0.0';

const BKT_LETTER: BktParams = { pInit: 0.15, pLearn: 0.25, pSlip: 0.1, pGuess: 0.25 };
const BKT_DECODE: BktParams = { pInit: 0.05, pLearn: 0.2, pSlip: 0.1, pGuess: 0.15 };
const BKT_PA: BktParams = { pInit: 0.25, pLearn: 0.3, pSlip: 0.1, pGuess: 0.33 };
const BKT_MATH: BktParams = { pInit: 0.2, pLearn: 0.3, pSlip: 0.1, pGuess: 0.2 };

const letterSkill = (
  id: string,
  grapheme: string,
  keyword: string,
  stage: number,
  prerequisites: string[],
  locale: 'en-US' | 'fr-FR' = 'en-US',
): SkillDefinition => ({
  id,
  subject: 'reading',
  locale,
  title: locale === 'en-US' ? `Letter ${grapheme} says its sound` : `La lettre ${grapheme} et son son`,
  objective:
    locale === 'en-US'
      ? `Given the letter "${grapheme}", the child produces or recognises its most common sound (as in "${keyword}"), without a model.`
      : `Devant la lettre « ${grapheme} », l'enfant reconnaît ou produit son son le plus fréquent (comme dans « ${keyword} »), sans modèle.`,
  prerequisites,
  stage,
  activities: ['hear-and-find-letter', 'sound-to-picture', 'say-the-sound'],
  typicalErrors: ['letter-name-instead-of-sound', 'visual-confusion', 'added-schwa'],
  alternativeExplanations: ['keyword-picture', 'mouth-shape', 'sound-motion'],
  mastery: { pKnown: 0.9, minIndependentCorrect: 3 },
  reviewIntervalDays: 2,
  bkt: BKT_LETTER,
});

export const SKILLS: SkillDefinition[] = [
  // ── English reading: phonological awareness ────────────────────────────
  {
    id: 'en.pa.initial-sound',
    subject: 'reading',
    locale: 'en-US',
    title: 'Hear the first sound in a word',
    objective: 'The child identifies which of three spoken words begins with a target sound.',
    prerequisites: [],
    stage: 1,
    activities: ['odd-one-out-first-sound', 'picture-first-sound'],
    typicalErrors: ['attends-to-last-sound', 'meaning-over-sound'],
    alternativeExplanations: ['stretch-the-sound', 'mouth-shape'],
    mastery: { pKnown: 0.9, minIndependentCorrect: 3 },
    reviewIntervalDays: 3,
    bkt: BKT_PA,
  },
  {
    id: 'en.pa.blend-oral',
    subject: 'reading',
    locale: 'en-US',
    title: 'Blend three sounds into a word (by ear)',
    objective: 'Hearing /m/ /a/ /t/ spoken separately, the child says or picks "mat".',
    prerequisites: ['en.pa.initial-sound'],
    stage: 2,
    activities: ['robot-talk', 'blend-to-picture'],
    typicalErrors: ['drops-final-sound', 'guesses-from-first-sound'],
    alternativeExplanations: ['slide-sounds-together', 'continuous-blending'],
    mastery: { pKnown: 0.9, minIndependentCorrect: 3 },
    reviewIntervalDays: 3,
    bkt: BKT_PA,
  },
  // ── English reading: first letter–sound correspondences ────────────────
  letterSkill('en.ls.m', 'm', 'moon', 3, ['en.pa.initial-sound']),
  letterSkill('en.ls.a', 'a', 'apple', 3, ['en.pa.initial-sound']),
  letterSkill('en.ls.s', 's', 'sun', 4, ['en.pa.initial-sound']),
  letterSkill('en.ls.t', 't', 'top', 4, ['en.pa.initial-sound']),
  // ── English reading: decoding ──────────────────────────────────────────
  {
    id: 'en.dec.blend-mast',
    subject: 'reading',
    locale: 'en-US',
    title: 'Read words made of m, a, s, t',
    objective: 'The child decodes VC and CVC words built only from m, a, s, t (am, at, mat, sat, Sam) by blending, not guessing.',
    prerequisites: ['en.pa.blend-oral', 'en.ls.m', 'en.ls.a', 'en.ls.s', 'en.ls.t'],
    stage: 5,
    activities: ['sound-slide', 'word-to-picture', 'build-the-word'],
    typicalErrors: ['guesses-from-first-letter', 'segments-without-blending', 'vowel-swap'],
    alternativeExplanations: ['sound-slide', 'continuous-blending', 'build-the-word'],
    mastery: { pKnown: 0.9, minIndependentCorrect: 4 },
    reviewIntervalDays: 2,
    bkt: BKT_DECODE,
  },
  letterSkill('en.ls.p', 'p', 'pig', 6, ['en.ls.t']),
  letterSkill('en.ls.i', 'i', 'itch', 6, ['en.ls.a']),
  letterSkill('en.ls.n', 'n', 'nest', 6, ['en.ls.m']),
  {
    id: 'en.dec.cvc-short-a',
    subject: 'reading',
    locale: 'en-US',
    title: 'Read short-a words (map, nap, pan)',
    objective: 'The child decodes CVC words with short a using m, s, t, p, n.',
    prerequisites: ['en.dec.blend-mast', 'en.ls.p', 'en.ls.n'],
    stage: 7,
    activities: ['sound-slide', 'word-to-picture', 'change-one-sound'],
    typicalErrors: ['guesses-from-first-letter', 'vowel-swap'],
    alternativeExplanations: ['sound-slide', 'build-the-word'],
    mastery: { pKnown: 0.9, minIndependentCorrect: 4 },
    reviewIntervalDays: 2,
    bkt: BKT_DECODE,
  },
  {
    id: 'en.dec.cvc-short-i',
    subject: 'reading',
    locale: 'en-US',
    title: 'Read short-i words (sit, pin, tip)',
    objective: 'The child decodes CVC words with short i and contrasts them with short a.',
    prerequisites: ['en.dec.cvc-short-a', 'en.ls.i'],
    stage: 8,
    activities: ['sound-slide', 'a-or-i', 'word-to-picture'],
    typicalErrors: ['vowel-swap'],
    alternativeExplanations: ['vowel-contrast', 'sound-slide'],
    mastery: { pKnown: 0.9, minIndependentCorrect: 4 },
    reviewIntervalDays: 2,
    bkt: BKT_DECODE,
  },
  {
    id: 'en.hf.the-is',
    subject: 'reading',
    locale: 'en-US',
    title: 'Know the words "the" and "is"',
    objective: 'The child reads "the" and "is" on sight, noting which letters follow the usual sounds.',
    prerequisites: ['en.dec.blend-mast'],
    stage: 7,
    activities: ['heart-word', 'find-the-word'],
    typicalErrors: ['sounds-out-irregular-part'],
    alternativeExplanations: ['heart-word'],
    mastery: { pKnown: 0.9, minIndependentCorrect: 3 },
    reviewIntervalDays: 3,
    bkt: BKT_DECODE,
  },
  {
    id: 'en.flu.decodable-sentence',
    subject: 'reading',
    locale: 'en-US',
    title: 'Read a short decodable sentence',
    objective: 'The child reads a sentence made only of taught patterns (e.g. "Sam sat on the mat").',
    prerequisites: ['en.dec.cvc-short-a', 'en.hf.the-is'],
    stage: 9,
    activities: ['read-along', 'point-and-read'],
    typicalErrors: ['skips-words', 'guesses-from-picture'],
    alternativeExplanations: ['finger-tracking', 'echo-reading'],
    mastery: { pKnown: 0.85, minIndependentCorrect: 3 },
    reviewIntervalDays: 3,
    bkt: BKT_DECODE,
  },
  {
    id: 'en.comp.literal',
    subject: 'reading',
    locale: 'en-US',
    title: 'Answer a "who / what / where" question about a story',
    objective: 'After reading a decodable story, the child answers a literal question using the text.',
    prerequisites: ['en.flu.decodable-sentence'],
    stage: 10,
    activities: ['story-question'],
    typicalErrors: ['answers-from-background-knowledge'],
    alternativeExplanations: ['look-back-in-text'],
    mastery: { pKnown: 0.85, minIndependentCorrect: 3 },
    reviewIntervalDays: 4,
    bkt: BKT_DECODE,
  },

  // ── French reading (preserved, separate progression — not a translation) ─
  letterSkill('fr.ls.a', 'a', 'ananas', 1, [], 'fr-FR'),
  letterSkill('fr.ls.i', 'i', 'île', 1, [], 'fr-FR'),
  letterSkill('fr.ls.l', 'l', 'lune', 2, [], 'fr-FR'),
  letterSkill('fr.ls.m', 'm', 'melon', 2, [], 'fr-FR'),
  {
    id: 'fr.syl.cv',
    subject: 'reading',
    locale: 'fr-FR',
    title: 'Lire des syllabes consonne-voyelle (la, li, ma, mi)',
    objective: "L'enfant fusionne une consonne et une voyelle connues pour lire une syllabe.",
    prerequisites: ['fr.ls.a', 'fr.ls.i', 'fr.ls.l', 'fr.ls.m'],
    stage: 3,
    activities: ['glisse-les-sons', 'syllabe-image'],
    typicalErrors: ['inversion-syllabe', 'nom-de-lettre'],
    alternativeExplanations: ['glisse-les-sons', 'son-continu'],
    mastery: { pKnown: 0.9, minIndependentCorrect: 4 },
    reviewIntervalDays: 2,
    bkt: BKT_DECODE,
  },
  {
    id: 'fr.dec.mots',
    subject: 'reading',
    locale: 'fr-FR',
    title: 'Lire des mots de deux syllabes (lama, ami, mimi)',
    objective: "L'enfant lit des mots composés uniquement de syllabes déjà apprises.",
    prerequisites: ['fr.syl.cv'],
    stage: 4,
    activities: ['glisse-les-sons', 'mot-image'],
    typicalErrors: ['devine-avec-image'],
    alternativeExplanations: ['syllabe-par-syllabe'],
    mastery: { pKnown: 0.9, minIndependentCorrect: 4 },
    reviewIntervalDays: 2,
    bkt: BKT_DECODE,
  },

  // ── Mathematics (proves the engine beyond reading) ─────────────────────
  {
    id: 'math.count.to5',
    subject: 'math',
    locale: 'any',
    title: 'Count up to 5 objects',
    objective: 'The child counts a set of up to 5 objects with one-to-one correspondence and states how many.',
    prerequisites: [],
    stage: 1,
    activities: ['tap-to-count', 'how-many'],
    typicalErrors: ['double-count', 'skips-object', 'no-cardinality'],
    alternativeExplanations: ['touch-each-once', 'move-when-counted'],
    mastery: { pKnown: 0.9, minIndependentCorrect: 3 },
    reviewIntervalDays: 4,
    bkt: BKT_MATH,
  },
  {
    id: 'math.add.within5',
    subject: 'math',
    locale: 'any',
    title: 'Add within 5 (putting together)',
    objective: 'The child solves a + b ≤ 5 by joining two groups, first with objects, then without.',
    prerequisites: ['math.count.to5'],
    stage: 2,
    activities: ['join-groups', 'number-line-hops', 'ten-frame'],
    typicalErrors: ['counts-one-group-only', 'off-by-one', 'recounts-from-one'],
    alternativeExplanations: ['objects-join', 'number-line-hops', 'ten-frame', 'count-on'],
    mastery: { pKnown: 0.9, minIndependentCorrect: 3 },
    reviewIntervalDays: 3,
    bkt: BKT_MATH,
  },
  {
    id: 'math.add.within10',
    subject: 'math',
    locale: 'any',
    title: 'Add within 10 by counting on',
    objective: 'The child adds within 10 by counting on from the larger number.',
    prerequisites: ['math.add.within5'],
    stage: 3,
    activities: ['count-on', 'number-line-hops'],
    typicalErrors: ['counts-start-number-twice', 'recounts-from-one'],
    alternativeExplanations: ['count-on', 'number-line-hops', 'ten-frame'],
    mastery: { pKnown: 0.9, minIndependentCorrect: 4 },
    reviewIntervalDays: 3,
    bkt: BKT_MATH,
  },
];

// v2: generated reading programmes (EN/FR continued, ES, PT) and maths to 100.
SKILLS.push(...PROGRAMMES.flatMap(programmeSkills), ...MATH_SKILLS);

/** Story comprehension for the other teaching languages (English has its own above). */
const COMP_TITLES: Record<string, string> = {
  fr: 'Répondre à « qui / quoi / où » sur une histoire',
  es: 'Responder «quién / qué / dónde» sobre un cuento',
  pt: 'Responder “quem / o quê / onde” sobre uma história',
};
for (const p of PROGRAMMES.filter((x) => x.prefix !== 'en')) {
  const decode = SKILLS.filter((k) => k.id.startsWith(`${p.prefix}.dec.`));
  const after = decode[Math.min(3, decode.length - 1)];
  if (!after) continue;
  SKILLS.push({
    id: `${p.prefix}.comp.literal`,
    subject: 'reading',
    locale: p.locale,
    title: COMP_TITLES[p.prefix] ?? 'Answer a literal question about a story',
    objective: 'After reading a decodable story, the child answers a literal question using the text.',
    prerequisites: [after.id],
    stage: after.stage + 1,
    activities: ['story-question'],
    typicalErrors: ['answers-from-background-knowledge'],
    alternativeExplanations: ['look-back-in-text'],
    mastery: { pKnown: 0.85, minIndependentCorrect: 3 },
    reviewIntervalDays: 4,
    bkt: BKT_DECODE,
  });
}

/** The comprehension skill a story question counts towards, in the story's language. */
export function comprehensionSkillFor(locale: string): string {
  const prefix = locale.slice(0, 2);
  return SKILLS.some((k) => k.id === `${prefix}.comp.literal`) ? `${prefix}.comp.literal` : 'en.comp.literal';
}

const BY_ID = new Map(SKILLS.map((s) => [s.id, s]));

/** The skill's title in the given language (maths skills are shared across languages). */
export function skillTitle(id: string, locale: Locale): string {
  const s = getSkill(id);
  return s.subject === 'math' ? mathTitle(id, locale) : s.title;
}

export function getSkill(id: string): SkillDefinition {
  const skill = BY_ID.get(id);
  if (!skill) throw new Error(`Unknown skill: ${id}`);
  return skill;
}

export function hasSkill(id: string): boolean {
  return BY_ID.has(id);
}

/** Validates the graph: prerequisites exist, are earlier, and there are no cycles. */
export function validateSkillGraph(skills: SkillDefinition[] = SKILLS): string[] {
  const problems: string[] = [];
  const ids = new Map(skills.map((s) => [s.id, s]));
  if (ids.size !== skills.length) problems.push('duplicate skill ids');
  for (const s of skills) {
    for (const p of s.prerequisites) {
      const pre = ids.get(p);
      if (!pre) problems.push(`${s.id}: missing prerequisite ${p}`);
      else if (pre.stage > s.stage) problems.push(`${s.id}: prerequisite ${p} is at a later stage`);
      else if (pre.subject !== s.subject) problems.push(`${s.id}: cross-subject prerequisite ${p}`);
    }
  }
  const visiting = new Set<string>();
  const done = new Set<string>();
  const visit = (id: string): void => {
    if (done.has(id)) return;
    if (visiting.has(id)) {
      problems.push(`cycle through ${id}`);
      return;
    }
    visiting.add(id);
    for (const p of ids.get(id)?.prerequisites ?? []) visit(p);
    visiting.delete(id);
    done.add(id);
  };
  skills.forEach((s) => visit(s.id));
  return problems;
}
