import { createHash, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';

import { PLANS, planByProduct, type PlanId } from '../../src/core/commerce/plans';

/**
 * Cost Control Engine (docs/COST_CONTROL.md, D-071).
 *
 * Every call the gateway makes to a paid provider (Anthropic messages,
 * ElevenLabs TTS, Azure pronunciation assessment) goes through `run()`:
 *
 *   rate limit → response cache → in-flight dedupe → kill switches → price
 *   known? → context cap → per-account concurrency → atomic budget
 *   reservation (account, plan, provider, global) → provider call (bounded
 *   retries) → commit the actual cost from the provider's usage, or release
 *   → reconciliation log → admin alerts at 50 / 80 / 100 % of the global cap.
 *
 * Fail closed: no global budget, no provider budget or no known price means
 * no paid request. The caller then does what LEON does offline (deterministic
 * engine, library story, phone voice, on-device recognition) and the HTTP
 * response names the reason (`fallback: 'budget'` …). Nothing here speaks to
 * the child, and no reason is ever phrased as a purchase prompt.
 *
 * Money is counted in integer micro-dollars (µUSD) so 50 concurrent
 * reservations cannot drift through floating-point rounding. Reservation and
 * the budget check happen in one synchronous block: Node runs it without
 * interleaving, which is what makes the reservation atomic on one instance.
 * A multi-instance deployment needs a shared counter (docs/COST_CONTROL.md).
 */

export type ProviderId = 'anthropic' | 'elevenlabs' | 'azure-speech';
export const PROVIDERS: ProviderId[] = ['anthropic', 'elevenlabs', 'azure-speech'];
/** 'free' plus the store plans of src/core/commerce/plans.ts. */
export type BudgetPlan = 'free' | PlanId;

export type Fallback = 'budget' | 'kill_switch' | 'price_unknown' | 'rate_limited' | 'concurrency' | 'context_too_large' | 'provider';

// ——— Prices ———

export interface ModelPrice {
  /** USD per million input tokens. */
  inputPerMTokUsd?: number;
  /** USD per million output tokens (thinking tokens are billed as output). */
  outputPerMTokUsd?: number;
  /** USD per character synthesised. */
  perCharUsd?: number;
  /** USD per second of audio processed. */
  perSecondUsd?: number;
  /** Capability tier for routing: higher is more capable. */
  tier: number;
}
export type PriceTable = Partial<Record<ProviderId, Record<string, ModelPrice>>>;

/**
 * Default prices. ALL ARE ESTIMATES, rounded UP from the public list prices on
 * the pages cited, so the engine over-counts rather than under-counts. The
 * operator should set real contracted prices with LEON_PRICES_JSON.
 */
export const DEFAULT_PRICES: PriceTable = {
  anthropic: {
    // Estimate. List price $4 / $20 per MTok (https://platform.claude.com/docs/en/about-claude/pricing,
    // https://www.anthropic.com/pricing#api); rounded up 25 % to $5 / $25.
    'claude-opus-5-5': { inputPerMTokUsd: 5, outputPerMTokUsd: 25, tier: 3 },
    // Estimate. List price $2 / $10 per MTok (same pages); rounded up 25 % to $2.50 / $12.50.
    'claude-sonnet-5-5': { inputPerMTokUsd: 2.5, outputPerMTokUsd: 12.5, tier: 2 },
  },
  elevenlabs: {
    // Estimate. ElevenLabs bills API speech per character; the per-1k-character
    // rate depends on the plan (https://elevenlabs.io/pricing/api,
    // https://elevenlabs.io/pricing). We assume $0.30 per 1 000 characters, above
    // the published pay-as-you-go rates we know of; replace with the contracted rate.
    eleven_multilingual_v2: { perCharUsd: 0.0003, tier: 1 },
  },
  'azure-speech': {
    // Estimate. Pronunciation assessment is billed as speech-to-text audio time
    // (https://azure.microsoft.com/en-us/pricing/details/cognitive-services/speech-services/).
    // We assume $1.80 per audio hour = $0.0005 per second, rounded up from the
    // standard real-time rate; replace with the region's actual rate.
    'pronunciation-assessment': { perSecondUsd: 0.0005, tier: 1 },
  },
};

const PriceSchema = z.strictObject({
  inputPerMTokUsd: z.number().finite().min(0).optional(),
  outputPerMTokUsd: z.number().finite().min(0).optional(),
  perCharUsd: z.number().finite().min(0).optional(),
  perSecondUsd: z.number().finite().min(0).optional(),
  tier: z.int().min(0).max(10),
});
const PriceOverrides = z.partialRecord(z.enum(PROVIDERS as [ProviderId, ...ProviderId[]]), z.record(z.string().min(1).max(80), PriceSchema.nullable()));

/** Defaults overlaid with an operator JSON; a model set to null is removed (its calls are then refused). */
export function mergePrices(base: PriceTable, overrides: unknown): PriceTable {
  const o = PriceOverrides.parse(overrides);
  const out: PriceTable = {};
  for (const p of PROVIDERS) out[p] = { ...(base[p] ?? {}) };
  for (const [p, models] of Object.entries(o) as [ProviderId, Record<string, ModelPrice | null>][]) {
    for (const [m, price] of Object.entries(models)) {
      if (price === null) delete out[p]![m];
      else out[p]![m] = price;
    }
  }
  return out;
}

// ——— Usage and estimates ———

export interface Usage {
  inputTokens?: number;
  outputTokens?: number;
  /** Prompt-cache writes (billed at 1.25× input) and reads (0.1× input). */
  cacheWriteTokens?: number;
  cacheReadTokens?: number;
  characters?: number;
  seconds?: number;
}
export type Meter = (u: Usage) => void;

/** What the caller knows before the call. */
export interface EstimateInput {
  /** Characters of everything sent to a token model (system prompt + user content). */
  promptChars?: number;
  /** max_tokens of the request: the most output (thinking included) the provider can bill. */
  maxOutputTokens?: number;
  characters?: number;
  seconds?: number;
}

/** Conservative: ~3 characters per token (fewer than typical English), plus a fixed request overhead. */
export const CHARS_PER_TOKEN = 3;
export const REQUEST_OVERHEAD_TOKENS = 400;

export const estimateInputTokens = (promptChars: number) => Math.ceil(promptChars / CHARS_PER_TOKEN) + REQUEST_OVERHEAD_TOKENS;

const toMicro = (usd: number) => Math.ceil(usd * 1e6 - 1e-9);
const toUsd = (micro: number) => Math.round(micro) / 1e6;

/** Cost in µUSD of a usage under a price; null when the price lacks a needed component. */
export function costMicro(price: ModelPrice, u: Usage): number | null {
  let usd = 0;
  const tokensIn = (u.inputTokens ?? 0) + (u.cacheWriteTokens ?? 0) * 1.25 + (u.cacheReadTokens ?? 0) * 0.1;
  if (tokensIn > 0) {
    if (price.inputPerMTokUsd === undefined) return null;
    usd += (tokensIn * price.inputPerMTokUsd) / 1e6;
  }
  if (u.outputTokens) {
    if (price.outputPerMTokUsd === undefined) return null;
    usd += (u.outputTokens * price.outputPerMTokUsd) / 1e6;
  }
  if (u.characters) {
    if (price.perCharUsd === undefined) return null;
    usd += u.characters * price.perCharUsd;
  }
  if (u.seconds) {
    if (price.perSecondUsd === undefined) return null;
    usd += u.seconds * price.perSecondUsd;
  }
  return toMicro(usd);
}

export function estimateUsage(e: EstimateInput): Usage {
  return {
    inputTokens: e.promptChars !== undefined ? estimateInputTokens(e.promptChars) : undefined,
    outputTokens: e.maxOutputTokens,
    characters: e.characters,
    seconds: e.seconds !== undefined ? Math.ceil(e.seconds) : undefined,
  };
}

// ——— Configuration ———

export interface CostConfig {
  prices: PriceTable;
  /** Monthly global cap (USD). Undefined → no paid request at all. */
  globalCapUsd?: number;
  /** Monthly cap per provider (USD). A provider without a cap gets no paid request. */
  providerCapsUsd: Partial<Record<ProviderId, number>>;
  /** Monthly allowance per subscription (USD), by plan. Unknown plan → 0. */
  planCapsUsd: Partial<Record<BudgetPlan, number>>;
  /** Optional monthly ceiling for every account (USD), on top of its plan allowance. */
  defaultAccountCapUsd?: number;
  /** Per-account monthly caps (USD), e.g. { "family:abc": 0 } to stop one family. */
  accountCapsUsd: Record<string, number>;
  concurrencyPerAccount: number;
  ratePerMinute: number;
  /** Transient-failure retries per paid call (each retry is reserved again). */
  maxRetries: number;
  /** Estimated input tokens + max_tokens above this are refused. */
  maxContextTokens: number;
  cacheEntries: number;
  cacheBytes: number;
  killAll: boolean;
  killProviders: ProviderId[];
  alertThresholds: number[];
}

export const DEFAULT_PLAN_CAPS_USD: Partial<Record<BudgetPlan, number>> = {
  // Free: paid AI is off. Every Plus plan: $1.50 per subscription per month.
  free: 0,
  ...Object.fromEntries(PLANS.map((p) => [p.id, 1.5])),
};

export function defaultCostConfig(): CostConfig {
  return {
    prices: DEFAULT_PRICES,
    globalCapUsd: undefined,
    providerCapsUsd: {},
    planCapsUsd: { ...DEFAULT_PLAN_CAPS_USD },
    defaultAccountCapUsd: undefined,
    accountCapsUsd: {},
    concurrencyPerAccount: 2,
    ratePerMinute: 20,
    maxRetries: 2,
    maxContextTokens: 8000,
    cacheEntries: 256,
    cacheBytes: 16 << 20,
    killAll: false,
    killProviders: [],
    alertThresholds: [50, 80, 100],
  };
}

const Usd = z.number().finite().min(0);
const num = (v: string | undefined, name: string, int = false): number | undefined => {
  if (v === undefined || v.trim() === '') return undefined;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || (int && !Number.isInteger(n))) throw new Error(`${name} must be a non-negative ${int ? 'integer' : 'number'}`);
  return n;
};
const json = <T>(v: string | undefined, name: string, schema: z.ZodType<T>): T | undefined => {
  if (!v || !v.trim()) return undefined;
  try {
    return schema.parse(JSON.parse(v));
  } catch (e) {
    throw new Error(`${name} is not valid: ${(e as Error).message.slice(0, 200)}`);
  }
};

