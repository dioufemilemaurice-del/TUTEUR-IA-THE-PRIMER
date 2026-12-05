import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';

import { DeterministicProvider, RemoteProvider } from '../src/core/agent/providers';
import { AccountStore } from './src/accounts';
import { handleAssess } from './src/assess';
import {
  costConfigFromEnv,
  CostEngine,
  costMicro,
  DEFAULT_PRICES,
  defaultCostConfig,
  fallbackResponse,
  mergePrices,
  retryable,
  sameSecret,
  type CostConfig,
  type Fallback,
  type PaidRequest,
} from './src/costs';
import { createGateway, handleExplain, type ModelChooser } from './src/gateway';
import { handleStory, type StoryWriter } from './src/story';
import { AudioCache, handleTts, type TtsProvider } from './src/tts';

/**
 * Cost Control Engine tests. Providers are fakes: these prove the limits,
 * reservations and fallbacks, not any provider's real prices.
 */

const funded = (over: Partial<CostConfig> = {}): CostConfig => ({
  ...defaultCostConfig(),
  globalCapUsd: 100,
  providerCapsUsd: { anthropic: 100, elevenlabs: 100, 'azure-speech': 100 },
  planCapsUsd: { free: 10, 'plus-monthly': 1.5, 'plus-annual': 1.5, 'plus-family': 1.5 },
  ...over,
});

/** A TTS request of 1 000 characters: $0.30 at the default ElevenLabs estimate. */
const ttsReq = (accountId: string, over: Partial<PaidRequest> = {}): PaidRequest => ({ provider: 'elevenlabs', model: 'eleven_multilingual_v2', accountId, estimate: { characters: 1000 }, ...over });

const quiet = { log: () => {} };
const later = <T>(v: T, ms = 5) => new Promise<T>((r) => setTimeout(() => r(v), ms));

const ctx = {
  skillId: 'en.dec.blend-mast',
  target: { kind: 'decode', graphemes: ['m', 'a', 't'], locale: 'en-US' },
  attempt: 1,
  tried: [],
  worked: [],
  candidates: ['sound-slide'],
  ageBand: '4-5',
  locale: 'en-US',
} as const;

const chooser = (fn: () => unknown = () => ({ explanationId: 'sound-slide', intro: 'Slide with me.' })): ModelChooser & { calls: number; models: string[] } => {
  const c = {
    provider: 'fake',
    calls: 0,
    models: [] as string[],
    async choose(input: { model: string }, _s: AbortSignal, meter?: (u: object) => void) {
      c.calls++;
      c.models.push(input.model);
      const v = fn();
      meter?.({ inputTokens: 900, outputTokens: 120 });
      return v as never;
    },
  };
  return c as never;
};

