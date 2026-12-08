import { mulberry32 } from '../curriculum/engine';
import { wordsFor } from '../curriculum/programme';
import type { LearnerMemory } from '../memory/schema';
import type { Locale } from '../types';
import { say } from '../world/catalog';
import { capabilities, recordWorldUse } from '../world/knowledge';
import { reasonFor, skillOk, WEIGHT, type Reason } from '../world/missions';
import type { Resource } from './objects';
import { DAY_MS, npc } from './sim';
import { COLLECT_CAP_HOURS, MAX_BAG, type World3DState } from './state';

/**
 * Knowledge-to-Action in the 3D village (directive §12, §20).
 *
 * Opportunities are not scripted quests: they come out of the world's state
 * (apples in the barn, the market's needs, the train and its wagons, the
 * café's tables, the library) crossed with what the knowledge model says the
 * child is ready for, due to review, or could use in a new place. The same
 * skill turns up in different places on different days (transfer), and the
 * check is always deterministic: the model of the child is updated only by
 * `recordWorldUse` (context 'world'), right first time = independent, after a
 * retry = assisted, never by an animation or a language model.
 */

export type OppKind = 'deliver' | 'wagons' | 'tables' | 'book' | 'compare' | 'left';

export interface Opportunity {
  id: string;
  kind: OppKind;
  npc: string;
  experience: string;
  /** Landmark where the marker stands. */
  at: string;
  skillId: string;
  reason: Reason;
  n?: number;
  a?: number;
  b?: number;
  word?: string;
  answer: number | string;
  choices?: (number | string)[];
  reward: Partial<Record<Resource, number>>;
}

/** Village days since the epoch (one per 20 real minutes): new situations appear as the village lives. */
export const villageDay = (now: Date) => Math.floor(now.getTime() / DAY_MS);

function around(ans: number, r: () => number, max: number): number[] {
  const set = new Set<number>([ans]);
  const c = [ans - 1, ans + 1, ans + 2, ans - 2].filter((x) => x >= 0 && x <= max);
  while (set.size < 3 && c.length) set.add(c.splice(Math.floor(r() * c.length), 1)[0]!);
  return [...set].sort((x, y) => x - y);
}

/** Apples the child can have right now: in the bag plus what the orchard has made since last collected. */
export function applesAvailable(w: World3DState, now: Date): number {
  const hours = Math.min(COLLECT_CAP_HOURS, (now.getTime() - Date.parse(w.collectedAt)) / 3_600_000);
  const trees = 3 + w.placed.filter((p) => p.def === 'apple-tree').length;
  return Math.min(MAX_BAG, w.bag.apple + Math.floor(hours * trees * 0.5));
}

/**
 * The situations open in the village right now, best first (at most 3).
 * Empty when nothing fits: the village is then simply there to play in.
 */
