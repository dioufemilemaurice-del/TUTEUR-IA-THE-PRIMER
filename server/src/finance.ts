/**
 * LEON finance model (pure, no I/O). docs/FINANCE_MODEL.md is generated from
 * it by server/finance-report.ts.
 *
 * EVERY INPUT IS AN ASSUMPTION chosen to exercise the model, not a market
 * statistic and not a forecast. Replace them with measured numbers (store
 * reports, the cost dashboard at /v1/admin/costs, real churn) before using any
 * output for a decision. All money is in USD per month unless named otherwise.
 */

export interface FinanceInputs {
  /** Active users (free + paying). */
  users: number;
  /** Share of active users who pay (0–1). */
  conversionRate: number;
  /** Share of payers on the monthly plan; the rest are on the annual plan (0–1). */
  monthlyShare: number;
  monthlyPriceUsd: number;
  annualPriceUsd: number;
  /** Store commission on gross revenue (0.15 small-business / subscription year 2+, 0.30 standard). */
  storeCommission: number;
  /** Paid-AI spend per free user per month (the gateway caps free users at $0 by default). */
  aiCostPerFreeUserUsd: number;
  /** Paid-AI spend per paying user per month at today's provider prices. */
  aiCostPerPaidUserUsd: number;
  /** The gateway's per-subscription monthly cap: spend can never exceed it (server/src/costs.ts). */
  aiCapPerPaidUserUsd: number;
  /** Per active user per month. */
  storagePerUserUsd: number;
  bandwidthPerUserUsd: number;
  /** Per paying user per month (family sync is a Plus feature). */
  syncPerPaidUserUsd: number;
  fixedCostsUsd: number;
  /** Share of payers who stop each month (0–1), blended over monthly and annual plans. */
  monthlyChurn: number;
  /** Acquisition cost per new PAYING user. */
  cacPerPayerUsd: number;
  /** Multiplier on provider prices (2 = prices doubled). */
  providerPriceMultiplier: number;
  /** Cloud AI unavailable all month: no AI spend, children use the local fallback. */
  cloudOutage: boolean;
}

export interface FinanceOutputs {
  payers: number;
  freeUsers: number;
  /** Monthly recurring revenue before commission (annual plans counted as price / 12). */
  mrrUsd: number;
  netRevenueUsd: number;
  aiCostUsd: number;
  infraCostUsd: number;
  variableCostUsd: number;
  contributionUsd: number;
  /** Contribution as a share of net revenue; null when net revenue is 0. */
  contributionMargin: number | null;
  /** Contribution minus fixed costs. */
  operatingResultUsd: number;
  /** Contribution per payer per month, carrying the cost of the free users each payer supports. */
  contributionPerPayerUsd: number;
  /** contributionPerPayer / monthlyChurn; null when churn is 0. */
  ltvUsd: number | null;
  ltvToCac: number | null;
  /** Active users at which contribution covers the fixed costs, same mix; null when never (contribution ≤ 0). */
  breakEvenUsers: number | null;
}

/** Effective AI spend per paying user: price changes move usage cost, the gateway cap bounds it. */
export function effectiveAiPerPaid(i: Pick<FinanceInputs, 'aiCostPerPaidUserUsd' | 'aiCapPerPaidUserUsd' | 'providerPriceMultiplier' | 'cloudOutage'>): number {
  if (i.cloudOutage) return 0;
  return Math.min(i.aiCostPerPaidUserUsd * i.providerPriceMultiplier, i.aiCapPerPaidUserUsd);
}

export function simulate(i: FinanceInputs): FinanceOutputs {
  const payers = i.users * i.conversionRate;
  const freeUsers = i.users - payers;
  const arppu = i.monthlyShare * i.monthlyPriceUsd + (1 - i.monthlyShare) * (i.annualPriceUsd / 12);
  const mrrUsd = payers * arppu;
  const netRevenueUsd = mrrUsd * (1 - i.storeCommission);
  const aiFree = i.cloudOutage ? 0 : i.aiCostPerFreeUserUsd * i.providerPriceMultiplier;
  const aiCostUsd = freeUsers * aiFree + payers * effectiveAiPerPaid(i);
  const infraCostUsd = i.users * (i.storagePerUserUsd + i.bandwidthPerUserUsd) + payers * i.syncPerPaidUserUsd;
  const variableCostUsd = aiCostUsd + infraCostUsd;
  const contributionUsd = netRevenueUsd - variableCostUsd;
  const contributionPerPayerUsd = payers > 0 ? contributionUsd / payers : 0;
  const ltvUsd = i.monthlyChurn > 0 ? contributionPerPayerUsd / i.monthlyChurn : null;
  const perUser = i.users > 0 ? contributionUsd / i.users : 0;
  return {
    payers,
    freeUsers,
    mrrUsd,
    netRevenueUsd,
    aiCostUsd,
    infraCostUsd,
    variableCostUsd,
    contributionUsd,
    contributionMargin: netRevenueUsd > 0 ? contributionUsd / netRevenueUsd : null,
    operatingResultUsd: contributionUsd - i.fixedCostsUsd,
    contributionPerPayerUsd,
    ltvUsd,
    ltvToCac: ltvUsd !== null && i.cacPerPayerUsd > 0 ? ltvUsd / i.cacPerPayerUsd : null,
    breakEvenUsers: perUser > 0 ? Math.ceil(i.fixedCostsUsd / perUser) : null,
  };
}

