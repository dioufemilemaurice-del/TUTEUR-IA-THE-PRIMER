import { expect, test } from '@playwright/test';

import { onboard, passGate, stubSpeech, toToday } from './helpers';

/**
 * The open library (“We read together”), the generated practice books and the
 * printable sheets, against the web export. Book pictures are turned off so
 * the run does not depend on the open libraries' servers.
 */

const SHOTS = 'docs/screenshots';

test('library: read-together shelf with levels and credits, practice books, printable sheets', async ({ page }) => {
  test.setTimeout(300_000);
  await stubSpeech(page);
  await page.goto('/setup');
  await onboard(page, { lang: 'fr', level: 'letters' });
  await page.getByTestId('studio-surprise').click();
  await page.getByTestId('studio-done').click();
  await page.getByTestId('answers-ready').waitFor({ timeout: 60_000 });
  await page.getByTestId('lesson-close').click();
  await toToday(page);
  await page.waitForTimeout(500);

  // Offline-friendly run: no picture downloads.
  await page.evaluate(() => {
    const h = JSON.parse(localStorage.getItem('leon/household')!);
    h.settings.bookPictures = false;
    localStorage.setItem('leon/household', JSON.stringify(h));
  });

  await page.goto('/library');
  await expect(page.getByTestId('practice-books')).toBeVisible();
  await page.getByTestId('tab-together').click();
  await expect(page.getByTestId('open-shelf')).toBeVisible();
  for (const l of [1, 2, 3, 4]) await expect(page.getByTestId(`level-${l}`)).toBeVisible();
  const books = page.locator('[data-testid^="open-book-"]');
  expect(await books.count()).toBeGreaterThanOrEqual(12);
  await page.screenshot({ path: `${SHOTS}/40-library-read-together.png` });

  await books.first().click();
  await expect(page.getByTestId('open-next')).toBeVisible();
  await page.getByTestId('coreading-toggle').click();
  await expect(page.getByTestId('coreading-tip')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/41-open-book-coreading.png` });
  for (let i = 0; i < 30 && !(await page.getByTestId('book-credits').isVisible()); i++) await page.getByTestId('open-next').click();
  await expect(page.getByTestId('book-credits')).toContainText(/CC BY|licence|license/i);

  await page.goto('/parent');
  await passGate(page);
  await expect(page.getByTestId('print-section')).toBeVisible({ timeout: 20_000 });
  // Printables are part of LEON Plus: the free plan shows what it is, without a price, and leads to the paywall.
  await expect(page.getByTestId('print-plus')).toBeVisible();
  await page.getByTestId('print-plus').click();
  await expect(page.getByTestId('paywall-features')).toBeVisible();
  // The web demo cannot sell anything: the store button is off and says why; the demo unlock is labelled.
  await expect(page.getByTestId('paywall-start')).toBeDisabled();
  await page.screenshot({ path: `${SHOTS}/42-paywall-web.png`, fullPage: true });
  await page.getByTestId('paywall-demo-unlock').click();
  await page.goto('/parent');
  await passGate(page);
  await expect(page.getByTestId('plus-status')).toContainText(/Demo unlock|Déblocage de démo|démo/i);
  await page.getByTestId('print-letters').click();
  // On the web the sheet is printed from its own frame, not the app page.
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('iframe')].some((f) => (f.srcdoc ?? '').includes('Mes lettres')))).toBe(true);
  await page.getByTestId('print-words').click();
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('iframe')].some((f) => (f.srcdoc ?? '').includes('Cartes de mots')))).toBe(true);
});
