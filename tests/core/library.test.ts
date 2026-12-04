import { describe, expect, it } from 'vitest';

import { decodableById } from '../../src/core/curriculum/books';
import { STORIES, undecodableWords } from '../../src/core/curriculum/content';
import { generatedBooks, generatedProblems } from '../../src/core/curriculum/generated-books';
import { PROGRAMMES } from '../../src/core/curriculum/programme';
import { attribution, coReadingPrompt, openBookById, openBooks, pictureFor, screenText, suggestedLevel } from '../../src/core/library/open-books';
import { storyOfTheDay } from '../../src/core/daily/ritual';
import { pictureUri, setPictureStore, toBase64 } from '../../src/services/openBooks';
import type { LearnerMemory } from '../../src/core/memory/schema';
import type { Locale } from '../../src/core/types';

const LOCALES: Locale[] = ['en-US', 'fr-FR', 'es-ES', 'pt-BR'];

describe('shared-reading library (open books)', () => {
  it('has hundreds of books, every one licensed CC BY (3.0 or 4.0) or public domain, with credits', () => {
    const total = LOCALES.reduce((a, l) => a + openBooks(l).length, 0);
    expect(total).toBeGreaterThan(400);
    for (const l of LOCALES) {
      expect(openBooks(l).length).toBeGreaterThan(10);
      for (const b of openBooks(l)) {
        expect(['CC-BY-4.0', 'CC-BY-3.0', 'PD']).toContain(b.by.lic);
        expect(b.p.length).toBeGreaterThanOrEqual(3);
        expect(b.p.length).toBeLessThanOrEqual(24);
        expect(attribution(b, l)).toMatch(/CC BY [34]\.0|public domain|domaine public|dominio público|domínio público/);
      }
    }
  });

  it('passes the child-safety screen and fits ages 4–7 (short pages)', () => {
    for (const l of LOCALES) {
      const lang = l.slice(0, 2) as 'en' | 'fr' | 'es' | 'pt';
      for (const b of openBooks(l)) {
        expect(screenText(lang, [b.t, ...b.p].join(' '))).toBeUndefined();
        for (const p of b.p) expect(p.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length).toBeLessThanOrEqual(60);
      }
    }
    expect(screenText('en', 'The fox killed the hen')).toBe('killed');
    // "il tombe" (falls) and "voler" (to fly) are not blocked in French.
    expect(screenText('fr', 'Le chat tombe. L’oiseau veut voler.')).toBeUndefined();
  });

  it('marks LEON adaptations and keeps the source pictures aligned', () => {
    const es = openBooks('es-ES').filter((b) => b.ad);
    expect(es.length).toBeGreaterThan(10);
    for (const b of es) {
      const src = openBookById(b.id.replace('-es-', '-en-'));
      expect(src?.p.length).toBe(b.p.length);
      expect(attribution(b, 'es-ES')).toContain('Adaptado por LEON');
    }
  });

  it('Book Dash adaptations (es, pt, fr) reuse the English pictures, page for page', () => {
    for (const locale of ['es-ES', 'pt-BR', 'fr-FR'] as const) {
      const bd = openBooks(locale).filter((b) => b.src === 'bd' && b.ad);
      expect(bd.length).toBeGreaterThan(15);
      for (const b of bd) {
        expect(b.ad).toBe(true);
        expect(b.im?.length).toBe(b.p.length);
        expect(pictureFor(b, 0)).toEqual({ kind: 'url', url: `https://raw.githubusercontent.com/bookdash/bookdash-books/gh-pages/${b.n}/en/images/${b.im![0]}` });
        // Picture descriptions translated into the book's language, one per page, screened.
        expect(b.alt?.length).toBe(b.p.length);
        const lang = locale.slice(0, 2) as 'es' | 'pt' | 'fr';
        expect(screenText(lang, b.alt!.join(' '))).toBeUndefined();
        expect(b.alt).not.toEqual(openBookById(`bd-en-${b.n}`)?.alt);
      }
    }
    const fr = openBooks('fr-FR').find((b) => b.src === 'bd' && !b.ad)!;
    expect(pictureFor(fr, -1)).toEqual({ kind: 'url', url: `https://raw.githubusercontent.com/bookdash/bookdash-books/gh-pages/${fr.n}/fr/images/cover.jpg` });
    expect(fr.alt?.length).toBe(fr.p.length);
  });

  it('picture URLs follow the image banks (cover = 01, page i = i+2) or the GDL ePUB', () => {
    const asp = openBooks('en-US').find((b) => b.src === 'asp' && b.img === 'pages')!;
    expect(pictureFor(asp, -1)).toEqual({ kind: 'url', url: `https://raw.githubusercontent.com/global-asp/asp-imagebank/master/medium/${asp.n}/01.jpg` });
    expect(pictureFor(asp, 0)).toEqual({ kind: 'url', url: `https://raw.githubusercontent.com/global-asp/asp-imagebank/master/medium/${asp.n}/02.jpg` });
    const gdl = [...openBooks('en-US'), ...openBooks('fr-FR')].find((b) => b.src === 'gdl');
    if (gdl) expect(pictureFor(gdl, 0)?.kind).toBe('epub');
  });

  it('co-reading prompts use only the page’s own words and end with recall', () => {
    const b = openBooks('fr-FR')[0]!;
    expect(coReadingPrompt(b, b.p.length - 1, 'fr-FR')).toMatch(/Rappel/);
    const p1 = coReadingPrompt(b, 1, 'fr-FR');
    const last = b.p[1]!.replace(/[.!?»"”]+\s*$/, '').split(/\s+/).pop()!;
    if (last.length > 2) expect(p1).toContain(last);
    expect(suggestedLevel(0)).toBe(1);
    expect(suggestedLevel(40)).toBe(4);
  });

  it('base64 encoder matches the standard alphabet', () => {
    expect(toBase64(new TextEncoder().encode('Leon!'))).toBe('TGVvbiE=');
    expect(toBase64(new TextEncoder().encode('ab'))).toBe('YWI=');
  });
});

describe('generated decodable books', () => {
  it('reach thousands across the four programmes', () => {
    const total = PROGRAMMES.reduce((a, p) => a + generatedBooks(p.locale).length, 0);
    expect(total).toBeGreaterThanOrEqual(2000);
    for (const p of PROGRAMMES) expect(generatedBooks(p.locale).length).toBeGreaterThan(300);
  });

  it('every page and title is decodable at its unit (taught graphemes + heart words met)', () => {
    for (const p of PROGRAMMES)
      for (const b of generatedBooks(p.locale)) {
        expect(generatedProblems(b)).toEqual([]);
        expect(undecodableWords(b)).toEqual([]);
        expect(b.question!.choices).toContain(b.question!.answer);
        expect(new Set(b.question!.choices).size).toBe(3);
      }
  });

  it('are deterministic and unique', () => {
    const a = generatedBooks('fr-FR').map((b) => b.pages.map((x) => x.text).join('|'));
    expect(new Set(a).size).toBe(a.length);
    expect(decodableById(generatedBooks('fr-FR')[5]!.id)?.title).toBe(generatedBooks('fr-FR')[5]!.title);
    expect(decodableById(STORIES[0]!.id)).toBe(STORIES[0]);
  });

  it('book of the day falls back to a generated book once hand-written ones are read', () => {
    const books = generatedBooks('en-US');
    const unit = books[0]!.requires;
    const m = {
      profile: { id: 'x', locale: 'en-US' },
      skills: { [unit]: { status: 'mastered', independentCorrect: 3, pKnown: 0.95 } },
      storiesRead: STORIES.map((s) => s.id),
      episodes: [],
    } as unknown as LearnerMemory;
    const s = storyOfTheDay(m);
    expect(s?.id.startsWith('gen-en-')).toBe(true);
  });
});

describe('pictures kept on the phone (D-055)', () => {
  it('serves the stored copy first and keeps a newly fetched picture', async () => {
    const book = openBooks('en-US').find((b) => b.src === 'bd')!;
    const kept: string[] = [];
    setPictureStore({ cached: (id, p) => (p === 0 ? `file:///kept/${id}/0.img` : null), keep: (id, p, from) => void kept.push(`${id}:${p}:${'url' in from ? from.url : 'bytes'}`) });
    try {
      expect(await pictureUri(book, 0)).toBe(`file:///kept/${book.id}/0.img`);
      const url = await pictureUri(book, 1);
      expect(url).toMatch(/^https:\/\/raw\.githubusercontent\.com\/bookdash\//);
      expect(kept).toEqual([`${book.id}:1:${url}`]);
    } finally {
      setPictureStore(null);
    }
  });
});
