import { isUnlocked, mulberry32 } from '../curriculum/engine';
import { getSkill, hasSkill } from '../curriculum/skills';
import type { LearnerMemory } from '../memory/schema';
import type { Locale } from '../types';
import { is, kind, say, SUPPLIES, type Theme, type ZoneId } from './catalog';
import { basketOf, gift, giveAway, type MissionRecord, type WorldState } from './engine';
import { capabilities, recordWorldUse } from './knowledge';
import { themeOf } from './themes';

/**
 * Mission Engine (docs/KNOWLEDGE_TO_ACTION.md, D-075).
 *
 * Missions are small requests from the island's friends that need a skill
 * the child is learning: "Pip needs 4 apples for the jam". They are built on
 * the device from the child's skills, interests and world: no model, no
 * network. Every mission says why it was chosen, is checked
 * deterministically, and gives a real thing back into the world.
 */

export type Template = 'gather' | 'add-more' | 'take-away' | 'share' | 'compare' | 'groups' | 'read-stall';
export type Reason = 'review' | 'learning' | 'use-it' | 'first-step';
export type FriendId = 'pip' | 'nora' | 'tiko' | 'mira';

export const FRIENDS: Record<FriendId, { name: string; zone: ZoneId; role: { en: string; fr: string; es: string; pt: string } }> = {
  pip: { name: 'Pip', zone: 'garden', role: { en: 'the hedgehog baker', fr: 'le hérisson boulanger', es: 'el erizo panadero', pt: 'o ouriço padeiro' } },
  nora: { name: 'Nora', zone: 'harbour', role: { en: 'the heron captain', fr: 'la capitaine héron', es: 'la capitana garza', pt: 'a capitã garça' } },
  tiko: { name: 'Tiko', zone: 'workshop', role: { en: 'the little robot builder', fr: 'le petit robot bâtisseur', es: 'el pequeño robot constructor', pt: 'o robozinho construtor' } },
  mira: { name: 'Mira', zone: 'library', role: { en: 'the mole librarian', fr: 'la taupe bibliothécaire', es: 'la topa bibliotecaria', pt: 'a toupeira bibliotecária' } },
};

export interface Mission {
  id: string;
  template: Template;
  skillId: string;
  reason: Reason;
  theme: Theme;
  friend: FriendId;
  item: string;
  /** gather: how many to give. share: the total. */
  n?: number;
  a?: number;
  b?: number;
  words?: string[];
  /** The right answer: a number, 'left'/'right', or a word. */
  answer: number | string;
  choices?: (number | string)[];
  /** What the friend gives back. */
  reward: string;
}

/** Countable things per theme, easiest to get first (supplies and harvests before crafting). */
const THEME_ITEMS: Record<Theme, string[]> = {
  nature: ['apple', 'carrot', 'flower'],
  dinosaurs: ['dino-egg', 'dino', 'apple'],
  castles: ['flag', 'tower', 'apple'],
  space: ['star', 'rocket-part', 'apple'],
  sea: ['shell', 'fish-toy', 'apple'],
  vehicles: ['wheel', 'apple', 'carrot'],
};
const REWARD: Record<string, string> = { apple: 'jam', carrot: 'bench', flower: 'bouquet', 'dino-egg': 'dino', dino: 'fence', flag: 'tower', tower: 'flag', star: 'rocket-part', 'rocket-part': 'star', shell: 'fish-toy', 'fish-toy': 'crate', wheel: 'cart' };

/** Can the child get `n` of this kind in their world right now, without buying or waiting? */
export function obtainable(w: WorldState, k: string, n: number): boolean {
  if (basketOf(w).filter((e) => e.kind === k).length >= n) return true;
  if (SUPPLIES.some((s) => s.kind === k)) return true;
  const ground = Object.values(w.entities);
  if (ground.some((e) => is(e.kind, 'producer') && kind(e.kind).produces?.kind === k)) return n <= 10;
  const crafted = ['bench', 'fence', 'birdhouse', 'wheel', 'crate', 'tower', 'flag', 'rocket-part', 'fish-toy'];
  if (crafted.includes(k) && ground.some((e) => e.kind === 'wood-pile') && ground.some((e) => e.kind === 'workbench')) return n <= 3;
  return false;
}

