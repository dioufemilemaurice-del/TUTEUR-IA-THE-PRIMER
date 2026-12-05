import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { z } from 'zod';

import { routeAccounts, type AccountStore } from './accounts';
import { handleVerifyPurchase, type PurchaseVerification } from './purchases';
import { TEACHER_PAGE, TEACHER_PAGE_CSP } from './teacher-page';
import { handleStory, type StoryWriter } from './story';
import { AudioCache, handleTts, type TtsProvider } from './tts';
import { handleAssess, MAX_AUDIO_BYTES, type PronunciationScorer } from './assess';
import { CostEngine, defaultCostConfig, fallbackResponse, hashKey, sameSecret, PROVIDERS, type CostGuard, type Meter, type ProviderId } from './costs';

import { buildExplanation, DEFAULT_STRATEGIES, resolveExplanation, type ExplanationId } from '../../src/core/agent/explanations';
import type { ExplainContext } from '../../src/core/agent/providers';
import { validateModelActions } from '../../src/core/canvas/actions';
import { graphemesFor } from '../../src/core/curriculum/content';
import type { Locale } from '../../src/core/types';
import { redactPersonalData, sanitizeLearnerUtterance, screenTeacherText } from '../../src/core/safety/content-filter';

/**
 * LEON gateway — connected mode.
 *
 * Security model (docs/SAFETY_AND_PRIVACY.md):
 * - Provider API keys live ONLY in this process's environment, never in the app.
 * - The model never writes canvas actions. It chooses ONE explanation strategy
 *   among those the app already implements and writes ONE short intro line.
 *   The actions are built by the same deterministic, tested code the app uses,
 *   then validated against the action contract.
 * - Model output is screened (child-safety filter, no answer reveal). Anything
 *   rejected returns an error so the app falls back to its deterministic
 *   engine and records that it did — a fallback is never labelled as AI.
 * - Request bodies are size-capped and schema-validated; per-client rate limit.
 * - Nothing is stored. Only sanitised, redacted context reaches the model:
 *   no name, no age beyond the band, no free text except a filtered utterance.
 */

export const ALLOWED_MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5'] as const;
export type AllowedModel = (typeof ALLOWED_MODELS)[number];

const Id = z.string().min(1).max(64).regex(/^[\w.:-]+$/);
const Grapheme = z.string().min(1).max(3);
const Locale = z.enum(['en-US', 'fr-FR', 'es-ES', 'pt-BR']);

const Target = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('letter'), grapheme: Grapheme, locale: Locale }),
  z.strictObject({ kind: z.literal('initial-sound'), grapheme: Grapheme, locale: Locale }),
  z.strictObject({ kind: z.literal('oral-blend'), graphemes: z.array(Grapheme).min(1).max(8), locale: Locale }),
  z.strictObject({ kind: z.literal('decode'), graphemes: z.array(Grapheme).min(1).max(8), locale: Locale }),
  z.strictObject({ kind: z.literal('add'), a: z.int().min(0).max(100), b: z.int().min(0).max(100) }),
  z.strictObject({ kind: z.literal('count'), n: z.int().min(0).max(100) }),
  z.strictObject({ kind: z.literal('sub'), a: z.int().min(0).max(100), b: z.int().min(0).max(100) }),
  z.strictObject({ kind: z.literal('number'), n: z.int().min(0).max(100) }),
  z.strictObject({ kind: z.literal('heart-word'), word: z.string().regex(/^\p{L}{1,12}$/u), locale: Locale }),
]);

export const ExplainRequest = z.strictObject({
  model: z.enum(ALLOWED_MODELS),
  context: z.strictObject({
    skillId: Id,
    target: Target,
    attempt: z.int().min(0).max(10),
    tried: z.array(Id).max(16),
    worked: z.array(Id).max(16),
    candidates: z.array(Id).max(16),
    ageBand: z.string().max(8),
    locale: Locale,
    utterance: z.string().max(200).optional(),
  }),
});
export type ExplainRequest = z.infer<typeof ExplainRequest>;

