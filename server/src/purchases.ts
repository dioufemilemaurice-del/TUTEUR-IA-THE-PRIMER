import { createSign } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { Environment, SignedDataVerifier } from '@apple/app-store-server-library';
import { z } from 'zod';

/**
 * Store receipt verification for LEON Plus (D-053): POST /v1/purchases/verify.
 *
 * The app sends the store's own proof of a subscription: on iOS the StoreKit 2
 * signed transaction (a JWS), on Android the Play purchase token. Nothing
 * about the child is in it. The gateway answers whether the subscription is
 * active and until when.
 *
 * - Apple: the JWS signature and its certificate chain up to Apple's root are
 *   checked by Apple's own library (@apple/app-store-server-library). The
 *   Apple root certificates are provided by the operator, downloaded from
 *   https://www.apple.com/certificateauthority/ (we do not ship a copy).
 * - Google: the token is looked up with the Play Developer API
 *   (purchases.subscriptionsv2.get) using the publisher's service account,
 *   which stays on the gateway.
 *
 * The decision itself (product allowed, not revoked, not expired, trial or
 * not) is plain code below and is unit-tested with fakes.
 */

export const PLUS_PRODUCTS = ['app.leon.teacher.plus.annual', 'app.leon.teacher.plus.monthly', 'app.leon.teacher.plus.family'];

export interface VerifiedSubscription {
  valid: true;
  productId: string;
  expiresAt: string;
  inTrial: boolean;
  willRenew?: boolean;
  /** 'production', or 'test' for sandbox / licence-tester purchases (only accepted when allowed). */
  environment: 'production' | 'test';
}
export interface Rejected {
  valid: false;
  reason: 'bad_signature' | 'unknown_product' | 'not_subscription' | 'revoked' | 'expired' | 'not_found' | 'test_purchase' | 'wrong_app';
}
export type Verdict = VerifiedSubscription | Rejected;

// ——— Apple ———

/** The fields of a decoded StoreKit 2 transaction that the decision needs. */
export interface AppleTransaction {
  productId?: string;
  originalTransactionId?: string;
  transactionId?: string;
  bundleId?: string;
  type?: string;
  expiresDate?: number;
  revocationDate?: number;
  offerDiscountType?: string;
  environment?: string;
}
export interface AppleTransactionVerifier {
  /** Checks the signature and chain; throws when they are not Apple's. */
  verifyAndDecodeTransaction(jws: string): Promise<AppleTransaction>;
}

export function appleVerdict(tx: AppleTransaction, bundleId: string, now: Date, allowTest: boolean): Verdict {
  if (tx.bundleId !== bundleId) return { valid: false, reason: 'wrong_app' };
  if (!tx.productId || !PLUS_PRODUCTS.includes(tx.productId)) return { valid: false, reason: 'unknown_product' };
  if (tx.type !== 'Auto-Renewable Subscription') return { valid: false, reason: 'not_subscription' };
  if (tx.revocationDate) return { valid: false, reason: 'revoked' };
  if (!tx.expiresDate || tx.expiresDate <= now.getTime()) return { valid: false, reason: 'expired' };
  const test = tx.environment !== 'Production';
  if (test && !allowTest) return { valid: false, reason: 'test_purchase' };
  return { valid: true, productId: tx.productId, expiresAt: new Date(tx.expiresDate).toISOString(), inTrial: tx.offerDiscountType === 'FREE_TRIAL', environment: test ? 'test' : 'production' };
}