/** Reads the configuration; invalid values stop the gateway at start (fail closed). */
export function costConfigFromEnv(env: Record<string, string | undefined>): CostConfig {
  const c = defaultCostConfig();
  if (env.LEON_PRICES_JSON) {
    try {
      c.prices = mergePrices(DEFAULT_PRICES, JSON.parse(env.LEON_PRICES_JSON));
    } catch (e) {
      throw new Error(`LEON_PRICES_JSON is not valid: ${(e as Error).message.slice(0, 200)}`);
    }
  }
  c.globalCapUsd = num(env.LEON_BUDGET_GLOBAL_USD, 'LEON_BUDGET_GLOBAL_USD');
  c.providerCapsUsd = json(env.LEON_BUDGET_PROVIDERS_JSON, 'LEON_BUDGET_PROVIDERS_JSON', z.partialRecord(z.enum(PROVIDERS as [ProviderId, ...ProviderId[]]), Usd)) ?? {};
  const plans = json(env.LEON_BUDGET_PLANS_JSON, 'LEON_BUDGET_PLANS_JSON', z.partialRecord(z.enum(['free', ...PLANS.map((p) => p.id)] as [BudgetPlan, ...BudgetPlan[]]), Usd));
  if (plans) c.planCapsUsd = { ...c.planCapsUsd, ...plans };
  c.defaultAccountCapUsd = num(env.LEON_BUDGET_ACCOUNT_USD, 'LEON_BUDGET_ACCOUNT_USD');
  c.accountCapsUsd = json(env.LEON_BUDGET_ACCOUNTS_JSON, 'LEON_BUDGET_ACCOUNTS_JSON', z.record(z.string().max(80), Usd)) ?? {};
  c.concurrencyPerAccount = num(env.LEON_COST_CONCURRENCY, 'LEON_COST_CONCURRENCY', true) ?? c.concurrencyPerAccount;
  c.ratePerMinute = num(env.LEON_COST_RATE_PER_MIN, 'LEON_COST_RATE_PER_MIN', true) ?? c.ratePerMinute;
  c.maxRetries = num(env.LEON_COST_MAX_RETRIES, 'LEON_COST_MAX_RETRIES', true) ?? c.maxRetries;
  c.maxContextTokens = num(env.LEON_COST_MAX_CONTEXT_TOKENS, 'LEON_COST_MAX_CONTEXT_TOKENS', true) ?? c.maxContextTokens;
  c.cacheEntries = num(env.LEON_COST_CACHE_ENTRIES, 'LEON_COST_CACHE_ENTRIES', true) ?? c.cacheEntries;
  c.killAll = env.LEON_KILL_ALL === '1';
  const instances = num(env.LEON_COST_INSTANCES, 'LEON_COST_INSTANCES', true);
  if (instances !== undefined && instances < 1) throw new Error('LEON_COST_INSTANCES must be at least 1');
  c.killProviders = (env.LEON_KILL_PROVIDERS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s): s is ProviderId => (PROVIDERS as string[]).includes(s));
  return shareAcrossInstances(c, instances ?? 1);
}

