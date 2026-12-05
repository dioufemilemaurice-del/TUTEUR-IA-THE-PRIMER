import { tr, type Locale } from '../types';

/**
 * LEON Plus (D-049): what is free, what a subscription adds, and the trial
 * timeline shown on the paywall. Pure logic, tested.
 *
 * The rule that keeps this honest for 4–7-year-olds: **learning is never
 * behind the paywall.** Every reading and maths lesson, the daily path, the
 * decodable practice books, the games, songs and tracing stay free forever.
 * Plus adds extras around the learning: the whole open library, printable
 * sheets, more child profiles, family sync, and the connected features that
 * cost the publisher money (natural voice, cloud read-aloud scoring, new AI
 * stories). Prices are never written here: they come from the store at run
 * time, in the parent's currency.
 */

export type PlanId = 'plus-monthly' | 'plus-annual' | 'plus-family';

export interface PlanDef {
  id: PlanId;
  /** Store product ids (set up by the publisher in App Store Connect / Play Console). */
  productId: string;
  period: 'month' | 'year';
  /** Up to 4 child profiles and family sync. */
  family: boolean;
  /** Free days before the first charge; the store's introductory offer must match. */
  trialDays: number;
}

export const PLANS: PlanDef[] = [
  { id: 'plus-annual', productId: 'app.leon.teacher.plus.annual', period: 'year', family: false, trialDays: 7 },
  { id: 'plus-monthly', productId: 'app.leon.teacher.plus.monthly', period: 'month', family: false, trialDays: 7 },
  { id: 'plus-family', productId: 'app.leon.teacher.plus.family', period: 'year', family: true, trialDays: 7 },
];

export const planById = (id: PlanId) => PLANS.find((p) => p.id === id)!;
export const planByProduct = (productId: string) => PLANS.find((p) => p.productId === productId);

export type Feature = 'all-books' | 'printables' | 'profiles' | 'family-sync' | 'natural-voice' | 'cloud-speech' | 'ai-stories';

/** Shared-reading levels open without Plus (level 1 holds about a fifth of the library). */
export const FREE_OPEN_LEVELS = [1];
export const FREE_PROFILES = 1;
export const PLUS_PROFILES = 2;
export const FAMILY_PROFILES = 4;

export interface Entitlement {
  plan: PlanId;
  /** 'store': confirmed by the App Store / Play; 'demo': a tester unlock in demo mode, labelled as such. */
  source: 'store' | 'demo';
  startedAt: string;
  /** End of the current paid or trial period, when the store says it. */
  expiresAt?: string;
  inTrial?: boolean;
  /** The parent cancelled auto-renew: access continues until expiresAt. */
  willRenew?: boolean;
  /** When the publisher's gateway last confirmed it with the store (D-053). */
  verifiedAt?: string;
  /** When this device last asked the store about it (renewal, expiry, refund, revocation). */
  checkedAt?: string;
}

/** What POST /v1/purchases/verify answers (server/src/purchases.ts). */
export type ServerVerdict =
  | { valid: true; productId: string; expiresAt: string; inTrial: boolean; willRenew?: boolean }
  | { valid: false; reason: string };

/**
 * Combines the device's store answer with the gateway's check. A refusal
 * wins (no Plus); a confirmation brings the store's own dates. When no
 * gateway is set up, or it cannot be reached, the device's answer stands.
 */
export function withServerVerdict(e: Entitlement, v: ServerVerdict | 'unreachable' | undefined, now: Date): Entitlement | undefined {
  if (!v || v === 'unreachable') return e;
  if (!v.valid) return undefined;
  const plan = planByProduct(v.productId);
  if (!plan) return undefined;
  return { ...e, plan: plan.id, expiresAt: v.expiresAt, inTrial: v.inTrial || undefined, willRenew: v.willRenew ?? e.willRenew, verifiedAt: now.toISOString() };
}

/**
 * Offline policy (D-084): a subscription the store confirmed stays on for
 * GRACE_DAYS past its end date while it is set to renew, so a family offline
 * on renewal day (or in the store's own billing-retry period) is not cut off.
 * The next time the store can be asked, its answer replaces this guess:
 * renewed, expired, refunded or revoked.
 */
export const GRACE_DAYS = 3;
const DAY_MS = 86_400_000;

export type EntitlementState = 'none' | 'trial' | 'active' | 'ending' | 'grace' | 'expired';

