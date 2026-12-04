import { describe, expect, it } from 'vitest';

import { STORIES } from '../../src/core/curriculum/content';
import { allowedFor, inventory, PROGRAMMES, segment } from '../../src/core/curriculum/programme';
import { STORIES_V3 as V3 } from '../../src/core/curriculum/stories-v3';
import { STORIES_V4 } from '../../src/core/curriculum/stories-v4';
import { SKILLS } from '../../src/core/curriculum/skills';
import { LOCALES } from '../../src/core/types';

/** v3 and v4 stories share the strict rules. */
const STORIES_V3 = [...V3, ...STORIES_V4];

/** Graphemes taught up to and including the unit a story requires. */
function taughtFor(skillId: string) {
  const p = PROGRAMMES.find((x) => skillId.startsWith(`${x.prefix}.dec.`))!;
  const unit = skillId.split('.').pop();
  const out = p.known.map((x) => x.g);
  for (const u of p.units) {
    out.push(...u.graphemes.map((x) => x.g));
    if (u.id === unit) break;
  }
  return { p, taught: new Set(out) };
}

/** Words that are not decodable at the story's unit, by graphemes (not just letters). */
function strictProblems(s: (typeof V3)[number]): string[] {
  const { p, taught } = taughtFor(s.requires);
  const all = inventory(p).map((x) => x.g);
  const heart = new Set(s.heartWords.map((w) => w.toLowerCase()));
  const bad: string[] = [];
  for (const line of [s.title, ...s.pages.map((x) => x.text)]) {
    for (const raw of line.split(/\s+/)) {
      const w = raw.replace(/[^\p{L}]/gu, '').toLowerCase();
      if (!w || heart.has(w)) continue;
      const seg = segment(w, all);
      if (!seg || seg.some((g) => !taught.has(g.toLowerCase()))) bad.push(`${w} → ${seg?.join('·') ?? '?'}`);
    }
  }
  return bad;
}

describe('stories v3 (strict)', () => {
  it('the strict check refuses graphemes not taught yet, even when the letters are', () => {
    const fake = { ...STORIES_V3[2]!, pages: [{ text: 'Ben sees a sheep.', picture: 'pig' as const }] };
    expect(strictProblems(fake)).toEqual(['sees → s·ee·s', 'sheep → sh·ee·p']);
    const fr = { ...STORIES_V3.find((s) => s.id === 'le-chat-de-jade')!, pages: [{ text: 'Jade a un mouton.', picture: 'pig' as const }] };
    expect(strictProblems(fr)).toEqual(['mouton → m·ou·t·on']);
  });

  it('every word is made of graphemes already taught at that unit', () => {
    expect(STORIES_V3.map((s) => [s.id, strictProblems(s)]).filter((x) => (x[1] as string[]).length)).toEqual([]);
  });

  it('heart words are only the ones the programme has introduced by then', () => {
    for (const s of STORIES_V3) {
      const allowed = new Set(allowedFor(s.requires)!.heartWords.map((w) => w.toLowerCase()));
      expect(s.heartWords.filter((w) => !allowed.has(w.toLowerCase())), s.id).toEqual([]);
    }
  });

  it('each story has a real skill, 4–5 short pages and an answerable question', () => {
    const ids = STORIES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of STORIES_V3) {
      expect(SKILLS.some((k) => k.id === s.requires), s.id).toBe(true);
      expect(s.pages.length).toBeGreaterThanOrEqual(4);
      expect(s.pages.length).toBeLessThanOrEqual(5);
      for (const pg of s.pages) expect(pg.text.length, s.id).toBeLessThanOrEqual(80);
      expect(s.question!.choices).toContain(s.question!.answer);
    }
  });

  it('the library now has many stories in every language', () => {
    const n = (l: string) => STORIES.filter((s) => s.locale === l).length;
    for (const l of LOCALES) expect(n(l), l).toBeGreaterThanOrEqual(14);
    expect(n('en-US')).toBeGreaterThanOrEqual(25);
    expect(STORIES.length).toBeGreaterThanOrEqual(70);
  });
});
