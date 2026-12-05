import { tr, type Locale } from '../types';
import { buildExplanation, DEFAULT_STRATEGIES, resolveExplanation } from './explanations';
import type { ExplainTarget } from './lesson-types';

/**
 * Provider abstraction. LEON's identity, curriculum, memory and assessment
 * live in the app; a reasoning provider only PROPOSES canvas actions, which
 * are validated before anything reaches the screen. Swapping providers never
 * touches the learner's memory.
 */
export interface ExplainContext {
  skillId: string;
  target: ExplainTarget;
  attempt: number;
  /** Explanations already tried in this session for this skill. */
  tried: string[];
  /** Explanations that previously led to independent success (from memory). */
  worked: string[];
  candidates: string[];
  ageBand: string;
  locale: Locale;
  /** Sanitised, redacted learner utterance if any. */
  utterance?: string;
}

export interface ReasoningProvider {
  readonly id: string;
  readonly label: string;
  /** True only for providers that really call an AI model. */
  readonly isAI: boolean;
  explain(ctx: ExplainContext, signal?: AbortSignal): Promise<{ explanationId: string; envelope: unknown }>;
}

/** Picks the next explanation strategy: what worked before, then untried ones. */
export function chooseExplanation(ctx: ExplainContext): string | null {
  const ordered = [...ctx.worked, ...ctx.candidates, ...(DEFAULT_STRATEGIES[ctx.target.kind] ?? [])];
  for (const id of ordered) {
    const resolved = resolveExplanation(id);
    if (resolved && !ctx.tried.includes(resolved) && buildExplanation(resolved, ctx.target, ctx.locale)) return resolved;
  }
  for (const id of ordered) {
    const resolved = resolveExplanation(id);
    if (resolved && buildExplanation(resolved, ctx.target, ctx.locale)) return resolved;
  }
  return null;
}

/** Deterministic provider used in demo mode and as the universal fallback. */
export class DeterministicProvider implements ReasoningProvider {
  readonly id = 'demo-deterministic';
  readonly label = 'LEON deterministic engine (demo, no AI)';
  readonly isAI = false;
  async explain(ctx: ExplainContext) {
    const explanationId = chooseExplanation(ctx);
    const actions = explanationId ? buildExplanation(explanationId as never, ctx.target, ctx.locale) : null;
    const again = tr(ctx.locale, { en: 'Let’s look again, slowly.', fr: 'Regardons encore, doucement.', es: 'Miremos otra vez, despacio.', pt: 'Vamos olhar de novo, devagar.' });
    return { explanationId: explanationId ?? 'none', envelope: { v: '1', actions: actions ?? [{ type: 'say', text: again }] } };
  }
}

/**
 * Connected provider: calls the LEON gateway (server/), which holds the API
 * keys and talks to Claude or GPT. Keys never live in the mobile app.
 */
export class RemoteProvider implements ReasoningProvider {
  readonly isAI = true;
  constructor(
    private readonly baseUrl: string,
    readonly model: string,
    private readonly fetchImpl: typeof fetch = fetch,
    /** The family's device token for the gateway's cost engine (D-071); never identifies the child. */
    private readonly token: () => string | undefined = () => undefined,
  ) {}
  get id() {
    return `remote:${this.model}`;
  }
  get label() {
    return `LEON gateway → ${this.model}`;
  }
  async explain(ctx: ExplainContext, signal?: AbortSignal) {
    const res = await this.fetchImpl(`${this.baseUrl.replace(/\/$/, '')}/v1/explain`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(this.token() ? { authorization: `Bearer ${this.token()}` } : {}) },
      body: JSON.stringify({ model: this.model, context: ctx }),
      signal,
    });
    if (!res.ok) throw new Error(`gateway ${res.status}`);
    const body = (await res.json()) as { explanationId?: string; envelope?: unknown };
    return { explanationId: String(body.explanationId ?? 'model'), envelope: body.envelope };
  }
}
