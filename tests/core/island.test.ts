import { describe, expect, it } from 'vitest';

import { EN_WORDS } from '../../src/core/curriculum/content';
import { wordPool } from '../../src/core/curriculum/programme';
import { buildRounds, countRounds, metGraphemes, popRounds, stoneRounds } from '../../src/core/games/rounds';
import type { LearnerMemory, LessonEpisode } from '../../src/core/memory/schema';
import { MemoryMap, MemoryStore } from '../../src/core/memory/store';
import { buyItem, CHAPTERS, HOUSE_ITEMS, isOpen, openChapters, PLACES, sparksAvailable, sparksEarned } from '../../src/core/world/island';

const ep = (i: number, done: boolean, s: Partial<LessonEpisode['summary']> = {}): LessonEpisode => ({
  id: `e${i}`,
  lessonId: 'x',
  skillIds: [],
  startedAt: '2026-12-01T10:00:00Z',
  endedAt: done ? '2026-12-01T10:10:00Z' : undefined,
  completed: done,
  explanations: [],
  observations: [],
  summary: { independentCorrect: 0, assistedCorrect: 0, incorrect: 0, uncertain: 0, struggledWith: [], succeededWith: [], ...s },
  provider: 'demo',
} as LessonEpisode);

async function learner(episodes: LessonEpisode[]): Promise<LearnerMemory> {
  const m = await new MemoryStore(new MemoryMap()).createLearner({ displayName: 'A', ageBand: '4-5', locale: 'en-US' });
  return { ...m, episodes };
}

describe("Leon's island", () => {
  it('sparks reward effort: wrong answers earn, unsure ones do not, nothing is ever lost', async () => {
    const m = await learner([ep(1, true, { independentCorrect: 2, incorrect: 3, uncertain: 4 }), ep(2, false, { assistedCorrect: 1 })]);
    expect(sparksEarned(m)).toBe(3 + 2 + 3 + 1);
    const more = { ...m, episodes: [...m.episodes, ep(3, true)] };
    expect(sparksEarned(more)).toBeGreaterThan(sparksEarned(m));
  });

  it('buying a decoration spends sparks once and keeps it forever', async () => {
    const m = await learner([ep(1, true, { independentCorrect: 5 })]); // 8 sparks
    const r = buyItem(m, 'rug', new Date());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(sparksAvailable(r.memory)).toBe(8 - 6);
    expect(buyItem(r.memory, 'rug', new Date())).toEqual({ ok: false, reason: 'owned' });
    expect(buyItem(r.memory, 'globe', new Date())).toEqual({ ok: false, reason: 'not-enough' });
    expect(r.memory.audit.at(-1)?.action).toBe('house.add');
  });

  it('places and chapters open with finished lessons; the first ones are open from the start', async () => {
    const m0 = await learner([]);
    expect(PLACES.filter((p) => isOpen(p, m0)).map((p) => p.id)).toEqual(expect.arrayContaining(['house', 'village', 'forest', 'workshop']));
    expect(openChapters(m0).length).toBe(1);
    const m30 = await learner(Array.from({ length: 30 }, (_, i) => ep(i, true)));
    expect(PLACES.every((p) => isOpen(p, m30))).toBe(true);
    expect(openChapters(m30).length).toBe(CHAPTERS.filter((c) => c.opensAfter <= 30).length);
    const m60 = await learner(Array.from({ length: 60 }, (_, i) => ep(i, true)));
    expect(openChapters(m60).length).toBe(CHAPTERS.length);
    expect(CHAPTERS.length).toBeGreaterThanOrEqual(18);
  });

  it('every chapter, place and item is written in all four languages', () => {
    for (const x of [...CHAPTERS.flatMap((c) => [c.title, c.text]), ...PLACES.map((p) => p.name), ...HOUSE_ITEMS.map((i) => i.name)]) {
      for (const k of ['en', 'fr', 'es', 'pt'] as const) expect(x[k].length).toBeGreaterThan(2);
    }
    // Chapter openings are increasing, so the story always moves forward.
    for (let i = 1; i < CHAPTERS.length; i++) expect(CHAPTERS[i]!.opensAfter).toBeGreaterThan(CHAPTERS[i - 1]!.opensAfter);
  });
});


describe('island mini-games', () => {
  it('only use letters the child has met, in every language', async () => {
    for (const locale of ['en-US', 'fr-FR', 'es-ES', 'pt-BR'] as const) {
      const m = { ...(await learner([])), profile: { ...(await learner([])).profile, locale } };
      const met = metGraphemes(m);
      expect(met.length, locale).toBeGreaterThanOrEqual(5);
      for (const r of popRounds(m, 7)) {
        expect(r.bubbles).toContain(r.target);
        expect(new Set(r.bubbles).size).toBe(r.bubbles.length);
        for (const b of r.bubbles) expect(met).toContain(b);
      }
      const words = [...EN_WORDS.map((w) => w.word), ...wordPool(locale)];
      for (const r of buildRounds(m, words, 3)) {
        expect(r.tiles.join('')).toBe(r.word);
        expect([...r.scrambled].sort()).toEqual([...r.tiles].sort());
      }
    }
  });

  it('counting rounds always include the answer once', () => {
    for (const r of countRounds(11)) {
      expect(r.choices).toContain(r.n);
      expect(new Set(r.choices).size).toBe(3);
    }
  });

  it('stepping stones: one missing stone, its number offered once among other, non-visible numbers', () => {
    for (let seed = 1; seed < 40; seed++) {
      for (const r of stoneRounds(seed)) {
        const answer = r.stones[r.gap]!;
        expect(r.choices.filter((c) => c === answer)).toHaveLength(1);
        expect(r.choices).toHaveLength(3);
        expect(r.choices.filter((c) => c !== answer).some((c) => r.stones.includes(c))).toBe(false);
        expect(Math.max(...r.stones)).toBeLessThanOrEqual(20);
      }
    }
  });
});