const skillOk = (m: LearnerMemory, id: string | undefined) => !!id && hasSkill(id) && isUnlocked(m, getSkill(id));

function reasonFor(m: LearnerMemory, id: string, now: Date): Reason {
  const s = m.skills[id];
  if (s?.nextReviewAt && Date.parse(s.nextReviewAt) <= now.getTime()) return 'review';
  if (s?.status === 'mastered' || s?.status === 'review-due') return 'use-it';
  if (s && s.attempts > 0) return 'learning';
  return 'first-step';
}
const WEIGHT: Record<Reason, number> = { review: 4, learning: 3, 'use-it': 2, 'first-step': 0.6 };

const pickFrom = <T,>(xs: T[], r: () => number) => xs[Math.floor(r() * xs.length)]!;
function choicesAround(ans: number, r: () => number, max: number): number[] {
  const set = new Set<number>([ans]);
  const cands = [ans - 1, ans + 1, ans + 2, ans - 2].filter((x) => x >= 0 && x <= max);
  while (set.size < 3 && cands.length) set.add(cands.splice(Math.floor(r() * cands.length), 1)[0]!);
  return [...set].sort((a, b) => a - b);
}

/**
 * Chooses the next mission. Returns null when nothing fits (then the world is
 * simply free play: no mission is invented to fill the gap).
 */
export function nextMission(m: LearnerMemory, w: WorldState, now: Date, opts: { canHear: boolean; seed?: number; only?: Template } = { canHear: true }): Mission | null {
  const c = capabilities(m);
  const theme = themeOf(m);
  const r = mulberry32(opts.seed ?? now.getTime());
  const recent = (w.done ?? []).slice(-3);
  const items = THEME_ITEMS[theme];
  const item = (n: number) => items.find((k) => obtainable(w, k, n)) ?? 'apple';
  const id = `m${now.getTime().toString(36)}${Math.floor(r() * 1e6).toString(36)}`;
  const cands: { w: number; make: () => Mission }[] = [];
  const add = (template: Template, skillId: string | undefined, make: (skillId: string, reason: Reason) => Omit<Mission, 'id' | 'template' | 'skillId' | 'reason' | 'theme'>) => {
    if (opts.only && opts.only !== template) return;
    if (!skillOk(m, skillId)) return;
    if (recent.some((x) => x.template === template && x.skillId === skillId)) return;
    const reason = reasonFor(m, skillId!, now);
    cands.push({ w: WEIGHT[reason], make: () => ({ id, template, skillId: skillId!, reason, theme, ...make(skillId!, reason) }) });
  };

  // Counting: "Pip needs n apples."
  {
    const n = 2 + Math.floor(r() * (c.countUpTo - 1));
    const sid = n <= 5 ? 'math.count.to5' : 'math.count.to10';
    const k = item(n);
    add('gather', sid, () => ({ friend: k === 'apple' || k === 'carrot' || k === 'flower' ? 'pip' : 'tiko', item: k, n, answer: n, reward: REWARD[k] ?? 'jam' }));
  }
  if (c.addWithin) {
    const max = Math.min(c.addWithin, 10);
    const a = 1 + Math.floor(r() * (max - 2));
    const b = 1 + Math.floor(r() * Math.max(1, Math.min(4, max - a - 0)));
    const k = item(b);
    add('add-more', max <= 5 ? 'math.add.within5' : 'math.add.within10', () => ({ friend: 'nora', item: k, a, b, answer: a + b, choices: choicesAround(a + b, r, max + 2), reward: REWARD[k] ?? 'jam' }));
  }
  if (c.subWithin) {
    const a = 3 + Math.floor(r() * (c.subWithin - 2));
    const b = 1 + Math.floor(r() * (a - 1));
    const k = items[0]!;
    add('take-away', c.subWithin <= 5 ? 'math.sub.within5' : 'math.sub.within10', () => ({ friend: 'pip', item: k, a, b, answer: a - b, choices: choicesAround(a - b, r, a), reward: REWARD[k] ?? 'jam' }));
  }
  if (c.canShareInTwo) {
    const n = 2 * (1 + Math.floor(r() * 4));
    const k = item(n);
    add('share', 'math.half.to10', () => ({ friend: 'nora', item: k, n, answer: n / 2, reward: REWARD[k] ?? 'jam' }));
  }
  if (c.canCompare) {
    const a = 1 + Math.floor(r() * 9);
    let b = 1 + Math.floor(r() * 9);
    if (a === b) b = a === 9 ? 8 : a + 1;
    const k = items[0]!;
    add('compare', 'math.compare.to10', () => ({ friend: 'tiko', item: k, a, b, answer: a > b ? 'left' : 'right', choices: ['left', 'right'], reward: REWARD[k] ?? 'jam' }));
  }
  if (c.canMakeGroups) {
    const g = 2 + Math.floor(r() * 3);
    const e = 2 + Math.floor(r() * 3);
    const k = items[0]!;
    add('groups', 'math.groups', () => ({ friend: 'nora', item: k, a: g, b: e, answer: g * e, choices: choicesAround(g * e, r, g * e + 3), reward: REWARD[k] ?? 'jam' }));
  }
  if (opts.canHear && c.readSkillId && c.readWords.length >= 3) {
    const pool = [...new Set(c.readWords.slice(-12))];
    const three: string[] = [];
    while (three.length < 3 && pool.length) three.push(pool.splice(Math.floor(r() * pool.length), 1)[0]!);
    if (three.length === 3) {
      const target = pickFrom(three, r);
      add('read-stall', c.readSkillId, () => ({ friend: 'mira', item: items[0]!, words: three, answer: target, choices: three, reward: REWARD[items[0]!] ?? 'jam' }));
    }
  }
  if (!cands.length) return null;
  const total = cands.reduce((s, x) => s + x.w, 0);
  let x = r() * total;
  for (const cd of cands) {
    x -= cd.w;
    if (x <= 0) return cd.make();
  }
  return cands[cands.length - 1]!.make();
}

