import { expect, test, type Page } from '@playwright/test';

/**
 * The open library (“We read together”), the generated practice books and the
 * printable sheets, against the web export. Book pictures are turned off so
 * the run does not depend on the open libraries' servers.
 */

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const SHOTS = 'docs/screenshots';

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

test('library: read-together shelf with levels and credits, practice books, printable sheets', async ({ page }) => {
  test.setTimeout(300_000);
  await stubSpeech(page);
  await page.goto('/setup');
  await page.getByTestId('intro-skip').click();
  await passGate(page);
  await page.getByTestId('consent-continue').click();
  await page.getByTestId('lang-fr').click();
  await page.getByTestId('child-continue').click();
  await page.getByTestId('goal-start').click();
  await page.getByTestId('handoff-go').click();
  await page.getByTestId('studio-surprise').click();
  await page.getByTestId('studio-done').click();
  await page.getByTestId('answers-ready').waitFor({ timeout: 60_000 });
  await page.getByTestId('lesson-close').click();
  await expect(page.getByTestId('today')).toBeVisible();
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
  await page.getByTestId('print-letters').click();
  // On the web the sheet is printed from its own frame, not the app page.
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('iframe')].some((f) => (f.srcdoc ?? '').includes('Mes lettres')))).toBe(true);
  await page.getByTestId('print-words').click();
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('iframe')].some((f) => (f.srcdoc ?? '').includes('Cartes de mots')))).toBe(true);
});
