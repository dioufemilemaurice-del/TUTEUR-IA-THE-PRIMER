import type { Story } from '@/core/curriculum/content';
import { checkDraft, type StoryTheme } from '@/core/curriculum/story-check';
import { authHeader } from './gatewayAuth';

/**
 * Connected mode only: ask the LEON gateway for a new decodable story. The
 * gateway already checked it; the app checks AGAIN with the same code, so a
 * story reaches the child only if LEON's own checker agrees on this device.
 * Sends a skill id and a theme word — nothing about the child.
 */
export async function requestStory(base: string, skillId: string, theme: StoryTheme): Promise<Story | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 45_000);
  try {
    const res = await fetch(`${base.replace(/\/$/, '')}/v1/story`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...authHeader() },
      body: JSON.stringify({ skillId, theme }),
      signal: ctrl.signal,
    });
    if (res.status !== 200) return null;
    const json = (await res.json()) as { story?: { title?: unknown; pages?: { text?: unknown }[] } };
    const title = typeof json.story?.title === 'string' ? json.story.title : '';
    const pages = (json.story?.pages ?? []).map((p) => (typeof p.text === 'string' ? p.text : ''));
    const checked = checkDraft({ title, pages }, skillId);
    if (!checked.ok) return null;
    return { ...checked.story, id: `ai-${Date.now().toString(36)}` };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