/**
 * Base case. ASSUMPTIONS ONLY: placeholders for the publisher to replace.
 * The monthly test prices ($9.99, $14.99) come from the brief; the annual
 * prices are assumed at half of 12 monthly payments.
 */
export const BASE: FinanceInputs = {
  users: 10_000,
  conversionRate: 0.05,
  monthlyShare: 0.5,
  monthlyPriceUsd: 9.99,
  annualPriceUsd: 59.99,
  storeCommission: 0.15,
  aiCostPerFreeUserUsd: 0,
  aiCostPerPaidUserUsd: 0.9,
  aiCapPerPaidUserUsd: 1.5,
  storagePerUserUsd: 0.002,
  bandwidthPerUserUsd: 0.01,
  syncPerPaidUserUsd: 0.005,
  fixedCostsUsd: 3000,
  monthlyChurn: 0.06,
  cacPerPayerUsd: 20,
  providerPriceMultiplier: 1,
  cloudOutage: false,
};

export const USER_SCALES = [1_000, 10_000, 100_000, 1_000_000];
export const CONVERSIONS = [0.02, 0.05, 0.08];
/** Monthly test price → assumed annual price (half of 12 months). */
export const PRICE_POINTS: { monthly: number; annual: number }[] = [
  { monthly: 9.99, annual: 59.99 },
  { monthly: 14.99, annual: 89.99 },
];
export const COMMISSIONS = [0.15, 0.3];

export interface Scenario {
  name: string;
  inputs: FinanceInputs;
}

export function stressScenarios(base: FinanceInputs = { ...BASE, users: 100_000 }): Scenario[] {
  return [
    { name: 'Base', inputs: base },
    { name: 'Provider prices ×2', inputs: { ...base, providerPriceMultiplier: 2 } },
    { name: 'Provider prices ×2, no cap (counterfactual)', inputs: { ...base, providerPriceMultiplier: 2, aiCapPerPaidUserUsd: Number.POSITIVE_INFINITY } },
    { name: 'Cloud outage all month (local fallback)', inputs: { ...base, cloudOutage: true } },
    { name: '30 % store commission', inputs: { ...base, storeCommission: 0.3 } },
    { name: 'Churn doubled (12 %/month)', inputs: { ...base, monthlyChurn: 0.12 } },
    { name: 'Free users get $0.10/month of AI', inputs: { ...base, aiCostPerFreeUserUsd: 0.1 } },
  ];
}

// ——— Report (markdown tables) ———

const usd = (n: number | null) => {
  if (n === null) return 'n/a';
  const a = Math.abs(n);
  const digits = a > 0 && a < 0.1 ? 3 : a < 100 ? 2 : 0;
  return `${n < 0 ? '−' : ''}$${a.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits })}`;
};
const pct = (n: number | null) => (n === null ? 'n/a' : `${(n * 100).toFixed(1)} %`);
const ratio = (n: number | null) => (n === null ? 'n/a' : n.toFixed(1));
const int = (n: number | null) => (n === null ? 'never' : Math.round(n).toLocaleString('en-US'));

