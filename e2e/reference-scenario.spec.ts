import { expect, test, type Page } from '@playwright/test';

/**
 * Mandatory reference scenario (spec §29), run against the real web export:
 * open → set up → personalise teacher → placement → lesson with a correct
 * answer, a difficulty, a new visual explanation, manipulation → finish →
 * close the app (reload) → LEON resumes with an accurate memory.
 *
 * The only stub is the browser's speech synthesis (headless Chromium has no
 * voices): utterances "finish" after a short delay so the run is fast.
 */

const SHOTS = 'docs/screenshots';
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

async function stubSpeech(page: Page) {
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

async function passGate(page: Page) {
  const q = await page.getByText(/(What is \w+ times \w+\?|Combien font \d+ fois \d+)/).textContent();
  const [, a, b] = /(?:What is|Combien font) (\w+) (?:times|fois) (\w+)/.exec(q ?? '')!;
  const num = (w: string) => (/^\d+$/.test(w) ? Number(w) : WORDS.indexOf(w));
  const answer = String(num(a!) * num(b!));
  for (const d of answer) await page.getByTestId(`key-${d}`).click();
}

async function answer(page: Page, choiceId: string) {
  await page.getByTestId('answers-ready').waitFor({ timeout: 60_000 });
  await page.getByTestId(`choice-${choiceId}`).click();
}

test('reference scenario: setup → lessons → difficulty → new explanation → resume after restart', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await stubSpeech(page);

  await page.goto('/');
  await expect(page.getByTestId('say-hi')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/01-welcome.png` });
  await page.getByTestId('say-hi').click();
  await expect(page.getByTestId('welcome-bubble')).toContainText("I'm Leon");
  await page.screenshot({ path: `${SHOTS}/02-leon-greets.png` });
  await page.getByTestId('grown-up').click();

  await expect(page.getByTestId('intro-next')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/03-onboarding-intro.png` });
  await page.getByTestId('intro-next').click();
  await page.getByTestId('intro-skip').click();

  await expect(page.getByTestId('parent-gate')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/03b-parent-gate.png` });
  await passGate(page);
  await expect(page.getByTestId('consent-continue')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/04-consent.png`, fullPage: true });
  await page.getByTestId('consent-continue').click();

  await page.getByTestId('child-name').fill('Ada');
  await page.getByTestId('age-4-5').click();
  await page.getByTestId('lang-en').click();
  await page.screenshot({ path: `${SHOTS}/04b-child.png` });
  await page.getByTestId('child-continue').click();
  await page.getByTestId('goal-reading').click();
  await page.getByTestId('goal-start').click();
  await expect(page.getByTestId('handoff-go')).toBeVisible();
  await page.getByTestId('handoff-go').click();

  // The child builds their own Leon (picture-only studio)
  await expect(page.getByTestId('studio-done')).toBeVisible();
  await page.getByTestId('opt-hairStyle-4').click();
  await page.getByTestId('tab-hat').click();
  await page.getByTestId('opt-hat-2').click();
  await page.screenshot({ path: `${SHOTS}/05-studio.png` });
  await page.getByTestId('studio-done').click();

  // Placement (first interactive assessment)
  await answer(page, 'moon');
  await page.screenshot({ path: `${SHOTS}/06-placement.png` });
  await answer(page, 's');
  await answer(page, 'n4');
  await page.getByTestId('lesson-done').click();

  // Golden reading lesson
  await answer(page, 'sun');
  await answer(page, 'm');
  await answer(page, 'apple');
  await page.getByTestId('answers-ready').waitFor();
  await page.screenshot({ path: `${SHOTS}/07-reading-oral-blend.png` });
  await page.getByTestId('choice-map').click(); // a real difficulty
  // LEON re-teaches with a different representation: the sound-slide word tiles
  await expect(page.getByTestId('word-mat')).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: `${SHOTS}/08-new-explanation-sound-slide.png` });
  await answer(page, 'mat');
  await page.getByTestId('answers-ready').waitFor();
  await page.screenshot({ path: `${SHOTS}/09-decode-mat.png` });
  await answer(page, 'mat');
  await page.getByTestId('answers-ready').waitFor();
  if (await page.getByTestId('cant-talk').isVisible()) {
    await page.screenshot({ path: `${SHOTS}/10-read-aloud.png` });
    await page.getByTestId('cant-talk').click();
  }
  await answer(page, 'sat');
  await expect(page.getByTestId('lesson-done')).toBeVisible({ timeout: 60_000 });
  // Finishing a lesson earns a sticker (effort, not score)
  await expect(page.getByTestId('sticker-gift')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/11-lesson-complete.png` });
  await page.getByTestId('lesson-done').click();

  // Home: recall built from real data
  await expect(page.getByTestId('recall')).toContainText('we worked on');
  await expect(page.getByTestId('recall')).toContainText('still a bit tricky');
  const recallBefore = await page.getByTestId('recall').textContent();
  await page.screenshot({ path: `${SHOTS}/12-home-recall.png` });

  // "Close" the app completely and come back
  await page.reload();
  await expect(page.getByTestId('recall')).toHaveText(recallBefore!);

  // Golden math lesson with manipulation and a mistake
  await page.getByTestId('start-math').click();
  await answer(page, 'n4');
  await page.getByTestId('answers-ready').waitFor();
  const apple = page.getByTestId('object-apple-0').first();
  const box = await apple.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 120, box.y + 10, { steps: 8 });
    await page.mouse.up();
  }
  await page.screenshot({ path: `${SHOTS}/13-math-manipulate.png` });
  await page.getByTestId('choice-n6').click();
  await expect(page.getByTestId('number-line').or(page.getByTestId('object-apple-4'))).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${SHOTS}/14-math-new-explanation.png` });
  await answer(page, 'n5');
  await answer(page, 'n4');
  await answer(page, 'n4');
  await answer(page, 'n5');
  await page.getByTestId('lesson-done').click();

  await page.getByTestId('nav-journey').click();
  await expect(page.getByTestId('skill-en.dec.blend-mast')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/15-journey.png` });

  await page.getByTestId('nav-library').click();
  await expect(page.getByTestId('sticker-0')).toBeVisible();
  await page.getByTestId('sticker-album').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOTS}/15b-sticker-album.png` });
  await page.getByTestId('book-sam-the-ant').click();
  await page.screenshot({ path: `${SHOTS}/16-library-reader.png` });
  for (let i = 0; i < 4; i++) await page.getByTestId('story-next').click();
  await page.getByTestId('story-question').click();
  await page.getByTestId('answer-in a pan').click();
  await expect(page.getByText('You found it in the story')).toBeVisible();

  await page.goto('/home');
  await page.getByTestId('open-parents').click();
  // Pre-readers can hear what the gate is for
  await expect(page.getByTestId('gate-listen')).toBeVisible();
  await passGate(page);
  await expect(page.getByTestId('parent-dashboard')).toBeVisible();
  await page.getByTestId('open-privacy').click();
  await expect(page.getByTestId('privacy-policy')).toContainText('No advertising, no tracking');
  await page.screenshot({ path: `${SHOTS}/17b-privacy-policy.png` });
  await page.getByTestId('privacy-close').click();
  await expect(page.getByTestId('parent-dashboard')).toBeVisible();
  await expect(page.getByText('Observed:').first()).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/17-parent-dashboard.png` });
  await page.getByTestId('export').click();
  await expect(page.getByTestId('export-json')).toContainText('"en.pa.blend-oral"');
  await expect(page.getByTestId('export-json')).toContainText('"provider": "demo-deterministic"');

  // Data deletion really erases everything
  await page.getByTestId('delete-all').click();
  await page.getByTestId('delete-all').click();
  await expect(page.getByTestId('say-hi')).toBeVisible();
  const leftovers = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('leon/')));
  expect(leftovers).toEqual([]);

  expect(errors).toEqual([]);
});

test('French learner gets the French programme', async ({ page }) => {
  await stubSpeech(page);
  await page.goto('/setup');
  await page.getByTestId('ui-fr').click();
  await expect(page.getByText('Voici Léon')).toBeVisible();
  await page.getByTestId('intro-skip').click();
  await passGate(page);
  await page.getByTestId('consent-continue').click();
  await page.getByTestId('child-continue').click();
  await page.getByTestId('goal-start').click();
  await page.getByTestId('handoff-go').click();
  await page.getByTestId('studio-surprise').click();
  await page.getByTestId('studio-done').click();
  await answer(page, 'pineapple');
  await answer(page, 'n4');
  await page.getByTestId('lesson-done').click();
  await page.getByTestId('answers-ready').waitFor({ timeout: 60_000 });
  await expect(page.getByTestId('subtitle')).toContainText(/[éèàç]|image|lettre|Combien/);
  await page.screenshot({ path: `${SHOTS}/18-french-lesson.png` });
});

test('Spanish learner gets the Spanish programme', async ({ page }) => {
  await stubSpeech(page);
  await page.goto('/setup');
  await page.getByTestId('intro-skip').click();
  await passGate(page);
  await page.getByTestId('consent-continue').click();
  await page.getByTestId('lang-es').click();
  await page.getByTestId('child-continue').click();
  await page.getByTestId('goal-start').click();
  await page.getByTestId('handoff-go').click();
  await page.getByTestId('studio-surprise').click();
  await page.getByTestId('studio-done').click();
  await page.getByTestId('answers-ready').waitFor({ timeout: 60_000 });
  await expect(page.getByTestId('subtitle')).toContainText(/Escucha|letras|Busca|palabra/);
  await page.screenshot({ path: `${SHOTS}/19-spanish-lesson.png` });

  // The island: map, story chapter read aloud, Leon's house, a mini-game.
  await page.getByTestId('lesson-close').click();
  await page.getByTestId('nav-island').click();
  await expect(page.getByTestId('island-map')).toBeVisible();
  await page.getByTestId('chapter-1').click();
  await expect(page.getByTestId('chapter-text')).toContainText('Gran Silencio');
  await page.screenshot({ path: `${SHOTS}/20-island.png` });
  await page.getByTestId('place-lighthouse').click();
  await expect(page.getByTestId('island-note')).toContainText('duerme');
  await page.getByTestId('place-house').click();
  await expect(page.getByTestId('house-room')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/21-house.png` });
  await page.getByTestId('house-back').click();
  await page.getByTestId('place-workshop').waitFor();
  await page.goto('/games');
  await page.getByTestId('game-firefly-count').click();
  const flies = await page.getByTestId('fireflies').locator('svg').count();
  await page.getByTestId(`count-${flies}`).click();
  await expect(page.getByText('2 / 5')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/22-game.png` });
});
