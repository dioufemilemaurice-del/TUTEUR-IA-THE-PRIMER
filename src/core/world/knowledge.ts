import { applyObservation, initialSkillState } from '../knowledge/bkt';
import type { LearnerMemory, LessonEpisode } from '../memory/schema';
import { getSkill, hasSkill } from '../curriculum/skills';
import { decodeSkillId, programmeFor, segment, wordsFor } from '../curriculum/programme';
import { KINDS, say } from './catalog';
import type { Observation, SkillState } from '../types';

/**
 * Knowledge-to-Action (docs/KNOWLEDGE_TO_ACTION.md, D-074).
 *
 * What the child knows becomes what the child can do in the world. A skill
 * never locks free play: it shapes what Leon *offers* (how many apples an
 * order asks for, which words the sign tiles show). Using a skill in the
 * world is recorded as evidence in a new context ('world'), with the same
 * deterministic BKT rules as a lesson: right first time = independent, right
 * after help = assisted (weak evidence), nothing a model said counts.
 */

const known = (s?: SkillState) => !!s && (s.status === 'mastered' || s.status === 'review-due');
const started = (s?: SkillState) => !!s && s.attempts > 0;

export interface Capabilities {
  /** The largest number Leon asks the child to count in the world. */
  countUpTo: number;
  addWithin: 0 | 5 | 10 | 20;
  subWithin: 0 | 5 | 10;
  canShareInTwo: boolean;
  canCompare: boolean;
  canMakeGroups: boolean;
  /** Skip counting the child has started: 2, 5 or 10 (0 = none yet). */
  skipBy: number[];
  canMakeTen: boolean;
  canDouble: boolean;
  /** Words the child has met in reading lessons (sign tiles, stall names). */
  readWords: string[];
  /** The decode skill the reading missions use (current unit), if any. */
  readSkillId?: string;
}

export function capabilities(m: LearnerMemory): Capabilities {
  const S = m.skills;
  const countUpTo = known(S['math.count.to10']) ? 10 : started(S['math.count.to10']) || known(S['math.count.to5']) ? 7 : 5;
  const addWithin = known(S['math.add.within20']) || started(S['math.add.within20']) ? 20 : started(S['math.add.within10']) ? 10 : started(S['math.add.within5']) ? 5 : 0;
  const subWithin = started(S['math.sub.within10']) ? 10 : started(S['math.sub.within5']) ? 5 : 0;
  const p = programmeFor(m.profile.locale);
  const words: string[] = [];
  let readSkillId: string | undefined;
  if (p) {
    for (const u of p.units) {
      const id = decodeSkillId(p, u.id);
      if (!started(S[id])) continue;
      readSkillId = id;
      for (const w of wordsFor(id)) if (!words.includes(w.word)) words.push(w.word);
    }
  }
  return {
    countUpTo,
    addWithin,
    subWithin,
    canShareInTwo: started(S['math.half.to10']) || known(S['math.doubles.to10']),
    canCompare: started(S['math.compare.to10']) || known(S['math.count.to10']),
    canMakeGroups: started(S['math.groups']),
    skipBy: [started(S['math.skip.twos']) ? 2 : 0, started(S['math.skip.fives']) ? 5 : 0, started(S['math.skip.tens']) ? 10 : 0].filter(Boolean),
    canMakeTen: started(S['math.bonds.to10']),
    canDouble: started(S['math.doubles.to10']),
    readWords: words,
    readSkillId,
  };
}

/**
 * World objects whose short name the child can decode with the letters and
 * sound spellings taught so far (orders in the Village of Sounds). Only kinds
 * with a one-word name in the child's language are used.
 */
export function readableKinds(m: LearnerMemory): { kind: string; word: string }[] {
  const p = programmeFor(m.profile.locale);
  if (!p) return [];
  const gs = [...p.known.map((x) => x.g)];
  let any = false;
  for (const u of p.units) {
    if (!started(m.skills[decodeSkillId(p, u.id)])) continue;
    any = true;
    gs.push(...u.graphemes.map((x) => x.g));
  }
  if (!any) return [];
  const out: { kind: string; word: string }[] = [];
  for (const k of KINDS) {
    if (!k.traits.includes('carriable') && !k.traits.includes('decor')) continue;
    const word = say(k.word ?? k.name, m.profile.locale).toLowerCase();
    if (!/^\p{L}+$/u.test(word) || word.length < 2) continue;
    if (segment(word, gs)) out.push({ kind: k.id, word });
  }
  return out;
}

/**
 * Words offered on sign tiles. Children who have not started reading yet get
 * a few first words read aloud by Leon (shared writing), so a sign is never
 * locked behind a lesson.
 */
export function signWords(m: LearnerMemory): { words: string[]; shared: boolean } {
  const c = capabilities(m);
  if (c.readWords.length >= 3) return { words: c.readWords.slice(-24), shared: false };
  const p = programmeFor(m.profile.locale);
  const first = p ? p.units.slice(0, 3).flatMap((u) => wordsFor(decodeSkillId(p, u.id)).map((w) => w.word)) : [];
  return { words: [...new Set([...c.readWords, ...first])].slice(0, 12), shared: true };
}