/** Production first; with sandbox allowed, App Review and TestFlight transactions are tried against Sandbox. */
export class AppleVerifier implements AppleTransactionVerifier {
  private readonly verifiers: SignedDataVerifier[];
  constructor(rootCertificates: Buffer[], bundleId: string, appAppleId: number | undefined, allowSandbox: boolean) {
    this.verifiers = [];
    // Apple's library needs the numeric App Apple ID to accept Production transactions.
    if (appAppleId) this.verifiers.push(new SignedDataVerifier(rootCertificates, true, Environment.PRODUCTION, bundleId, appAppleId));
    if (allowSandbox) this.verifiers.push(new SignedDataVerifier(rootCertificates, true, Environment.SANDBOX, bundleId));
    if (!this.verifiers.length) throw new Error('Apple verification needs APPLE_APP_ID (production) or LEON_ALLOW_TEST_PURCHASES=1 (sandbox)');
  }
  async verifyAndDecodeTransaction(jws: string): Promise<AppleTransaction> {
    let last: unknown;
    for (const v of this.verifiers) {
      try {
        return await v.verifyAndDecodeTransaction(jws);
      } catch (e) {
        last = e;
      }
    }
    throw last;
  }
}

// ——— Google Play ———

export interface PlaySubscription {
  subscriptionState?: string;
  testPurchase?: object;
  lineItems?: { productId?: string; expiryTime?: string; autoRenewingPlan?: { autoRenewEnabled?: boolean }; offerPhase?: { freeTrial?: object } }[];
}
export interface PlayApi {
  /** purchases.subscriptionsv2.get; resolves null when Play does not know the token. */
  subscription(packageName: string, token: string): Promise<PlaySubscription | null>;
}

