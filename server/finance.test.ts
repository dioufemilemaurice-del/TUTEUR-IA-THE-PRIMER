import { describe, expect, it } from 'vitest';

import { BASE, effectiveAiPerPaid, renderReport, simulate, stressScenarios, type FinanceInputs } from './src/finance';

/** Arithmetic of the finance model, checked by hand on round numbers. */

const simple: FinanceInputs = {
  users: 1000,
  conversionRate: 0.1,
  monthlyShare: 1,
  monthlyPriceUsd: 10,
  annualPriceUsd: 60,
  storeCommission: 0.3,
  aiCostPerFreeUserUsd: 0,
  aiCostPerPaidUserUsd: 1,
  aiCapPerPaidUserUsd: 1.5,
  storagePerUserUsd: 0.01,
  bandwidthPerUserUsd: 0.01,
  syncPerPaidUserUsd: 0.1,
  fixedCostsUsd: 1000,
  monthlyChurn: 0.05,
  cacPerPayerUsd: 50,
  providerPriceMultiplier: 1,
  cloudOutage: false,
};

describe('finance model', () => {
  it('MRR, net revenue, contribution, LTV, LTV/CAC and break-even on round numbers', () => {
    const o = simulate(simple);
    expect(o.payers).toBe(100);
    expect(o.mrrUsd).toBeCloseTo(1000, 9); // 100 × $10
    expect(o.netRevenueUsd).toBeCloseTo(700, 9); // −30 %
    expect(o.aiCostUsd).toBeCloseTo(100, 9); // 100 × $1
    expect(o.infraCostUsd).toBeCloseTo(1000 * 0.02 + 100 * 0.1, 9); // 30
    expect(o.contributionUsd).toBeCloseTo(570, 9);
    expect(o.contributionMargin).toBeCloseTo(570 / 700, 9);
    expect(o.operatingResultUsd).toBeCloseTo(-430, 9);
    expect(o.contributionPerPayerUsd).toBeCloseTo(5.7, 9);
    expect(o.ltvUsd).toBeCloseTo(114, 9); // 5.7 / 0.05
    expect(o.ltvToCac).toBeCloseTo(2.28, 9);
    // $0.57 contribution per active user → 1000 / 0.57 = 1754.4 → 1755 users.
    expect(o.breakEvenUsers).toBe(1755);
    expect(simulate({ ...simple, users: o.breakEvenUsers! }).operatingResultUsd).toBeGreaterThanOrEqual(0);
  });

  it('annual plans count as price / 12', () => {
    expect(simulate({ ...simple, monthlyShare: 0 }).mrrUsd).toBeCloseTo(100 * 5, 9);
    expect(simulate({ ...simple, monthlyShare: 0.5 }).mrrUsd).toBeCloseTo(100 * 7.5, 9);
  });

  it('a 2× provider price rise is bounded by the per-subscription cap; an outage costs no AI', () => {
    expect(effectiveAiPerPaid({ ...simple, providerPriceMultiplier: 2 })).toBe(1.5);
    expect(effectiveAiPerPaid({ ...simple, aiCostPerPaidUserUsd: 0.5, providerPriceMultiplier: 2 })).toBe(1);
    expect(simulate({ ...simple, cloudOutage: true }).aiCostUsd).toBe(0);
    expect(simulate({ ...simple, aiCostPerFreeUserUsd: 0.1, providerPriceMultiplier: 2 }).aiCostUsd).toBeCloseTo(900 * 0.2 + 100 * 1.5, 9);
  });

  it('reports "never" when contribution does not cover costs, and n/a without churn', () => {
    const loss = simulate({ ...simple, monthlyPriceUsd: 1 });
    expect(loss.contributionUsd).toBeLessThan(0);
    expect(loss.breakEvenUsers).toBeNull();
    expect(simulate({ ...simple, monthlyChurn: 0 }).ltvUsd).toBeNull();
    expect(simulate({ ...simple, users: 0 }).contributionMargin).toBeNull();
  });

  it('the stress scenarios move in the expected direction', () => {
    const [base, doubled, uncapped, outage, commission, churn] = stressScenarios().map((s) => simulate(s.inputs));
    expect(doubled!.contributionUsd).toBeLessThan(base!.contributionUsd);
    expect(uncapped!.contributionUsd).toBeLessThan(doubled!.contributionUsd);
    expect(outage!.aiCostUsd).toBe(0);
    expect(commission!.netRevenueUsd).toBeLessThan(base!.netRevenueUsd);
    expect(churn!.ltvUsd).toBeCloseTo(base!.ltvUsd! / 2, 9);
  });

  it('the report labels its inputs as assumptions and covers every scale, rate and stress case', () => {
    const md = renderReport(BASE);
    expect(md).toMatch(/ASSUMPTIONS/);
    expect(md).toMatch(/None is a market statistic/);
    for (const u of ['1,000', '10,000', '100,000', '1,000,000']) expect(md).toContain(`| ${u} |`);
    for (const c of ['2.0 %', '5.0 %', '8.0 %', '15.0 %', '30.0 %', '$9.99', '$14.99']) expect(md).toContain(c);
    for (const s of ['Provider prices ×2', 'Cloud outage', 'Break-even']) expect(md).toContain(s);
  });
});