/**
 * Several gateway instances, no shared counter (D-079): each instance gets
 * 1/N of every money cap (global, provider, plan, account). Whatever way
 * requests are spread, the sum spent across instances cannot pass a cap.
 * The price is stranded budget when traffic is uneven, so route each family
 * to one instance (sticky on the Authorization header) and keep N small; a
 * database-backed counter is the next step past a handful of instances.
 */
export function shareAcrossInstances(c: CostConfig, n: number): CostConfig {
  if (n <= 1) return c;
  const d = (v: number) => v / n;
  const each = <K extends string>(r: Partial<Record<K, number>>) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, d(v as number)])) as Partial<Record<K, number>>;
  return {
    ...c,
    globalCapUsd: c.globalCapUsd === undefined ? undefined : d(c.globalCapUsd),
    providerCapsUsd: each(c.providerCapsUsd),
    planCapsUsd: each(c.planCapsUsd),
    defaultAccountCapUsd: c.defaultAccountCapUsd === undefined ? undefined : d(c.defaultAccountCapUsd),
    accountCapsUsd: each(c.accountCapsUsd) as Record<string, number>,
  };
}

// ——— Small pieces ———

export const hashKey = (s: string) => createHash('sha256').update(s).digest('hex');
/** Accounts appear in logs and on the dashboard only as a short hash. */
export const accountTag = (accountId: string) => hashKey(`acct|${accountId}`).slice(0, 12);

