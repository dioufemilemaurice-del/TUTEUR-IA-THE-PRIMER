import { mulberry32 } from '../curriculum/engine';
import { graphemeTable, inventory, programmeFor, segment, wordPool } from '../curriculum/programme';
import type { LearnerMemory } from '../memory/schema';
import type { Locale } from '../types';
import { metGraphemes } from './rounds';

/**
 * Levelled mini-games (D-064). Each game has 5 levels of rising difficulty;
 * a level opens when the one before has at least 1 star. Like the other
 * island games they are free play: they never change mastery and never cost
 * or give sparks. Stars only record the best run on this device.
 */

export type ArcadeId = 'missing-letter' | 'make-ten' | 'times-race' | 'what-time' | 'memory-pairs';
export const ARCADE: ArcadeId[] = ['missing-letter', 'make-ten', 'times-race', 'what-time', 'memory-pairs'];
export const LEVELS = 5;

export interface Choice {
  id: string;
  label: string;
}
export interface QuizRound {
  prompt: string;
  /** Spoken with the prompt (e.g. the whole word). */
  say?: string;
  /** For the clock game: the time to draw. */
  clock?: { h: number; m: number };
  choices: Choice[];
  answer: string;
}

function shuffle<T>(arr: T[], rnd: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
const R = (rnd: () => number, lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
const num = (k: number) => ({ id: `n${k}`, label: String(k) });
function nums(ans: number, rnd: () => number, spread: number[], lo = 0): Choice[] {
  const set = new Set([ans]);
  for (const d of shuffle(spread, rnd)) if (set.size < 3 && ans + d >= lo) set.add(ans + d);
  return shuffle([...set], rnd).map(num);
}
type L4 = { en: string; fr: string; es: string; pt: string };
const tr = (locale: Locale, l: L4) => l[locale.slice(0, 2) as keyof L4] ?? l.en;

/** Missing letter: level 1 = 2–3 tile words, first tile missing; level 5 = longer words, any tile, more choices. */
export function missingLetterRounds(m: LearnerMemory, level: number, seed: number, n = 5): QuizRound[] {
  const rnd = mulberry32(seed + level * 101);
  const locale = m.profile.locale;
  const p = programmeFor(locale);
  const inv = p ? inventory(p).map((x) => x.g) : metGraphemes(m);
  const met = level <= 2 ? metGraphemes(m) : inv;
  const [lo, hi] = [[2, 3], [3, 3], [3, 4], [4, 5], [4, 7]][level - 1]!;
  const words = [...new Set(wordPool(locale))]
    .map((w) => ({ w, seg: segment(w.toLowerCase(), met) }))
    .filter((x) => x.seg && x.seg.length >= lo && x.seg.length <= hi);
  return shuffle(words, rnd)
    .slice(0, n)
    .map(({ w, seg }) => {
      const gap = level === 1 ? 0 : R(rnd, 0, seg!.length - 1);
      const right = seg![gap]!;
      const others = shuffle(met.filter((g) => g !== right && !(seg![gap - 1] ?? '').endsWith(g)), rnd).slice(0, level >= 4 ? 3 : 2);
      return {
        prompt: seg!.map((g, i) => (i === gap ? '_' : g)).join(''),
        say: w,
        choices: shuffle([right, ...others], rnd).map((g) => ({ id: g, label: g })),
        answer: right,
      };
    });
}

/** Make ten / twenty / a hundred (number bonds), by level. */
export function makeTenRounds(locale: Locale, level: number, seed: number, n = 5): QuizRound[] {
  const rnd = mulberry32(seed + level * 211);
  const total = [5, 10, 10, 20, 100][level - 1]!;
  return Array.from({ length: n }, () => {
    const step = total === 100 ? 10 : 1;
    const a = R(rnd, 1, total / step - 1) * step;
    const ans = total - a;
    const prompt = level === 3 ? `? + ${a} = ${total}` : `${a} + ? = ${total}`;
    return { prompt, say: tr(locale, { en: `How many more make ${total}?`, fr: `Combien pour faire ${total} ?`, es: `¿Cuánto falta para ${total}?`, pt: `Quanto falta para ${total}?` }), choices: nums(ans, rnd, [step, -step, 2 * step], 0), answer: `n${ans}` };
  });
}

/** Times-table race: level 1 = ×2 ×10, 2 = ×5, 3 = ×3 ×4, 4 = ×6 ×7, 5 = ×8 ×9. */
export function timesRounds(level: number, seed: number, n = 6): QuizRound[] {
  const rnd = mulberry32(seed + level * 307);
  const tables = [[2, 10], [5], [3, 4], [6, 7], [8, 9]][level - 1]!;
  return Array.from({ length: n }, () => {
    const a = tables[R(rnd, 0, tables.length - 1)]!;
    const b = R(rnd, 1, 10);
    return { prompt: `${b} × ${a}`, choices: nums(a * b, rnd, [a, -a, 1, -1, 10]), answer: `n${a * b}` };
  });
}

const pad = (k: number) => String(k).padStart(2, '0');
export const timeLabel = (h: number, m: number) => `${h}:${pad(m)}`;

/** What time is it: level 1 = o'clock, 2 = half past, 3 = quarters, 4 = five minutes, 5 = any minute. */
export function clockRounds(level: number, seed: number, n = 5): QuizRound[] {
  const rnd = mulberry32(seed + level * 401);
  const mins = [[0], [0, 30], [0, 15, 30, 45], Array.from({ length: 12 }, (_, i) => i * 5), Array.from({ length: 60 }, (_, i) => i)][level - 1]!;
  return Array.from({ length: n }, () => {
    const h = R(rnd, 1, 12);
    const m = mins[R(rnd, 0, mins.length - 1)]!;
    const right = timeLabel(h, m);
    // Classic confusions: hour and minute hands swapped, one hour off.
    const swapped = timeLabel(Math.max(1, Math.round(m / 5) || 12), (h % 12) * 5);
    const offHour = timeLabel((h % 12) + 1, m);
    const set = [...new Set([right, swapped, offHour, timeLabel(h, (m + 30) % 60)])].slice(0, 3);
    return { prompt: '', clock: { h, m }, choices: shuffle(set, rnd).map((x) => ({ id: x, label: x })), answer: right };
  });
}

export interface PairCard {
  key: string;
  /** Cards with the same key match. */
  face: { kind: 'text' | 'dots'; value: string };
}

/** Memory pairs: letter ↔ key word (reading) or number ↔ dots (numbers). Level = number of pairs (3 → 8). */
export function pairCards(m: LearnerMemory, level: number, seed: number, theme: 'letters' | 'numbers'): PairCard[] {
  const rnd = mulberry32(seed + level * 503);
  const pairs = [3, 4, 5, 6, 8][level - 1]!;
  let cards: PairCard[];
  if (theme === 'numbers') {
    const ks = shuffle(Array.from({ length: 10 }, (_, i) => i + 1), rnd).slice(0, pairs);
    cards = ks.flatMap((k) => [
      { key: `n${k}`, face: { kind: 'text' as const, value: String(k) } },
      { key: `n${k}`, face: { kind: 'dots' as const, value: String(k) } },
    ]);
  } else {
    const table = graphemeTable(m.profile.locale);
    const gs = shuffle(metGraphemes(m).filter((g) => table[g]?.keyword), rnd).slice(0, pairs);
    cards = gs.flatMap((g) => [
      { key: g, face: { kind: 'text' as const, value: g } },
      { key: g, face: { kind: 'text' as const, value: table[g]!.keyword! } },
    ]);
  }
  return shuffle(cards, rnd);
}

/** Two players take turns on the same device; a pair found means another turn (no losers: both scores shown). */
export interface PairsGame {
  cards: PairCard[];
  found: boolean[];
  open: number[];
  turn: 0 | 1;
  scores: [number, number];
  players: 1 | 2;
}
export const newPairs = (cards: PairCard[], players: 1 | 2): PairsGame => ({ cards, found: cards.map(() => false), open: [], turn: 0, scores: [0, 0], players });

/** Flip a card. Returns the new state; when two are open and differ, the screen calls `closePair` after a pause. */
export function flip(g: PairsGame, i: number): PairsGame {
  if (g.found[i] || g.open.includes(i) || g.open.length >= 2) return g;
  const open = [...g.open, i];
  if (open.length < 2) return { ...g, open };
  const [a, b] = open as [number, number];
  if (g.cards[a]!.key === g.cards[b]!.key) {
    const found = [...g.found];
    found[a] = found[b] = true;
    const scores = [...g.scores] as [number, number];
    scores[g.turn] += 1;
    return { ...g, found, open: [], scores };
  }
  return { ...g, open };
}
export const closePair = (g: PairsGame): PairsGame => ({ ...g, open: [], turn: g.players === 2 ? ((1 - g.turn) as 0 | 1) : 0 });
export const pairsDone = (g: PairsGame) => g.found.every(Boolean);

// ── Stars and levels ─────────────────────────────────────────────────────────

export type ArcadeRecord = Record<string, number>;
export const levelKey = (id: ArcadeId, level: number) => `${id}:${level}`;
export const starsOf = (right: number, total: number) => (right === total ? 3 : right >= total - 1 ? 2 : right >= Math.ceil(total / 2) ? 1 : 0);
export function levelOpen(record: ArcadeRecord | undefined, id: ArcadeId, level: number) {
  return level === 1 || (record?.[levelKey(id, level - 1)] ?? 0) >= 1;
}
export function recordArcade(m: LearnerMemory, id: ArcadeId, level: number, stars: number, at: Date): LearnerMemory {
  const k = levelKey(id, level);
  return {
    ...m,
    arcade: { ...(m.arcade ?? {}), [k]: Math.max(m.arcade?.[k] ?? 0, stars) },
    playLog: [...(m.playLog ?? []), { kind: 'game' as const, id, at: at.toISOString() }].slice(-300),
  };
}