describe('prices and estimates', () => {
  it('computes costs in micro-dollars from usage, and refuses unknown components', () => {
    const opus = DEFAULT_PRICES.anthropic!['claude-opus-5-5']!;
    // 1M input at $5 + 1M output at $25 = $30.
    expect(costMicro(opus, { inputTokens: 1_000_000, outputTokens: 1_000_000 })).toBe(30_000_000);
    expect(costMicro(opus, { characters: 10 })).toBeNull();
    expect(costMicro(DEFAULT_PRICES.elevenlabs!.eleven_multilingual_v2!, { characters: 1000 })).toBe(300_000);
  });

  it('a price change applies to the next estimate; an unknown price refuses the call', async () => {
    const e = new CostEngine(funded(), quiet);
    const before = e.estimateMicro('elevenlabs', 'eleven_multilingual_v2', { characters: 1000 })!;
    e.setPrices(mergePrices(DEFAULT_PRICES, { elevenlabs: { eleven_multilingual_v2: { perCharUsd: 0.0006, tier: 1 } } }));
    expect(e.estimateMicro('elevenlabs', 'eleven_multilingual_v2', { characters: 1000 })).toBe(before * 2);

    let calls = 0;
    const out = await e.run(ttsReq('a', { model: 'eleven_v9_unpriced' }), async () => (calls++, 'x'));
    expect(out).toMatchObject({ ok: false, fallback: 'price_unknown' });
    e.setPrices(mergePrices(DEFAULT_PRICES, { elevenlabs: { eleven_multilingual_v2: null } }));
    expect(await e.run(ttsReq('a'), async () => (calls++, 'x'))).toMatchObject({ ok: false, fallback: 'price_unknown' });
    expect(calls).toBe(0);
    expect(() => mergePrices(DEFAULT_PRICES, { anthropic: { m: { inputPerMTokUsd: -1, tier: 1 } } })).toThrow();
  });

  it('estimates tokens from prompt length and max_tokens, and refuses oversized contexts', async () => {
    const e = new CostEngine(funded({ maxContextTokens: 3000 }), quiet);
    const small = e.estimateMicro('anthropic', 'claude-opus-5-5', { promptChars: 3000, maxOutputTokens: 1024 })!;
    // (1000 + 400 overhead) × $5/M + 1024 × $25/M
    expect(small).toBe(Math.ceil(1400 * 5 + 1024 * 25));
    const out = await e.run({ provider: 'anthropic', model: 'claude-opus-5-5', accountId: 'a', estimate: { promptChars: 9000, maxOutputTokens: 1024 } }, async () => 'x');
    expect(out).toMatchObject({ ok: false, fallback: 'context_too_large' });
  });

  it('routes to the cheapest priced model that meets the requested tier', () => {
    const e = new CostEngine(funded(), quiet);
    const models = ['claude-opus-5-5', 'claude-sonnet-5-5'];
    expect(e.pickModel('anthropic', 'claude-sonnet-5-5', models)).toBe('claude-sonnet-5-5');
    expect(e.pickModel('anthropic', 'claude-opus-5-5', models)).toBe('claude-opus-5-5');
    // A cheaper model of the same tier wins.
    e.setPrices(mergePrices(DEFAULT_PRICES, { anthropic: { 'claude-sonnet-5-5': { inputPerMTokUsd: 1, outputPerMTokUsd: 5, tier: 3 } } }));
    expect(e.pickModel('anthropic', 'claude-opus-5-5', models)).toBe('claude-sonnet-5-5');
    expect(e.pickModel('anthropic', 'claude-unknown', models)).toBeNull();
  });

  it('reads its configuration from the environment and fails closed on bad values', () => {
    const c = costConfigFromEnv({ LEON_BUDGET_GLOBAL_USD: '50', LEON_BUDGET_PROVIDERS_JSON: '{"anthropic":40}', LEON_BUDGET_PLANS_JSON: '{"plus-monthly":2}', LEON_KILL_PROVIDERS: 'elevenlabs, nope', LEON_COST_CONCURRENCY: '3' });
    expect(c.globalCapUsd).toBe(50);
    expect(c.providerCapsUsd).toEqual({ anthropic: 40 });
    expect(c.planCapsUsd).toMatchObject({ free: 0, 'plus-monthly': 2, 'plus-annual': 1.5 });
    expect(c.killProviders).toEqual(['elevenlabs']);
    expect(c.concurrencyPerAccount).toBe(3);
    expect(costConfigFromEnv({}).globalCapUsd).toBeUndefined();
    expect(() => costConfigFromEnv({ LEON_BUDGET_GLOBAL_USD: '-1' })).toThrow();
    expect(() => costConfigFromEnv({ LEON_PRICES_JSON: '{not json' })).toThrow();
    expect(() => costConfigFromEnv({ LEON_BUDGET_PROVIDERS_JSON: '{"openai":5}' })).toThrow();
  });
});

