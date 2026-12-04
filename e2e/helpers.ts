import { expect, type Page } from '@playwright/test';

/** Shared steps for the e2e specs: speech stub, parental gate, the Duolingo-style onboarding (D-050). */

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

export async function stubSpeech(page: Page) {
  await page.addInitScript(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    (window as unknown as { __spoken: string[] }).__spoken = [];
    synth.speak = (u: SpeechSynthesisUtterance) => {
      (window as unknown as { __spoken: string[] }).__spoken.push(u.text);
      setTimeout(() => u.onstart?.(new Event('start') as SpeechSynthesisEvent), 5);
      setTimeout(() => u.onend?.(new Event('end') as SpeechSynthesisEvent), Math.max(120, u.text.length * 12));
    };
    synth.cancel = () => {};
  });
}

export async function passGate(page: Page) {
  const q = await page.getByText(/(What is \w+ times \w+\?|Combien font \d+ fois \d+|Cuánto es \d+ por \d+|Quanto é \d+ vezes \d+)/).textContent();
  const [, a, b] = /(?:What is|Combien font|Cuánto es|Quanto é) (\w+) (?:times|fois|por|vezes) (\w+)/.exec(q ?? '')!;
  const num = (w: string) => (/^\d+$/.test(w) ? Number(w) : WORDS.indexOf(w));
  for (const d of String(num(a!) * num(b!))) await page.getByTestId(`key-${d}`).click();
}

export interface OnboardOptions {
  lang?: 'en' | 'fr' | 'es' | 'pt';
  name?: string;
  age?: '4-5' | '6-7';
  level?: 'new' | 'letters' | 'words' | 'sentences';
  subject?: 'reading' | 'math';
  daily?: 5 | 10 | 15 | 20;
  /** Called on named steps (for screenshots / audits). */
  at?: (step: string) => Promise<void>;
}

/** From /setup to the child's studio. */
export async function onboard(page: Page, o: OnboardOptions = {}) {
  const at = o.at ?? (async () => {});
  const cont = () => page.getByTestId('setup-continue').click();
  await expect(page.getByTestId('ask-course')).toBeVisible();
  await page.getByTestId(`lang-${o.lang ?? 'en'}`).click();
  await at('course');
  await cont();
  await page.getByTestId('why-school').click();
  await at('why');
  await cont();
  await expect(page.getByTestId('parent-gate')).toBeVisible();
  await at('gate');
  await passGate(page);
  await expect(page.getByTestId('consent-continue')).toBeVisible();
  await at('privacy');
  await page.getByTestId('consent-continue').click();
  if (o.name) await page.getByTestId('child-name').fill(o.name);
  await page.getByTestId(`age-${o.age ?? '4-5'}`).click();
  await at('child');
  await cont();
  await page.getByTestId(`level-${o.level ?? 'letters'}`).click();
  await at('level');
  await cont();
  await page.getByTestId(`goal-${o.subject ?? 'reading'}`).click();
  await at('subject');
  await cont();
  await page.getByTestId(`daily-goal-${o.daily ?? 10}`).click();
  await at('daily');
  await cont();
  await expect(page.getByTestId('setup-plan')).toBeVisible();
  await at('plan');
  await cont();
  await at('reminder');
  await page.getByTestId('setup-skip').click();
  await expect(page.getByTestId('handoff-go')).toBeVisible();
  await at('handoff');
  await page.getByTestId('handoff-go').click();
  await expect(page.getByTestId('studio-done')).toBeVisible({ timeout: 20_000 });
}

/** After the first lesson: hand back → gate → results → (paywall once → "Not now") → Today. */
export async function finishFirstSteps(page: Page, at: (step: string) => Promise<void> = async () => {}) {
  await expect(page.getByTestId('handback-grown-up')).toBeVisible({ timeout: 20_000 });
  await at('handback');
  await page.getByTestId('handback-grown-up').click();
  await passGate(page);
  await expect(page.getByTestId('first-steps-facts')).toBeVisible();
  await at('results');
  await page.getByTestId('first-steps-continue').click();
  await expect(page.getByTestId('paywall-title')).toBeVisible({ timeout: 20_000 });
  await at('paywall');
  await page.getByTestId('paywall-not-now').click();
  await expect(page.getByTestId('today')).toBeVisible({ timeout: 20_000 });
}

