import { describe, expect, it } from 'vitest';
import { screenTeacherText } from '../../src/core/safety/content-filter';
import { MemoryMap, MemoryStore } from '../../src/core/memory/store';
import { DOLCH } from '../../src/core/spelling/lists';
import { firstWrong, isSpelled, recordLevel, sentenceRight, sentenceRounds, spellingLevels, spellingRounds, starsFor, unlockedLevels } from '../../src/core/spelling/spelling';
import { LOCALES } from '../../src/core/types';

describe('spelling programme', () => {
  it('has graded levels in every language, phonics first, with frequent words in between', () => {
    for (const l of LOCALES) {
      const levels = spellingLevels(l);
      expect(levels.length, l).toBeGreaterThan(8);
      expect(levels[0]!.kind).toBe('phonics');
      expect(levels.some((x) => x.kind === 'frequent')).toBe(true);
      for (const lv of levels) for (const w of lv.words) expect(w.tiles.join('').toLowerCase()).toBe(w.word.toLowerCase());
    }
    expect(DOLCH.flatMap((d) => d.words).length).toBe(40 + 52 + 41);
  });

  it('rounds hold the word tiles plus distractors, and checking is tile by tile', () => {
    const lv = spellingLevels('fr-FR')[2]!;
    const [r] = spellingRounds(lv, 7, 1);
    expect(r!.tiles.every((t) => r!.bank.includes(t))).toBe(true);
    expect(isSpelled(r!, r!.tiles)).toBe(true);
    expect(firstWrong(r!, ['zz'])).toBe(0);
    expect(firstWrong(r!, r!.tiles.slice(0, 1))).toBe(-1);
  });

  it('stars and unlocking reward finishing, never punish', async () => {
    expect(starsFor(5, 5)).toBe(3);
    expect(starsFor(4, 5)).toBe(2);
    expect(starsFor(0, 5)).toBe(0);
    const levels = spellingLevels('en-US');
    const m = await new MemoryStore(new MemoryMap()).createLearner({ displayName: 'A', ageBand: '6-7', locale: 'en-US' });
    expect([...unlockedLevels(levels, m.spelling)]).toEqual([levels[0]!.id]);
    const m2 = recordLevel(m, levels[0]!.id, 2, new Date());
    expect(unlockedLevels(levels, m2.spelling).has(levels[1]!.id)).toBe(true);
    // A worse second try never lowers the record.
    expect(recordLevel(m2, levels[0]!.id, 0, new Date()).spelling![levels[0]!.id]!.stars).toBe(2);
    expect(m2.skills).toEqual(m.skills);
  });

  it('builds sentences from LEON books that pass the safety filter', async () => {
    for (const l of ['en-US', 'fr-FR', 'es-ES', 'pt-BR'] as const) {
      const m = await new MemoryStore(new MemoryMap()).createLearner({ displayName: 'A', ageBand: '4-5', locale: l });
      const rs = sentenceRounds(m, 3);
      expect(rs.length, l).toBeGreaterThan(0);
      for (const r of rs) {
        expect(sentenceRight(r, r.words)).toBe(true);
        expect(sentenceRight(r, r.scrambled)).toBe(false);
      }
    }
  });

  it('word lists are child-safe', () => {
    for (const l of ['en-US', 'fr-FR', 'es-ES', 'pt-BR'] as const) for (const lv of spellingLevels(l)) expect(screenTeacherText(lv.words.map((w) => w.word).join(' ')).ok, lv.id).toBe(true);
  });
});