/** What the model is allowed to decide. */
export interface ModelChoice {
  explanationId: string;
  intro: string;
}

export interface ModelChooserInput {
  model: AllowedModel;
  locale: Locale;
  ageBand: string;
  skillId: string;
  attempt: number;
  /** Strategies the app can render for this target, with a one-line description each. */
  options: { id: ExplanationId; description: string; alreadyTriedThisSession: boolean; workedBefore: boolean }[];
  /** Filtered, redacted learner utterance, if any. */
  utterance?: string;
  /** Words/numbers the intro must not contain (the answer of the item in progress). */
  forbidden: string[];
}

export interface ModelChooser {
  readonly provider: string;
  /** Characters of the fixed system prompt (for the cost estimate); default 6000. */
  readonly systemChars?: number;
  /** max_tokens of the request (for the cost estimate); default 1024. */
  readonly maxTokens?: number;
  /** `meter` receives the provider's reported usage, before any output check. */
  choose(input: ModelChooserInput, signal: AbortSignal, meter?: Meter): Promise<ModelChoice>;
}

export const STRATEGY_DESCRIPTIONS: Record<ExplanationId, string> = {
  'keyword-picture': 'Show the letter next to a keyword picture that starts with its sound.',
  'stretch-the-sound': 'Say the sound slowly and stretched, with the mouth movement, then try again.',
  'sound-slide': 'Letter tiles with an arrow: slide from one sound into the next without stopping.',
  'build-the-word': 'Build the word tile by tile, saying each sound as it is added.',
  'objects-join': 'Show two groups of objects moving together into one group.',
  'number-line-hops': 'Start on the first number on a number line and hop forward.',
  'count-on': 'Keep the first number in your head and count on from it.',
  'touch-each-once': 'Touch each object exactly once while saying one number per object.',
  'take-away': 'Show all the objects, cover the ones taken away, count what is left.',
  'number-path': 'Show a short piece of the number line around the number and step along it.',
  'look-say-spell': 'Spell the sight word letter by letter so the child can find it.',
};

const NUMBER_WORDS: Record<string, string[]> = {
  'en-US': ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'],
  'fr-FR': ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt'],
  'es-ES': ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte'],
  'pt-BR': ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'catorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove', 'vinte'],
};

/** The answer of the item in progress, in every form an intro could leak it. */
export function forbiddenFor(target: ExplainContext['target'], locale: Locale): string[] {
  switch (target.kind) {
    case 'decode':
    case 'oral-blend':
      return [target.graphemes.join('')];
    case 'letter':
    case 'initial-sound': {
      const info = graphemesFor(locale)[target.grapheme.toLowerCase()];
      return info ? [info.keyword] : [];
    }
    case 'add':
      return [String(target.a + target.b), NUMBER_WORDS[locale]![target.a + target.b] ?? ''].filter(Boolean);
    case 'count':
    case 'number':
      return [String(target.n), NUMBER_WORDS[locale]![target.n] ?? ''].filter(Boolean);
    case 'sub':
      return [String(target.a - target.b), NUMBER_WORDS[locale]![target.a - target.b] ?? ''].filter(Boolean);
    case 'heart-word':
      return [target.word];
  }
}