describe('budgets', () => {
  it('no budget configured means no paid request', async () => {
    let calls = 0;
    for (const cfg of [defaultCostConfig(), { ...funded(), globalCapUsd: undefined }, { ...funded(), providerCapsUsd: {} }]) {
      const e = new CostEngine(cfg, quiet);
      expect(await e.run(ttsReq('a'), async () => (calls++, 'x'))).toMatchObject({ ok: false, fallback: 'budget' });
    }
    expect(calls).toBe(0);
  });

  it('free users get no paid AI by default; a verified subscription gets $1.50 a month', async () => {
    let now = Date.parse('2026-12-05T10:00:00Z');
    const e = new CostEngine({ ...funded(), planCapsUsd: defaultCostConfig().planCapsUsd }, { ...quiet, now: () => now });
    expect(await e.run(ttsReq('family:f1'), async () => 'x')).toMatchObject({ ok: false, fallback: 'budget', layer: 'plan_free' });
    expect(e.setPlanFromProduct('family:f1', 'app.leon.teacher.plus.monthly', '2027-01-05T00:00:00Z')).toBe(true);
    expect(e.setPlanFromProduct('family:f1', 'com.other.product', '2027-01-05T00:00:00Z')).toBe(false);
    // $0.30 per call: five fit in $1.50, the sixth does not.
    const results: boolean[] = [];
    for (let i = 0; i < 6; i++) results.push((await e.run(ttsReq('family:f1'), async () => 'x')).ok);
    expect(results).toEqual([true, true, true, true, true, false]);
    expect(e.spentUsd('family:f1')).toBeCloseTo(1.5, 6);
    // The subscription lapses: back to the free allowance.
    now = Date.parse('2027-01-06T00:00:00Z');
    expect(e.planFor('family:f1')).toBe('free');
  });

  it('budget exhaustion: per-account cap and per-provider cap refuse, the other providers keep working', async () => {
    const e = new CostEngine(funded({ accountCapsUsd: { 'family:small': 0.5 }, providerCapsUsd: { elevenlabs: 0.9, 'azure-speech': 10, anthropic: 10 } }), quiet);
    expect((await e.run(ttsReq('family:small'), async () => 'x')).ok).toBe(true);
    expect(await e.run(ttsReq('family:small'), async () => 'x')).toMatchObject({ ok: false, fallback: 'budget', layer: 'account' });
    expect((await e.run(ttsReq('family:b'), async () => 'x')).ok).toBe(true);
    expect((await e.run(ttsReq('family:c'), async () => 'x')).ok).toBe(true);
    expect(await e.run(ttsReq('family:d'), async () => 'x')).toMatchObject({ ok: false, fallback: 'budget', layer: 'provider' });
    expect((await e.run({ provider: 'azure-speech', model: 'pronunciation-assessment', accountId: 'family:d', estimate: { seconds: 5 } }, async () => 'x')).ok).toBe(true);
  });

  it('50 concurrent requests cannot overspend the global cap', async () => {
    // Cap $1.00, each call $0.30: exactly three fit, whatever the interleaving.
    const e = new CostEngine(funded({ globalCapUsd: 1 }), quiet);
    let calls = 0;
    const outs = await Promise.all(Array.from({ length: 50 }, (_, i) => e.run(ttsReq(`family:${i}`), async (meter) => (calls++, meter({ characters: 1000 }), later('audio', 10)))));
    expect(outs.filter((o) => o.ok).length).toBe(3);
    expect(calls).toBe(3);
    expect(e.spentUsd()).toBeLessThanOrEqual(1);
    expect(e.reservedUsd()).toBe(0);
    expect(outs.filter((o) => !o.ok).every((o) => !o.ok && o.fallback === 'budget')).toBe(true);
  });

  it('commits the actual cost reported by the provider and keeps a reconciliation log', async () => {
    const e = new CostEngine(funded(), quiet);
    await e.run({ provider: 'anthropic', model: 'claude-opus-5-5', accountId: 'a', estimate: { promptChars: 3000, maxOutputTokens: 1024 } }, async (meter) => (meter({ inputTokens: 1000, outputTokens: 100 }), 'ok'));
    const r = e.reconciliation.at(-1)!;
    expect(r.result).toBe('committed');
    expect(r.actualUsd).toBeCloseTo((1000 * 5 + 100 * 25) / 1e6, 9);
    expect(r.estimateUsd).toBeGreaterThan(r.actualUsd);
    expect(r.account).not.toContain('a'.repeat(2));
    expect(e.dashboard().reconciliation.actualUsd).toBeCloseTo(r.actualUsd, 9);
  });
});

