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
  await page.getByTestId('source-family').click();
  await at('source');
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
  await page.evaluate(() => {
    const h = JSON.parse(localStorage.getItem('leon/household')!);
    h.onboarding = { ...h.onboarding, completedAt: new Date().toISOString() };
    localStorage.setItem('leon/household', JSON.stringify(h));
  });
  await page.reload();
  await expect(today).toBeVisible({ timeout: 20_000 });
}