/** Constant-time comparison of a presented bearer token with the configured one. */
export function sameSecret(presented: string | undefined, expected: string): boolean {
  if (!presented || !expected) return false;
  return timingSafeEqual(createHash('sha256').update(presented).digest(), createHash('sha256').update(expected).digest());
}

/**
 * Small LRU keyed by a SHA-256 of the request. ONLY for non-personal content
 * (TTS of screened book text). Never put anything derived from child data here.
 */
export class ResponseCache {
  private map = new Map<string, { value: unknown; bytes: number }>();
  private bytes = 0;
  hits = 0;
  constructor(
    private readonly maxEntries: number,
    private readonly maxBytes: number,
  ) {}
  get(key: string): unknown {
    const k = hashKey(key);
    const v = this.map.get(k);
    if (!v) return undefined;
    this.map.delete(k);
    this.map.set(k, v);
    this.hits++;
    return v.value;
  }
  set(key: string, value: unknown) {
    if (this.maxEntries <= 0) return;
    const k = hashKey(key);
    if (this.map.has(k)) return;
    const bytes = value instanceof Uint8Array ? value.byteLength : JSON.stringify(value ?? null).length;
    if (bytes > this.maxBytes) return;
    this.map.set(k, { value, bytes });
    this.bytes += bytes;
    while (this.map.size > this.maxEntries || this.bytes > this.maxBytes) {
      const [old, v] = this.map.entries().next().value!;
      this.map.delete(old);
      this.bytes -= v.bytes;
    }
  }
  get size() {
    return this.map.size;
  }
}

// ——— Engine ———

export interface PaidRequest {
  provider: ProviderId;
  model: string;
  /** `family:<id>` for a signed-in family, `anon:<hash>` otherwise. */
  accountId: string;
  estimate: EstimateInput;
  /** Identical in-flight requests share one provider call. Include the account when the request is personal. */
  dedupeKey?: string;
  /** Non-personal content only (e.g. TTS of book text). */
  cacheKey?: string;
  /** Lower the retry cap for this call (never above the configured one). */
  retries?: number;
  /** The caller's deadline: an aborted call is committed at its estimate (the provider may have billed). */
  signal?: AbortSignal;
}

export type Outcome<T> = { ok: true; value: T; source: 'provider' | 'cache' | 'dedupe'; model: string } | { ok: false; fallback: Fallback; layer?: string; error?: unknown };

interface Ledger {
  month: string;
  global: number;
  providers: Partial<Record<ProviderId, number>>;
  accounts: Record<string, number>;
  plans: Partial<Record<BudgetPlan, number>>;
  requests: number;
  blocked: Partial<Record<Fallback, number>>;
  alerts: number[];
  estimated: number;
  actual: number;
}

export interface Alert {
  at: string;
  month: string;
  threshold: number;
  spentUsd: number;
  capUsd: number;
}
export interface Reconciliation {
  at: string;
  provider: ProviderId;
  model: string;
  account: string;
  estimateUsd: number;
  actualUsd: number;
  result: 'committed' | 'committed_estimate' | 'released';
}

interface Reservation {
  provider: ProviderId;
  model: string;
  accountId: string;
  plan: BudgetPlan;
  micro: number;
  settled: boolean;
}

const RECON_KEEP = 200;
const ALERTS_KEEP = 50;

export interface CostEngineOptions {
  now?: () => number;
  log?: (line: string) => void;
  /** Called after counters change (persistence). */
  onChange?: () => void;
}

export class CostEngine {
  private cfg: CostConfig;
  private readonly now: () => number;
  private readonly log: (line: string) => void;
  onChange?: () => void;
  private ledgers = new Map<string, Ledger>();
  private reserved = { global: 0, providers: {} as Partial<Record<ProviderId, number>>, accounts: {} as Record<string, number> };
  private inflight = new Map<string, Promise<Outcome<unknown>>>();
  private active = new Map<string, number>();
  private rate = new Map<string, { start: number; count: number }>();
  private entitlements = new Map<string, { plan: PlanId; expiresAt: string }>();
  /** Store subscription (hashed) → the one account that holds its allowance. */
  private owners = new Map<string, string>();
  private runtimeKill = { all: false, providers: new Set<ProviderId>() };
  private alerts: Alert[] = [];
  private recon: Reconciliation[] = [];
  readonly cache: ResponseCache;