describe('abuse, dedupe, cache, retries', () => {
  it('an abuse burst from one account hits the concurrency limit, then the rate limit', async () => {
    let t = 0;
    const e = new CostEngine(funded({ ratePerMinute: 10, concurrencyPerAccount: 2 }), { ...quiet, now: () => t });
    let calls = 0;
    const burst = await Promise.all(Array.from({ length: 8 }, (_, i) => e.run(ttsReq('anon:x', { dedupeKey: `n${i}` }), async () => (calls++, later('x')))));
    expect(burst.filter((o) => o.ok).length).toBe(2);
    expect(burst.filter((o) => !o.ok && o.fallback === 'concurrency').length).toBe(6);
    // 8 used of 10 this minute; two more pass one at a time, then the rate limit.
    expect((await e.run(ttsReq('anon:x'), async () => 'x')).ok).toBe(true);
    expect((await e.run(ttsReq('anon:x'), async () => 'x')).ok).toBe(true);
    expect(await e.run(ttsReq('anon:x'), async () => 'x')).toMatchObject({ ok: false, fallback: 'rate_limited' });
    // Another account is not affected; the next minute the account may call again.
    expect((await e.run(ttsReq('anon:y'), async () => 'x')).ok).toBe(true);
    t = 60_000;
    expect((await e.run(ttsReq('anon:x'), async () => 'x')).ok).toBe(true);
    expect(e.dashboard().blocked).toMatchObject({ concurrency: 6, rate_limited: 1 });
  });

  it('identical in-flight requests share one provider call and one charge', async () => {
    const e = new CostEngine(funded(), quiet);
    let calls = 0;
    const outs = await Promise.all(Array.from({ length: 5 }, () => e.run(ttsReq('family:a', { dedupeKey: 'same' }), async () => (calls++, later('audio')))));
    expect(calls).toBe(1);
    expect(outs.map((o) => o.ok && o.source).sort()).toEqual(['dedupe', 'dedupe', 'dedupe', 'dedupe', 'provider']);
    expect(e.spentUsd()).toBeCloseTo(0.3, 6);
    // Once settled, the same request is a new call.
    await e.run(ttsReq('family:a', { dedupeKey: 'same' }), async () => (calls++, 'audio'));
    expect(calls).toBe(2);
  });

  it('caches TTS of book text (no child data) through the gateway handler, at no cost', async () => {
    const e = new CostEngine(funded(), quiet);
    let calls = 0;
    const p: TtsProvider = { synthesize: async () => (calls++, new Uint8Array([1, 2, 3])) };
    const url = '/v1/tts?locale=en-US&text=' + encodeURIComponent('The cat naps.');
    expect((await handleTts(url, p, new AudioCache(), { guard: { engine: e, accountId: 'family:a' } })).status).toBe(200);
    const spent = e.spentUsd();
    // Another family asking for the same page gets the cached audio, free.
    const second = await handleTts(url, p, new AudioCache(), { guard: { engine: e, accountId: 'family:b' } });
    expect(second.audio).toEqual(new Uint8Array([1, 2, 3]));
    expect(calls).toBe(1);
    expect(e.spentUsd()).toBe(spent);
    expect(e.dashboard().cache.hits).toBe(1);
  });

  it('never caches explanations (they carry the child context)', async () => {
    const e = new CostEngine(funded(), quiet);
    const c = chooser();
    for (let i = 0; i < 2; i++) expect((await handleExplain({ model: 'claude-opus-5-5', context: ctx }, c, { guard: { engine: e, accountId: 'family:a' } })).status).toBe(200);
    expect(c.calls).toBe(2);
    expect(e.cache.size).toBe(0);
  });

  it('retries transient failures up to the cap, reserving each attempt, and never retries a rejection', async () => {
    const e = new CostEngine(funded({ maxRetries: 2 }), quiet);
    let calls = 0;
    const down = await e.run(ttsReq('a'), async () => {
      calls++;
      throw new Error('tts_503');
    });
    expect(down).toMatchObject({ ok: false, fallback: 'provider' });
    expect(calls).toBe(3);
    expect(e.spentUsd()).toBe(0);
    expect(e.reservedUsd()).toBe(0);
    calls = 0;
    await e.run(ttsReq('a'), async () => {
      calls++;
      throw new Error('refusal');
    });
    expect(calls).toBe(1);
    expect(retryable({ status: 429 })).toBe(true);
    expect(retryable({ status: 400 })).toBe(false);
  });

  it('a call that reported usage before failing is still charged; an aborted call is charged its estimate', async () => {
    const e = new CostEngine(funded({ maxRetries: 0 }), quiet);
    await e.run({ provider: 'anthropic', model: 'claude-opus-5-5', accountId: 'a', estimate: { promptChars: 300, maxOutputTokens: 100 } }, async (meter) => {
      meter({ inputTokens: 200, outputTokens: 50 });
      throw new Error('refusal');
    });
    expect(e.reconciliation.at(-1)!.result).toBe('committed');
    const ac = new AbortController();
    ac.abort();
    await e.run(ttsReq('a', { signal: ac.signal }), async () => {
      throw new Error('aborted');
    });
    expect(e.reconciliation.at(-1)).toMatchObject({ result: 'committed_estimate', actualUsd: 0.3 });
  });
});

