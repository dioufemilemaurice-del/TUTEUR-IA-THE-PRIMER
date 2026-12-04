import { describe, expect, it } from 'vitest';

import { checkDraft, storySkillFor } from '../../src/core/curriculum/story-check';
import { MemoryMap, MemoryStore } from '../../src/core/memory/store';
import { classSummary, isValidAlias } from '../../src/core/parent/school';

describe('AI stories on the device', () => {
  it('asks for a story only at a decoding unit the child actually practised', () => {
    expect(storySkillFor({}, 'en-US')).toBeNull();
    const skills = {
      'en.dec.u1': { status: 'mastered', independentCorrect: 5 },
      'en.dec.u2': { status: 'learning', independentCorrect: 1 },
      'en.dec.u3': { status: 'discovered', independentCorrect: 0 },
    };
    expect(storySkillFor(skills, 'en-US')).toBe('en.dec.u2');
  });

  it('re-checks the gateway story with the same rules (a tampered story is refused)', () => {
    expect(checkDraft({ title: 'Sam', pages: ['Sam sat.', 'Sam is a cat.', 'Sam had a nap.'] }, 'en.dec.u3').ok).toBe(true);
    expect(checkDraft({ title: 'Sam', pages: ['Sam sat.', 'Sam saw a shark.', 'The end.'] }, 'en.dec.u3').ok).toBe(false);
    expect(checkDraft({ title: 'Sam', pages: ['Sam sat.'] }, 'en.dec.u3').ok).toBe(false);
  });
});

describe('what a class can see', () => {
  it('is four counts, with no name, id or answer', async () => {
    const m = await new MemoryStore(new MemoryMap()).createLearner({ displayName: 'Ana Real', ageBand: '4-5', locale: 'pt-BR' });
    const s = classSummary(m);
    expect(Object.keys(s).sort()).toEqual(['focus', 'language', 'lessons', 'mastered']);
    expect(JSON.stringify(s)).not.toContain('Ana');
    expect(s).toEqual({ lessons: 0, mastered: 0, focus: 'reading', language: 'pt-BR' });
  });

  it('accepts short aliases only', () => {
    expect(isValidAlias('Étoile 7')).toBe(true);
    expect(isValidAlias('')).toBe(false);
    expect(isValidAlias('a@b.com')).toBe(false);
    expect(isValidAlias('x'.repeat(17))).toBe(false);
  });
});
