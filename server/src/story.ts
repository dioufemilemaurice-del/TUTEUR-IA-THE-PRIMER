import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';

import { checkDraft, type StoryDraft } from '../../src/core/curriculum/story-check';
import { allowedFor } from '../../src/core/curriculum/programme';
import { fallbackResponse, usageOf, type CostGuard, type Meter } from './costs';

/**
 * Decodable story generator (bible §6): a model may DRAFT a short story, but
 * LEON's code decides whether it reaches a child. Every page must use only the
 * letters taught so far plus known heart words (the same checker as the
 * library), and pass the teacher-text safety screen. Anything else is
 * rejected; the app then shows a library story instead. No child data is sent:
 * only the language, the skill id, the allowed letters and a theme word.
 */

export { checkDraft, type StoryDraft };

export interface StoryWriter {
  readonly provider: string;
  /** Default model (priced in server/src/costs.ts); default claude-opus-5-5. */
  readonly model?: string;
  /** Characters of the fixed system prompt and max_tokens, for the cost estimate. */
  readonly systemChars?: number;
  readonly maxTokens?: number;
  write(input: { locale: string; letters: string[]; heartWords: string[]; theme: string; feedback?: string[] }, signal: AbortSignal, opts?: { model?: string; meter?: Meter }): Promise<StoryDraft>;
}

const STORY_MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5'] as const;

const Request = z.strictObject({
  skillId: z.string().regex(/^(en|fr|es|pt)\.dec\.u\d{1,2}$/),
  theme: z.enum(['animals', 'sea', 'friends', 'food', 'space', 'garden', 'music']),
});

const THEME_WORDS: Record<string, string> = { animals: 'animals', sea: 'the sea', friends: 'friends', food: 'food', space: 'the sky', garden: 'a garden', music: 'music' };

export type StoryResult = { status: number; body: Record<string, unknown> };

/**
 * Ask the writer up to `attempts` times, feeding back exactly what failed.
 * With a cost guard, every draft is a separately reserved paid call, the number
 * of drafts is capped by the engine's retry cap, and a refusal by the engine
 * returns its reason (the app then shows a library story).
 */
export async function handleStory(raw: unknown, writer: StoryWriter, opts: { attempts?: number; timeoutMs?: number; guard?: CostGuard } = {}): Promise<StoryResult> {
  const parsed = Request.safeParse(raw);
  if (!parsed.success) return { status: 400, body: { error: 'bad_request' } };
  const allowed = allowedFor(parsed.data.skillId);
  if (!allowed) return { status: 400, body: { error: 'unknown_skill' } };
  const guard = opts.guard;
  let model = writer.model ?? 'claude-opus-5-5';
  let attempts = opts.attempts ?? 3;
  if (guard) {
    const routed = guard.engine.pickModel('anthropic', model, STORY_MODELS);
    if (!routed) return fallbackResponse('price_unknown');
    model = routed;
    attempts = Math.min(attempts, 1 + guard.engine.config.maxRetries);
  }
  let feedback: string[] | undefined;
  for (let i = 0; i < attempts; i++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 20_000);
    try {
      const input = { locale: allowed.locale, letters: allowed.letters, heartWords: allowed.heartWords, theme: THEME_WORDS[parsed.data.theme]!, feedback };
      let draft: StoryDraft;
      if (guard) {
        const user = JSON.stringify(input);
        // No child data in a story request (skill + theme): identical drafts in flight are shared across families.
        const out = await guard.engine.run(
          { provider: 'anthropic', model, accountId: guard.accountId, estimate: { promptChars: user.length + (writer.systemChars ?? 6000), maxOutputTokens: writer.maxTokens ?? 2048 }, dedupeKey: `story|${user}`, retries: 0, signal: ctrl.signal },
          (meter, m) => writer.write(input, ctrl.signal, { model: m, meter }),
        );
        if (!out.ok) {
          if (out.fallback !== 'provider') return fallbackResponse(out.fallback);
          throw out.error;
        }
        draft = out.value;
      } else {
        draft = await writer.write(input, ctrl.signal);
      }
      const checked = checkDraft(draft, parsed.data.skillId);
      if (checked.ok) return { status: 200, body: { story: checked.story, provider: writer.provider, checked: true } };
      feedback = checked.problems;
    } catch (e) {
      return { status: 502, body: { error: 'writer_unavailable', detail: String((e as Error)?.message ?? '').slice(0, 80), fallback: 'provider' } };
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
  readonly systemChars = SYSTEM.length;
  readonly maxTokens = 2048;
  // SDK retries off: the Cost Control Engine decides retries, so each one is budgeted.
  constructor(private readonly client = new Anthropic({ timeout: 20_000, maxRetries: 0 }), readonly model = 'claude-opus-5-5') {}

  async write(input: Parameters<StoryWriter['write']>[0], signal: AbortSignal, opts: { model?: string; meter?: Meter } = {}): Promise<StoryDraft> {
    const response = await this.client.messages.parse(
      {
        model: opts.model ?? this.model,
        max_tokens: this.maxTokens,
        output_config: { effort: 'medium', format: zodOutputFormat(Draft) },
        system: SYSTEM,
        messages: [{ role: 'user', content: JSON.stringify(input) }],
      },
      { signal },
    );
    opts.meter?.(usageOf(response.usage));
    if (response.stop_reason === 'refusal') throw new Error('refusal');
    if (!response.parsed_output) throw new Error('unparsed_output');
    return response.parsed_output;
  }
}