/** Lands on Today, going through first steps if the onboarding still needs them. */
export async function toToday(page: Page) {
  const first = page.getByTestId('handback-grown-up');
  const today = page.getByTestId('today');
  await expect(first.or(today)).toBeVisible({ timeout: 20_000 });
  if (await first.isVisible()) return finishFirstSteps(page);
  // No lesson was recorded yet (the first one was closed early). Specs that are
  // about other screens mark the onboarding as finished so that first steps
  // (covered by the reference scenario) do not interrupt them later.
  await page.waitForTimeout(400);
  await editRecords(page, (h) => {
    h.onboarding = { ...h.onboarding, completedAt: new Date().toISOString() };
  });
  await page.reload();
  await expect(today).toBeVisible({ timeout: 20_000 });
}

/**
 * Read / write one saved record the way the app does: records are sealed with
 * the browser's non-extractable WebCrypto key (D-057), so a test goes through
 * that key, inside the page, instead of editing plain JSON.
 */
async function recordIO(page: Page, slot: string, value?: unknown): Promise<unknown> {
  return page.evaluate(
    async ({ slot, value, write }) => {
      const PREFIX = 'leon-enc:1:';
      const db = await new Promise<IDBDatabase>((ok, ko) => {
        const r = indexedDB.open('leon-keys', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('keys');
        r.onsuccess = () => ok(r.result);
        r.onerror = () => ko(r.error);
      });
      const key = await new Promise<CryptoKey | undefined>((ok) => {
        const r = db.transaction('keys').objectStore('keys').get('storage.v1');
        r.onsuccess = () => ok(r.result as CryptoKey | undefined);
        r.onerror = () => ok(undefined);
      });
      db.close();
      const enc = new TextEncoder();
      const aad = enc.encode(slot);
      if (write) {
        const text = JSON.stringify(value);
        if (!key) return localStorage.setItem(slot, text);
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, enc.encode(JSON.stringify(text))));
        const all = new Uint8Array(12 + ct.length);
        all.set(iv);
        all.set(ct, 12);
        let s = '';
        for (const b of all) s += String.fromCharCode(b);
        return localStorage.setItem(slot, PREFIX + btoa(s));
      }
      const raw = localStorage.getItem(slot);
      if (raw == null) return null;
      if (!raw.startsWith(PREFIX)) return JSON.parse(raw);
      const bytes = Uint8Array.from(atob(raw.slice(PREFIX.length)), (c) => c.charCodeAt(0));
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: aad }, key!, bytes.slice(12));
      return JSON.parse(JSON.parse(new TextDecoder().decode(pt)) as string);
    },
    { slot, value: value ?? null, write: value !== undefined },
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Rec = any;
/** Change the household record (and optionally the first learner's) as stored by the app. */
export async function editRecords(page: Page, edit: (household: Rec, learner: Rec) => void) {
  const h = (await recordIO(page, 'leon/household')) as Rec;
  const key = `leon/learner/${h.learnerIds[0]}`;
  const m = h.learnerIds[0] ? ((await recordIO(page, key)) as Rec) : null;
  const before = JSON.stringify(m);
  edit(h, m);
  await recordIO(page, 'leon/household', h);
  if (m && JSON.stringify(m) !== before) await recordIO(page, key, m);
}

/** True when every saved record is sealed (no plain text at rest). */
export async function allSealed(page: Page): Promise<boolean> {
  return page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('leon/')).every((k) => localStorage.getItem(k)!.startsWith('leon-enc:1:')));
}

export const readRecord = (page: Page, slot: string) => recordIO(page, slot) as Promise<Rec>;