/** What the child did: items handed over (counts per side for 'share') and/or an answer tapped. */
export interface Attempt {
  given?: number;
  sides?: [number, number];
  choice?: number | string;
}

/** Deterministic check. */
export function checkMission(ms: Mission, at: Attempt): boolean {
  switch (ms.template) {
    case 'gather':
      return at.given === ms.n;
    case 'share':
      return !!at.sides && at.sides[0] === at.sides[1] && at.sides[0] + at.sides[1] === ms.n;
    case 'add-more':
      return at.given === ms.b && at.choice === ms.answer;
    default:
      return at.choice === ms.answer;
  }
}

/**
 * Finishes a mission: the items handed over leave the basket, the friend
 * gives a thing back, the attempt is recorded as world evidence. Not-yet
 * results keep the child's items and give nothing back, without any penalty.
 */
export function finishMission(m: LearnerMemory, w: WorldState, ms: Mission, r: { right: boolean; tries: number; givenIds: string[] }, now: Date): { memory: LearnerMemory; world: WorldState; giftId: string | null } {
  let world = w;
  let giftId: string | null = null;
  if (r.right) {
    world = giveAway(world, r.givenIds);
    const g = gift(world, ms.reward, FRIENDS[ms.friend].zone, now);
    world = g.world;
    giftId = g.id;
  }
  const rec: MissionRecord = { id: ms.id, template: ms.template, skillId: ms.skillId, at: now.toISOString(), outcome: !r.right ? 'not-yet' : r.tries === 1 ? 'independent' : 'assisted' };
  world = { ...world, done: [...(world.done ?? []), rec].slice(-60) };
  const memory = recordWorldUse(m, { skillId: ms.skillId, missionId: ms.id, template: ms.template, tries: r.tries, right: r.right, at: now });
  return { memory, world, giftId };
}

