import type { ExerciseItem } from '../agent/lesson-types';
import { tr, type BktParams, type Locale, type SkillDefinition } from '../types';

/**
 * LEON maths v2: from counting to 10 up to numbers to 100, adding and taking
 * away within 20, tens and ones. Original sequence following the usual early
 * number progression (count → compare → compose → place value). Every item is
 * generated, so there is unlimited practice; prompts never show the answer.
 */

const BKT: BktParams = { pInit: 0.2, pLearn: 0.3, pSlip: 0.1, pGuess: 0.33 };

type Def = { id: string; stage: number; pre: string[]; title: { en: string; fr: string; es: string; pt: string }; strategies: string[] };

const DEFS: Def[] = [
  { id: 'math.count.to10', stage: 10, pre: ['math.count.to5'], title: { en: 'Count up to 10', fr: 'Compter jusqu’à 10', es: 'Contar hasta 10', pt: 'Contar até 10' }, strategies: ['touch-each-once'] },
  { id: 'math.compare.to10', stage: 11, pre: ['math.count.to10'], title: { en: 'Which number is bigger (to 10)', fr: 'Quel nombre est le plus grand (jusqu’à 10)', es: '¿Qué número es mayor? (hasta 10)', pt: 'Qual número é maior (até 10)' }, strategies: ['number-path'] },
  { id: 'math.next.to20', stage: 12, pre: ['math.count.to10'], title: { en: 'What comes next (to 20)', fr: 'Le nombre qui suit (jusqu’à 20)', es: '¿Qué número sigue? (hasta 20)', pt: 'Qual número vem depois (até 20)' }, strategies: ['number-path'] },
  { id: 'math.sub.within5', stage: 13, pre: ['math.add.within5'], title: { en: 'Take away within 5', fr: 'Enlever jusqu’à 5', es: 'Restar hasta 5', pt: 'Tirar até 5' }, strategies: ['take-away', 'number-path'] },
  { id: 'math.sub.within10', stage: 14, pre: ['math.sub.within5', 'math.add.within10'], title: { en: 'Take away within 10', fr: 'Enlever jusqu’à 10', es: 'Restar hasta 10', pt: 'Tirar até 10' }, strategies: ['take-away', 'number-path'] },
  { id: 'math.add.within20', stage: 15, pre: ['math.add.within10', 'math.next.to20'], title: { en: 'Add within 20', fr: 'Additionner jusqu’à 20', es: 'Sumar hasta 20', pt: 'Somar até 20' }, strategies: ['count-on', 'number-line-hops'] },
  { id: 'math.skip.tens', stage: 16, pre: ['math.next.to20'], title: { en: 'Count by tens', fr: 'Compter de 10 en 10', es: 'Contar de 10 en 10', pt: 'Contar de 10 em 10' }, strategies: ['number-path'] },
  { id: 'math.place.tens-ones', stage: 17, pre: ['math.skip.tens'], title: { en: 'Tens and ones', fr: 'Dizaines et unités', es: 'Decenas y unidades', pt: 'Dezenas e unidades' }, strategies: ['number-path'] },
  { id: 'math.next.to100', stage: 18, pre: ['math.place.tens-ones'], title: { en: 'Before and after (to 100)', fr: 'Avant et après (jusqu’à 100)', es: 'Antes y después (hasta 100)', pt: 'Antes e depois (até 100)' }, strategies: ['number-path'] },
  { id: 'math.compare.to100', stage: 19, pre: ['math.next.to100'], title: { en: 'Which number is bigger (to 100)', fr: 'Quel nombre est le plus grand (jusqu’à 100)', es: '¿Qué número es mayor? (hasta 100)', pt: 'Qual número é maior (até 100)' }, strategies: ['number-path'] },
  { id: 'math.add.tens', stage: 20, pre: ['math.place.tens-ones'], title: { en: 'Add tens', fr: 'Ajouter des dizaines', es: 'Sumar decenas', pt: 'Somar dezenas' }, strategies: ['number-path'] },
  { id: 'math.doubles.to10', stage: 21, pre: ['math.add.within10'], title: { en: 'Doubles to 10', fr: 'Les doubles jusqu’à 10', es: 'Los dobles hasta 10', pt: 'Os dobros até 10' }, strategies: ['count-on', 'number-line-hops'] },
  { id: 'math.bonds.to10', stage: 22, pre: ['math.add.within10', 'math.sub.within10'], title: { en: 'Make 10', fr: 'Faire 10', es: 'Formar 10', pt: 'Formar 10' }, strategies: ['take-away', 'number-path'] },
  { id: 'math.half.to10', stage: 23, pre: ['math.doubles.to10'], title: { en: 'Share in two', fr: 'Partager en deux', es: 'Repartir en dos', pt: 'Dividir em dois' }, strategies: ['take-away', 'number-path'] },
  { id: 'math.skip.twos', stage: 24, pre: ['math.next.to20'], title: { en: 'Count by twos', fr: 'Compter de 2 en 2', es: 'Contar de 2 en 2', pt: 'Contar de 2 em 2' }, strategies: ['number-path'] },
  { id: 'math.skip.fives', stage: 25, pre: ['math.skip.twos', 'math.skip.tens'], title: { en: 'Count by fives', fr: 'Compter de 5 en 5', es: 'Contar de 5 en 5', pt: 'Contar de 5 em 5' }, strategies: ['number-path'] },
  { id: 'math.sub.within20', stage: 26, pre: ['math.sub.within10', 'math.add.within20'], title: { en: 'Take away within 20', fr: 'Enlever jusqu’à 20', es: 'Restar hasta 20', pt: 'Tirar até 20' }, strategies: ['number-path'] },
  // Grade 2 / CE1 / 2.º primaria / 2.º ano (D-045).
  { id: 'math.add.within100', stage: 27, pre: ['math.add.tens', 'math.add.within20'], title: { en: 'Add within 100', fr: 'Additionner jusqu’à 100', es: 'Sumar hasta 100', pt: 'Somar até 100' }, strategies: ['count-on', 'number-line-hops'] },
  { id: 'math.sub.within100', stage: 28, pre: ['math.add.within100', 'math.sub.within20'], title: { en: 'Take away within 100', fr: 'Soustraire jusqu’à 100', es: 'Restar hasta 100', pt: 'Subtrair até 100' }, strategies: ['number-path'] },
  { id: 'math.add.2digit', stage: 29, pre: ['math.add.within100'], title: { en: 'Add two 2-digit numbers', fr: 'Additionner deux nombres à 2 chiffres', es: 'Sumar dos números de 2 cifras', pt: 'Somar dois números de 2 algarismos' }, strategies: ['count-on', 'number-line-hops'] },
  { id: 'math.groups', stage: 30, pre: ['math.skip.twos', 'math.skip.fives', 'math.doubles.to10'], title: { en: 'Equal groups (first multiplication)', fr: 'Groupes égaux (vers la multiplication)', es: 'Grupos iguales (hacia la multiplicación)', pt: 'Grupos iguais (rumo à multiplicação)' }, strategies: ['touch-each-once', 'number-path'] },
];

