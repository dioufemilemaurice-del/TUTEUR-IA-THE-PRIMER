import { describe, expect, it } from 'vitest';

import { patternRounds, shapeRounds, SHAPE_NAMES, type Token } from '../../src/core/games/rounds';
import { LOCALES } from '../../src/core/types';

const same = (a: Token, b: Token) => a.shape === b.shape && a.color === b.color;

describe('logic games', () => {
  it('patterns: one right answer that continues the rule, three distinct choices', () => {
    for (let seed = 1; seed < 200; seed++) {
      const rounds = patternRounds(seed);
      expect(rounds).toHaveLength(5);
      for (const r of rounds) {
        expect(r.choices).toHaveLength(3);
        expect(r.choices.filter((c) => same(c, r.answer))).toHaveLength(1);
        for (let i = 0; i < r.choices.length; i++) for (let j = i + 1; j < r.choices.length; j++) expect(same(r.choices[i]!, r.choices[j]!)).toBe(false);
        // The rule is visible: the shown sequence repeats with some period p and the answer continues it.
        const seq = [...r.shown, r.answer];
        const period = [2, 3].find((p) => seq.every((t, i) => i < p || same(t, seq[i - p]!)));
        expect(period, JSON.stringify(seq)).toBeDefined();
        expect(r.shown.length).toBeGreaterThanOrEqual(period! * 2);
      }
    }
  });

  it('shape hunt: the asked shape is present exactly once, names in every language', () => {
    for (let seed = 1; seed < 100; seed++) {
      for (const r of shapeRounds(seed)) {
        expect(r.choices).toHaveLength(4);
        expect(r.choices.filter((c) => c.shape === r.ask)).toHaveLength(1);
      }
    }
    for (const n of Object.values(SHAPE_NAMES)) for (const l of LOCALES) expect(n[l.slice(0, 2) as 'en']).toBeTruthy();
  });
});
