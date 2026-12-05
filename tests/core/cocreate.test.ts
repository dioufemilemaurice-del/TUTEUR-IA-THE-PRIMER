import { describe, expect, it } from 'vitest';
import { coCreateBook, coCreateMenu, generatedProblems } from '../../src/core/curriculum/generated-books';
import { MemoryMap, MemoryStore } from '../../src/core/memory/store';
import { currentUnitIndex, keepMyBook } from '../../src/core/reading/cocreate';
import { screenTeacherText } from '../../src/core/safety/content-filter';

describe('books made with the child', () => {
  it('offers decodable choices and builds a readable book in every language', () => {
    for (const l of ['en-US', 'fr-FR', 'es-ES', 'pt-BR'] as const) {
      for (const unit of [6, 12, 30]) {
        const menu = coCreateMenu(l, unit);
        expect(menu, `${l} ${unit}`).not.toBeNull();
        const book = coCreateBook(menu!, { name: menu!.names[0]!, animal: menu!.animals[0]!.w, thing: menu!.things[1]!.w }, 42);
        expect(book, `${l} ${unit}`).not.toBeNull();
        expect(book!.pages.length).toBeGreaterThanOrEqual(3);
        expect(generatedProblems(book!)).toEqual([]);
        for (const pg of book!.pages) expect(screenTeacherText(pg.text).ok).toBe(true);
        expect(book!.pages.map((p) => p.text).join(' ')).toContain(menu!.things[1]!.w);
      }
    }
  });

  it('rejects choices that are not on the menu', () => {
    const menu = coCreateMenu('en-US', 3)!;
    expect(coCreateBook(menu, { name: 'Zork', animal: menu.animals[0]!.w, thing: menu.things[0]!.w }, 1)).toBeNull();
  });

  it('keeps at most 20 books and starts at the first unit for a new child', async () => {
    const m = await new MemoryStore(new MemoryMap()).createLearner({ displayName: 'A', ageBand: '4-5', locale: 'fr-FR' });
    expect(currentUnitIndex(m)).toBe(0);
    const menu = coCreateMenu('fr-FR', 10)!;
    let mm = m;
    for (let i = 0; i < 25; i++) mm = keepMyBook(mm, { ...coCreateBook(menu, { name: menu.names[0]!, animal: menu.animals[0]!.w, thing: menu.things[0]!.w }, i)!, id: `b${i}` }, new Date());
    expect(mm.myBooks!.length).toBe(20);
    expect(mm.myBooks![0]!.id).toBe('b24');
  });
});

describe('certificates', () => {
  it('celebrate recorded facts only and print no name', async () => {
    const { achievements, certificate } = await import('../../src/core/parent/printables');
    const m = await new MemoryStore(new MemoryMap()).createLearner({ displayName: 'Léa', ageBand: '4-5', locale: 'fr-FR' });
    expect(achievements(m, 'fr-FR', { reading: [], math: [] }, (id) => id)).toEqual([]);
    const m2 = { ...m, storiesRead: Array.from({ length: 12 }, (_, i) => `s${i}`) };
    const a = achievements(m2, 'fr-FR', { reading: [0], math: [] }, (id) => id);
    expect(a.map((x) => x.id)).toEqual(['medal-reading-0', 'books-10']);
    const html = certificate('fr-FR', a[1]!, new Date('2026-12-05'));
    expect(html).toContain('10 livres');
    expect(html).not.toContain('Léa');
  });
});