describe('kill switches, alerts, persistence', () => {
  it('a provider kill switch and the global kill switch refuse calls', async () => {
    const e = new CostEngine(funded({ killProviders: ['elevenlabs'] }), quiet);
    expect(await e.run(ttsReq('a'), async () => 'x')).toMatchObject({ ok: false, fallback: 'kill_switch' });
    expect((await e.run({ provider: 'azure-speech', model: 'pronunciation-assessment', accountId: 'a', estimate: { seconds: 3 } }, async () => 'x')).ok).toBe(true);
    e.setKill('all', true);
    expect(await e.run({ provider: 'azure-speech', model: 'pronunciation-assessment', accountId: 'a', estimate: { seconds: 3 } }, async () => 'x')).toMatchObject({ ok: false, fallback: 'kill_switch' });
    e.setKill('all', false);
    expect(e.isKilled('azure-speech')).toBe(false);
  });

  it('global cap reached: alerts at 50, 80 and 100 %, then every paid call falls back', async () => {
    const lines: string[] = [];
    const e = new CostEngine(funded({ globalCapUsd: 1.5 }), { log: (l) => lines.push(l) });
    for (let i = 0; i < 6; i++) await e.run(ttsReq(`family:${i}`), async () => 'x');
    expect(e.alertLog.map((a) => a.threshold)).toEqual([50, 80, 100]);
    expect(lines.filter((l) => l.includes('ALERT'))).toHaveLength(3);
    expect(await e.run(ttsReq('family:new'), async () => 'x')).toMatchObject({ ok: false, fallback: 'budget', layer: 'global' });
    // An alert fires once per month.
    await e.run(ttsReq('family:new2'), async () => 'x');
    expect(e.alertLog).toHaveLength(3);
  });

  it('counters, plans, kill switches and alerts survive a restart (snapshot / restore)', async () => {
    const e = new CostEngine(funded({ globalCapUsd: 1 }), quiet);
    e.setPlanFromProduct('family:p', 'app.leon.teacher.plus.annual', '2999-01-01T00:00:00Z');
    await e.run(ttsReq('family:p'), async () => 'x');
    await e.run(ttsReq('family:q'), async () => 'x');
    e.setKill('anthropic', true);
    const r = CostEngine.restore(e.snapshot(), funded({ globalCapUsd: 1 }), quiet);
    expect(r.spentUsd()).toBeCloseTo(0.6, 6);
    expect(r.planFor('family:p')).toBe('plus-annual');
    expect(r.isKilled('anthropic')).toBe(true);
    expect(r.alertLog.map((a) => a.threshold)).toEqual([50]);
    expect(() => CostEngine.restore('{"v":2}', funded())).toThrow();
  });

  it('fallback bodies are machine codes with no purchase wording', () => {
    const reasons: Fallback[] = ['budget', 'kill_switch', 'price_unknown', 'rate_limited', 'concurrency', 'context_too_large', 'provider'];
    for (const f of reasons) {
      const r = fallbackResponse(f);
      expect(r.body).toEqual({ error: 'connected_feature_unavailable', fallback: f });
      expect(JSON.stringify(r.body)).not.toMatch(/plus|upgrade|subscri|buy|purchase|premium|offer/i);
    }
  });

  it('compares admin tokens in constant time and refuses empty ones', () => {
    expect(sameSecret('s3cret-token', 's3cret-token')).toBe(true);
    expect(sameSecret('s3cret-tokem', 's3cret-token')).toBe(false);
    expect(sameSecret('short', 's3cret-token')).toBe(false);
    expect(sameSecret(undefined, 's3cret-token')).toBe(false);
    expect(sameSecret('', '')).toBe(false);
  });
});