  constructor(cfg: CostConfig = defaultCostConfig(), opts: CostEngineOptions = {}) {
    this.cfg = cfg;
    this.now = opts.now ?? Date.now;
    this.log = opts.log ?? ((l) => console.warn(l));
    this.onChange = opts.onChange;
    this.cache = new ResponseCache(cfg.cacheEntries, cfg.cacheBytes);
  }

  get config(): Readonly<CostConfig> {
    return this.cfg;
  }

  /** Replace the price table (e.g. a provider changed its prices). Applies to the next estimate. */
  setPrices(prices: PriceTable) {
    this.cfg = { ...this.cfg, prices };
  }

  setBudgets(b: Partial<Pick<CostConfig, 'globalCapUsd' | 'providerCapsUsd' | 'planCapsUsd' | 'defaultAccountCapUsd' | 'accountCapsUsd'>>) {
    this.cfg = { ...this.cfg, ...b };
  }

  /** Runtime kill switch: 'all' or one provider. Kept in the snapshot. */
  setKill(target: 'all' | ProviderId, on: boolean) {
    if (target === 'all') this.runtimeKill.all = on;
    else if (on) this.runtimeKill.providers.add(target);
    else this.runtimeKill.providers.delete(target);
    this.log(`[costs] kill switch ${target} ${on ? 'ON' : 'off'}`);
    this.onChange?.();
  }

  isKilled(provider: ProviderId): boolean {
    return this.cfg.killAll || this.runtimeKill.all || this.cfg.killProviders.includes(provider) || this.runtimeKill.providers.has(provider);
  }

  /** Records a store-verified subscription for an account (from POST /v1/purchases/verify). */
  setPlanFromProduct(accountId: string, productId: string, expiresAt: string): boolean {
    const plan = planByProduct(productId);
    if (!plan) return false;
    this.entitlements.set(accountId, { plan: plan.id, expiresAt });
    this.onChange?.();
    return true;
  }

  /** The account holding a store subscription's allowance, if any. */
  subscriptionOwner(subscription: string): string | undefined {
    return this.owners.get(hashKey(`sub|${subscription}`));
  }

  /**
   * Gives a store subscription's allowance to `accountId`. A subscription is
   * held by one account at a time: a proof replayed by another family moves the
   * allowance (and removes it from the previous holder), it never doubles it.
   */
  claimSubscription(subscription: string, accountId: string, productId: string, expiresAt: string): boolean {
    const k = hashKey(`sub|${subscription}`);
    const prev = this.owners.get(k);
    if (prev && prev !== accountId) this.entitlements.delete(prev);
    this.owners.set(k, accountId);
    return this.setPlanFromProduct(accountId, productId, expiresAt);
  }

  planFor(accountId: string): BudgetPlan {
    const e = this.entitlements.get(accountId);
    if (!e || !(Date.parse(e.expiresAt) > this.now())) return 'free';
    return e.plan;
  }

  priceOf(provider: ProviderId, model: string): ModelPrice | undefined {
    return this.cfg.prices[provider]?.[model];
  }

  /**
   * Model routing: the cheapest priced model among `candidates` whose tier is at
   * least the tier of `requested`. Null when the requested model has no price.
   */
  pickModel(provider: ProviderId, requested: string, candidates: readonly string[]): string | null {
    const want = this.priceOf(provider, requested);
    if (!want) return null;
    const unitCost = (p: ModelPrice) => (p.inputPerMTokUsd ?? 0) + (p.outputPerMTokUsd ?? 0) * 4 + (p.perCharUsd ?? 0) * 1e6 + (p.perSecondUsd ?? 0) * 1e6;
    let best = requested;
    for (const m of candidates) {
      const p = this.priceOf(provider, m);
      if (!p || p.tier < want.tier) continue;
      if (unitCost(p) < unitCost(this.priceOf(provider, best)!)) best = m;
    }
    return best;
  }

  /** Estimated cost in µUSD, or null when the price is unknown or incomplete. */
  estimateMicro(provider: ProviderId, model: string, e: EstimateInput): number | null {
    const price = this.priceOf(provider, model);
    if (!price) return null;
    return costMicro(price, estimateUsage(e));
  }

  private month(): string {
    return new Date(this.now()).toISOString().slice(0, 7);
  }

  private ledger(month = this.month()): Ledger {
    let l = this.ledgers.get(month);
    if (!l) {
      l = { month, global: 0, providers: {}, accounts: {}, plans: {}, requests: 0, blocked: {}, alerts: [], estimated: 0, actual: 0 };
      this.ledgers.set(month, l);
      // Keep the current and the previous month only.
      const keys = [...this.ledgers.keys()].sort();
      while (keys.length > 2) this.ledgers.delete(keys.shift()!);
    }
    return l;
  }

  private block<T>(fallback: Fallback, layer?: string): Outcome<T> {
    const l = this.ledger();
    l.blocked[fallback] = (l.blocked[fallback] ?? 0) + 1;
    return { ok: false, fallback, layer };
  }

