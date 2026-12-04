import { describe, expect, it } from 'vitest';

import { allows, annualSaving, canOpenBookLevel, FEATURE_ROWS, hasPlus, maxProfiles, perMonth, PLANS, renewalText, shouldOfferAfterFirstLesson, trialTimeline, withServerVerdict, type Entitlement } from '../../src/core/commerce/plans';

const now = new Date('2026-12-04T10:00:00Z');
const plus = (o: Partial<Entitlement> = {}): Entitlement => ({ plan: 'plus-annual', source: 'store', startedAt: '2026-12-01T00:00:00Z', expiresAt: '2027-12-01T00:00:00Z', ...o });

describe('LEON Plus', () => {
  it('never puts learning behind the paywall', () => {
    expect(FEATURE_ROWS.filter((r) => r.feature === 'learning').every((r) => r.free)).toBe(true);
    expect(FEATURE_ROWS.filter((r) => r.feature !== 'learning').every((r) => !r.free)).toBe(true);
    expect(canOpenBookLevel(1, undefined, now)).toBe(true);
    expect(canOpenBookLevel(2, undefined, now)).toBe(false);
  });

  it('grants features while the period runs, and stops after it', () => {
    expect(hasPlus(plus(), now)).toBe(true);
    expect(hasPlus(plus({ expiresAt: '2026-12-03T00:00:00Z' }), now)).toBe(false);
    expect(allows('printables', plus(), now)).toBe(true);
    expect(allows('family-sync', plus(), now)).toBe(false);
    expect(allows('family-sync', plus({ plan: 'plus-family' }), now)).toBe(true);
    expect(maxProfiles(undefined, now)).toBe(1);
    expect(maxProfiles(plus(), now)).toBe(2);
    expect(maxProfiles(plus({ plan: 'plus-family' }), now)).toBe(4);
  });

  it('shows a trial timeline with a reminder two days before the first charge', () => {
    const t = trialTimeline(new Date(2026, 11, 4, 9), 7);
    expect(t.reminder.getDate()).toBe(9);
    expect(t.charge.getDate()).toBe(11);
  });

  it('computes prices only from store numbers', () => {
    expect(perMonth(59.99, 'EUR', 'fr-FR')).toMatch(/4,99/);
    expect(perMonth(undefined, 'EUR', 'fr-FR')).toBeUndefined();
    expect(annualSaving(9.99, 59.99)).toBe(50);
    expect(annualSaving(5, 70)).toBeUndefined();
  });

  it('offers itself after the first lesson only once, and never to subscribers', () => {
    expect(shouldOfferAfterFirstLesson({}, now)).toBe(true);
    expect(shouldOfferAfterFirstLesson({ paywallSeenAt: '2026-12-04T09:00:00Z' }, now)).toBe(false);
    expect(shouldOfferAfterFirstLesson({ entitlement: plus() }, now)).toBe(false);
  });

  it('discloses renewal and cancellation in every language', () => {
    for (const l of ['en-US', 'fr-FR', 'es-ES', 'pt-BR'] as const) expect(renewalText(l, 7, 'X').length).toBeGreaterThan(120);
    expect(PLANS.every((p) => p.productId.startsWith('app.leon.teacher.'))).toBe(true);
  });
});

describe('gateway receipt check (D-053)', () => {
  const now = new Date('2026-12-04T12:00:00Z');
  const e: Entitlement = { plan: 'plus-monthly', source: 'store', startedAt: '2026-12-04T11:00:00.000Z', willRenew: true };
  it('a refusal removes Plus, a confirmation brings the store dates, no answer keeps the device view', () => {
    expect(withServerVerdict(e, { valid: false, reason: 'revoked' }, now)).toBeUndefined();
    expect(withServerVerdict(e, { valid: true, productId: 'app.leon.teacher.plus.annual', expiresAt: '2026-12-11T12:00:00.000Z', inTrial: true }, now)).toEqual({ ...e, plan: 'plus-annual', expiresAt: '2026-12-11T12:00:00.000Z', inTrial: true, willRenew: true, verifiedAt: now.toISOString() });
    expect(withServerVerdict(e, { valid: true, productId: 'unknown', expiresAt: '2027-01-01T00:00:00.000Z', inTrial: false }, now)).toBeUndefined();
    expect(withServerVerdict(e, 'unreachable', now)).toBe(e);
    expect(withServerVerdict(e, undefined, now)).toBe(e);
  });
});