/** What the friend says, in the child's language. Numbers are written as digits so they can be read aloud. */
export function missionLine(ms: Mission, locale: Locale): string {
  const f = FRIENDS[ms.friend].name;
  const k = kind(ms.item);
  const many = (n: number) => `${n} ${say(n === 1 ? k.name : k.plural, locale)}`;
  const L = (en: string, fr: string, es: string, pt: string) => say({ en, fr, es, pt }, locale);
  switch (ms.template) {
    case 'gather':
      return L(`${f} needs ${many(ms.n!)}. Can you bring them?`, `${f} a besoin de ${many(ms.n!)}. Tu peux les apporter ?`, `${f} necesita ${many(ms.n!)}. ¿Se los traes?`, `${f} precisa de ${many(ms.n!)}. Você pode trazer?`);
    case 'add-more':
      return L(`There are ${many(ms.a!)} in the crate. Put in ${ms.b} more. How many now?`, `Il y a ${many(ms.a!)} dans la caisse. Ajoute-en ${ms.b}. Combien maintenant ?`, `Hay ${many(ms.a!)} en la caja. Pon ${ms.b} más. ¿Cuántos hay ahora?`, `Há ${many(ms.a!)} na caixa. Coloque mais ${ms.b}. Quantos agora?`);
    case 'take-away':
      return L(`${f} had ${many(ms.a!)} and used ${ms.b}. How many are left?`, `${f} avait ${many(ms.a!)} et en a utilisé ${ms.b}. Combien en reste-t-il ?`, `${f} tenía ${many(ms.a!)} y usó ${ms.b}. ¿Cuántos quedan?`, `${f} tinha ${many(ms.a!)} e usou ${ms.b}. Quantos sobraram?`);
    case 'share':
      return L(`Share ${many(ms.n!)} fairly between the two boats.`, `Partage ${many(ms.n!)} équitablement entre les deux bateaux.`, `Reparte ${many(ms.n!)} por igual entre los dos barcos.`, `Divida ${many(ms.n!)} igualmente entre os dois barcos.`);
    case 'compare':
      return L(`Which crate has more ${say(k.plural, locale)}?`, `Quelle caisse a le plus de ${say(k.plural, locale)} ?`, `¿Qué caja tiene más ${say(k.plural, locale)}?`, `Qual caixa tem mais ${say(k.plural, locale)}?`);
    case 'groups':
      return L(`${ms.a} crates, ${ms.b} in each. How many in all?`, `${ms.a} caisses, ${ms.b} dans chacune. Combien en tout ?`, `${ms.a} cajas, ${ms.b} en cada una. ¿Cuántos en total?`, `${ms.a} caixas, ${ms.b} em cada uma. Quantos ao todo?`);
    case 'read-stall':
      return L(`Mira’s shop is called “${ms.answer}”. Which sign says it?`, `La boutique de Mira s’appelle « ${ms.answer} ». Quel panneau le dit ?`, `La tienda de Mira se llama «${ms.answer}». ¿Qué letrero lo dice?`, `A loja da Mira se chama “${ms.answer}”. Qual placa diz isso?`);
  }
}

/** Why Leon chose it, for the parent space ("why this activity?"). */
export function reasonText(r: Reason, locale: Locale): string {
  return say(
    {
      review: { en: 'Time to remember a skill learned a while ago.', fr: 'Le moment de se rappeler une compétence apprise il y a un moment.', es: 'Momento de recordar algo aprendido hace un tiempo.', pt: 'Hora de lembrar algo aprendido há um tempo.' },
      learning: { en: 'Practise a skill being learned, in a new situation.', fr: 'S’entraîner sur une compétence en cours, dans une situation nouvelle.', es: 'Practicar algo que está aprendiendo, en otra situación.', pt: 'Praticar algo em aprendizado, numa situação nova.' },
      'use-it': { en: 'Use a skill already mastered somewhere new.', fr: 'Réutiliser ailleurs une compétence déjà maîtrisée.', es: 'Usar en otro lugar algo ya dominado.', pt: 'Usar em outro lugar algo já dominado.' },
      'first-step': { en: 'A first gentle try of the next skill.', fr: 'Un premier essai tout doux de la prochaine compétence.', es: 'Un primer intento suave de lo siguiente.', pt: 'Uma primeira tentativa suave do próximo passo.' },
    }[r],
    locale,
  );
}