export const MATH_SKILLS: SkillDefinition[] = DEFS.map((d) => ({
  id: d.id,
  subject: 'math',
  locale: 'any',
  title: d.title.en,
  objective: `Without help, the child can: ${d.title.en.toLowerCase()}.`,
  prerequisites: d.pre,
  stage: d.stage,
  activities: ['choose-the-number'],
  typicalErrors: ['off-by-one'],
  alternativeExplanations: d.strategies,
  mastery: { pKnown: 0.9, minIndependentCorrect: 4 },
  reviewIntervalDays: 3,
  bkt: BKT,
}));

const BASE_TITLES: Record<string, { en: string; fr: string; es: string; pt: string }> = {
  'math.count.to5': { en: 'Count up to 5 objects', fr: 'Compter jusqu’à 5 objets', es: 'Contar hasta 5 objetos', pt: 'Contar até 5 objetos' },
  'math.add.within5': { en: 'Add within 5 (putting together)', fr: 'Additionner jusqu’à 5 (réunir)', es: 'Sumar hasta 5 (juntar)', pt: 'Somar até 5 (juntar)' },
  'math.add.within10': { en: 'Add within 10 by counting on', fr: 'Additionner jusqu’à 10 en comptant à partir d’un nombre', es: 'Sumar hasta 10 contando desde un número', pt: 'Somar até 10 contando a partir de um número' },
};