  private rateAllow(accountId: string): boolean {
    const t = this.now();
    const r = this.rate.get(accountId);
    if (!r || t - r.start >= 60_000) {
      if (this.rate.size > 50_000) this.rate.clear();
      this.rate.set(accountId, { start: t, count: 1 });
      return this.cfg.ratePerMinute > 0;
    }
    r.count += 1;
    return r.count <= this.cfg.ratePerMinute;
  }

  /** Effective monthly cap of an account: its plan allowance, lowered by any account cap. */
  accountCapMicro(accountId: string): number {
    const plan = this.planFor(accountId);
    const caps = [this.cfg.planCapsUsd[plan] ?? 0];
    const own = this.cfg.accountCapsUsd[accountId] ?? this.cfg.defaultAccountCapUsd;
    if (own !== undefined) caps.push(own);
    return toMicro(Math.min(...caps));
  }

  /** The atomic step: check every layer and reserve, with no await in between. */
  private reserve(req: PaidRequest, micro: number): Reservation | { fallback: Fallback; layer: string } {
    const l = this.ledger();
    const R = this.reserved;
    if (this.cfg.globalCapUsd === undefined) return { fallback: 'budget', layer: 'global_unset' };
    const globalCap = toMicro(this.cfg.globalCapUsd);
    if (l.global + R.global + micro > globalCap) {
      this.alert(100, l, true);
      return { fallback: 'budget', layer: 'global' };
    }
    const pCapUsd = this.cfg.providerCapsUsd[req.provider];
    if (pCapUsd === undefined) return { fallback: 'budget', layer: 'provider_unset' };
    if ((l.providers[req.provider] ?? 0) + (R.providers[req.provider] ?? 0) + micro > toMicro(pCapUsd)) return { fallback: 'budget', layer: 'provider' };
    const plan = this.planFor(req.accountId);
    if ((l.accounts[req.accountId] ?? 0) + (R.accounts[req.accountId] ?? 0) + micro > this.accountCapMicro(req.accountId)) {
      const own = this.cfg.accountCapsUsd[req.accountId] ?? this.cfg.defaultAccountCapUsd;
      const byAccount = own !== undefined && own < (this.cfg.planCapsUsd[plan] ?? 0);
      return { fallback: 'budget', layer: byAccount ? 'account' : plan === 'free' ? 'plan_free' : 'plan' };
    }
    R.global += micro;
    R.providers[req.provider] = (R.providers[req.provider] ?? 0) + micro;
    R.accounts[req.accountId] = (R.accounts[req.accountId] ?? 0) + micro;
    return { provider: req.provider, model: req.model, accountId: req.accountId, plan, micro, settled: false };
  }

  private unreserve(r: Reservation) {
    const R = this.reserved;
    R.global -= r.micro;
    R.providers[r.provider] = (R.providers[r.provider] ?? 0) - r.micro;
    R.accounts[r.accountId] = (R.accounts[r.accountId] ?? 0) - r.micro;
    if (R.accounts[r.accountId]! <= 0) delete R.accounts[r.accountId];
  }

  /** Commit (actual cost from usage, or the estimate when the provider reported none) or release. */
  private settle(r: Reservation, how: 'usage' | 'estimate' | 'release', usage?: Usage) {
    if (r.settled) return;
    r.settled = true;
    this.unreserve(r);
    const price = this.priceOf(r.provider, r.model);
    let actual = 0;
    if (how === 'usage') actual = (price && usage ? costMicro(price, usage) : null) ?? r.micro;
    else if (how === 'estimate') actual = r.micro;
    const l = this.ledger();
    if (how !== 'release') {
      l.global += actual;
      l.providers[r.provider] = (l.providers[r.provider] ?? 0) + actual;
      l.accounts[r.accountId] = (l.accounts[r.accountId] ?? 0) + actual;
      l.plans[r.plan] = (l.plans[r.plan] ?? 0) + actual;
      l.requests += 1;
      l.estimated += r.micro;
      l.actual += actual;
    }
    const entry: Reconciliation = {
      at: new Date(this.now()).toISOString(),
      provider: r.provider,
      model: r.model,
      account: accountTag(r.accountId),
      estimateUsd: toUsd(r.micro),
      actualUsd: toUsd(actual),
      result: how === 'usage' ? 'committed' : how === 'estimate' ? 'committed_estimate' : 'released',
    };
    this.recon.push(entry);
    if (this.recon.length > RECON_KEEP) this.recon.splice(0, this.recon.length - RECON_KEEP);
    if (actual > r.micro) this.log(`[costs] actual above estimate: ${r.provider}/${r.model} est $${entry.estimateUsd} actual $${entry.actualUsd}`);
    if (how !== 'release') this.checkAlerts(l);
    this.onChange?.();
  }