export function opportunities(m: LearnerMemory, w: World3DState, now: Date, opts: { canHear: boolean } = { canHear: true }): Opportunity[] {
  const day = villageDay(now);
  const r = mulberry32(w.seed * 31 + day);
  const c = capabilities(m);
  const doneToday = new Set(w.resolved.filter((x) => x.id.startsWith(`o${day}-`)).map((x) => x.kind));
  const recentSkill = w.resolved.slice(-2).map((x) => x.skillId);
  const out: { w: number; o: Opportunity }[] = [];
  const add = (o: Omit<Opportunity, 'id' | 'reason'>) => {
    if (doneToday.has(o.kind) || !skillOk(m, o.skillId)) return;
    const reason = reasonFor(m, o.skillId, now);
    // The same skill twice in a row only when it is due for review.
    const w0 = WEIGHT[reason] * (recentSkill.includes(o.skillId) && reason !== 'review' ? 0.3 : 1);
    out.push({ w: w0 + r() * 0.5, o: { ...o, id: `o${day}-${o.kind}`, reason } });
  };
  const apples = applesAvailable(w, now);

  // The market needs apples; the train can carry them; the child loads and counts.
  {
    const n = Math.min(apples, 2 + Math.floor(r() * (c.countUpTo - 1)));
    if (n >= 2) add({ kind: 'deliver', npc: 'bao', experience: 'market', at: 'market', skillId: n <= 5 ? 'math.count.to5' : 'math.count.to10', n, answer: n, reward: { stone: 2, wood: 1 } });
  }
  // Two wagons arrive at the station: how many apples in all?
  if (c.addWithin) {
    const max = Math.min(c.addWithin, 10);
    const a = 1 + Math.floor(r() * (max - 2));
    const b = 1 + Math.floor(r() * Math.max(1, Math.min(4, max - a)));
    add({ kind: 'wagons', npc: 'juno', experience: 'railway', at: 'station', skillId: max <= 5 ? 'math.add.within5' : 'math.add.within10', a, b, answer: a + b, choices: around(a + b, r, max + 2), reward: { wood: 2 } });
  }
  // Pip had apples and gave some to the train: how many are left?
  if (c.subWithin) {
    const a = 3 + Math.floor(r() * (c.subWithin - 2));
    const b = 1 + Math.floor(r() * (a - 1));
    add({ kind: 'left', npc: 'pip', experience: 'farm', at: 'farm-barn', skillId: c.subWithin <= 5 ? 'math.sub.within5' : 'math.sub.within10', a, b, answer: a - b, choices: around(a - b, r, a), reward: { wheat: 2 } });
  }
  // The café: equal tables of guests (groups, toward multiplication).
  if (c.canMakeGroups) {
    const g = 2 + Math.floor(r() * 2);
    const k = 2 + Math.floor(r() * 3);
    add({ kind: 'tables', npc: 'bao', experience: 'market', at: 'market', skillId: 'math.groups', a: g, b: k, answer: g * k, choices: around(g * k, r, g * k + 3), reward: { wood: 2, stone: 1 } });
  }
  // Two crates in the barn: which has more?
  if (c.canCompare) {
    const a = 1 + Math.floor(r() * 9);
    let b = 1 + Math.floor(r() * 9);
    if (a === b) b = a === 9 ? 8 : a + 1;
    add({ kind: 'compare', npc: 'pip', experience: 'farm', at: 'farm-barn', skillId: 'math.compare.to10', a, b, answer: a > b ? 'left' : 'right', choices: ['left', 'right'], reward: { apple: 2 } });
  }
  // The library: Mira asks for a book by its word; the child reads the covers (the word is spoken, never shown with a picture).
  if (opts.canHear && c.readSkillId) {
    const words = wordsFor(c.readSkillId).map((x) => x.word).filter((x) => x.length >= 2);
    if (words.length >= 3) {
      const pool = [...words];
      const pick = () => pool.splice(Math.floor(r() * pool.length), 1)[0]!;
      const word = pick();
      const choices = [word, pick(), pick()].sort(() => r() - 0.5);
      add({ kind: 'book', npc: 'mira', experience: 'library', at: 'library', skillId: c.readSkillId, word, answer: word, choices, reward: { flower: 2 } });
    }
  }
  return out.sort((x, y) => y.w - x.w).slice(0, 3).map((x) => x.o);
}

export function checkOpportunity(o: Opportunity, answer: number | string): boolean {
  return answer === o.answer;
}

/**
 * Records the child's work: a real observation for the knowledge model
 * (context 'world'), the world's thanks (a real gift into the bag), and for
 * a delivery, the apples really leave the bag. "Not yet" takes nothing away.
 */
