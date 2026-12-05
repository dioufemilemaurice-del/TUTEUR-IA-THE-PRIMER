import { createVerify, generateKeyPairSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { describe, expect, it } from 'vitest';

import { createGateway, type ModelChooser } from './src/gateway';
import { AppleVerifier, appleVerdict, GooglePlayClient, handleVerifyPurchase, playVerdict, type AppleTransaction, type PlaySubscription } from './src/purchases';

/**
 * Receipt verification tests use FAKE store answers. They prove the decision
 * rules and the wiring, not that a real App Store / Play account is set up.
 */

const now = new Date('2026-12-04T12:00:00Z');
const later = Date.parse('2026-12-11T12:00:00Z');
const tx = (o: Partial<AppleTransaction> = {}): AppleTransaction => ({ productId: 'app.leon.teacher.plus.annual', bundleId: 'app.leon.teacher', type: 'Auto-Renewable Subscription', expiresDate: later, environment: 'Production', offerDiscountType: 'FREE_TRIAL', ...o });

describe('Apple decision', () => {
  it('accepts an active Plus subscription and reports the trial', () => {
    expect(appleVerdict(tx(), 'app.leon.teacher', now, false)).toEqual({ valid: true, productId: 'app.leon.teacher.plus.annual', expiresAt: '2026-12-11T12:00:00.000Z', inTrial: true, environment: 'production' });
  });
  it('refuses other apps, other products, revoked, expired and (unless allowed) sandbox', () => {
    expect(appleVerdict(tx({ bundleId: 'other.app' }), 'app.leon.teacher', now, false)).toEqual({ valid: false, reason: 'wrong_app' });
    expect(appleVerdict(tx({ productId: 'coins' }), 'app.leon.teacher', now, false)).toEqual({ valid: false, reason: 'unknown_product' });
    expect(appleVerdict(tx({ type: 'Consumable' }), 'app.leon.teacher', now, false)).toEqual({ valid: false, reason: 'not_subscription' });
    expect(appleVerdict(tx({ revocationDate: now.getTime() }), 'app.leon.teacher', now, false)).toEqual({ valid: false, reason: 'revoked' });
    expect(appleVerdict(tx({ expiresDate: now.getTime() - 1 }), 'app.leon.teacher', now, false)).toEqual({ valid: false, reason: 'expired' });
    expect(appleVerdict(tx({ environment: 'Sandbox' }), 'app.leon.teacher', now, false)).toEqual({ valid: false, reason: 'test_purchase' });
    expect(appleVerdict(tx({ environment: 'Sandbox' }), 'app.leon.teacher', now, true)).toMatchObject({ valid: true, environment: 'test' });
  });
  it('a token that is not a signed Apple transaction is refused by Apple’s library', async () => {
    const v = new AppleVerifier([readFileSync(new URL('./test-fixtures/test-root-not-apple.der', import.meta.url))], 'app.leon.teacher', undefined, true);
    const out = await handleVerifyPurchase({ platform: 'ios', token: 'eyJhbGciOiJFUzI1NiJ9.eyJwcm9kdWN0SWQiOiJ4In0.c2ln' }, { apple: { verifier: v, bundleId: 'app.leon.teacher' }, allowTest: true }, now);
    expect(out).toEqual({ status: 200, body: { valid: false, reason: 'bad_signature' } });
  });
});

const sub = (o: Partial<PlaySubscription> = {}): PlaySubscription => ({
  subscriptionState: 'SUBSCRIPTION_STATE_ACTIVE',
  lineItems: [{ productId: 'app.leon.teacher.plus.monthly', expiryTime: '2026-12-11T12:00:00Z', autoRenewingPlan: { autoRenewEnabled: true }, offerPhase: { freeTrial: {} } }],
  ...o,
});

describe('Google Play decision', () => {
  it('accepts active, grace period and cancelled-but-paid subscriptions', () => {
    expect(playVerdict(sub(), now, false)).toEqual({ valid: true, productId: 'app.leon.teacher.plus.monthly', expiresAt: '2026-12-11T12:00:00.000Z', inTrial: true, willRenew: true, environment: 'production' });
    expect(playVerdict(sub({ subscriptionState: 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD' }), now, false).valid).toBe(true);
    expect(playVerdict(sub({ subscriptionState: 'SUBSCRIPTION_STATE_CANCELED' }), now, false).valid).toBe(true);
  });
  it('refuses unknown tokens, expired, on hold, other products and (unless allowed) test purchases', () => {
    expect(playVerdict(null, now, false)).toEqual({ valid: false, reason: 'not_found' });
    expect(playVerdict(sub({ subscriptionState: 'SUBSCRIPTION_STATE_EXPIRED' }), now, false)).toEqual({ valid: false, reason: 'expired' });
    expect(playVerdict(sub({ subscriptionState: 'SUBSCRIPTION_STATE_ON_HOLD' }), now, false)).toEqual({ valid: false, reason: 'expired' });
    expect(playVerdict(sub({ subscriptionState: 'SUBSCRIPTION_STATE_CANCELED', lineItems: [{ productId: 'app.leon.teacher.plus.monthly', expiryTime: '2026-12-01T00:00:00Z' }] }), now, false)).toEqual({ valid: false, reason: 'expired' });
    expect(playVerdict(sub({ lineItems: [{ productId: 'gems', expiryTime: '2027-01-01T00:00:00Z' }] }), now, false)).toEqual({ valid: false, reason: 'unknown_product' });
    expect(playVerdict(sub({ testPurchase: {} }), now, false)).toEqual({ valid: false, reason: 'test_purchase' });
  });
});

describe('Play Developer API client', () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const sa = { client_email: 'leon@example.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString() };

  it('signs an RS256 service-account assertion, caches the access token, maps unknown tokens to not_found', async () => {
    const calls: { url: string; init?: { headers?: Record<string, string>; body?: string } }[] = [];
    const fetcher = async (url: string, init?: { headers?: Record<string, string>; body?: string }) => {
      calls.push({ url, init });
      if (url === 'https://oauth2.googleapis.com/token') return { ok: true, status: 200, json: async () => ({ access_token: 'at-1', expires_in: 3600 }) };
      if (url.endsWith('/tokens/unknown')) return { ok: false, status: 410, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => sub() };
    };
    const c = new GooglePlayClient(sa, fetcher, () => now.getTime());
    const a = c.assertion().split('.');
    expect(JSON.parse(Buffer.from(a[1]!, 'base64url').toString())).toMatchObject({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token' });
    expect(createVerify('RSA-SHA256').update(`${a[0]}.${a[1]}`).verify(publicKey, Buffer.from(a[2]!, 'base64url'))).toBe(true);

    expect((await c.subscription('app.leon.teacher', 'tok/1'))?.subscriptionState).toBe('SUBSCRIPTION_STATE_ACTIVE');
    expect(await c.subscription('app.leon.teacher', 'unknown')).toBeNull();
    expect(calls.filter((x) => x.url.includes('oauth2')).length).toBe(1);
    const api = calls.find((x) => x.url.includes('androidpublisher'))!;
    expect(api.url).toBe('https://androidpublisher.googleapis.com/androidpublisher/v3/applications/app.leon.teacher/purchases/subscriptionsv2/tokens/tok%2F1');
    expect(api.init?.headers?.authorization).toBe('Bearer at-1');
  });
});

describe('POST /v1/purchases/verify', () => {
  const chooser: ModelChooser = { provider: 'fake', choose: async () => ({ explanationId: 'x', intro: 'x' }) };
  it('is off unless configured, validates input, answers with the verdict and says when the store is unreachable', async () => {
    const play = { subscription: async (_p: string, t: string) => (t === 'down-token' ? Promise.reject(new Error('down')) : sub()) };
    const off = createGateway({ chooser, allowedOrigins: [] });
    const on = createGateway({ chooser, allowedOrigins: [], purchases: { google: { api: play, packageName: 'app.leon.teacher' }, allowTest: false } });
    await new Promise<void>((r) => off.listen(0, r));
    await new Promise<void>((r) => on.listen(0, r));
    const post = (srv: typeof on, body: unknown) => fetch(`http://127.0.0.1:${(srv.address() as AddressInfo).port}/v1/purchases/verify`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    try {
      expect((await post(off, { platform: 'android', token: 'abcdefghijkl' })).status).toBe(404);
      expect((await post(on, { platform: 'android' })).status).toBe(400);
      expect((await post(on, { platform: 'android', token: 'abcdefghijkl', childName: 'x' })).status).toBe(400);
      expect((await post(on, { platform: 'ios', token: 'x'.repeat(40) })).status).toBe(501);
      const ok = await post(on, { platform: 'android', token: 'abcdefghijkl' });
      expect(await ok.json()).toMatchObject({ valid: true, productId: 'app.leon.teacher.plus.monthly' });
      expect((await post(on, { platform: 'android', token: 'down-token' })).status).toBe(502);
    } finally {
      off.close();
      on.close();
    }
  });

  it('gives a device with no family a token, and one subscription to one family only', async () => {
    const { AccountStore } = await import('./src/accounts');
    const { CostEngine, defaultCostConfig } = await import('./src/costs');
    const play = { subscription: async () => sub() };
    const accounts = new AccountStore();
    const costs = new CostEngine(defaultCostConfig(), { log: () => undefined });
    const srv = createGateway({ chooser, allowedOrigins: [], accounts, costs, purchases: { google: { api: play, packageName: 'app.leon.teacher' }, allowTest: false } });
    await new Promise<void>((r) => srv.listen(0, r));
    const post = (auth?: string) => fetch(`http://127.0.0.1:${(srv.address() as AddressInfo).port}/v1/purchases/verify`, { method: 'POST', headers: { 'content-type': 'application/json', ...(auth ? { authorization: `Bearer ${auth}` } : {}) }, body: JSON.stringify({ platform: 'android', token: 'receipt-token-1' }) });
    try {
      const first = (await (await post()).json()) as { deviceToken?: string };
      expect(first.deviceToken).toMatch(/.{20,}/);
      const famA = accounts.familyIdForToken(first.deviceToken)!;
      expect(costs.planFor(`family:${famA}`)).toBe('plus-monthly');
      // A second device restoring the same purchase joins the same family (no second allowance).
      const second = (await (await post()).json()) as { deviceToken?: string };
      expect(accounts.familyIdForToken(second.deviceToken)).toBe(famA);
      // A device that already has a token gets none, and keeps its family.
      expect(((await (await post(first.deviceToken)).json()) as { deviceToken?: string }).deviceToken).toBeUndefined();
      // Another family replaying the proof takes the allowance; it is never held twice.
      const b = accounts.createFamily();
      await post(b.deviceToken);
      expect(costs.planFor(`family:${b.familyId}`)).toBe('plus-monthly');
      expect(costs.planFor(`family:${famA}`)).toBe('free');
    } finally {
      srv.close();
    }
  });
});
