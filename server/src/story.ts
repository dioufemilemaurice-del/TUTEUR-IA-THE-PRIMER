import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';

import { undecodableWords, type Story } from '../../src/core/curriculum/content';
import { allowedFor } from '../../src/core/curriculum/programme';
import { screenTeacherText } from '../../src/core/safety/content-filter';

/**
 * Decodable story generator (bible §6): a model may DRAFT a short story, but
 * LEON's code decides whether it reaches a child. Every page must use only the
 * letters taught so far plus known heart words (the same checker as the
 * library), and pass the teacher-text safety screen. Anything else is
 * rejected; the app then shows a library story instead. No child data is sent:
 * only the language, the skill id, the allowed letters and a theme word.
 */

export interface StoryDraft {
  title: string;
  pages: string[];
}

export interface StoryWriter {
  readonly provider: string;
  write(input: { locale: string; letters: string[]; heartWords: string[]; theme: string; feedback?: string[] }, signal: AbortSignal): Promise<StoryDraft>;
}

const Request = z.strictObject({
  skillId: z.string().regex(/^(en|fr|es|pt)\.dec\.u\d{1,2}$/),
  theme: z.enum(['animals', 'sea', 'friends', 'food', 'space', 'garden', 'music']),
});

const THEME_WORDS: Record<string, string> = { animals: 'animals', sea: 'the sea', friends: 'friends', food: 'food', space: 'the sky', garden: 'a garden', music: 'music' };

export type StoryResult = { status: number; body: Record<string, unknown> };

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

/** Ask the writer up to `attempts` times, feeding back exactly what failed. */
export async function handleStory(raw: unknown, writer: StoryWriter, opts: { attempts?: number; timeoutMs?: number } = {}): Promise<StoryResult> {
  const parsed = Request.safeParse(raw);
  if (!parsed.success) return { status: 400, body: { error: 'bad_request' } };
  const allowed = allowedFor(parsed.data.skillId);
  if (!allowed) return { status: 400, body: { error: 'unknown_skill' } };
  let feedback: string[] | undefined;
  for (let i = 0; i < (opts.attempts ?? 3); i++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 20_000);
    try {
      const draft = await writer.write({ locale: allowed.locale, letters: allowed.letters, heartWords: allowed.heartWords, theme: THEME_WORDS[parsed.data.theme]!, feedback }, ctrl.signal);
      const checked = checkDraft(draft, parsed.data.skillId);
      if (checked.ok) return { status: 200, body: { story: checked.story, provider: writer.provider, checked: true } };
      feedback = checked.problems;
    } catch (e) {
      return { status: 502, body: { error: 'writer_unavailable', detail: (e as Error).message.slice(0, 80) } };
    } finally {
      clearTimeout(timer);
    }
  }
  return { status: 422, body: { error: 'no_decodable_story', problems: feedback } };
}

const Draft = z.object({ title: z.string(), pages: z.array(z.string()) });

const SYSTEM = `You write tiny decodable stories for LEON, an app that teaches children aged 4 to 7 to read.
Write in the requested language. Use ONLY words whose letters are all in the allowed list, plus the listed heart words. Proper names must follow the same rule.
3 to 5 pages, each one or two very short sentences (at most 80 characters). A warm, simple story with a beginning and a happy ending.
No scary content, no violence, no brands, no real people, no questions to the child about their life.
If feedback lists problems with your last draft, fix exactly those.`;

export class AnthropicStoryWriter implements StoryWriter {
  readonly provider = 'anthropic';
  constructor(private readonly client = new Anthropic({ timeout: 20_000, maxRetries: 1 }), private readonly model = 'claude-opus-5-5') {}

  async write(input: Parameters<StoryWriter['write']>[0], signal: AbortSignal): Promise<StoryDraft> {
    const response = await this.client.messages.parse(
      {
        model: this.model,
        max_tokens: 2048,
        output_config: { effort: 'medium', format: zodOutputFormat(Draft) },
        system: SYSTEM,
        messages: [{ role: 'user', content: JSON.stringify(input) }],
      },
      { signal },
    );
    if (response.stop_reason === 'refusal') throw new Error('refusal');
    if (!response.parsed_output) throw new Error('unparsed_output');
    return response.parsed_output;
  }
}