// Cancelled = auto-renew off; access continues until the end of the paid period.
const PLAY_OK = new Set(['SUBSCRIPTION_STATE_ACTIVE', 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD', 'SUBSCRIPTION_STATE_CANCELED']);

export function playVerdict(sub: PlaySubscription | null, now: Date, allowTest: boolean): Verdict {
  if (!sub) return { valid: false, reason: 'not_found' };
  const item = (sub.lineItems ?? []).filter((l) => l.productId && PLUS_PRODUCTS.includes(l.productId)).sort((a, b) => Date.parse(b.expiryTime ?? '') - Date.parse(a.expiryTime ?? ''))[0];
  if (!item) return { valid: false, reason: 'unknown_product' };
  if (sub.subscriptionState === 'SUBSCRIPTION_STATE_EXPIRED') return { valid: false, reason: 'expired' };
  const expires = Date.parse(item.expiryTime ?? '');
  if (!PLAY_OK.has(sub.subscriptionState ?? '') || !(expires > now.getTime())) return { valid: false, reason: 'expired' };
  if (sub.testPurchase && !allowTest) return { valid: false, reason: 'test_purchase' };
  return { valid: true, productId: item.productId!, expiresAt: new Date(expires).toISOString(), inTrial: !!item.offerPhase?.freeTrial, willRenew: item.autoRenewingPlan?.autoRenewEnabled, environment: sub.testPurchase ? 'test' : 'production' };
}

export interface ServiceAccount {
  client_email: string;
  private_key: string;
}
type Fetch = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

const b64url = (b: Buffer | string) => Buffer.from(b).toString('base64url');

/** Play Developer API client: OAuth 2.0 service-account flow (RS256 assertion), token cached. */
export class GooglePlayClient implements PlayApi {
  private cached?: { token: string; until: number };
  constructor(
    private readonly sa: ServiceAccount,
    private readonly fetcher: Fetch = globalThis.fetch as unknown as Fetch,
    private readonly now: () => number = Date.now,
  ) {}

  /** The signed assertion exchanged for an access token (exported for tests). */
  assertion(): string {
    const iat = Math.floor(this.now() / 1000);
    const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claims = b64url(JSON.stringify({ iss: this.sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600 }));
    const sig = createSign('RSA-SHA256').update(`${head}.${claims}`).sign(this.sa.private_key);
    return `${head}.${claims}.${b64url(sig)}`;
  }

  private async accessToken(): Promise<string> {
    if (this.cached && this.cached.until > this.now()) return this.cached.token;
    const r = await this.fetcher('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: this.assertion() }).toString(),
    });
    if (!r.ok) throw new Error(`google_oauth_${r.status}`);
    const j = (await r.json()) as { access_token?: string; expires_in?: number };
    if (!j.access_token) throw new Error('google_oauth_no_token');
    this.cached = { token: j.access_token, until: this.now() + Math.max(60, (j.expires_in ?? 3600) - 120) * 1000 };
    return j.access_token;
  }

  async subscription(packageName: string, token: string): Promise<PlaySubscription | null> {
    const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(packageName)}/purchases/subscriptionsv2/tokens/${encodeURIComponent(token)}`;
    const r = await this.fetcher(url, { headers: { authorization: `Bearer ${await this.accessToken()}` } });
    // Play answers 400/404/410 for tokens it does not know or that belong to another app.
    if (r.status === 400 || r.status === 404 || r.status === 410) return null;
    if (!r.ok) throw new Error(`google_play_${r.status}`);
    return (await r.json()) as PlaySubscription;
  }
}

// ——— Route ———

export interface PurchaseVerification {
  apple?: { verifier: AppleTransactionVerifier; bundleId: string };
  google?: { api: PlayApi; packageName: string };
  /** Accept sandbox / licence-tester purchases (testing only). */
  allowTest: boolean;
}

const Body = z.union([
  z.object({ platform: z.literal('ios'), token: z.string().min(20).max(20_000) }).strict(),
  z.object({ platform: z.literal('android'), token: z.string().min(10).max(2_000) }).strict(),
]);

/**
 * `subscription` (never sent to the app) names the store subscription a valid
 * proof belongs to, so the gateway can give its AI allowance to one family only.
 */
export async function handleVerifyPurchase(raw: unknown, cfg: PurchaseVerification, now = new Date()): Promise<{ status: number; body: Record<string, unknown>; subscription?: string }> {
  const parsed = Body.safeParse(raw);
  if (!parsed.success) return { status: 400, body: { error: 'bad_request' } };
  const { platform, token } = parsed.data;
  if (platform === 'ios') {
    if (!cfg.apple) return { status: 501, body: { error: 'apple_not_configured' } };
    let tx: AppleTransaction;
    try {
      tx = await cfg.apple.verifier.verifyAndDecodeTransaction(token);
    } catch {
      return { status: 200, body: { valid: false, reason: 'bad_signature' } };
    }
    const v = appleVerdict(tx, cfg.apple.bundleId, now, cfg.allowTest);
    const id = tx.originalTransactionId ?? tx.transactionId;
    return { status: 200, body: { ...v }, ...(v.valid && id ? { subscription: `apple:${id}` } : {}) };
  }
  if (!cfg.google) return { status: 501, body: { error: 'google_not_configured' } };
  try {
    const v = playVerdict(await cfg.google.api.subscription(cfg.google.packageName, token), now, cfg.allowTest);
    return { status: 200, body: { ...v }, ...(v.valid ? { subscription: `google:${token}` } : {}) };
  } catch {
    return { status: 502, body: { error: 'store_unreachable' } };
  }
}

/** Builds the verification config from the environment; undefined when neither store is set up. */
export function purchaseVerificationFromEnv(env: NodeJS.ProcessEnv): PurchaseVerification | undefined {
  const allowTest = env.LEON_ALLOW_TEST_PURCHASES === '1';
  const cfg: PurchaseVerification = { allowTest };
  if (env.APPLE_ROOT_CA_FILES) {
    const roots = env.APPLE_ROOT_CA_FILES.split(',').map((f) => readFileSync(f.trim()));
    const bundleId = env.APPLE_BUNDLE_ID ?? 'app.leon.teacher';
    cfg.apple = { verifier: new AppleVerifier(roots, bundleId, env.APPLE_APP_ID ? Number(env.APPLE_APP_ID) : undefined, allowTest), bundleId };
  }
  if (env.GOOGLE_PLAY_SERVICE_ACCOUNT_FILE) {
    const sa = JSON.parse(readFileSync(env.GOOGLE_PLAY_SERVICE_ACCOUNT_FILE, 'utf8')) as ServiceAccount;
    cfg.google = { api: new GooglePlayClient(sa), packageName: env.ANDROID_PACKAGE ?? 'app.leon.teacher' };
  }
  return cfg.apple || cfg.google ? cfg : undefined;
}