export function entitlementState(e: Entitlement | undefined, now: Date): EntitlementState {
  if (!e) return 'none';
  if (!e.expiresAt) return 'active';
  const end = new Date(e.expiresAt).getTime();
  if (end > now.getTime()) return e.inTrial ? 'trial' : e.willRenew === false ? 'ending' : 'active';
  if (e.source === 'store' && e.willRenew !== false && now.getTime() < end + GRACE_DAYS * DAY_MS) return 'grace';
  return 'expired';
}

export function hasPlus(e: Entitlement | undefined, now: Date): boolean {
  const st = entitlementState(e, now);
  return st !== 'none' && st !== 'expired';
}

/** Ask the store again: at least daily, and as soon as the period has ended. */
export function needsStoreCheck(e: Entitlement | undefined, now: Date): boolean {
  if (!e || e.source !== 'store') return false;
  if (e.expiresAt && new Date(e.expiresAt).getTime() <= now.getTime()) return true;
  return !e.checkedAt || now.getTime() - new Date(e.checkedAt).getTime() > DAY_MS;
}

/**
 * Applies the store's fresh answer. `undefined` means the store has no active
 * subscription any more (expired, refunded, revoked): Plus ends, and nothing
 * the child made or learned is touched. 'unavailable' (offline) keeps what we had.
 */
export function applyStoreCheck(e: Entitlement | undefined, fresh: Entitlement | undefined | 'unavailable', now: Date): Entitlement | undefined {
  if (!e || e.source !== 'store') return e;
  if (fresh === 'unavailable') return e;
  if (!fresh) return undefined;
  return { ...fresh, checkedAt: now.toISOString() };
}

export function allows(feature: Feature, e: Entitlement | undefined, now: Date): boolean {
  if (!hasPlus(e, now)) return false;
  if (feature === 'family-sync') return planById(e!.plan).family;
  return true;
}

export function maxProfiles(e: Entitlement | undefined, now: Date): number {
  if (!hasPlus(e, now)) return FREE_PROFILES;
  return planById(e!.plan).family ? FAMILY_PROFILES : PLUS_PROFILES;
}

export function canOpenBookLevel(level: number, e: Entitlement | undefined, now: Date): boolean {
  return FREE_OPEN_LEVELS.includes(level) || hasPlus(e, now);
}

/** Today → reminder two days before the first charge → first charge. Dates only. */
export function trialTimeline(start: Date, trialDays: number): { today: Date; reminder: Date; charge: Date } {
  const day = (n: number) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + n, 12);
  return { today: day(0), reminder: day(Math.max(0, trialDays - 2)), charge: day(trialDays) };
}

/** "€4.99 / month" from a store yearly price, in the store's currency. Undefined when the store gave no number. */
export function perMonth(price: number | undefined, currency: string | undefined, locale: Locale): string | undefined {
  if (price === undefined || !currency || !Number.isFinite(price)) return undefined;
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(Math.floor((price / 12) * 100) / 100);
  } catch {
    return undefined;
  }
}

/** Savings of the annual plan against 12 monthly payments, in whole percent; undefined if not computable or not a saving. */
export function annualSaving(monthly: number | undefined, annual: number | undefined): number | undefined {
  if (!monthly || !annual || monthly <= 0) return undefined;
  const s = Math.round((1 - annual / (monthly * 12)) * 100);
  return s > 0 ? s : undefined;
}

/**
 * When the paywall may open by itself: once, to the grown-up, after the first
 * finished lesson; later only when a grown-up taps a Plus feature or opens
 * "LEON Plus" in the parent space. Never to a child, never on a timer.
 */
export function shouldOfferAfterFirstLesson(h: { entitlement?: Entitlement; paywallSeenAt?: string }, now: Date): boolean {
  return !hasPlus(h.entitlement, now) && !h.paywallSeenAt;
}

