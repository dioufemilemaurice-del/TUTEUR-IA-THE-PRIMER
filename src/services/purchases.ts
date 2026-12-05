import { Platform } from 'react-native';

import { planByProduct, PLANS, withServerVerdict, type Entitlement, type PlanDef, type ServerVerdict } from '../core/commerce/plans';
import { adoptIssuedToken, authHeader } from './gatewayAuth';

/**
 * Store purchases for LEON Plus (D-049), through expo-iap (StoreKit 2 / Play
 * Billing). Only ever called from grown-up screens behind the parental gate.
 *
 * Honest by construction: prices, trial length and subscription state come
 * from the store. When the store is not reachable (web, a build whose products
 * are not set up yet), the paywall says so and sells nothing.
 *
 * When the family uses the publisher's gateway, every purchase and restore is
 * also checked there with the store (POST /v1/purchases/verify, D-053): the
 * signed StoreKit transaction or the Play token, nothing about the child.
 */

/** Asks the gateway to confirm a store proof with Apple / Google. */
export async function verifyOnGateway(gateway: string, token: string | null | undefined): Promise<ServerVerdict | 'unreachable' | undefined> {
  if (!token || !storeSupported()) return undefined;
  try {
    const r = await fetch(`${gateway.replace(/\/$/, '')}/v1/purchases/verify`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...authHeader() },
      body: JSON.stringify({ platform: Platform.OS === 'ios' ? 'ios' : 'android', token }),
    });
    // 404/501: this gateway does not verify purchases (not set up): the store's answer stands.
    if (r.status === 404 || r.status === 501) return undefined;
    if (!r.ok) return 'unreachable';
    const v = (await r.json()) as ServerVerdict & { deviceToken?: unknown };
    if (v?.valid === true) adoptIssuedToken(v.deviceToken);
    return typeof v?.valid === 'boolean' ? v : 'unreachable';
  } catch {
    return 'unreachable';
  }
}

export interface StoreProduct {
  productId: string;
  displayPrice: string;
  price?: number;
  currency?: string;
  /** Free-trial days the store will actually give this account (undefined = none offered). */
  trialDays?: number;
  offerToken?: string;
}

export type StoreState = { available: true; products: StoreProduct[] } | { available: false; reason: 'web' | 'not-set-up' | 'error' };

export type BuyResult = { ok: true; entitlement: Entitlement } | { ok: false; reason: 'cancelled' | 'unavailable' | 'error' | 'pending' };

type Iap = typeof import('expo-iap');
let iapP: Promise<Iap> | null = null;
const iap = async (): Promise<Iap> => {
  if (!iapP) {
    iapP = import('expo-iap').then(async (m) => {
      await m.initConnection();
      return m;
    });
    iapP.catch(() => (iapP = null));
  }
  return iapP;
};

const days = (p?: { unit?: string; value?: number } | null, count?: number | null) => {
  if (!p?.value) return undefined;
  const per = p.unit === 'day' ? 1 : p.unit === 'week' ? 7 : p.unit === 'month' ? 30 : p.unit === 'year' ? 365 : 0;
  return per ? per * p.value * (count || 1) : undefined;
};

export const storeSupported = () => Platform.OS === 'ios' || Platform.OS === 'android';

export async function loadStore(): Promise<StoreState> {
  if (!storeSupported()) return { available: false, reason: 'web' };
  try {
    const m = await iap();
    const raw = ((await m.fetchProducts({ skus: PLANS.map((p) => p.productId), type: 'subs' })) ?? []) as unknown as {
      id: string;
      displayPrice: string;
      price?: number | null;
      currency?: string;
      subscriptionOffers?: { paymentMode?: string | null; period?: { unit: string; value: number } | null; periodCount?: number | null; offerTokenAndroid?: string | null }[] | null;
    }[];
    const products = raw.map((p) => {
      const trial = p.subscriptionOffers?.find((o) => o.paymentMode === 'free-trial');
      const anyOffer = p.subscriptionOffers?.find((o) => o.offerTokenAndroid);
      return {
        productId: p.id,
        displayPrice: p.displayPrice,
        price: p.price ?? undefined,
        currency: p.currency,
        trialDays: trial ? days(trial.period, trial.periodCount) : undefined,
        offerToken: (trial?.offerTokenAndroid ?? anyOffer?.offerTokenAndroid) || undefined,
      };
    });
    return products.length ? { available: true, products } : { available: false, reason: 'not-set-up' };
  } catch {
    return { available: false, reason: 'error' };
  }
}

