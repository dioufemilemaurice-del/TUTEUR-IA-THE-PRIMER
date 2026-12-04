import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { finishFirstSteps, onboard, passGate, stubSpeech } from './helpers';

/**
 * Automated accessibility audit (axe-core, WCAG 2.1 A/AA rules) of the main
 * screens of the web export: welcome, setup, Today, library (both shelves and
 * an open book), parent space. Automated checks catch roughly a third of
 * accessibility problems; the manual checklist is docs/ACCESSIBILITY.md.
 */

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

  await page.getByTestId('get-started').click();
  // Every onboarding question, the gate and the privacy step.
  await onboard(page, { lang: 'en', level: 'letters', at: (st) => audit(page, `setup: ${st}`) });
  await audit(page, 'studio');
  await page.getByTestId('studio-surprise').click();
  await page.getByTestId('studio-done').click();
  await page.getByTestId('answers-ready').waitFor({ timeout: 60_000 });
  await audit(page, 'lesson');
  await page.getByTestId('lesson-close').click();
  // After the first lesson: hand back, results, and the Plus paywall (shown once).
  await finishFirstSteps(page, (st) => audit(page, `first steps: ${st}`));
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
