import { describe, expect, it } from 'vitest';
import { matchPageReading } from '../../src/core/agent/assessment';
import { chooseNextSkill } from '../../src/core/curriculum/engine';
import { MemoryMap, MemoryStore } from '../../src/core/memory/store';
import { assessSpokenAnswer } from '../../src/core/reading/comprehension';
import { addSample, fluencySample, fluencySummary } from '../../src/core/reading/fluency';
import { applyReadCheck, assessProbeWord, nextStep, readProbes, type ReadAttempt } from '../../src/core/reading/placement';

const h = (transcript: string, confidence = 0.9) => [{ transcript, confidence }];

describe('fluency (WCPM)', () => {
  it('measures words heard per minute and skips unclear pages', () => {
    const text = 'Sam sat on a mat with a cat';
    const r = matchPageReading(text, h('sam sat on a mat with a cat'));
    const s = fluencySample(r, 6, 'b1', new Date('2026-01-05T10:00:00Z'))!;
    expect(s.words).toBe(8);
    expect(s.correct).toBe(8);
    expect(s.wcpm).toBe(80);
    expect(fluencySample(matchPageReading(text, h('hello')), 6, 'b1', new Date())).toBeNull();
    expect(fluencySample(r, 0.5, 'b1', new Date())).toBeNull();
  });

  it('summarises the last pages with a trend only when there is enough evidence', () => {
    const mk = (i: number, wcpm: number) => ({ at: new Date(Date.UTC(2026, 0, 1 + i)).toISOString(), bookId: 'b', words: 10, correct: 9, seconds: 10, wcpm });
    expect(fluencySummary([mk(0, 30), mk(1, 30)]).wcpm).toBeNull();
    let list: ReturnType<typeof mk>[] = [];
    for (let i = 0; i < 5; i++) list = addSample(list, mk(i, 30));
    for (let i = 5; i < 10; i++) list = addSample(list, mk(i, 45));
    const sum = fluencySummary(list);
    expect(sum.wcpm).toBe(45);
    expect(sum.accuracy).toBe(90);
    expect(sum.trend).toBe('up');
    expect(sum.weeks.length).toBeGreaterThan(0);
  });
});

describe('oral comprehension', () => {
  const choices = ['cat', 'dog', 'pig'];
  it('accepts the right answer said aloud, even in a sentence', () => {
    expect(assessSpokenAnswer('cat', choices, h('it was a cat')).outcome).toBe('correct');
  });
  it('is incorrect only for a confident other choice', () => {
    expect(assessSpokenAnswer('cat', choices, h('the dog')).outcome).toBe('incorrect');
    expect(assessSpokenAnswer('cat', choices, h('the dog', 0.4)).outcome).toBe('uncertain');
  });
  it('is uncertain when nothing or several choices are heard', () => {
    expect(assessSpokenAnswer('cat', choices, []).outcome).toBe('uncertain');
    expect(assessSpokenAnswer('cat', choices, h('dog and pig')).outcome).toBe('uncertain');
  });
});

describe('placement by reading aloud', () => {
  it('builds probes in teaching order for each language', () => {
    for (const l of ['en-US', 'fr-FR', 'es-ES', 'pt-BR'] as const) {
      const p = readProbes(l);
      expect(p.length).toBeGreaterThan(3);
      expect(p.every((x) => x.words.length >= 1 && x.words.length <= 2)).toBe(true);
    }
    expect(readProbes('en-US')[0]!.skillId).toBe('en.dec.blend-mast');
  });

  it('stops at the first step not read yet and records only real evidence', async () => {
    const probes = readProbes('en-US');
    const attempts: ReadAttempt[] = [];
    // Reads the first two steps, then misses both words of the third.
    for (let k = 0; k < 6; k++) {
      const s = nextStep(probes, attempts);
      expect(s.kind).toBe('next');
      if (s.kind !== 'next') break;
      const p = probes[s.probe]!;
      const word = p.words[s.word]!.word;
      attempts.push(assessProbeWord(p, s.word, h(s.probe < 2 ? word : 'zzz')));
    }
    const done = nextStep(probes, attempts);
    expect(done).toMatchObject({ kind: 'done', reason: 'not-yet', reachedSkillId: probes[1]!.skillId });

    const m = await new MemoryStore(new MemoryMap()).createLearner({ displayName: 'A', ageBand: '4-5', locale: 'en-US' });
    const after = applyReadCheck(m, probes, attempts, new Date('2026-01-01T00:00:00Z'));
    expect(after.skills[probes[0]!.skillId]!.independentCorrect).toBe(2);
    expect(after.skills['en.ls.m']!.independentCorrect).toBeGreaterThan(0);
    expect(after.skills[probes[2]!.skillId]!.incorrect).toBe(2);
    // The child does not start again at the first letters.
    expect(chooseNextSkill(after, 'reading').skillId).not.toBe(chooseNextSkill(m, 'reading').skillId);
  });

  it('ends without any conclusion when the recogniser cannot follow', async () => {
    const probes = readProbes('fr-FR');
    const attempts = [0, 1, 2].map(() => ({ skillId: probes[0]!.skillId, word: 'x', outcome: 'uncertain' as const }));
    expect(nextStep(probes, attempts)).toMatchObject({ kind: 'done', reason: 'unclear' });
    const m = await new MemoryStore(new MemoryMap()).createLearner({ displayName: 'A', ageBand: '4-5', locale: 'fr-FR' });
    expect(applyReadCheck(m, probes, attempts, new Date()).skills).toEqual(m.skills);
  });
});
