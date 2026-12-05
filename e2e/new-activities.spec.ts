import { expect, test } from '@playwright/test';

import { editRecords, onboard, passGate, stubSpeech, toToday } from './helpers';

/**
 * v0.10 activities: levelled games, two-player pairs, spelling, drawing,
 * a book made with the child, the read-aloud check judged by a grown-up,
 * and the reading card in the parent space.
 */
const SHOTS = 'docs/screenshots';

test('new activities: levels, play together, spelling, drawing, my book, read-aloud check', async ({ page }) => {
  test.setTimeout(300_000);
  await stubSpeech(page);
  await page.goto('/setup');
  await onboard(page, { lang: 'fr', level: 'letters' });
  await page.getByTestId('studio-surprise').click();
  await page.getByTestId('studio-done').click();
  await page.getByTestId('answers-ready').waitFor({ timeout: 60_000 });
  await page.getByTestId('lesson-close').click();
  await toToday(page);

  // Levelled game: times tables, level 1, all answers right → 3 stars, level 2 opens.
  await page.goto('/arcade');
  await expect(page.getByTestId('arcade-menu')).toBeVisible();
  await expect(page.getByTestId('arcade-times-race-2')).toBeDisabled();
  await page.getByTestId('arcade-times-race-1').click();
  for (let i = 0; i < 6; i++) await page.getByTestId('arcade-right').click();
  await expect(page.getByTestId('arcade-stars')).toHaveText('★★★');
  await page.screenshot({ path: `${SHOTS}/60-arcade-stars.png` });
  await page.getByTestId('arcade-back').click();
  await page.goto('/arcade');
  await expect(page.getByTestId('arcade-times-race-2')).toBeEnabled();

  // The clock game draws a clock.
  await page.getByTestId('arcade-what-time-1').click();
  await expect(page.getByLabel('clock')).toBeVisible();

  // Play together: two players take turns on one device.
  await page.goto('/arcade?together=1');
  await page.getByTestId('players-2').click();
  await page.getByTestId('arcade-memory-pairs-1').click();
  await expect(page.getByTestId('pairs-scores')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/61-play-together.png` });

  // Spelling: first level, build each word from its tiles.
  await page.goto('/spelling');
  await page.getByTestId('spell-level-0').click();
  for (let w = 0; w < 5 && !(await page.getByTestId('spelling-done').isVisible()); w++) {
    for (let t = 0; t < 8 && (await page.getByTestId('spell-next').count()) > 0 && !(await page.getByTestId('spelling-done').isVisible()); t++) {
      await page.getByTestId('spell-next').first().click();
      await page.waitForTimeout(80);
    }
    await page.waitForTimeout(450);
  }
  await expect(page.getByTestId('spelling-done')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/62-spelling-done.png` });

  // Drawing: colour a page and keep it in the gallery.
  await page.goto('/draw');
  await page.getByTestId('draw-page-house').click();
  await expect(page.getByTestId('draw-canvas')).toBeVisible();
  await page.getByTestId('draw-save').click();
  await expect(page.getByTestId('draw-msg')).toBeVisible();
  await page.getByTestId('draw-back').click();
  await expect(page.getByTestId('gallery-item')).toHaveCount(1);

  // The read-aloud check, judged by a grown-up (no microphone needed in this run).
  await editRecords(page, (h) => {
    (h.settings as Record<string, unknown>).grownUpListens = true;
  });
  await page.goto('/read-check');
  for (let i = 0; i < 4; i++) await page.getByTestId('read-check-yes').click();
  for (let i = 0; i < 2; i++) await page.getByTestId('read-check-no').click();
  await expect(page.getByTestId('read-check-done')).toBeVisible();
  await expect(page.getByTestId('read-check-level')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/63-read-check.png` });

  // A book made with the child, from words they can read.
  await page.goto('/library');
  const make = page.getByTestId('make-book');
  if (await make.isVisible()) {
    await make.locator('[data-testid^="make-name-"]').first().click();
    await make.locator('[data-testid^="make-animal-"]').first().click();
    await make.locator('[data-testid^="make-thing-"]').first().click();
    await expect(page.locator('[data-testid^="reader-mine-"]')).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/64-my-book.png` });
  }

  // Parent space: the reading-aloud card is there and honest about having too few pages.
  await page.goto('/parent');
  await passGate(page);
  await expect(page.getByTestId('fluency-card')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('keep-readings')).toBeVisible();
});