  private checkAlerts(l: Ledger) {
    if (this.cfg.globalCapUsd === undefined || this.cfg.globalCapUsd <= 0) return;
    const pct = (l.global / toMicro(this.cfg.globalCapUsd)) * 100;
    for (const t of this.cfg.alertThresholds) if (pct >= t) this.alert(t, l, false);
  }

  private alert(threshold: number, l: Ledger, refused: boolean) {
    if (l.alerts.includes(threshold) || !this.cfg.alertThresholds.includes(threshold)) return;
    l.alerts.push(threshold);
    const a: Alert = { at: new Date(this.now()).toISOString(), month: l.month, threshold, spentUsd: toUsd(l.global), capUsd: this.cfg.globalCapUsd ?? 0 };
    this.alerts.push(a);
    if (this.alerts.length > ALERTS_KEEP) this.alerts.shift();
    this.log(`[costs] ALERT global spend ${threshold}% of cap${refused ? ' (a request was refused)' : ''}: $${a.spentUsd} of $${a.capUsd} in ${l.month}`);
    this.onChange?.();
  }

  /**
   * Runs one paid call under every limit. `call` receives a meter for the
   * provider's reported usage and the model to use. Never throws.
   */
  async run<T>(req: PaidRequest, call: (meter: Meter, model: string) => Promise<T>): Promise<Outcome<T>> {
    if (!this.rateAllow(req.accountId)) return this.block('rate_limited');
    if (req.cacheKey) {
      const hit = this.cache.get(`${req.provider}|${req.model}|${req.cacheKey}`);
      if (hit !== undefined) return { ok: true, value: hit as T, source: 'cache', model: req.model };
    }
    const dk = req.dedupeKey ? hashKey(`${req.provider}|${req.model}|${req.dedupeKey}`) : undefined;
    if (dk) {
      const p = this.inflight.get(dk) as Promise<Outcome<T>> | undefined;
      if (p) {
        const o = await p;
        return o.ok ? { ...o, source: 'dedupe' } : o;
      }
    }
    const p = this.execute(req, call);
    if (dk) {
      this.inflight.set(dk, p as Promise<Outcome<unknown>>);
      void p.then(() => this.inflight.delete(dk));
    }
    return p;
  }

  private async execute<T>(req: PaidRequest, call: (meter: Meter, model: string) => Promise<T>): Promise<Outcome<T>> {
    if (this.isKilled(req.provider)) return this.block('kill_switch');
    const price = this.priceOf(req.provider, req.model);
    const micro = this.estimateMicro(req.provider, req.model, req.estimate);
    if (!price || micro === null) return this.block('price_unknown');
    if (req.estimate.promptChars !== undefined || req.estimate.maxOutputTokens !== undefined) {
      const ctx = (req.estimate.promptChars !== undefined ? estimateInputTokens(req.estimate.promptChars) : 0) + (req.estimate.maxOutputTokens ?? 0);
      if (ctx > this.cfg.maxContextTokens) return this.block('context_too_large');
    }
    const active = this.active.get(req.accountId) ?? 0;
    if (active >= this.cfg.concurrencyPerAccount) return this.block('concurrency');
    let r = this.reserve(req, micro);
    if ('fallback' in r) return this.block(r.fallback, r.layer);
    this.active.set(req.accountId, active + 1);
    const attempts = 1 + Math.max(0, Math.min(req.retries ?? this.cfg.maxRetries, this.cfg.maxRetries));
    try {
      for (let i = 0; ; i++) {
        let usage: Usage | undefined;
        const meter: Meter = (u) => {
          usage = { ...(usage ?? {}), ...u };
        };
        try {
          const value = await call(meter, req.model);
          this.settle(r, 'usage', usage);
          if (req.cacheKey) this.cache.set(`${req.provider}|${req.model}|${req.cacheKey}`, value);
          return { ok: true, value, source: 'provider', model: req.model };
        } catch (e) {
          // Billed if the provider reported usage; an aborted call may have been billed too.
          if (usage) this.settle(r, 'usage', usage);
          else if (req.signal?.aborted) this.settle(r, 'estimate');
          else this.settle(r, 'release');
          if (i + 1 >= attempts || req.signal?.aborted || !retryable(e) || this.isKilled(req.provider)) return { ok: false, fallback: 'provider', error: e };
          const again = this.reserve(req, micro);
          if ('fallback' in again) return this.block(again.fallback, again.layer);
          r = again;
        }
      }
    } finally {
      const n = (this.active.get(req.accountId) ?? 1) - 1;
      if (n <= 0) this.active.delete(req.accountId);
      else this.active.set(req.accountId, n);
    }
  }

  /** Spent this month by an account, in USD. */
  spentUsd(accountId?: string): number {
    const l = this.ledger();
    return toUsd(accountId ? (l.accounts[accountId] ?? 0) : l.global);
  }
  reservedUsd(): number {
    return toUsd(this.reserved.global);
  }
  get alertLog(): readonly Alert[] {
    return this.alerts;
  }
  get reconciliation(): readonly Reconciliation[] {
    return this.recon;
  }