function table(head: string[], rows: string[][]): string {
  return [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
}

export function renderReport(base: FinanceInputs = BASE): string {
  const out: string[] = [];
  out.push('# LEON finance model');
  out.push('');
  out.push('> Generated by `server/finance-report.ts` from `server/src/finance.ts` (pure, unit-tested). Do not edit by hand; re-run the script.');
  out.push('>');
  out.push('> **Every number below is computed from ASSUMPTIONS listed in the first table. None is a market statistic, a benchmark or a forecast.** Replace the assumptions with measured data (store reports, `/v1/admin/costs`, observed churn and acquisition cost) before using any result.');
  out.push('');
  out.push('## Assumptions');
  out.push('');
  out.push(
    table(
      ['Input (assumption)', 'Base value', 'Notes'],
      [
        ['Active users', int(base.users), 'Varied: 1k, 10k, 100k, 1M'],
        ['Conversion to paid', pct(base.conversionRate), 'Varied: 2 %, 5 %, 8 %'],
        ['Plan mix (monthly / annual)', `${pct(base.monthlyShare)} / ${pct(1 - base.monthlyShare)}`, 'Assumption'],
        ['Monthly price (test)', usd(base.monthlyPriceUsd), 'Test prices $9.99 and $14.99 (brief)'],
        ['Annual price (test)', usd(base.annualPriceUsd), 'Assumed half of 12 monthly payments ($59.99 / $89.99)'],
        ['Store commission', pct(base.storeCommission), 'Varied: 15 % and 30 %'],
        ['Paid-AI cost per free user / month', usd(base.aiCostPerFreeUserUsd), 'Gateway default: free plan cap $0'],
        ['Paid-AI cost per paying user / month', usd(base.aiCostPerPaidUserUsd), 'Assumed usage at today’s prices'],
        ['Paid-AI cap per subscription / month', usd(base.aiCapPerPaidUserUsd), 'Gateway default (LEON_BUDGET_PLANS_JSON)'],
        ['Storage per user / month', usd(base.storagePerUserUsd), 'Assumption'],
        ['Bandwidth per user / month', usd(base.bandwidthPerUserUsd), 'Assumption'],
        ['Sync per paying user / month', usd(base.syncPerPaidUserUsd), 'Assumption'],
        ['Fixed costs / month', usd(base.fixedCostsUsd), 'Assumption: hosting, monitoring, store accounts; no salaries'],
        ['Monthly churn of payers', pct(base.monthlyChurn), 'Assumption, blended over plans'],
        ['CAC per paying user', usd(base.cacPerPayerUsd), 'Assumption'],
      ],
    ),
  );
  out.push('');
  out.push('Definitions: MRR = payers × (monthly share × monthly price + annual share × annual price ÷ 12). Net revenue = MRR × (1 − commission). Contribution = net revenue − AI − storage − bandwidth − sync. LTV = contribution per payer per month ÷ monthly churn. Break-even users = fixed costs ÷ contribution per active user (same mix).');
  out.push('');

  out.push(`## Scale × conversion (monthly ${usd(base.monthlyPriceUsd)}, annual ${usd(base.annualPriceUsd)}, commission ${pct(base.storeCommission)})`);
  out.push('');
  const rows: string[][] = [];
  for (const users of USER_SCALES)
    for (const c of CONVERSIONS) {
      const o = simulate({ ...base, users, conversionRate: c });
      rows.push([int(users), pct(c), int(o.payers), usd(o.mrrUsd), usd(o.netRevenueUsd), usd(o.variableCostUsd), usd(o.contributionUsd), pct(o.contributionMargin), usd(o.operatingResultUsd), usd(o.ltvUsd), ratio(o.ltvToCac)]);
    }
  out.push(table(['Users', 'Conversion', 'Payers', 'MRR', 'Net revenue', 'Variable costs', 'Contribution', 'Margin', 'After fixed costs', 'LTV', 'LTV/CAC'], rows));
  out.push('');

  out.push(`## Price × commission × conversion: break-even users (fixed costs ${usd(base.fixedCostsUsd)}/month)`);
  out.push('');
  const be: string[][] = [];
  for (const p of PRICE_POINTS)
    for (const k of COMMISSIONS) {
      const r = [usd(p.monthly), usd(p.annual), pct(k)];
      for (const c of CONVERSIONS) r.push(int(simulate({ ...base, monthlyPriceUsd: p.monthly, annualPriceUsd: p.annual, storeCommission: k, conversionRate: c }).breakEvenUsers));
      const mid = simulate({ ...base, monthlyPriceUsd: p.monthly, annualPriceUsd: p.annual, storeCommission: k });
      r.push(usd(mid.ltvUsd), ratio(mid.ltvToCac));
      be.push(r);
    }
  out.push(table(['Monthly', 'Annual', 'Commission', ...CONVERSIONS.map((c) => `Break-even @ ${pct(c)}`), `LTV @ ${pct(base.conversionRate)}`, `LTV/CAC @ ${pct(base.conversionRate)}`], be));
  out.push('');

  const stress = stressScenarios({ ...base, users: 100_000 });
  out.push(`## Stress tests (${int(100_000)} users, ${pct(base.conversionRate)} conversion, ${usd(base.monthlyPriceUsd)})`);
  out.push('');
  out.push(
    table(
      ['Scenario', 'AI cost', 'Variable costs', 'Contribution', 'Margin', 'After fixed costs', 'LTV', 'LTV/CAC', 'Break-even users'],
      stress.map((s) => {
        const o = simulate(s.inputs);
        return [s.name, usd(o.aiCostUsd), usd(o.variableCostUsd), usd(o.contributionUsd), pct(o.contributionMargin), usd(o.operatingResultUsd), usd(o.ltvUsd), ratio(o.ltvToCac), int(o.breakEvenUsers)];
      }),
    ),
  );
  out.push('');
  out.push('Reading the stress tests:');
  out.push('- **Provider prices ×2**: usage cost doubles, but the gateway’s per-subscription cap bounds the publisher’s AI spend per payer; past the cap a family’s requests use the local fallback instead. The counterfactual row shows the same price rise without the cap.');
  out.push('- **Cloud outage**: AI spend is zero for the month; the child keeps learning with the deterministic engine, library stories, the device voice and on-device recognition. Revenue is unchanged in this model (it assumes no refunds or churn from the outage, an assumption).');
  out.push('- **Free users get AI**: shows why the free plan cap defaults to $0: every free user’s AI cost is carried by the payers.');
  out.push('');
  return out.join('\n');
}
