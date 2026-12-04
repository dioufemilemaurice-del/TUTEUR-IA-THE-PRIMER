import { describe, expect, it } from 'vitest';

import { shownText } from '../../src/core/agent/prompt-text';
import { validateModelActions } from '../../src/core/canvas/actions';
import { generateItem, mulberry32 } from '../../src/core/curriculum/engine';
import { STORIES, undecodableWords } from '../../src/core/curriculum/content';
import { MATH_SKILLS } from '../../src/core/curriculum/math';
import { inventory, PROGRAMMES, programmeSkills, segment } from '../../src/core/curriculum/programme';
import { SKILLS, validateSkillGraph } from '../../src/core/curriculum/skills';
import { LOCALES, type Locale } from '../../src/core/types';

describe('reading programmes v2', () => {
  for (const p of PROGRAMMES) {
    it(`${p.locale}: every word uses only graphemes taught so far (split over the whole programme)`, () => {
      const all = inventory(p).map((x) => x.g);
      const taught = new Set(p.known.map((x) => x.g));
      for (const u of p.units) {
        u.graphemes.forEach((x) => taught.add(x.g));
        for (const w of u.words.split(/\s+/).filter(Boolean)) {
          // Strict: "see" is refused before "ee" is taught, even though s and e are known.
          const seg = segment(w.toLowerCase(), all);
          expect(seg, `${p.locale} ${u.id}: "${w}"`).not.toBeNull();
          expect(seg!.filter((g) => !taught.has(g)), `${p.locale} ${u.id}: "${w}" → ${seg!.join('·')}`).toEqual([]);
        }
      }
    });

    it(`${p.locale}: graphemes are unique and words are not repeated`, () => {
      const gs = inventory(p).map((x) => x.g);
      expect(new Set(gs).size).toBe(gs.length);
      const words = p.units.flatMap((u) => u.words.split(/\s+/).filter(Boolean));
      expect(new Set(words).size).toBe(words.length);
    });
  }

  it('content volume per language', () => {
    const count = (l: Locale) => SKILLS.filter((s) => s.locale === l).length;
    expect(count('en-US')).toBeGreaterThanOrEqual(60);
    expect(count('fr-FR')).toBeGreaterThanOrEqual(40);
    expect(count('es-ES')).toBeGreaterThanOrEqual(35);
    expect(count('pt-BR')).toBeGreaterThanOrEqual(35);
    expect(MATH_SKILLS.length).toBeGreaterThanOrEqual(17);
    const words = PROGRAMMES.reduce((n, p) => n + p.units.reduce((m, u) => m + u.words.split(/\s+/).filter(Boolean).length, 0), 0);
    expect(words).toBeGreaterThanOrEqual(750);
  });

  it('skill graph stays valid with the generated skills', () => {
    expect(validateSkillGraph()).toEqual([]);
    for (const p of PROGRAMMES) expect(programmeSkills(p).length).toBeGreaterThan(10);
  });
});

describe('stories v2', () => {
  it('every language has decodable stories that unlock with a real skill', () => {
    for (const l of LOCALES) expect(STORIES.filter((s) => s.locale === l).length, l).toBeGreaterThanOrEqual(2);
    expect(STORIES.length).toBeGreaterThanOrEqual(14);
    for (const s of STORIES) {
      expect(undecodableWords(s), s.id).toEqual([]);
      expect(SKILLS.some((k) => k.id === s.requires), s.requires).toBe(true);
    }
  });
});

describe('generated exercises', () => {
  const localesFor = (l: Locale | 'any'): Locale[] => (l === 'any' ? LOCALES : [l]);

  it('every v2 skill yields valid, answerable items in its languages', () => {
    const v2 = SKILLS.filter((s) => /\.(ls|dec|hw)\.|^math\./.test(s.id) && !['en.dec.blend-mast', 'en.dec.cvc-short-a', 'en.dec.cvc-short-i', 'fr.dec.mots'].includes(s.id));
    expect(v2.length).toBeGreaterThan(150);
    for (const s of v2) {
      for (const locale of localesFor(s.locale)) {
        const rnd = mulberry32(42);
        for (let i = 0; i < 12; i++) {
          const it = generateItem(s, locale, rnd, i);
          expect(it, `${s.id} ${locale}`).not.toBeNull();
          const item = it!;
          const opts = item.choices ?? item.speech?.fallback.choices ?? [];
          expect(opts.length, `${s.id} choices`).toBeGreaterThanOrEqual(2);
          const ids = opts.map((c) => c.id);
          expect(new Set(ids).size, `${s.id} duplicate choices ${ids}`).toBe(ids.length);
          const answer = item.speech ? item.speech.fallback.answer : item.answer;
          expect(ids, `${s.id} answer present`).toContain(answer);
          for (const ex of [item, ...(item.speech ? [item.speech.fallback] : [])]) {
            const v = validateModelActions(
              { v: '1', actions: [...ex.setup, { type: 'create_interactive_exercise', id: 'exercise', kind: ex.kind, skillId: ex.skillId, prompt: ex.prompt, choices: ex.choices, answer: ex.answer }] },
              { source: 'app', knownIds: [] },
            );
            expect(v.rejected, `${s.id} ${locale} ${ex.prompt}`).toEqual([]);
          }
          if (item.target.kind === 'heart-word') {
            expect(item.prompt).toContain(`[[${item.target.word}]]`);
            expect(shownText(item.prompt)).not.toContain('[[');
          }
        }
      }
    }
  });
});
