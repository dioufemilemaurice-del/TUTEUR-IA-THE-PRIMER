import { undecodableWords, type Story } from './content';
import { allowedFor, decodeSkillId, programmeFor } from './programme';
import type { Locale } from '../types';
import { screenTeacherText } from '../safety/content-filter';

/**
 * The decodability + safety check for a drafted story (D-023). Shared by the
 * gateway (which retries with this feedback) and the app (which checks again
 * on the device, so a story only reaches a child if LEON's own code agrees).
 */
export interface StoryDraft {
  title: string;
  pages: string[];
}

export function checkDraft(draft: StoryDraft, skillId: string): { ok: true; story: Story } | { ok: false; problems: string[] } {
  const allowed = allowedFor(skillId);
  if (!allowed) return { ok: false, problems: ['unknown skill'] };
  const problems: string[] = [];
  if (draft.pages.length < 3 || draft.pages.length > 6) problems.push('3 to 6 pages');
  const story: Story = {
    id: `gen-${skillId}`,
    locale: allowed.locale,
    title: draft.title.slice(0, 40),
    requires: skillId,
    allowedGraphemes: allowed.letters,
    heartWords: allowed.heartWords,
    pages: draft.pages.map((text) => ({ text, picture: 'star' })),
  };
  for (const page of [draft.title, ...draft.pages]) {
    if (page.length > 90) problems.push(`too long: ${page.slice(0, 30)}…`);
    const screened = screenTeacherText(page);
    if (!screened.ok) problems.push(`unsafe: ${screened.reason}`);
  }
  const bad = undecodableWords(story);
  const badTitle = undecodableWords({ ...story, pages: [{ text: draft.title, picture: 'star' }] });
  if (bad.length || badTitle.length) problems.push(`not decodable yet: ${[...new Set([...badTitle, ...bad])].slice(0, 8).join(', ')}`);
  return problems.length ? { ok: false, problems } : { ok: true, story };
}


export const STORY_THEMES = ['animals', 'sea', 'friends', 'food', 'space', 'garden', 'music'] as const;
export type StoryTheme = (typeof STORY_THEMES)[number];

/**
 * The reading unit a new story should be written for: the furthest decoding
 * unit the child has actually practised (recorded evidence, never a guess).
 * Null when the child has not reached the decoding units yet.
 */
export function storySkillFor(skills: Record<string, { status: string; independentCorrect: number }>, locale: Locale): string | null {
  const p = programmeFor(locale);
  if (!p) return null;
  let best: string | null = null;
  for (const u of p.units) {
    const id = decodeSkillId(p, u.id);
    const st = skills[id];
    if (st && (st.independentCorrect >= 1 || ['mastered', 'review-due'].includes(st.status))) best = id;
  }
  return best;
}