export const FEATURE_ROWS: { feature: Feature | 'learning'; free: boolean; text: Record<'en' | 'fr' | 'es' | 'pt', string> }[] = [
  { feature: 'learning', free: true, text: { en: 'Every reading and maths lesson, the daily path, games, songs, tracing', fr: 'Toutes les leçons de lecture et de maths, le parcours du jour, jeux, chansons, tracé', es: 'Todas las lecciones de lectura y mates, el camino del día, juegos, canciones, trazos', pt: 'Todas as lições de leitura e matemática, a trilha do dia, jogos, músicas, traçado' } },
  { feature: 'learning', free: true, text: { en: '2,960 little practice books', fr: '2 960 petits livres d’entraînement', es: '2.960 libritos de práctica', pt: '2.960 livrinhos de prática' } },
  { feature: 'all-books', free: false, text: { en: 'The whole “We read together” library, all levels', fr: 'Toute la bibliothèque « On lit ensemble », tous les niveaux', es: 'Toda la biblioteca «Leemos juntos», todos los niveles', pt: 'Toda a biblioteca “Lemos juntos”, todos os níveis' } },
  { feature: 'printables', free: false, text: { en: 'Printable sheets: letters to trace, word cards, mini-books', fr: 'Fiches à imprimer : lettres à tracer, cartes de mots, mini-livres', es: 'Fichas para imprimir: letras, tarjetas, minilibros', pt: 'Folhas para imprimir: letras, cartas, minilivros' } },
  { feature: 'profiles', free: false, text: { en: 'A second child profile (up to 4 with Family)', fr: 'Un deuxième profil enfant (jusqu’à 4 avec Famille)', es: 'Un segundo perfil infantil (hasta 4 con Familia)', pt: 'Um segundo perfil infantil (até 4 com Família)' } },
  { feature: 'family-sync', free: false, text: { en: 'Family plan: the same progress on every family device', fr: 'Formule Famille : la même progression sur tous les appareils', es: 'Plan Familia: el mismo progreso en todos los dispositivos', pt: 'Plano Família: o mesmo progresso em todos os aparelhos' } },
  { feature: 'natural-voice', free: false, text: { en: 'Connected mode: natural voice for books, new stories, cloud read-aloud scoring', fr: 'Mode connecté : voix naturelle des livres, nouvelles histoires, évaluation de la lecture en ligne', es: 'Modo conectado: voz natural, historias nuevas, evaluación de lectura en línea', pt: 'Modo conectado: voz natural, histórias novas, avaliação de leitura on-line' } },
];

export const featureText = (row: (typeof FEATURE_ROWS)[number], locale: Locale) => row.text[locale.slice(0, 2) as 'en'];

export function planName(id: PlanId, locale: Locale): string {
  if (id === 'plus-monthly') return tr(locale, { en: 'Monthly', fr: 'Mensuel', es: 'Mensual', pt: 'Mensal' });
  if (id === 'plus-annual') return tr(locale, { en: 'Yearly', fr: 'Annuel', es: 'Anual', pt: 'Anual' });
  return tr(locale, { en: 'Family (yearly)', fr: 'Famille (annuel)', es: 'Familia (anual)', pt: 'Família (anual)' });
}

/** The store's required renewal disclosure, shown under the buy button. */
export function renewalText(locale: Locale, trialDays: number, charge: string): string {
  const first = trialDays > 0
    ? tr(locale, { en: `Free for ${trialDays} days, then ${charge}.`, fr: `Gratuit pendant ${trialDays} jours, puis ${charge}.`, es: `Gratis ${trialDays} días, después ${charge}.`, pt: `Grátis por ${trialDays} dias, depois ${charge}.` })
    : tr(locale, { en: `${charge}.`, fr: `${charge}.`, es: `${charge}.`, pt: `${charge}.` });
  const rest = tr(locale, {
    en: 'Renews automatically until cancelled. Cancel any time, at least 24 hours before the end of the period, in your App Store or Google Play account settings.' + (trialDays > 0 ? ' No charge if you cancel during the trial.' : ''),
    fr: 'Renouvellement automatique jusqu’à résiliation. Résiliez à tout moment, au moins 24 heures avant la fin de la période, dans les réglages de votre compte App Store ou Google Play.' + (trialDays > 0 ? ' Aucun prélèvement si vous résiliez pendant l’essai.' : ''),
    es: 'Se renueva automáticamente hasta que se cancele. Cancele cuando quiera, al menos 24 horas antes del final del periodo, en los ajustes de su cuenta de App Store o Google Play.' + (trialDays > 0 ? ' Sin cargo si cancela durante la prueba.' : ''),
    pt: 'Renova automaticamente até ser cancelado. Cancele quando quiser, pelo menos 24 horas antes do fim do período, nas configurações da sua conta App Store ou Google Play.' + (trialDays > 0 ? ' Sem cobrança se cancelar durante o teste.' : ''),
  });
  return `${first} ${rest}`;
}