describe('handlers fall back to local behaviour and say why', () => {
  it('explain: budget, kill switch and provider down', async () => {
    const e = new CostEngine(funded({ planCapsUsd: { free: 0 } }), quiet);
    const c = chooser();
    const blocked = await handleExplain({ model: 'claude-opus-5-5', context: ctx }, c, { guard: { engine: e, accountId: 'anon:a' } });
    expect(blocked).toEqual({ status: 503, body: { error: 'connected_feature_unavailable', fallback: 'budget' } });
    expect(c.calls).toBe(0);

    const e2 = new CostEngine(funded({ maxRetries: 0 }), quiet);
    const down = chooser(() => {
      throw Object.assign(new Error('overloaded'), { status: 529 });
    });
    const out = await handleExplain({ model: 'claude-opus-5-5', context: ctx }, down, { guard: { engine: e2, accountId: 'anon:a' } });
    expect(out.status).toBe(502);
    expect(out.body.fallback).toBe('provider');
    expect(e2.spentUsd()).toBe(0);
  });

  it('explain: the model is routed and the actual usage is committed', async () => {
    const e = new CostEngine(funded(), quiet);
    const c = chooser();
    const out = await handleExplain({ model: 'claude-sonnet-5-5', context: ctx }, c, { guard: { engine: e, accountId: 'family:a' } });
    expect(out.status).toBe(200);
    expect(out.body.model).toBe('claude-sonnet-5-5');
    expect(c.models).toEqual(['claude-sonnet-5-5']);
    expect(e.spentUsd('family:a')).toBeCloseTo((900 * 2.5 + 120 * 12.5) / 1e6, 9);
  });

  it('story: refused by budget before any draft; drafts capped by the retry cap', async () => {
    let calls = 0;
    const w: StoryWriter = { provider: 'fake', write: async () => (calls++, { title: 'X', pages: ['Zzz quiz jazz.', 'Quiz.', 'Jazz.'] }) };
    const none = new CostEngine(defaultCostConfig(), quiet);
    expect(await handleStory({ skillId: 'en.dec.u1', theme: 'sea' }, w, { guard: { engine: none, accountId: 'anon:a' } })).toEqual({ status: 503, body: { error: 'connected_feature_unavailable', fallback: 'budget' } });
    expect(calls).toBe(0);
    const e = new CostEngine(funded({ maxRetries: 1 }), quiet);
    const out = await handleStory({ skillId: 'en.dec.u1', theme: 'sea' }, w, { guard: { engine: e, accountId: 'family:a' } });
    expect(out.status).toBe(422);
    expect(calls).toBe(2);
    expect(e.dashboard().paidRequests).toBe(2);
  });

  it('assess: provider down and budget both fall back, the audio is never cached', async () => {
    const e = new CostEngine(funded({ maxRetries: 0 }), quiet);
    const down = { score: async () => Promise.reject(new Error('azure_503')) };
    const out = await handleAssess('/v1/assess?locale=en-US&text=cat', Buffer.alloc(4000), down, async () => Buffer.alloc(44 + 32000 * 2), { guard: { engine: e, accountId: 'family:a' } });
    expect(out).toEqual({ status: 502, body: { error: 'assess_unavailable', fallback: 'provider' } });
    const ok = { score: async () => ({ words: [], confidence: 0.9 }) };
    expect((await handleAssess('/v1/assess?locale=en-US&text=cat', Buffer.alloc(4000), ok, async () => Buffer.alloc(44 + 32000 * 2), { guard: { engine: e, accountId: 'family:a' } })).status).toBe(200);
    expect(e.reconciliation.at(-1)).toMatchObject({ provider: 'azure-speech', actualUsd: 0.001 });
    expect(e.cache.size).toBe(0);
    const broke = new CostEngine(funded({ providerCapsUsd: {} }), quiet);
    expect((await handleAssess('/v1/assess?locale=en-US&text=cat', Buffer.alloc(4000), ok, async () => Buffer.alloc(32044), { guard: { engine: broke, accountId: 'family:a' } })).body).toMatchObject({ fallback: 'budget' });
  });
});

