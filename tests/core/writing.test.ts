import { describe, expect, it } from 'vitest';

import { inventory, PROGRAMMES } from '../../src/core/curriculum/programme';
import { BOX, densify, DIGITS, glyphFor, scoreTrace, traceableLetters, type Pt } from '../../src/core/writing/letters';

const ALL = [...'abcdefghijklmnopqrstuvwxyz', ...DIGITS];
const jitter = (s: readonly Pt[], k: number): Pt[] => densify(s, 4).map(([x, y], i) => [x + Math.sin(i * 1.7 + k) * 3, y + Math.cos(i * 1.3 + k) * 3]);

describe('letter tracing', () => {
  it('has a shape for every letter and digit, inside the box', () => {
    for (const c of ALL) {
      const g = glyphFor(c);
      expect(g, c).not.toBeNull();
      for (const s of g!.strokes) for (const [x, y] of s) {
        expect(x, c).toBeGreaterThanOrEqual(0);
        expect(x, c).toBeLessThanOrEqual(BOX.w);
        expect(y, c).toBeGreaterThanOrEqual(0);
        expect(y, c).toBeLessThanOrEqual(BOX.h);
      }
    }
  });

  it('can trace every single letter of the four teaching alphabets, accents included', () => {
    for (const p of PROGRAMMES) {
      const letters = new Set(inventory(p).flatMap((x) => [...x.g.toLowerCase()]));
      for (const ch of letters) expect(glyphFor(ch), `${p.locale} ${ch}`).not.toBeNull();
    }
    expect(glyphFor('é')!.strokes).toHaveLength(glyphFor('e')!.strokes.length + 1);
    expect(glyphFor('í')!.strokes).toHaveLength(2); // accent replaces the dot
    expect(traceableLetters(['ch', 'a', 'ou'])).toEqual(['c', 'h', 'a', 'o', 'u']);
  });

  it('passes a careful, slightly wobbly trace of each shape', () => {
    for (const c of ALL) {
      const g = glyphFor(c)!;
      const r = scoreTrace(g, g.strokes.map((s, k) => jitter(s, k)));
      expect(r.pass, `${c} ${JSON.stringify(r)}`).toBe(true);
      expect(r.hint).toBeUndefined();
    }
  });

  it('refuses a different shape, a scribble, or half a letter', () => {
    const l = glyphFor('l')!;
    expect(scoreTrace(l, glyphFor('o')!.strokes).pass).toBe(false);
    const scribble: Pt[] = [];
    for (let i = 0; i < 400; i++) scribble.push([(i * 37) % 100, ((i * 53) % 100) + 5]);
    expect(scoreTrace(glyphFor('a')!, [scribble]).pass).toBe(false);
    const d = glyphFor('d')!;
    expect(scoreTrace(d, [d.strokes[0]!]).pass).toBe(false);
    expect(scoreTrace(d, []).pass).toBe(false);
  });

  it('only hints, never fails, when the child starts at the other end', () => {
    const l = glyphFor('l')!;
    const r = scoreTrace(l, [[...l.strokes[0]!].reverse()]);
    expect(r.pass).toBe(true);
    expect(r.hint).toBe('start-at-dot');
  });
});
