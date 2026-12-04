import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * Automated accessibility audit (axe-core, WCAG 2.1 A/AA rules) of the main
 * screens of the web export: welcome, setup, Today, library (both shelves and
 * an open book), parent space. Automated checks catch roughly a third of
 * accessibility problems; the manual checklist is docs/ACCESSIBILITY.md.
 */

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

async function stubSpeech(page: Page) {
  await page.addInitScript(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.speak = (u: SpeechSynthesisUtterance) => {
      setTimeout(() => u.onstart?.(new Event('start') as SpeechSynthesisEvent), 5);
      setTimeout(() => u.onend?.(new Event('end') as SpeechSynthesisEvent), 120);
    };
    synth.cancel = () => {};
  });
}

async function passGate(page: Page) {
  const q = await page.getByText(/(What is \w+ times \w+\?|Combien font \d+ fois \d+)/).textContent();
  const [, a, b] = /(?:What is|Combien font) (\w+) (?:times|fois) (\w+)/.exec(q ?? '')!;
  const num = (w: string) => (/^\d+$/.test(w) ? Number(w) : WORDS.indexOf(w));
  for (const d of String(num(a!) * num(b!))) await page.getByTestId(`key-${d}`).click();
}

async function audit(page: Page, name: string) {
  await page.waitForTimeout(400);
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const serious = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  found.push(...serious.map((v) => `${name}: ${v.id} (${v.impact}) ×${v.nodes.length} — ${v.nodes.slice(0, 3).map((n) => n.html.slice(0, 160)).join(' | ')}`));
}
const found: string[] = [];

test('accessibility: no serious or critical axe violations on the main screens', async ({ page }) => {
  test.setTimeout(300_000);
  await stubSpeech(page);
  await page.goto('/');
  await expect(page.getByTestId('say-hi')).toBeVisible();
  await audit(page, 'welcome');

  await page.goto('/setup');
  await page.getByTestId('intro-skip').click();
  await audit(page, 'parental gate');
  await passGate(page);
  await audit(page, 'consent');
  await page.getByTestId('consent-continue').click();
  await page.getByTestId('lang-en').click();
  await page.getByTestId('child-continue').click();
  await page.getByTestId('goal-start').click();
  await page.getByTestId('handoff-go').click();
  await page.getByTestId('studio-surprise').click();
  await page.getByTestId('studio-done').click();
  await page.getByTestId('answers-ready').waitFor({ timeout: 60_000 });
  await audit(page, 'lesson');
  await page.getByTestId('lesson-close').click();
  await expect(page.getByTestId('today')).toBeVisible();
  await audit(page, 'today');

  await page.goto('/library');
  await expect(page.getByTestId('tab-decodable')).toBeVisible();
  await audit(page, 'library: decodable');
  await page.getByTestId('tab-together').click();
  await audit(page, 'library: read together');
  await page.locator('[data-testid^="open-book-"]').first().click();
  await expect(page.getByTestId('open-next')).toBeVisible();
  await audit(page, 'open book');

  await page.goto('/parent');
  await passGate(page);
  await expect(page.getByTestId('print-section')).toBeVisible({ timeout: 20_000 });
  await audit(page, 'parent');
  expect(found, found.join('\n')).toEqual([]);
});
