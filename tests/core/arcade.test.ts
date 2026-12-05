import { describe, expect, it } from 'vitest';
import { clockRounds, closePair, flip, levelOpen, makeTenRounds, missingLetterRounds, newPairs, pairCards, pairsDone, recordArcade, starsOf, timesRounds } from '../../src/core/games/levels';
import { MemoryMap, MemoryStore } from '../../src/core/memory/store';

const learner = (locale: 'en-US' | 'fr-FR' = 'en-US') => new MemoryStore(new MemoryMap()).createLearner({ displayName: 'A', ageBand: '6-7', locale });

describe('levelled mini-games', () => {
  it('every level of every quiz game has answerable rounds', async () => {
    for (const l of ['en-US', 'fr-FR'] as const) {
      const m = await learner(l);
      for (let lv = 1; lv <= 5; lv++) {
        for (const rs of [missingLetterRounds(m, lv, 1), makeTenRounds(l, lv, 1), timesRounds(lv, 1), clockRounds(lv, 1)]) {
          expect(rs.length, `${l} level ${lv}`).toBeGreaterThan(0);
          for (const r of rs) {
            expect(r.choices.map((c) => c.id)).toContain(r.answer);
            expect(new Set(r.choices.map((c) => c.id)).size).toBe(r.choices.length);
            expect(r.choices.length).toBeGreaterThanOrEqual(2);
          }
        }
      }
    }
  });

  it('missing letter never shows the answer in the prompt gap', async () => {
    const m = await learner();
    for (const r of missingLetterRounds(m, 3, 9)) expect(r.prompt).toContain('_');
  });

  it('clock rounds name a real time', () => {
    for (const r of clockRounds(5, 4)) expect(r.answer).toBe(`${r.clock!.h}:${String(r.clock!.m).padStart(2, '0')}`);
  });

  it('two-player pairs: a match scores and keeps the turn, a miss passes it', async () => {
    const m = await learner();
    const cards = pairCards(m, 1, 3, 'numbers');
    let g = newPairs(cards, 2);
    const a = 0;
    const b = cards.findIndex((c, i) => i !== a && c.key === cards[a]!.key);
    const c = cards.findIndex((x) => x.key !== cards[a]!.key);
    g = flip(flip(g, a), b);
    expect(g.scores).toEqual([1, 0]);
    expect(g.turn).toBe(0);
    const d = cards.findIndex((x, i) => i !== c && !g.found[i] && x.key !== cards[c]!.key);
    g = closePair(flip(flip(g, c), d));
    expect(g.turn).toBe(1);
    // Solve the rest.
    for (let i = 0; i < cards.length; i++) {
      const j = cards.findIndex((x, k) => k !== i && x.key === cards[i]!.key);
      if (!g.found[i]) g = flip(flip(g, i), j);
    }
    expect(pairsDone(g)).toBe(true);
    expect(g.scores[0] + g.scores[1]).toBe(cards.length / 2);
  });

  it('letters pairs use met letters with their key words', async () => {
    const m = await learner('fr-FR');
    const cards = pairCards(m, 2, 5, 'letters');
    expect(cards.length).toBeGreaterThanOrEqual(4);
  });

  it('levels open one by one and records never go down', async () => {
    const m = await learner();
    expect(levelOpen(m.arcade, 'times-race', 1)).toBe(true);
    expect(levelOpen(m.arcade, 'times-race', 2)).toBe(false);
    const m2 = recordArcade(m, 'times-race', 1, starsOf(4, 6), new Date());
    expect(levelOpen(m2.arcade, 'times-race', 2)).toBe(true);
    expect(recordArcade(m2, 'times-race', 1, 0, new Date()).arcade!['times-race:1']).toBe(1);
    expect(m2.skills).toEqual(m.skills);
  });
});