  /** Admin view: counters, caps, kill switches, alerts, reconciliation. Accounts appear only as hashes. */
  dashboard() {
    const l = this.ledger();
    const cap = this.cfg.globalCapUsd;
    return {
      month: l.month,
      global: { spentUsd: toUsd(l.global), reservedUsd: toUsd(this.reserved.global), capUsd: cap ?? null, percent: cap ? Math.round((l.global / toMicro(cap)) * 1000) / 10 : null, killed: this.cfg.killAll || this.runtimeKill.all },
      providers: Object.fromEntries(
        PROVIDERS.map((p) => [p, { spentUsd: toUsd(l.providers[p] ?? 0), reservedUsd: toUsd(this.reserved.providers[p] ?? 0), capUsd: this.cfg.providerCapsUsd[p] ?? null, killed: this.isKilled(p) }]),
      ),
      plans: { capsUsd: this.cfg.planCapsUsd, spentUsd: Object.fromEntries(Object.entries(l.plans).map(([k, v]) => [k, toUsd(v ?? 0)])) },
      topAccounts: Object.entries(l.accounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .map(([a, v]) => ({ account: accountTag(a), spentUsd: toUsd(v) })),
      paidRequests: l.requests,
      blocked: l.blocked,
      limits: { concurrencyPerAccount: this.cfg.concurrencyPerAccount, ratePerMinute: this.cfg.ratePerMinute, maxRetries: this.cfg.maxRetries, maxContextTokens: this.cfg.maxContextTokens },
      cache: { entries: this.cache.size, hits: this.cache.hits },
      alerts: this.alerts,
      reconciliation: { estimatedUsd: toUsd(l.estimated), actualUsd: toUsd(l.actual), recent: this.recon.slice(-20) },
      prices: this.cfg.prices,
    };
  }

  // ——— Persistence (same mechanism as AccountStore: snapshot string, atomic file write in main.ts) ———

  snapshot(): string {
    return JSON.stringify({
      v: 1,
      ledgers: [...this.ledgers.values()],
      entitlements: [...this.entitlements.entries()],
      owners: [...this.owners.entries()],
      kill: { all: this.runtimeKill.all, providers: [...this.runtimeKill.providers] },
      alerts: this.alerts,
      recon: this.recon,
    });
  }

  static restore(json: string, cfg: CostConfig, opts: CostEngineOptions = {}): CostEngine {
    const d = JSON.parse(json) as { v: number; ledgers: Ledger[]; entitlements: [string, { plan: PlanId; expiresAt: string }][]; owners?: [string, string][]; kill?: { all: boolean; providers: ProviderId[] }; alerts?: Alert[]; recon?: Reconciliation[] };
    if (d.v !== 1) throw new Error('unknown costs snapshot version');
    const e = new CostEngine(cfg, opts);
    for (const l of d.ledgers) e.ledgers.set(l.month, { ...l, blocked: l.blocked ?? {}, alerts: l.alerts ?? [] });
    for (const [k, v] of d.entitlements) e.entitlements.set(k, v);
    for (const [k, v] of d.owners ?? []) e.owners.set(k, v);
    e.runtimeKill.all = !!d.kill?.all;
    e.runtimeKill.providers = new Set(d.kill?.providers ?? []);
    e.alerts = d.alerts ?? [];
    e.recon = d.recon ?? [];
    return e;
  }
}

/** Transient provider failures worth one more try: 429 and 5xx. Rejections and timeouts are not retried. */
export function retryable(e: unknown): boolean {
  const status = (e as { status?: unknown })?.status;
  if (typeof status === 'number') return status === 429 || status >= 500;
  return /_(429|5\d\d)$/.test(String((e as Error)?.message ?? ''));
}

// ——— HTTP helpers for the gateway handlers ———

export interface CostGuard {
  engine: CostEngine;
  accountId: string;
}

/** The body a blocked paid route returns. Machine codes only: no wording for the child, no purchase prompt. */
export function fallbackResponse(f: Fallback): { status: number; body: Record<string, unknown> } {
  const status = f === 'rate_limited' || f === 'concurrency' ? 429 : f === 'context_too_large' ? 413 : f === 'provider' ? 502 : 503;
  return { status, body: { error: 'connected_feature_unavailable', fallback: f } };
}

/** Anthropic Messages `usage` → engine usage. */
export function usageOf(u: { input_tokens?: number | null; output_tokens?: number | null; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null } | undefined): Usage {
  return { inputTokens: u?.input_tokens ?? 0, outputTokens: u?.output_tokens ?? 0, cacheWriteTokens: u?.cache_creation_input_tokens ?? 0, cacheReadTokens: u?.cache_read_input_tokens ?? 0 };
}
