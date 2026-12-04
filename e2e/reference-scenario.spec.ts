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
  const q = await page.getByText(/(What is \w+ times \w+\?|Combien font \d+ fois \d+|Cuánto es \d+ por \d+|Quanto é \d+ vezes \d+)/).textContent();
  const [, a, b] = /(?:What is|Combien font|Cuánto es|Quanto é) (\w+) (?:times|fois|por|vezes) (\w+)/.exec(q ?? '')!;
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
  await page.getByTestId('games-back').click();
  await page.getByTestId('game-stepping-stones').click();
  await expect(page.getByTestId('stones')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/24-stepping-stones.png` });
  await page.getByTestId('games-back').click();
  await page.getByTestId('game-what-comes-next').click();
  await page.getByTestId('pattern-right').click();
  await expect(page.getByText('2 / 5')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/28-patterns.png` });
  await page.getByTestId('games-back').click();
  await page.getByTestId('game-shape-hunt').click();
  await page.getByTestId('shape-right').click();
  await expect(page.getByText('2 / 6')).toBeVisible();

  // The sand beach: trace a letter with a finger (here, the mouse).
  await page.goto('/island');
  await page.getByTestId('place-beach').click();
  await page.getByTestId('trace-l').click();
  const pad = (await page.getByTestId('trace-pad').boundingBox())!;
  const at = (x: number, y: number) => [pad.x + (x / 100) * pad.width, pad.y + (y / 100) * pad.width] as const;
  await page.mouse.move(...at(50, 10));
  await page.mouse.down();
  for (let y = 12; y <= 80; y += 4) await page.mouse.move(...at(50, y));
  await page.mouse.up();
  await expect(page.getByTestId('trace-pass')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/27-trace.png` });

  // The stage: a song in Spanish, line by line, over the backing tune.
  await page.goto('/songs');
  await page.getByTestId('song-counting').click();
  await expect(page.getByTestId('song-sheet')).toContainText('uno, dos, tres, cuatro, cinco');
  await expect(page.getByTestId('line-on')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/25-song.png` });
  await page.getByTestId('song-stop').click();
  await expect(page.getByTestId('song-letters')).toBeVisible();

  // The parent space follows the family's language and can be switched.
  await page.goto('/parent');
  await passGate(page);
  await expect(page.getByText('Lo que ayudó').or(page.getByText('Esta semana', { exact: true }))).toBeVisible();
  await expect(page.getByText('Privacidad y datos')).toBeVisible();
  await page.getByTestId('parent-lang-pt-BR').click();
  await expect(page.getByText('Privacidade e dados')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/26-parent-pt.png` });

  // Daily lesson time: a grown-up set 10 minutes and today's lessons took 12.
  await page.evaluate(() => {
    const h = JSON.parse(localStorage.getItem('leon/household')!);
    h.settings.dailyMinutes = 10;
    localStorage.setItem('leon/household', JSON.stringify(h));
    const key = `leon/learner/${h.learnerIds[0]}`;
    const m = JSON.parse(localStorage.getItem(key)!);
    const end = new Date();
    const start = new Date(end.getTime() - 12 * 60_000);
    m.episodes.push({ id: 'e2e-long', lessonId: 'x', skillIds: [], startedAt: start.toISOString(), endedAt: end.toISOString(), completed: true, explanations: [], observations: [], summary: { independentCorrect: 0, assistedCorrect: 0, incorrect: 0, uncertain: 0, struggledWith: [], succeededWith: [] }, provider: 'demo-deterministic' });
    localStorage.setItem(key, JSON.stringify(m));
  });
  await page.goto('/home');
  await expect(page.getByTestId('rest-card')).toContainText('¡Hoy aprendimos mucho!');
  await expect(page.getByTestId('start-reading')).toHaveCount(0);
  await page.screenshot({ path: `${SHOTS}/29-rest.png` });
  await page.getByTestId('rest-more').click();
  await passGate(page);
  await expect(page.getByTestId('start-reading')).toBeVisible();
});

test('connected mode: a new AI story is shown only if LEON’s own check passes on the device', async ({ page }) => {
  await stubSpeech(page);
  // A stand-in speech recogniser: it "hears" whatever the test puts in window.__heard.
  await page.addInitScript(() => {
    class FakeRecognition {
      lang = '';
      maxAlternatives = 1;
      interimResults = false;
      continuous = false;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        const heard = (window as unknown as { __heard?: string }).__heard ?? '';
        setTimeout(() => this.onresult?.({ results: [[{ transcript: heard, confidence: 0.7 }]] }), 50);
      }
      abort() {}
    }
    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = FakeRecognition;
  });
  // A stand-in for the publisher's gateway. The first story is decodable at
  // en.dec.u1; the second one has words the child was not taught.
  const drafts = [
    { title: 'Sam', pages: ['Sam sat.', 'Sam is a cat.', 'Sam can nap.'] },
    { title: 'Sam', pages: ['Sam saw a shark.', 'The shark swam.', 'The end.'] },
  ];
  let calls = 0;
  const sent: unknown[] = [];
  await page.route('https://gateway.test/**', async (route) => {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST' };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    sent.push(route.request().postDataJSON());
    const d = drafts[Math.min(calls++, 1)]!;
    await route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify({ story: { title: d.title, pages: d.pages.map((text) => ({ text, picture: 'star' })) }, provider: 'test', checked: true }) });
  });
  await page.goto('/setup');
  await page.getByTestId('intro-skip').click();
  await passGate(page);
  await page.getByTestId('consent-continue').click();
  await page.getByTestId('lang-en').click();
  await page.getByTestId('child-continue').click();
  await page.getByTestId('goal-start').click();
  await page.getByTestId('handoff-go').click();
  await page.getByTestId('studio-surprise').click();
  await page.getByTestId('studio-done').click();
  await page.getByTestId('answers-ready').waitFor({ timeout: 60_000 });

  // Parent turned on connected mode; the child has practised the first decoding unit.
  await page.evaluate(() => {
    const h = JSON.parse(localStorage.getItem('leon/household')!);
    h.settings.mode = 'connected';
    h.settings.serverUrl = 'https://gateway.test';
    localStorage.setItem('leon/household', JSON.stringify(h));
    const key = `leon/learner/${h.learnerIds[0]}`;
    const m = JSON.parse(localStorage.getItem(key)!);
    m.skills['en.dec.u1'] = { skillId: 'en.dec.u1', pKnown: 0.5, attempts: 2, independentCorrect: 1, assistedCorrect: 0, incorrect: 1, hintsUsed: 0, status: 'learning', reviewStreak: 0, errorPatterns: {}, explanationsThatWorked: [] };
    localStorage.setItem(key, JSON.stringify(m));
  });
  await page.goto('/library');
  await page.getByTestId('theme-sea').click();
  await expect(page.getByTestId('ai-story-badge')).toBeVisible();
  await expect(page.getByText('Sam sat.', { exact: true })).toBeVisible();
  await page.getByTestId('story-next').click();
  await expect(page.getByText('Sam is a cat.', { exact: true })).toBeVisible();
  // The child reads the page aloud; Leon shows the words it heard, and never marks a miss.
  await page.evaluate(() => ((window as unknown as { __heard: string }).__heard = 'sam is a cat'));
  await page.getByTestId('i-read').click();
  await expect(page.getByTestId('read-note')).toContainText('You read the whole page');
  await page.screenshot({ path: `${SHOTS}/23-ai-story.png` });
  // Only the unit and the theme were sent.
  expect(sent[0]).toEqual({ skillId: 'en.dec.u1', theme: 'sea' });

  await page.getByText('Back').click();
  await page.getByTestId('theme-animals').click();
  await expect(page.getByText(/No new story this time/)).toBeVisible();
  await expect(page.getByTestId('ai-story-badge')).toHaveCount(0);
});

test('daily ritual: Today with Leon → warm-up → answer feedback → what I can do → next step, garden, journey, parent', async ({ page }) => {
  test.setTimeout(600_000);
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
  await page.waitForTimeout(500); // let the interrupted placement finish saving

  // Recorded history: counting to 5 was mastered 12 days ago and is due for review.
  await page.evaluate(() => {
    const h = JSON.parse(localStorage.getItem('leon/household')!);
    const key = `leon/learner/${h.learnerIds[0]}`;
    const m = JSON.parse(localStorage.getItem(key)!);
    const old = new Date(Date.now() - 12 * 86_400_000).toISOString();
    m.skills['math.count.to5'] = { skillId: 'math.count.to5', pKnown: 0.97, attempts: 6, independentCorrect: 6, assistedCorrect: 0, incorrect: 0, hintsUsed: 0, status: 'review-due', reviewStreak: 0, errorPatterns: {}, explanationsThatWorked: [], lastPracticedAt: old, nextReviewAt: old };
    localStorage.setItem(key, JSON.stringify(m));
  });
  await page.goto('/home');
  await expect(page.getByTestId('today')).toBeVisible();
  await expect(page.getByTestId('today-warmup')).toBeVisible();
  await expect(page.getByTestId('garden')).toBeVisible();
  await expect(page.getByTestId('today-start')).toContainText('Échauffement');
  await page.screenshot({ path: `${SHOTS}/30-today-with-leon.png` });

  // One tap goes straight into the warm-up (retrieval practice of what is due).
  await page.getByTestId('today-start').click();
  let tries = 0;
  let bannerShot = false;
  for (let i = 0; i < 40; i++) {
    await page.locator('[data-testid="answers-ready"], [data-testid="lesson-summary"]').first().waitFor({ timeout: 60_000 });
    if (await page.getByTestId('lesson-summary').isVisible()) break;
    const choices = page.locator('[data-testid^="choice-"]');
    const n = await choices.count();
    if (n === 0) {
      await page.getByTestId('cant-talk').click();
      continue;
    }
    await choices.nth(tries++ % n).click();
    if (!bannerShot) {
      const banner = page.locator('[data-testid="feedback-right"], [data-testid="feedback-again"]').first();
      await banner.waitFor({ timeout: 10_000 });
      await page.screenshot({ path: `${SHOTS}/31-answer-feedback.png` });
      bannerShot = true;
    }
  }
  await expect(page.getByTestId('lesson-summary')).toBeVisible();
  await expect(page.getByTestId('first-try')).toContainText(/sur \d+ tout seul/);
  await expect(page.getByTestId('lesson-recap').getByTestId('today-warmup-done')).toBeVisible();
  await expect(page.getByTestId('lesson-next')).toContainText('Lecture');
  await page.screenshot({ path: `${SHOTS}/32-lesson-complete-next.png` });

  // "Next" chains to the next step of the day without a menu in between.
  await page.getByTestId('lesson-next').click();
  await page.getByTestId('answers-ready').waitFor({ timeout: 60_000 });
  await page.getByTestId('lesson-close').click();
  await expect(page.getByTestId('today-warmup-done')).toBeVisible();
  await expect(page.getByTestId('today-start')).toContainText('Continuer');
  await page.screenshot({ path: `${SHOTS}/33-home-after-warmup.png` });

  // A flower grew today (a finished lesson), and Leon's poke line changes on each tap.
  await expect(page.getByTestId('garden')).toHaveAttribute('aria-label', /^1 fleurs? cette semaine/);
  const opening = await page.getByTestId('recall').textContent();
  await page.getByTestId('teacher').click(); // Leon says the opening line
  await page.waitForTimeout(3000);
  await page.getByTestId('teacher').click(); // then a surprise
  await expect(page.getByTestId('recall')).not.toHaveText(opening!);
  const poke1 = await page.getByTestId('recall').textContent();
  await page.waitForTimeout(3000);
  await page.getByTestId('teacher').click();
  await expect(page.getByTestId('recall')).not.toHaveText(poke1!);

  // Journey: short chapters, "you are here", any open stone can be practised.
  await page.goto('/journey');
  await expect(page.getByTestId('you-are-here').first()).toBeVisible();
  await expect(page.getByTestId('journey-legend')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/34-journey-chapters.png` });
  await page.locator('[data-testid^="practise-math"]').first().click();
  await page.getByTestId('answers-ready').waitFor({ timeout: 60_000 });
  await page.getByTestId('lesson-close').click();
  await expect(page.getByTestId('today')).toBeVisible();

  // The optional play step: today's game opens directly; tracing deep-links to a letter.
  await page.goto('/home');
  await expect(page.locator('[data-testid^="today-play"]')).toBeVisible();
  await page.goto('/games?game=shape-hunt&daily=1');
  await page.getByTestId('shape-right').click();
  await expect(page.getByText('2 / 6')).toBeVisible();
  await page.goto('/trace?ch=l&daily=1');
  const pad = (await page.getByTestId('trace-pad').boundingBox())!;
  const at = (x: number, y: number) => [pad.x + (x / 100) * pad.width, pad.y + (y / 100) * pad.width] as const;
  await page.mouse.move(...at(50, 10));
  await page.mouse.down();
  for (let y = 12; y <= 80; y += 4) await page.mouse.move(...at(50, y));
  await page.mouse.up();
  await expect(page.getByTestId('trace-pass')).toBeVisible();
  await page.getByTestId('trace-home').click();
  await expect(page.getByTestId('today-play-done')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/36-home-play-done.png` });

  // Parent: what the child can do, the rhythm, and on-device usage numbers (no invented data).
  await page.goto('/parent');
  await passGate(page);
  await expect(page.getByTestId('progress-card')).toBeVisible();
  // The test answered at random, so whether counting to 5 is still mastered depends on those answers:
  // the card shows it as a can-do, or under "À consolider" — never both, never invented.
  await expect(page.getByTestId('progress-card')).toContainText(/Ce que .* sait faire/);
  await expect(page.getByTestId('progress-card')).toContainText(/Compter|compter/);
  await expect(page.getByTestId('usage-metrics')).toContainText('Activités terminées');
  await page.getByTestId('progress-card').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOTS}/35-parent-progress.png` });
  // Reminder: off by default; in the browser it explains it works in the phone app.
  await page.getByTestId('reminder-card').scrollIntoViewIfNeeded();
  await page.getByTestId('reminder-18:00').click();
  await expect(page.getByTestId('reminder-note')).toContainText('application du téléphone');
  // Pilot kit: the parent's survey stays local; the summary has no name or id.
  await page.getByTestId('survey-asks-4').click();
  await page.getByTestId('pilot-show').click();
  await expect(page.getByTestId('pilot-summary')).toContainText('leon-pilot-summary-v1');
  await expect(page.getByTestId('pilot-summary')).toContainText('"asks": 4');
  await expect(page.getByTestId('pilot-summary')).not.toContainText('Mon enfant');
  await page.getByTestId('pilot-card').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOTS}/37-parent-pilot.png` });
  await page.getByTestId('delete-usage').click();
  const events = await page.evaluate(() => JSON.parse(localStorage.getItem('leon/household')!).events);
  expect(events).toEqual([]);
});
