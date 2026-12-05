import { STORIES } from '../curriculum/content';
import { mulberry32 } from '../curriculum/engine';
import { generatedBooks } from '../curriculum/generated-books';
import { inventory, programmeFor, segment } from '../curriculum/programme';
import type { LearnerMemory } from '../memory/schema';
import type { Locale } from '../types';
import { frequentLists } from './lists';

/**
 * Spelling (dictée) and sentence building (D-062).
 *
 * Levels follow LEON's own phonics programme: level n asks for words of the
 * n-th decoding unit, spelled with grapheme tiles (so "sh" or "ou" is one
 * tile, as taught). Frequent-word levels (Dolch in English) come in between.
 * It is practice with levels and stars: it never changes mastery estimates
 * (assessment stays in lessons), and a level opens when the previous one has
 * at least 2 stars, or straight away for a grown-up who chooses it.
 */

export interface SpellingLevel {
  id: string;
  kind: 'phonics' | 'frequent';
  title: string;
  words: { word: string; tiles: string[] }[];
}

function shuffle<T>(arr: T[], rnd: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function spellingLevels(locale: Locale): SpellingLevel[] {
  const p = programmeFor(locale);
  const inv = p ? inventory(p).map((x) => x.g) : [];
  const phonics: SpellingLevel[] = (p?.units ?? []).map((u) => ({
    id: `${p!.prefix}.spell.${u.id}`,
    kind: 'phonics' as const,
    title: u.title.name,
    words: [...new Set(u.words.split(/\s+/).filter((w) => w.length >= 2))].map((w) => ({ word: w, tiles: segment(w, inv) ?? [...w] })),
  }));
  const frequent: SpellingLevel[] = frequentLists(locale).map((l) => ({
    id: l.id,
    kind: 'frequent' as const,
    title: l.name,
    words: l.words.filter((w) => w.length >= 2).map((w) => ({ word: w, tiles: [...w.toLowerCase()] })),
  }));
  // A frequent-word level after every three phonics levels.
  const out: SpellingLevel[] = [];
  phonics.forEach((x, i) => {
    out.push(x);
    if ((i + 1) % 3 === 0 && frequent.length) out.push(frequent.shift()!);
  });
  return [...out, ...frequent].filter((l) => l.words.length > 0);
}

export interface SpellingRound {
  word: string;
  tiles: string[];
  /** The tiles to choose from: the word's own plus up to 3 distractors. */
  bank: string[];
}

export function spellingRounds(level: SpellingLevel, seed: number, n = 5): SpellingRound[] {
  const rnd = mulberry32(seed);
  const all = [...new Set(level.words.flatMap((w) => w.tiles))];
  return shuffle(level.words, rnd)
    .slice(0, n)
    .map((w) => {
      const extra = shuffle(all.filter((t) => !w.tiles.includes(t)), rnd).slice(0, Math.min(3, Math.max(1, 6 - w.tiles.length)));
      return { word: w.word, tiles: w.tiles, bank: shuffle([...w.tiles, ...extra], rnd) };
    });
}

/** Index of the first wrong tile, or -1 when what was built so far is right. */
export function firstWrong(round: SpellingRound, built: string[]): number {
  return built.findIndex((t, i) => round.tiles[i]?.toLowerCase() !== t.toLowerCase());
}

export const isSpelled = (round: SpellingRound, built: string[]) => built.length === round.tiles.length && firstWrong(round, built) === -1;

/** Stars for a finished level: words right on the first try out of the round. */
export const starsFor = (firstTry: number, total: number) => (total === 0 ? 0 : firstTry === total ? 3 : firstTry >= total - 1 ? 2 : firstTry >= Math.ceil(total / 2) ? 1 : 0);

export type SpellingRecord = Record<string, { stars: number; at: string }>;

export function unlockedLevels(levels: SpellingLevel[], record: SpellingRecord | undefined): Set<string> {
  const open = new Set<string>();
  for (const [i, l] of levels.entries()) {
    if (i === 0 || (record?.[levels[i - 1]!.id]?.stars ?? 0) >= 2 || record?.[l.id]) open.add(l.id);
    else break;
  }
  return open;
}

export function recordLevel(m: LearnerMemory, levelId: string, stars: number, at: Date): LearnerMemory {
  const prev = m.spelling?.[levelId]?.stars ?? 0;
  return {
    ...m,
    spelling: { ...(m.spelling ?? {}), [levelId]: { stars: Math.max(prev, stars), at: at.toISOString() } },
    playLog: [...(m.playLog ?? []), { kind: 'game' as const, id: `spell:${levelId}`, at: at.toISOString() }].slice(-300),
  };
}

// ── Sentence building (word order, capital letter and full stop) ────────────

export interface SentenceRound {
  sentence: string;
  words: string[];
  scrambled: string[];
}

const SENT = /^[^.!?]+[.!?]$/;

/** Sentences of 3–7 words from LEON's own decodable books the child can already read. */
export function sentenceRounds(m: LearnerMemory, seed: number, n = 4): SentenceRound[] {
  const rnd = mulberry32(seed);
  const locale = m.profile.locale;
  const read = new Set(m.storiesRead ?? []);
  const books = [...STORIES.filter((s) => s.locale === locale), ...generatedBooks(locale).slice(0, 200)];
  const known = books.filter((b) => read.has(b.id));
  const source = known.length >= 2 ? known : books.slice(0, 12);
  const sentences = [...new Set(source.flatMap((b) => b.pages.flatMap((p) => p.text.split(/(?<=[.!?])\s+/))))]
    .map((s) => s.trim())
    .filter((s) => SENT.test(s) && s.split(/\s+/).length >= 3 && s.split(/\s+/).length <= 7);
  return shuffle(sentences, rnd)
    .slice(0, n)
    .map((sentence) => {
      const words = sentence.split(/\s+/);
      let scrambled = shuffle(words, rnd);
      if (scrambled.join(' ') === sentence) scrambled = [...words].reverse();
      return { sentence, words, scrambled };
    });
}

export const sentenceRight = (r: SentenceRound, built: string[]) => built.join(' ') === r.sentence;