export function resolveOpportunity(m: LearnerMemory, w: World3DState, o: Opportunity, res: { right: boolean; tries: number }, now: Date): { memory: LearnerMemory; world: World3DState } {
  const outcome: 'not-yet' | 'independent' | 'assisted' = !res.right ? 'not-yet' : res.tries === 1 ? 'independent' : 'assisted';
  const memory = recordWorldUse(m, { skillId: o.skillId, missionId: `${o.id}-${now.getTime().toString(36)}`, template: `3d-${o.kind}`, tries: res.tries, right: res.right, at: now });
  const bag = { ...w.bag };
  if (res.right) {
    if (o.kind === 'deliver' && o.n) bag.apple = Math.max(0, bag.apple - o.n);
    for (const [k, n] of Object.entries(o.reward) as [Resource, number][]) bag[k] = Math.min(MAX_BAG, bag[k] + n);
  }
  const world: World3DState = {
    ...w,
    bag,
    resolved: [...w.resolved, { id: o.id, kind: o.kind, skillId: o.skillId, outcome, at: now.toISOString() }].slice(-200),
    log: [...w.log, { t: 'opportunity', at: now.toISOString(), d: `${o.kind}:${outcome}` }].slice(-200),
  };
  return { memory, world };
}

/**
 * What the character says, with digits (read aloud by the voice). For a book,
 * the word is only spoken (`spoken: true`); the written line never shows it,
 * so the child really reads the covers.
 */
export function opportunityLine(o: Opportunity, locale: Locale, spoken = false): string {
  const who = npc(o.npc)?.name ?? '';
  const T = (en: string, fr: string, es: string, pt: string) => `${who} : ${say({ en, fr, es, pt }, locale)}`.replace(' : ', locale.startsWith('fr') ? ' : ' : ': ');
  switch (o.kind) {
    case 'deliver':
      return T(`The market needs ${o.n} apples. Can you load ${o.n} apples on the train?`, `Le marché a besoin de ${o.n} pommes. Tu peux charger ${o.n} pommes dans le train ?`, `El mercado necesita ${o.n} manzanas. ¿Cargas ${o.n} manzanas en el tren?`, `A feira precisa de ${o.n} maçãs. Você carrega ${o.n} maçãs no trem?`);
    case 'wagons':
      return T(`One wagon has ${o.a} apples, the other has ${o.b}. How many apples in all?`, `Un wagon a ${o.a} pommes, l'autre en a ${o.b}. Combien de pommes en tout ?`, `Un vagón tiene ${o.a} manzanas y el otro ${o.b}. ¿Cuántas en total?`, `Um vagão tem ${o.a} maçãs e o outro ${o.b}. Quantas ao todo?`);
    case 'left':
      return T(`I had ${o.a} apples. I gave ${o.b} to the train. How many are left?`, `J'avais ${o.a} pommes. J'en ai donné ${o.b} au train. Combien m'en reste-t-il ?`, `Tenía ${o.a} manzanas. Di ${o.b} al tren. ¿Cuántas quedan?`, `Eu tinha ${o.a} maçãs. Dei ${o.b} ao trem. Quantas sobraram?`);
    case 'tables':
      return T(`${o.a} tables, ${o.b} friends at each table. How many friends came to the café?`, `${o.a} tables, ${o.b} amis à chaque table. Combien d'amis sont venus au café ?`, `${o.a} mesas, ${o.b} amigos en cada mesa. ¿Cuántos amigos vinieron al café?`, `${o.a} mesas, ${o.b} amigos em cada mesa. Quantos amigos vieram ao café?`);
    case 'compare':
      return T('Which crate has more apples?', 'Quelle caisse a le plus de pommes ?', '¿Qué caja tiene más manzanas?', 'Qual caixa tem mais maçãs?');
    case 'book':
      return spoken
        ? T(`Can you find the book "${o.word}"?`, `Tu peux trouver le livre « ${o.word} » ?`, `¿Encuentras el libro «${o.word}»?`, `Você encontra o livro "${o.word}"?`)
        : T('Can you find the book I say? Listen!', 'Tu peux trouver le livre que je dis ? Écoute !', '¿Encuentras el libro que digo? ¡Escucha!', 'Você encontra o livro que eu digo? Escute!');
  }
}