describe('HTTP gateway with cost control', () => {
  let close: (() => void) | undefined;
  afterEach(() => close?.());

  async function start(opts: Partial<Parameters<typeof createGateway>[0]>) {
    const server = createGateway({ chooser: chooser(), allowedOrigins: [], ...opts });
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    close = () => server.close();
    return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  }
  const explain = (url: string, auth?: string) =>
    fetch(`${url}/v1/explain`, { method: 'POST', headers: { 'content-type': 'application/json', ...(auth ? { authorization: `Bearer ${auth}` } : {}) }, body: JSON.stringify({ model: 'claude-opus-5-5', context: ctx }) });

  it('without a configured budget the app gets a fallback reason and uses its deterministic engine', async () => {
    const url = await start({});
    const r = await explain(url);
    expect(r.status).toBe(503);
    expect(await r.json()).toEqual({ error: 'connected_feature_unavailable', fallback: 'budget' });
    await expect(new RemoteProvider(url, 'claude-opus-5-5').explain({ ...ctx, tried: [], worked: [], candidates: ['sound-slide'], target: { ...ctx.target, graphemes: ['m', 'a', 't'] } })).rejects.toThrow('gateway 503');
    expect(new DeterministicProvider().isAI).toBe(false);
  });

  it('a store-verified subscription sent with a family token unlocks that family’s allowance', async () => {
    const accounts = new AccountStore();
    const fam = accounts.createFamily();
    const costs = new CostEngine({ ...funded(), planCapsUsd: defaultCostConfig().planCapsUsd }, quiet);
    const play = { subscription: async () => ({ subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE', lineItems: [{ productId: 'app.leon.teacher.plus.monthly', expiryTime: '2999-01-01T00:00:00Z' }] }) };
    const url = await start({ accounts, costs, purchases: { google: { api: play, packageName: 'app.leon.teacher' }, allowTest: false } });
    expect((await explain(url, fam.deviceToken)).status).toBe(503);
    const v = await fetch(`${url}/v1/purchases/verify`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${fam.deviceToken}` }, body: JSON.stringify({ platform: 'android', token: 'abcdefghijkl' }) });
    expect((await v.json()).valid).toBe(true);
    expect((await explain(url, fam.deviceToken)).status).toBe(200);
    // Anonymous clients stay on the free plan.
    expect((await explain(url)).status).toBe(503);
  });

  it('the admin endpoint is 404 without ADMIN_TOKEN, 401 with a wrong token, and serves the dashboard and kill switch with the right one', async () => {
    let url = await start({ costs: new CostEngine(funded(), quiet) });
    expect((await fetch(`${url}/v1/admin/costs`)).status).toBe(404);
    expect((await fetch(`${url}/v1/admin/costs`, { headers: { authorization: 'Bearer anything' } })).status).toBe(404);
    close?.();

    const costs = new CostEngine(funded(), quiet);
    url = await start({ costs, adminToken: 'admin-secret-123' });
    expect((await fetch(`${url}/v1/admin/costs`)).status).toBe(401);
    expect((await fetch(`${url}/v1/admin/costs`, { headers: { authorization: 'Bearer admin-secret-12' } })).status).toBe(401);
    expect((await explain(url)).status).toBe(200);
    const d = await fetch(`${url}/v1/admin/costs`, { headers: { authorization: 'Bearer admin-secret-123' } });
    expect(d.status).toBe(200);
    const body = (await d.json()) as { global: { spentUsd: number }; topAccounts: { account: string }[] };
    expect(body.global.spentUsd).toBeGreaterThan(0);
    // Accounts appear only as short hashes, never as IPs or family ids.
    expect(JSON.stringify(body.topAccounts)).not.toMatch(/127\.0\.0\.1|anon:|family:/);

    const kill = (auth: string) => fetch(`${url}/v1/admin/costs/kill`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${auth}` }, body: JSON.stringify({ target: 'anthropic', on: true }) });
    expect((await kill('wrong')).status).toBe(401);
    expect((await kill('admin-secret-123')).status).toBe(200);
    const r = await explain(url);
    expect(r.status).toBe(503);
    expect((await r.json()).fallback).toBe('kill_switch');
  });

  it('TTS over HTTP: a blocked request says why in JSON, so the app uses the phone voice', async () => {
    const tts: TtsProvider = { synthesize: async () => new Uint8Array([9]) };
    const url = await start({ tts });
    const r = await fetch(`${url}/v1/tts?locale=en-US&text=${encodeURIComponent('The cat naps.')}`);
    expect(r.status).toBe(503);
    expect(await r.json()).toEqual({ error: 'connected_feature_unavailable', fallback: 'budget' });
  });
});

describe('several gateway instances', () => {
  it('splits every money cap so the total across instances cannot pass it', async () => {
    const { costConfigFromEnv } = await import('./src/costs');
    const env = { LEON_BUDGET_GLOBAL_USD: '90', LEON_BUDGET_PROVIDERS_JSON: '{"elevenlabs":30}', LEON_BUDGET_ACCOUNTS_JSON: '{"family:x":3}', LEON_COST_INSTANCES: '3' };
    const c = costConfigFromEnv(env);
    expect(c.globalCapUsd).toBeCloseTo(30);
    expect(c.providerCapsUsd.elevenlabs).toBeCloseTo(10);
    expect(c.planCapsUsd['plus-monthly']).toBeCloseTo(0.5);
    expect(c.accountCapsUsd['family:x']).toBeCloseTo(1);
    expect(() => costConfigFromEnv({ LEON_COST_INSTANCES: '0' })).toThrow();
    // Three engines, one family spread across all of them: never more than its $1.50 allowance in total.
    const engines = [0, 1, 2].map(() => new CostEngine({ ...funded(), planCapsUsd: c.planCapsUsd }, quiet));
    for (const e of engines) e.setPlanFromProduct('family:f', 'app.leon.teacher.plus.monthly', '2099-01-01T00:00:00Z');
    for (let i = 0; i < 30; i++) await engines[i % 3]!.run(ttsReq('family:f'), async () => 'x');
    const total = engines.reduce((s, e) => s + e.spentUsd('family:f'), 0);
    expect(total).toBeLessThanOrEqual(1.5 + 1e-9);
    // Uneven calls strand a little budget (here 0.9 of 1.5): the documented price of not sharing a counter.
    expect(total).toBeGreaterThan(0.8);
  });
});
