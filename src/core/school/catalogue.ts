import { STORIES } from '../curriculum/content';
import { generatedBooks } from '../curriculum/generated-books';
import { decodeSkillId, programmeFor } from '../curriculum/programme';
import { skillTitle, SKILLS } from '../curriculum/skills';
import type { Locale } from '../types';

/**
 * What a teacher can suggest to a class (D-070): LEON's own skills and
 * decodable books, with a reading level (the phonics unit a book needs) so the
 * teacher can filter by level. Public curriculum data only — nothing about any
 * child. Families see a suggestion only as a catalogue id; the app opens its
 * own copy, so a teacher cannot send text to a child.
 */
export interface CatalogueEntry {
  kind: 'book' | 'skill';
  ref: string;
  title: string;
  subject: 'reading' | 'math';
  /** 0 = first steps; for books, the phonics unit number; for skills, the stage. */
  level: number;
}

export function teacherCatalogue(locale: Locale): CatalogueEntry[] {
  const p = programmeFor(locale);
  const unitOf = (skillId: string) => (p ? p.units.findIndex((u) => decodeSkillId(p, u.id) === skillId) + 1 : 0);
  const skills: CatalogueEntry[] = SKILLS.filter((s) => s.locale === locale || s.locale === 'any').map((s) => ({ kind: 'skill', ref: s.id, title: skillTitle(s.id, locale), subject: s.subject === 'math' ? 'math' : 'reading', level: s.stage }));
  const hand: CatalogueEntry[] = STORIES.filter((s) => s.locale === locale).map((s) => ({ kind: 'book', ref: s.id, title: s.title, subject: 'reading', level: Math.max(0, unitOf(s.requires)) }));
  // Three generated books per unit are enough to choose from; the app has the rest.
  const perUnit = new Map<string, number>();
  const gen: CatalogueEntry[] = [];
  for (const b of generatedBooks(locale)) {
    const n = perUnit.get(b.requires) ?? 0;
    if (n >= 3) continue;
    perUnit.set(b.requires, n + 1);
    gen.push({ kind: 'book', ref: b.id, title: b.title, subject: 'reading', level: unitOf(b.requires) });
  }
  return [...skills, ...hand, ...gen].sort((a, b) => a.level - b.level);
}

/** Ids the app can open (used to ignore anything unknown). */
export function catalogueHas(locale: Locale, kind: 'book' | 'skill', ref: string): boolean {
  return teacherCatalogue(locale).some((e) => e.kind === kind && e.ref === ref);
}