/**
 * Records the result of using a skill in the world. Returns the new memory.
 * `tries` is how many attempts the child needed (1 = right first time).
 */
export function recordWorldUse(m: LearnerMemory, a: { skillId: string; missionId: string; template: string; tries: number; right: boolean; at: Date }): LearnerMemory {
  if (!hasSkill(a.skillId)) return m;
  const skill = getSkill(a.skillId);
  const iso = a.at.toISOString();
  const obs: Observation[] = [];
  // Each wrong try is evidence too; a final success after a wrong try is assisted (Leon counted with the child).
  const wrong = a.right ? a.tries - 1 : a.tries;
  for (let i = 0; i < Math.min(wrong, 2); i++) obs.push({ skillId: a.skillId, outcome: 'incorrect', assisted: false, hintsUsed: 0, modality: 'touch', captureConfidence: 1, at: iso, context: 'world' });
  if (a.right) obs.push({ skillId: a.skillId, outcome: 'correct', assisted: a.tries > 1, hintsUsed: a.tries > 1 ? 1 : 0, modality: 'touch', captureConfidence: 1, at: iso, context: 'world' });
  let st = m.skills[a.skillId] ?? initialSkillState(skill);
  for (const o of obs) st = applyObservation(st, skill, o);
  const ep: LessonEpisode = {
    id: `world-${a.missionId}`,
    lessonId: `world:${a.template}`,
    skillIds: [a.skillId],
    startedAt: iso,
    endedAt: iso,
    completed: true,
    explanations: [],
    observations: obs,
    summary: {
      independentCorrect: a.right && a.tries === 1 ? 1 : 0,
      assistedCorrect: a.right && a.tries > 1 ? 1 : 0,
      incorrect: obs.filter((o) => o.outcome === 'incorrect').length,
      uncertain: 0,
      struggledWith: a.right && a.tries === 1 ? [] : [a.skillId],
      succeededWith: a.right ? [a.skillId] : [],
    },
    provider: 'world',
  };
  return { ...m, skills: { ...m.skills, [a.skillId]: st }, episodes: [...m.episodes, ep] };
}

/**
 * The evidence ladder shown to parents (D-074). Every rung is computed from
 * recorded observations only.
 */
export type Rung = 'introduced' | 'practised' | 'with-help' | 'on-their-own' | 'mastered' | 'retained' | 'used-in-world';

/** Days between two independent successes for retention to count as verified. */
export const RETENTION_DAYS = 7;
export function evidenceLadder(m: LearnerMemory, skillId: string): Rung[] {
  const st = m.skills[skillId];
  const out: Rung[] = [];
  if (!st) return out;
  out.push('introduced');
  if (st.attempts > 0) out.push('practised');
  if (st.assistedCorrect > 0) out.push('with-help');
  if (st.independentCorrect > 0) out.push('on-their-own');
  if (known(st)) out.push('mastered');
  // Retention: right on their own again at least a week after the first time right on their own.
  const alone = m.episodes
    .flatMap((e) => e.observations)
    .filter((o) => o.skillId === skillId && o.outcome === 'correct' && !o.assisted)
    .map((o) => Date.parse(o.at))
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  if (alone.length >= 2 && alone[alone.length - 1]! - alone[0]! >= RETENTION_DAYS * 86_400_000) out.push('retained');
  const usedInWorld = m.episodes.some((e) => e.provider === 'world' && e.observations.some((o) => o.skillId === skillId && o.outcome === 'correct' && !o.assisted && o.context === 'world'));
  if (usedInWorld) out.push('used-in-world');
  return out;
}

export const RUNG_TEXT: Record<Rung, { en: string; fr: string; es: string; pt: string }> = {
  introduced: { en: 'Introduced', fr: 'Découverte', es: 'Presentada', pt: 'Apresentada' },
  practised: { en: 'Practised', fr: 'Pratiquée', es: 'Practicada', pt: 'Praticada' },
  'with-help': { en: 'Right with help', fr: 'Réussie avec aide', es: 'Bien con ayuda', pt: 'Certa com ajuda' },
  'on-their-own': { en: 'Right on their own', fr: 'Réussie seul·e', es: 'Bien sin ayuda', pt: 'Certa sem ajuda' },
  mastered: { en: 'Mastered (estimate)', fr: 'Maîtrise estimée', es: 'Dominio estimado', pt: 'Domínio estimado' },
  retained: { en: 'Remembered a week later', fr: 'Retenue une semaine après', es: 'Recordada una semana después', pt: 'Lembrada uma semana depois' },
  'used-in-world': { en: 'Used in a new situation', fr: 'Réutilisée ailleurs', es: 'Usada en otra situación', pt: 'Usada em outra situação' },
};
