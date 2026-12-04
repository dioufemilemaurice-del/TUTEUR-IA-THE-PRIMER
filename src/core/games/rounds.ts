import { graphemesFor } from '../curriculum/content';
import { mulberry32 } from '../curriculum/engine';
import { inventory, programmeFor, segment } from '../curriculum/programme';
import type { LearnerMemory } from '../memory/schema';
import type { Locale } from '../types';

/**
 * Mini-games on the island (bible §5). They are free play: they never change
 * mastery estimates (assessment stays in lessons) and never cost or give
 * sparks. Rounds only use letters and words the child has already met.
 */

export type GameId = 'pop-the-sound' | 'firefly-count' | 'build-the-word' | 'stepping-stones';
export const GAMES: GameId[] = ['pop-the-sound', 'firefly-count', 'build-the-word', 'stepping-stones'];

function shuffle<T>(arr: T[], rnd: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Letters the child has met: from skills with evidence, at least the first six of the programme. */
export function metGraphemes(m: LearnerMemory): string[] {
  const table = graphemesFor(m.profile.locale);
  const p = programmeFor(m.profile.locale);
  const order = [...new Set([...(p?.known.map((x) => x.g) ?? []), ...Object.keys(table), ...(p ? inventory(p).map((x) => x.g) : [])])].filter((g) => table[g]);
  const seen = order.filter((g) => Object.keys(m.skills).some((id) => id.endsWith(`.ls.${g}`) && (m.skills[id]?.attempts ?? 0) > 0));
  const base = order.slice(0, 6);
  return [...new Set([...base, ...seen])].filter((g) => !/[áéíóúâêôãõ]/.test(g) || g.length > 1);
}

export interface PopRound {
  target: string;
  say: string;
  bubbles: string[];
}

export function popRounds(m: LearnerMemory, seed: number, n = 5): PopRound[] {
  const rnd = mulberry32(seed);
  const table = graphemesFor(m.profile.locale);
  const pool = metGraphemes(m);
  return Array.from({ length: n }, () => {
    const target = pool[Math.floor(rnd() * pool.length)]!;
    const others = shuffle(pool.filter((g) => g !== target && table[g]!.say !== table[target]!.say), rnd).slice(0, 4);
    return { target, say: table[target]!.say, bubbles: shuffle([target, ...others], rnd) };
  });
}

export interface CountRound {
  n: number;
  choices: number[];
}

export function countRounds(seed: number, max = 10, n = 5): CountRound[] {
  const rnd = mulberry32(seed);
  return Array.from({ length: n }, () => {
    const k = 1 + Math.floor(rnd() * max);
    const set = new Set([k]);
    while (set.size < 3) {
      const d = k + (rnd() < 0.5 ? -1 : 1) * (1 + Math.floor(rnd() * 2));
      if (d >= 1 && d <= max + 2) set.add(d);
    }
    return { n: k, choices: shuffle([...set], rnd) };
  });
}

export interface BuildRound {
  word: string;
  tiles: string[];
  /** Tiles in a scrambled order the child taps back into the word. */
  scrambled: string[];
}

/** Short words made only of met letters. */
export function buildRounds(m: LearnerMemory, words: string[], seed: number, n = 4): BuildRound[] {
  const rnd = mulberry32(seed);
  const met = metGraphemes(m);
  const ok = words.filter((w) => {
    const seg = segment(w.toLowerCase(), met);
    return seg && seg.length >= 2 && seg.length <= 4;
  });
  const pick = shuffle(ok, rnd).slice(0, n);
  return pick.map((w) => {
    const tiles = segment(w.toLowerCase(), met)!;
    let scrambled = shuffle(tiles, rnd);
    if (scrambled.join('') === tiles.join('') && tiles.length > 1) scrambled = [...tiles].reverse();
    return { word: w.toLowerCase(), tiles, scrambled };
  });
}

export interface StoneRound {
  /** Four stones in a row; the one at `gap` is missing. */
  stones: number[];
  gap: number;
  choices: number[];
}

/**
 * Stepping stones across the stream: a short run of numbers with one stone
 * missing. Counting up only, starting within 1–16 so numbers stay ≤ 20.
 */
export function stoneRounds(seed: number, n = 5): StoneRound[] {
  const rnd = mulberry32(seed);
  return Array.from({ length: n }, () => {
    const start = 1 + Math.floor(rnd() * 16);
    const stones = [start, start + 1, start + 2, start + 3];
    const gap = 1 + Math.floor(rnd() * 3);
    const answer = stones[gap]!;
    const set = new Set([answer]);
    for (const d of shuffle([-2, -1, 1, 2, 10], rnd)) {
      if (set.size >= 3) break;
      const c = answer + d;
      if (c >= 0 && c <= 30 && !stones.includes(c)) set.add(c);
    }
    return { stones, gap, choices: shuffle([...set], rnd) };
  });
}

export const gameLocale = (m: LearnerMemory): Locale => m.profile.locale;
