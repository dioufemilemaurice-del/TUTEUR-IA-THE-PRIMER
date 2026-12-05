import type { Story } from '../curriculum/content';
import { decodeSkillId, programmeFor } from '../curriculum/programme';
import type { LearnerMemory } from '../memory/schema';

/**
 * Books made with the child (Ello-style, D-068). The child picks a hero, an
 * animal friend and an object; LEON writes the book on the device from its
 * own sentence frames, using only words the child can already decode. No
 * model is involved, so it works offline and is labelled "made with you",
 * never "AI".
 */

/** The furthest reading unit the child has started (with evidence), else the first. */
export function currentUnitIndex(m: LearnerMemory): number {
  const p = programmeFor(m.profile.locale);
  if (!p) return 0;
  let idx = 0;
  p.units.forEach((u, i) => {
    const st = m.skills[decodeSkillId(p, u.id)];
    if (st && st.attempts > 0) idx = i;
  });
  return idx;
}

export const MAX_MY_BOOKS = 20;
export function keepMyBook(m: LearnerMemory, book: Story, at: Date): LearnerMemory {
  const rest = (m.myBooks ?? []).filter((b) => b.id !== book.id);
  return { ...m, myBooks: [book, ...rest].slice(0, MAX_MY_BOOKS), audit: [...m.audit, { at: at.toISOString(), action: 'book-made', detail: book.id }] };
}