const toEntitlement = (p: { productId: string; transactionDate?: number; expirationDateIOS?: number | null; isAutoRenewing?: boolean }, trialDays?: number): Entitlement | undefined => {
  const plan = planByProduct(p.productId);
  if (!plan) return undefined;
  return {
    plan: plan.id,
    source: 'store',
    startedAt: new Date(p.transactionDate ?? Date.now()).toISOString(),
    expiresAt: p.expirationDateIOS ? new Date(p.expirationDateIOS).toISOString() : undefined,
    inTrial: trialDays ? true : undefined,
    willRenew: p.isAutoRenewing,
  };
};

export async function buy(plan: PlanDef, product: StoreProduct, gateway?: string | null): Promise<BuyResult> {
  if (!storeSupported()) return { ok: false, reason: 'unavailable' };
  let m: Iap;
  try {
    m = await iap();
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
  return new Promise<BuyResult>((resolve) => {
    let done = false;
    const finish = (r: BuyResult) => {
      if (done) return;
      done = true;
      ok.remove();
      err.remove();
      clearTimeout(timer);
      resolve(r);
    };
    const ok = m.purchaseUpdatedListener(async (purchase) => {
      if (purchase.productId !== plan.productId) return;
      if (purchase.purchaseState === 'pending') return finish({ ok: false, reason: 'pending' });
      await m.finishTransaction({ purchase, isConsumable: false }).catch(() => {});
      let e = toEntitlement(purchase as never, product.trialDays);
      if (e && gateway) e = withServerVerdict(e, await verifyOnGateway(gateway, purchase.purchaseToken), new Date());
      finish(e ? { ok: true, entitlement: e } : { ok: false, reason: 'error' });
    });
    const err = m.purchaseErrorListener((e) => finish({ ok: false, reason: e.code === m.ErrorCode.UserCancelled ? 'cancelled' : 'error' }));
    const timer = setTimeout(() => finish({ ok: false, reason: 'error' }), 5 * 60_000);
    m.requestPurchase({
      type: 'subs',
      request: {
        apple: { sku: plan.productId },
        google: { skus: [plan.productId], subscriptionOffers: product.offerToken ? [{ sku: plan.productId, offerToken: product.offerToken }] : undefined },
      },
    }).catch(() => finish({ ok: false, reason: 'error' }));
  });
}

/**
 * Purchases that complete later: an "Ask to Buy" approval, a pending payment
 * that clears, a purchase interrupted by the app closing. The store delivers
 * them on the next launch; this listener turns them into Plus (D-084).
 */
export function watchLatePurchases(onEntitlement: (e: Entitlement) => void, gateway: () => string | null | undefined): () => void {
  if (!storeSupported()) return () => {};
  let sub: { remove: () => void } | null = null;
  let stopped = false;
  void iap()
    .then((m) => {
      if (stopped) return;
      sub = m.purchaseUpdatedListener(async (purchase) => {
        if (purchase.purchaseState === 'pending' || !planByProduct(purchase.productId)) return;
        await m.finishTransaction({ purchase, isConsumable: false }).catch(() => {});
        let e = toEntitlement(purchase as never);
        const g = gateway();
        if (e && g) e = withServerVerdict(e, await verifyOnGateway(g, purchase.purchaseToken), new Date());
        if (e) onEntitlement(e);
      });
    })
    .catch(() => {});
  return () => {
    stopped = true;
    sub?.remove();
  };
}

/** The store's view of the family's subscription (restore on a new device, renewals, cancellations). */
export async function restore(gateway?: string | null): Promise<Entitlement | undefined | 'unavailable'> {
  if (!storeSupported()) return 'unavailable';
  try {
    const m = await iap();
    const subs = (await m.getActiveSubscriptions(PLANS.map((p) => p.productId))) as unknown as { productId: string; transactionDate?: number; expirationDateIOS?: number | null; willExpireSoon?: boolean; isActive?: boolean; autoRenewingAndroid?: boolean | null; purchaseToken?: string | null }[];
    const active = subs.find((s) => s.isActive !== false);
    const e = active ? toEntitlement({ ...active, isAutoRenewing: active.autoRenewingAndroid ?? undefined }) : undefined;
    return e && gateway ? withServerVerdict(e, await verifyOnGateway(gateway, active!.purchaseToken), new Date()) : e;
  } catch {
    return 'unavailable';
  }
}

/** Opens the store's own subscription management page (cancel, change plan). */
export async function manageSubscriptions(productId?: string): Promise<boolean> {
  if (!storeSupported()) return false;
  try {
    const m = await iap();
    await m.deepLinkToSubscriptions(Platform.OS === 'android' ? { skuAndroid: productId ?? PLANS[0]!.productId, packageNameAndroid: 'app.leon.teacher' } : undefined);
    return true;
  } catch {
    return false;
  }
}