function containsWord(text: string, word: string) {
  const esc = word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^\\p{L}\\p{N}])${esc}($|[^\\p{L}\\p{N}])`, 'u').test(text.toLowerCase());
}

export type GatewayResult = { status: number; body: Record<string, unknown> };

export async function handleExplain(raw: unknown, chooser: ModelChooser, opts: { timeoutMs?: number; guard?: CostGuard } = {}): Promise<GatewayResult> {
  const parsed = ExplainRequest.safeParse(raw);
  if (!parsed.success) return { status: 400, body: { error: 'invalid_request', issues: parsed.error.issues.slice(0, 5).map((i) => i.path.join('.')) } };
  const { model, context: ctx } = parsed.data;
  if ('locale' in ctx.target && ctx.target.locale !== ctx.locale) return { status: 400, body: { error: 'locale_mismatch' } };

  // Only strategies the app can actually render for this target.
  const seen = new Set<ExplanationId>();
  const options: ModelChooserInput['options'] = [];
  for (const id of [...ctx.worked, ...ctx.candidates, ...(DEFAULT_STRATEGIES[ctx.target.kind] ?? [])]) {
    const r = resolveExplanation(id);
    if (!r || seen.has(r) || !buildExplanation(r, ctx.target, ctx.locale)) continue;
    seen.add(r);
    options.push({ id: r, description: STRATEGY_DESCRIPTIONS[r], alreadyTriedThisSession: ctx.tried.some((t) => resolveExplanation(t) === r), workedBefore: ctx.worked.some((t) => resolveExplanation(t) === r) });
  }
  if (options.length === 0) return { status: 422, body: { error: 'no_renderable_strategy' } };

  let utterance: string | undefined;
  if (ctx.utterance) {
    const s = sanitizeLearnerUtterance(ctx.utterance);
    utterance = s.flagged ? undefined : redactPersonalData(s.text);
  }
  const forbidden = forbiddenFor(ctx.target, ctx.locale);

  // Cost control: route to the cheapest priced model of at least the requested tier.
  let usedModel: AllowedModel = model;
  if (opts.guard) {
    const routed = opts.guard.engine.pickModel('anthropic', model, ALLOWED_MODELS);
    if (!routed) return fallbackResponse('price_unknown');
    usedModel = routed as AllowedModel;
  }
  const input: ModelChooserInput = { model: usedModel, locale: ctx.locale, ageBand: ctx.ageBand, skillId: ctx.skillId, attempt: ctx.attempt, options, utterance, forbidden };

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), opts.timeoutMs ?? 7000);
  let choice: ModelChoice;
  try {
    if (opts.guard) {
      const user = JSON.stringify(input);
      const out = await opts.guard.engine.run(
        {
          provider: 'anthropic',
          model: usedModel,
          accountId: opts.guard.accountId,
          estimate: { promptChars: user.length + (chooser.systemChars ?? 6000), maxOutputTokens: chooser.maxTokens ?? 1024 },
          // Personal context (an utterance may be in it): dedupe within the same account only. Never cached.
          dedupeKey: `explain|${opts.guard.accountId}|${hashKey(user)}`,
          signal: ac.signal,
        },
        (meter, m) => chooser.choose({ ...input, model: m as AllowedModel }, ac.signal, meter),
      );
      if (!out.ok) {
        if (out.fallback !== 'provider') return fallbackResponse(out.fallback);
        throw out.error;
      }
      choice = out.value;
    } else {
      choice = await chooser.choose(input, ac.signal);
    }
  } catch (e) {
    return { status: 502, body: { error: 'model_unavailable', detail: ac.signal.aborted ? 'timeout' : (e as Error)?.name, fallback: 'provider' } };
  } finally {
    clearTimeout(timer);
  }

  const chosen = resolveExplanation(String(choice.explanationId));
  if (!chosen || !seen.has(chosen)) return { status: 502, body: { error: 'model_output_rejected', reason: 'strategy_not_offered' } };

  const intro = String(choice.intro ?? '').trim();
  const screen = screenTeacherText(intro);
  if (!screen.ok) return { status: 502, body: { error: 'model_output_rejected', reason: `intro: ${screen.reason}` } };
  if (intro.length > 160) return { status: 502, body: { error: 'model_output_rejected', reason: 'intro too long' } };
  if (forbidden.some((w) => containsWord(intro, w))) return { status: 502, body: { error: 'model_output_rejected', reason: 'intro reveals the answer' } };

  const actions = [{ type: 'say', text: intro, pose: 'think' }, ...buildExplanation(chosen, ctx.target, ctx.locale)!];
  const envelope = { v: '1', actions };
  const check = validateModelActions(envelope, { source: 'model' });
  if (check.rejected.length > 0) return { status: 502, body: { error: 'model_output_rejected', reason: 'action contract' } };

  return { status: 200, body: { explanationId: chosen, envelope, provider: chooser.provider, model: usedModel } };
}

/** Fixed-window limiter per client key. In-memory: one gateway instance. */
export class RateLimiter {
  private hits = new Map<string, { windowStart: number; count: number }>();
  constructor(
    private readonly max: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}
  allow(key: string): boolean {
    const t = this.now();
    const h = this.hits.get(key);
    if (!h || t - h.windowStart >= this.windowMs) {
      this.hits.set(key, { windowStart: t, count: 1 });
      if (this.hits.size > 10_000) this.hits.clear();
      return true;
    }
    h.count += 1;
    return h.count <= this.max;
  }
}

export interface GatewayOptions {
  chooser: ModelChooser;
  allowedOrigins: string[];
  limiter?: RateLimiter;
  maxBodyBytes?: number;
  timeoutMs?: number;
  /** Families, devices, encrypted sync and school classes (optional). */
  accounts?: AccountStore;
  /** Called after a request that may have changed accounts (persistence). */
  onAccountsChanged?: () => void;
  /** Decodable story drafts, checked by LEON's code before use (optional). */
  storyWriter?: StoryWriter;
  /** Natural voice for book text (ElevenLabs key held here, never in the app). */
  tts?: TtsProvider;
  /** Read-aloud scoring (Azure pronunciation assessment; key held here). */
  assess?: PronunciationScorer;
  /** Store receipt verification for LEON Plus (App Store / Play; credentials held here). */
  purchases?: PurchaseVerification;
  /**
   * Cost Control Engine (server/src/costs.ts). Every paid provider call goes
   * through it. Default: an engine with no budget, i.e. no paid call at all.
   */
  costs?: CostEngine;
  /** Called after cost counters or plans change (persistence). */
  onCostsChanged?: () => void;
  /** Bearer token for GET /v1/admin/costs. Unset → the admin routes answer 404. */
  adminToken?: string;
}

function readBody(req: IncomingMessage, max: number): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => {
      size += c.length;
      // Past the cap we keep draining (so the client gets a clean 413) but store nothing.
      if (size <= max) chunks.push(c);
    });
    req.on('end', () => (size > max ? reject(new Error('too_large')) : resolve(Buffer.concat(chunks).toString('utf8'))));
    req.on('error', reject);
  });
}

function readRaw(req: IncomingMessage, max: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size <= max) chunks.push(c);
    });
    req.on('end', () => (size > max ? reject(new Error('too_large')) : resolve(Buffer.concat(chunks))));
    req.on('error', reject);
  });
}

export function createGateway(opts: GatewayOptions): Server {
  const limiter = opts.limiter ?? new RateLimiter(30, 60_000);
  const maxBody = opts.maxBodyBytes ?? 16_384;
  const audioCache = new AudioCache();
  const costs = opts.costs ?? new CostEngine(defaultCostConfig());
  const costsChanged = () => opts.onCostsChanged?.();

  /** The budget owner: a signed-in family, else an anonymous client (free plan). IPs are only kept hashed. */
  const accountFor = (req: IncomingMessage): string => {
    const auth = req.headers.authorization;
    const bearer = typeof auth === 'string' && auth.startsWith('Bearer ') ? auth.slice(7) : undefined;
    const family = bearer && opts.accounts ? opts.accounts.familyIdForToken(bearer) : null;
    return family ? `family:${family}` : `anon:${hashKey(`ip|${req.socket.remoteAddress ?? 'unknown'}`).slice(0, 16)}`;
  };

  const send = (res: ServerResponse, status: number, body: unknown, origin?: string) => {
    const headers: Record<string, string> = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
    if (origin && opts.allowedOrigins.includes(origin)) {
      headers['access-control-allow-origin'] = origin;
      headers.vary = 'origin';
    }
    res.writeHead(status, headers);
    res.end(JSON.stringify(body));
  };

  return createServer(async (req, res) => {
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
    if (req.method === 'OPTIONS') {
      if (!origin || !opts.allowedOrigins.includes(origin)) return send(res, 403, { error: 'origin_not_allowed' });
      res.writeHead(204, { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'GET, POST, PUT, DELETE', 'access-control-allow-headers': 'content-type, authorization', 'access-control-max-age': '600', vary: 'origin' });
      return res.end();
    }
    // The teacher dashboard page (only when school accounts are on). Its own
    // same-origin requests are allowed below; other browser origins still need the allow-list.
    if (req.method === 'GET' && (req.url ?? '').split('?')[0] === '/teacher' && opts.accounts) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': TEACHER_PAGE_CSP, 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY' });
      return res.end(TEACHER_PAGE);
    }
    if (req.method === 'GET' && req.url === '/healthz') return send(res, 200, { ok: true, provider: opts.chooser.provider, models: ALLOWED_MODELS });
    const path = (req.url ?? '').split('?')[0]!;
    // Admin cost dashboard: hidden (404) unless ADMIN_TOKEN is set; token compared in constant time.
    if (path === '/v1/admin/costs' || path === '/v1/admin/costs/kill') {
      if (!opts.adminToken) return send(res, 404, { error: 'not_found' });
      if (!limiter.allow(`admin|${req.socket.remoteAddress ?? 'unknown'}`)) return send(res, 429, { error: 'rate_limited' });
      const auth = typeof req.headers.authorization === 'string' && req.headers.authorization.startsWith('Bearer ') ? req.headers.authorization.slice(7) : undefined;
      if (!sameSecret(auth, opts.adminToken)) return send(res, 401, { error: 'unauthorized' });
      if (req.method === 'GET' && path === '/v1/admin/costs') return send(res, 200, costs.dashboard());
      if (req.method === 'POST' && path === '/v1/admin/costs/kill') {
        let body: { target?: unknown; on?: unknown };
        try {
          body = JSON.parse(await readBody(req, 1024)) as typeof body;
        } catch {
          return send(res, 400, { error: 'bad_body' });
        }
        const target = body.target;
        if ((target !== 'all' && !PROVIDERS.includes(target as ProviderId)) || typeof body.on !== 'boolean') return send(res, 400, { error: 'bad_request' });
        costs.setKill(target as 'all' | ProviderId, body.on);
        costsChanged();
        return send(res, 200, { ok: true, killed: costs.dashboard().providers });
      }
      return send(res, 404, { error: 'not_found' });
    }
    const isExplain = req.method === 'POST' && path === '/v1/explain';
    const isStory = req.method === 'POST' && path === '/v1/story' && !!opts.storyWriter;
    const isAccount = !!opts.accounts && (path.startsWith('/v1/family') || path.startsWith('/v1/sync/') || path.startsWith('/v1/school/'));
    const isTts = req.method === 'GET' && path === '/v1/tts' && !!opts.tts;
    const isAssess = req.method === 'POST' && path === '/v1/assess' && !!opts.assess;
    const isPurchase = req.method === 'POST' && path === '/v1/purchases/verify' && !!opts.purchases;
    if (!isExplain && !isStory && !isAccount && !isTts && !isAssess && !isPurchase) return send(res, 404, { error: 'not_found' }, origin);
    // Browsers send Origin; native apps do not. A browser origin must be allow-listed,
    // except the gateway's own teacher page calling the school routes.
    const sameOrigin = !!origin && !!req.headers.host && (origin === `https://${req.headers.host}` || origin === `http://${req.headers.host}`);
    if (origin && !opts.allowedOrigins.includes(origin) && !(sameOrigin && path.startsWith('/v1/school/'))) return send(res, 403, { error: 'origin_not_allowed' });
    const key = req.socket.remoteAddress ?? 'unknown';
    if (!limiter.allow(key)) return send(res, 429, { error: 'rate_limited' }, origin);
    const guard: CostGuard = { engine: costs, accountId: accountFor(req) };
    if (isTts) {
      const out = await handleTts(req.url ?? '', opts.tts!, audioCache, { guard });
      costsChanged();
      if (!out.audio) return send(res, out.status, { error: out.error, ...(out.fallback ? { fallback: out.fallback } : {}) }, origin);
      const headers: Record<string, string> = { 'content-type': 'audio/mpeg', 'cache-control': 'public, max-age=604800', 'x-content-type-options': 'nosniff' };
      if (origin && opts.allowedOrigins.includes(origin)) headers['access-control-allow-origin'] = origin;
      res.writeHead(200, headers);
      return res.end(Buffer.from(out.audio));
    }
    if (isAssess) {
      if (!/^audio\//.test(String(req.headers['content-type'] ?? ''))) return send(res, 415, { error: 'audio_required' }, origin);
      if (Number(req.headers['content-length'] ?? 0) > MAX_AUDIO_BYTES) return send(res, 413, { error: 'bad_audio' }, origin);
      let audio: Buffer;
      try {
        audio = await readRaw(req, MAX_AUDIO_BYTES);
      } catch {
        return send(res, 413, { error: 'bad_audio' }, origin);
      }
      const out = await handleAssess(req.url ?? '', audio, opts.assess!, undefined, { guard });
      costsChanged();
      return send(res, out.status, out.body, origin);
    }
    const hasBody = req.method === 'POST' || req.method === 'PUT';
    if (hasBody && !String(req.headers['content-type'] ?? '').startsWith('application/json')) return send(res, 415, { error: 'json_required' }, origin);
    if (isAccount) {
      let body: unknown = null;
      if (hasBody) {
        try {
          body = JSON.parse(await readBody(req, 400_000));
        } catch {
          return send(res, 400, { error: 'bad_body' }, origin);
        }
      }
      const out = await routeAccounts(opts.accounts!, req.method ?? 'GET', path, req.headers.authorization, body);
      if (req.method !== 'GET' && out && out.status < 400) opts.onAccountsChanged?.();
      return out ? send(res, out.status, out.body, origin) : send(res, 404, { error: 'not_found' }, origin);
    }

    if (Number(req.headers['content-length'] ?? 0) > maxBody) {
      res.setHeader('connection', 'close');
      return send(res, 413, { error: 'bad_body' }, origin);
    }
    let raw: unknown;
    try {
      raw = JSON.parse(await readBody(req, maxBody));
    } catch (e) {
      return send(res, (e as Error).message === 'too_large' ? 413 : 400, { error: 'bad_body' }, origin);
    }
    if (isPurchase) {
      const out = await handleVerifyPurchase(raw, opts.purchases!);
      // A store-confirmed subscription gives ONE family its plan's AI allowance. A device that has no
      // family yet (no family sync) receives a device token for the family holding this subscription,
      // or for a new, empty family: only random ids, no personal data.
      let body = out.body;
      if (out.body.valid === true && out.subscription) {
        let account = guard.accountId;
        let issued: string | null = null;
        if (!account.startsWith('family:') && opts.accounts) {
          const owner = costs.subscriptionOwner(out.subscription);
          if (owner?.startsWith('family:')) {
            issued = opts.accounts.addDevice(owner.slice('family:'.length));
            if (issued) account = owner;
          } else {
            const f = opts.accounts.createFamily();
            issued = f.deviceToken;
            account = `family:${f.familyId}`;
          }
          if (issued) opts.onAccountsChanged?.();
        }
        if (account.startsWith('family:') && costs.claimSubscription(out.subscription, account, String(out.body.productId), String(out.body.expiresAt))) costsChanged();
        if (issued) body = { ...out.body, deviceToken: issued };
      }
      return send(res, out.status, body, origin);
    }
    const out = isStory ? await handleStory(raw, opts.storyWriter!, { guard }) : await handleExplain(raw, opts.chooser, { timeoutMs: opts.timeoutMs, guard });
    costsChanged();
    send(res, out.status, out.body, origin);
  });
}