export function mathTitle(id: string, locale: Locale): string {
  const d = DEFS.find((x) => x.id === id);
  if (d) return tr(locale, d.title);
  if (BASE_TITLES[id]) return tr(locale, BASE_TITLES[id]);
  return tr(locale, { en: 'numbers', fr: 'les nombres', es: 'los números', pt: 'os números' });
}

const n = (k: number) => ({ id: `n${k}`, label: String(k) });

function shuffle<T>(arr: T[], rnd: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Three distinct numeric choices around the answer, all within [lo, hi]. */
function around(answer: number, rnd: () => number, lo = 0, hi = 100, spread = [1, -1, 2, -2, 10, -10]): ExerciseItem['choices'] {
  const set = new Set([answer]);
  for (const d of shuffle(spread, rnd)) {
    if (set.size >= 3) break;
    const v = answer + d;
    if (v >= lo && v <= hi) set.add(v);
  }
  return shuffle([...set], rnd).map(n);
}

const R = (rnd: () => number, lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));

/** Item generator for the v2 maths skills. Returns null for skills it does not know. */
export function generateMathItem(skillId: string, locale: Locale, rnd: () => number, id: string): ExerciseItem | null {
  const T = (l: { en: string; fr: string; es: string; pt: string }) => tr(locale, l);
  const base = { id, skillId, setup: [{ type: 'clear_scene' as const }] };
  switch (skillId) {
    case 'math.count.to10': {
      const k = R(rnd, 5, 10);
      return {
        ...base,
        kind: 'count',
        prompt: T({ en: 'How many stars?', fr: "Combien d'étoiles ?", es: '¿Cuántas estrellas hay?', pt: 'Quantas estrelas?' }),
        choices: around(k, rnd, 1, 10, [1, -1, 2]),
        answer: `n${k}`,
        setup: [{ type: 'clear_scene' }, { type: 'show_objects', id: 'stars', object: 'star', count: k, group: 'center', draggable: false }],
        target: { kind: 'count', n: k },
      };
    }
    case 'math.compare.to10':
    case 'math.compare.to100': {
      const hi = skillId.endsWith('10') ? 10 : 99;
      const a = R(rnd, 1, hi);
      let b = R(rnd, 1, hi);
      if (b === a) b = a === hi ? a - 1 : a + 1;
      const big = Math.max(a, b);
      const visual = hi === 10;
      return {
        ...base,
        kind: 'choice',
        prompt: T({ en: `Which is more: ${a} or ${b}?`, fr: `Lequel est le plus grand : ${a} ou ${b} ?`, es: `¿Cuál es mayor: ${a} o ${b}?`, pt: `Qual é maior: ${a} ou ${b}?` }),
        choices: [n(a), n(b)],
        answer: `n${big}`,
        setup: visual
          ? [
              { type: 'clear_scene' },
              { type: 'show_objects', id: 'left-group', object: 'block', count: a, group: 'left', draggable: false },
              { type: 'show_objects', id: 'right-group', object: 'block', count: b, group: 'right', draggable: false },
            ]
          : base.setup,
        target: { kind: 'number', n: big },
      };
    }
    case 'math.next.to20':
    case 'math.next.to100': {
      const hi = skillId.endsWith('20') ? 19 : 99;
      const before = skillId.endsWith('100') && rnd() < 0.5;
      const k = R(rnd, before ? 2 : 1, hi);
      const ans = before ? k - 1 : k + 1;
      return {
        ...base,
        kind: 'choice',
        prompt: before
          ? T({ en: `Which number comes just before ${k}?`, fr: `Quel nombre vient juste avant ${k} ?`, es: `¿Qué número va justo antes del ${k}?`, pt: `Qual número vem logo antes do ${k}?` })
          : T({ en: `Which number comes just after ${k}?`, fr: `Quel nombre vient juste après ${k} ?`, es: `¿Qué número va justo después del ${k}?`, pt: `Qual número vem logo depois do ${k}?` }),
        choices: around(ans, rnd, 0, 100, [1, -1, 2, -2]),
        answer: `n${ans}`,
        target: { kind: 'number', n: ans },
      };
    }
    case 'math.sub.within5':
    case 'math.sub.within10': {
      const lim = skillId.endsWith('5') ? 5 : 10;
      const a = R(rnd, 2, lim);
      const b = R(rnd, 1, a - 1);
      const visual = lim === 5 || rnd() < 0.5;
      return {
        ...base,
        kind: 'choice',
        prompt: T({ en: `${a} apples. ${b} roll away. How many are left?`, fr: `${a} pommes. ${b} roulent plus loin. Combien en reste-t-il ?`, es: `${a} manzanas. ${b} se van rodando. ¿Cuántas quedan?`, pt: `${a} maçãs. ${b} saem rolando. Quantas sobram?` }),
        choices: around(a - b, rnd, 0, lim, [1, -1, 2]),
        answer: `n${a - b}`,
        setup: visual ? [{ type: 'clear_scene' }, { type: 'show_objects', id: 'apples', object: 'apple', count: a, group: 'center', draggable: false }] : base.setup,
        target: { kind: 'sub', a, b },
      };
    }
    case 'math.add.within20': {
      const a = R(rnd, 6, 12);
      const b = R(rnd, 2, 20 - a);
      return {
        ...base,
        kind: 'choice',
        prompt: T({ en: `${a} and ${b} more. How many?`, fr: `${a}, et encore ${b}. Combien en tout ?`, es: `${a} y ${b} más. ¿Cuántos son?`, pt: `${a} e mais ${b}. Quantos são?` }),
        choices: around(a + b, rnd, 0, 20, [1, -1, 2]),
        answer: `n${a + b}`,
        target: { kind: 'add', a, b },
      };
    }
    case 'math.skip.tens': {
      const start = R(rnd, 1, 6) * 10;
      const ans = start + 20;
      return {
        ...base,
        kind: 'choice',
        prompt: T({ en: `${start}, ${start + 10}… what comes next?`, fr: `${start}, ${start + 10}… et ensuite ?`, es: `${start}, ${start + 10}… ¿y después?`, pt: `${start}, ${start + 10}… e depois?` }),
        choices: around(ans, rnd, 10, 100, [1, -1, 10, -10]),
        answer: `n${ans}`,
        target: { kind: 'number', n: ans },
      };
    }
    case 'math.place.tens-ones': {
      const t = R(rnd, 1, 9);
      const o = R(rnd, 0, 9);
      const ans = t * 10 + o;
      const swapped = o * 10 + t;
      const choices = new Set([ans, swapped === ans || swapped < 10 ? ans + 10 > 99 ? ans - 10 : ans + 10 : swapped, ans + 1 > 99 ? ans - 1 : ans + 1]);
      return {
        ...base,
        kind: 'choice',
        prompt: T({ en: `${t} tens and ${o} ones. Which number is it?`, fr: `${t} dizaines et ${o} unités. Quel nombre est-ce ?`, es: `${t} decenas y ${o} unidades. ¿Qué número es?`, pt: `${t} dezenas e ${o} unidades. Que número é?` }),
        choices: shuffle([...choices], rnd).map(n),
        answer: `n${ans}`,
        target: { kind: 'number', n: ans },
      };
    }
    case 'math.add.tens': {
      const a = R(rnd, 1, 6) * 10;
      const b = R(rnd, 1, (90 - a) / 10) * 10;
      return {
        ...base,
        kind: 'choice',
        prompt: T({ en: `${a} plus ${b}. How much is that?`, fr: `${a} plus ${b}. Ça fait combien ?`, es: `${a} más ${b}. ¿Cuánto es?`, pt: `${a} mais ${b}. Quanto dá?` }),
        choices: around(a + b, rnd, 10, 100, [10, -10, 1]),
        answer: `n${a + b}`,
        target: { kind: 'add', a, b },
      };
    }
    case 'math.doubles.to10': {
      const a = R(rnd, 1, 5);
      return {
        ...base,
        kind: 'choice',
        prompt: T({ en: `Double ${a}: ${a} and ${a}. How many?`, fr: `Le double de ${a} : ${a} et ${a}. Combien en tout ?`, es: `El doble de ${a}: ${a} y ${a}. ¿Cuántos son?`, pt: `O dobro de ${a}: ${a} e ${a}. Quantos são?` }),
        choices: around(a * 2, rnd, 1, 10, [1, -1, 2, -2]),
        answer: `n${a * 2}`,
        setup: [
          { type: 'clear_scene' },
          { type: 'show_objects', id: 'left-group', object: 'block', count: a, group: 'left', draggable: false },
          { type: 'show_objects', id: 'right-group', object: 'block', count: a, group: 'right', draggable: false },
        ],
        target: { kind: 'add', a, b: a },
      };
    }
    case 'math.bonds.to10': {
      const k = R(rnd, 1, 9);
      return {
        ...base,
        kind: 'choice',
        prompt: T({ en: `Here are ${k} stars. How many more make 10?`, fr: `Voici ${k} étoiles. Combien en faut-il encore pour faire 10 ?`, es: `Aquí hay ${k} estrellas. ¿Cuántas faltan para 10?`, pt: `Aqui tem ${k} estrelas. Quantas faltam para 10?` }),
        choices: around(10 - k, rnd, 0, 10, [1, -1, 2]),
        answer: `n${10 - k}`,
        setup: [{ type: 'clear_scene' }, { type: 'show_objects', id: 'stars', object: 'star', count: k, group: 'center', draggable: false }],
        target: { kind: 'sub', a: 10, b: k },
      };
    }
    case 'math.half.to10': {
      const k = R(rnd, 1, 5) * 2;
      return {
        ...base,
        kind: 'choice',
        prompt: T({ en: `${k} apples for 2 friends, the same for each. How many each?`, fr: `${k} pommes pour 2 amis, autant chacun. Combien chacun ?`, es: `${k} manzanas para 2 amigos, igual para cada uno. ¿Cuántas para cada uno?`, pt: `${k} maçãs para 2 amigos, o mesmo para cada um. Quantas para cada um?` }),
        choices: around(k / 2, rnd, 0, 10, [1, -1, 2]),
        answer: `n${k / 2}`,
        setup: [{ type: 'clear_scene' }, { type: 'show_objects', id: 'apples', object: 'apple', count: k, group: 'center', draggable: false }],
        target: { kind: 'sub', a: k, b: k / 2 },
      };
    }
    case 'math.skip.twos':
    case 'math.skip.fives': {
      const step = skillId.endsWith('twos') ? 2 : 5;
      const start = R(rnd, 0, step === 2 ? 6 : 8) * step;
      const seq = [start, start + step, start + 2 * step];
      const ans = start + 3 * step;
      return {
        ...base,
        kind: 'choice',
        prompt: T({ en: `${seq.join(', ')}… what comes next?`, fr: `${seq.join(', ')}… et ensuite ?`, es: `${seq.join(', ')}… ¿y después?`, pt: `${seq.join(', ')}… e depois?` }),
        choices: around(ans, rnd, 0, 100, step === 2 ? [1, -1, 2, -2] : [1, -1, 5, -5]),
        answer: `n${ans}`,
        target: { kind: 'number', n: ans },
      };
    }
    case 'math.sub.within20': {
      const a = R(rnd, 11, 20);
      const b = R(rnd, 1, 9);
      return {
        ...base,
        kind: 'choice',
        prompt: T({ en: `${a} take away ${b}. How many are left?`, fr: `${a}, j’en enlève ${b}. Combien en reste-t-il ?`, es: `${a} menos ${b}. ¿Cuántos quedan?`, pt: `${a} menos ${b}. Quantos sobram?` }),
        choices: around(a - b, rnd, 0, 20, [1, -1, 2]),
        answer: `n${a - b}`,
        target: { kind: 'sub', a, b },
      };
    }
    case 'math.add.within100': {
      // A 2-digit number plus a 1-digit number; regrouping half of the time.
      const a = R(rnd, 11, 89);
      const b = R(rnd, 1, 9);
      return {
        ...base,
        kind: 'choice',
        prompt: T({ en: `${a} + ${b} = ?`, fr: `${a} + ${b} = ?`, es: `${a} + ${b} = ?`, pt: `${a} + ${b} = ?` }),
        choices: around(a + b, rnd, 0, 100, [1, -1, 10, -10]),
        answer: `n${a + b}`,
        target: { kind: 'add', a, b },
      };
    }
    case 'math.sub.within100': {
      const a = R(rnd, 21, 99);
      const b = rnd() < 0.5 ? R(rnd, 1, 9) : 10 * R(rnd, 1, Math.floor(a / 10) - 1);
      return {
        ...base,
        kind: 'choice',
        prompt: T({ en: `${a} − ${b} = ?`, fr: `${a} − ${b} = ?`, es: `${a} − ${b} = ?`, pt: `${a} − ${b} = ?` }),
        choices: around(a - b, rnd, 0, 100, [1, -1, 10, -10]),
        answer: `n${a - b}`,
        target: { kind: 'sub', a, b },
      };
    }
    case 'math.add.2digit': {
      const a = R(rnd, 11, 59);
      const b = R(rnd, 11, 99 - a);
      return {
        ...base,
        kind: 'choice',
        prompt: T({ en: `${a} + ${b} = ?`, fr: `${a} + ${b} = ?`, es: `${a} + ${b} = ?`, pt: `${a} + ${b} = ?` }),
        choices: around(a + b, rnd, 0, 100, [1, -1, 10, -10]),
        answer: `n${a + b}`,
        target: { kind: 'add', a, b },
      };
    }
    case 'math.groups': {
      const size = [2, 3, 5, 10][R(rnd, 0, 3)]!;
      const groups = R(rnd, 2, 3);
      const ans = size * groups;
      return {
        ...base,
        kind: 'count',
        prompt: T({ en: `${groups} groups of ${size}. How many in all?`, fr: `${groups} groupes de ${size}. Combien en tout ?`, es: `${groups} grupos de ${size}. ¿Cuántos hay en total?`, pt: `${groups} grupos de ${size}. Quantos no total?` }),
        choices: around(ans, rnd, 1, 100, [size, -size, 1, -1]),
        answer: `n${ans}`,
        setup: [{ type: 'clear_scene' }, ...Array.from({ length: groups }, (_, g) => ({ type: 'show_objects' as const, id: `group-${g}`, object: 'block' as const, count: size, group: (['left', 'center', 'right'] as const)[g % 3]!, draggable: false }))],
        target: { kind: 'count', n: ans },
      };
    }
    default:
      return null;
  }
}
