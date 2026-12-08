import { expect, test } from '@playwright/test';

import { onboard, passGate, stubSpeech, toToday } from './helpers';

/**
 * The living world (v0.11): free play, a friend's mission, crafting, a
 * Speak & Build project, a sign, a book about my world. The part after the
 * first visit runs with the network cut (airplane mode) and checks that no
 * request leaves the device; then a reload shows the world was kept.
 */
const SHOTS = 'docs/screenshots';

test('living world: play, help a friend, build an idea, write, make a book — offline, and kept', async ({ page, context }) => {
  test.setTimeout(300_000);
  await stubSpeech(page);
  await page.goto('/setup');
  await onboard(page, { lang: 'fr', level: 'new' });
  await page.getByTestId('studio-surprise').click();
  await page.getByTestId('studio-done').click();
  await page.getByTestId('answers-ready').waitFor({ timeout: 60_000 });
  await page.getByTestId('lesson-close').click();
  await toToday(page);

  // Home offers the world and ideas.
  await expect(page.getByTestId('open-world')).toBeVisible();
  await expect(page.getByTestId('open-idea')).toBeVisible();

  // Web only: each screen's code is a separate file, fetched on first visit. Open them once while online
  // (the phone apps carry all code inside the app, so this step does not apply there).
  await page.getByTestId('open-idea').click();
  await expect(page.getByTestId('world3d')).toBeVisible();
  await page.goBack();
  await page.getByTestId('open-island').click();
  await expect(page.getByTestId('scene-garden')).toBeVisible();
  await page.getByTestId('world-idea').click();
  await expect(page.getByTestId('idea')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('open-island')).toBeVisible();

  // From here on: airplane mode. Only in-app navigation; nothing may leave the device.
  const outside: string[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (!['localhost', '127.0.0.1'].includes(u.hostname) && !u.protocol.startsWith('data') && !u.protocol.startsWith('blob')) outside.push(r.url());
  });
  await context.setOffline(true);
  await page.getByTestId('open-island').click();
  await expect(page.getByTestId('scene-garden')).toBeVisible();
  await expect(page.getByTestId('likes')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/64-world-garden.png` });
  await page.getByTestId('like-nature').click();
  await expect(page.getByTestId('likes')).toHaveCount(0);

  // Free play: pick the apples.
  await page.getByTestId('tile-garden-1').click();
  await page.getByTestId('act-harvest').click();
  await expect(page.getByTestId('basket-apple')).toHaveCount(5);

  // Adventure: a friend asks for help. Counting missions are answered by giving exactly n.
  await page.getByTestId('start-mission').click();
  await expect(page.getByTestId('mission')).toBeVisible();
  if (await page.getByTestId('mission-crate').isVisible()) {
    const line = (await page.getByTestId('mission-line').textContent()) ?? '';
    const n = Number(/(\d+)/.exec(line)![1]);
    for (let i = 0; i < n; i++) await page.getByTestId(/^give-/).first().click();
    await page.screenshot({ path: `${SHOTS}/65-world-mission.png` });
    await page.getByTestId('mission-give').click();
    await expect(page.getByTestId('world-line')).toContainText('Merci');
  } else {
    await page.getByTestId('mission-later').click();
  }

  // The workshop: wood from the pile becomes a fence.
  await page.getByTestId('zone-workshop').click();
  await page.getByTestId('tile-workshop-0').click();
  await page.getByTestId('act-harvest').click();
  await page.getByTestId('open-craft').click();
  await page.getByTestId('craft-fence').click();
  await expect(page.getByTestId('basket-fence')).toBeVisible();

  // Speak & Build by touch: a dinosaur park, sized to the child.
  await page.getByTestId('world-idea').click();
  await page.getByTestId('idea-dino-park').click();
  await expect(page.getByTestId('project')).toBeVisible();
  await page.getByTestId('zone-garden').click();
  await page.getByTestId('open-supplies').click();
  await page.getByTestId('supply-dino').click();
  await page.getByTestId('basket-dino').click();
  await page.getByTestId('tile-garden-0').click();
  await expect(page.getByTestId('project-step-1')).toContainText('1/3');
  await page.getByTestId('basket-fence').click();
  await page.getByTestId('tile-garden-2').click();
  await expect(page.getByTestId('project-step-0')).toContainText('1/3');

  // A sign, written with word tiles.
  await page.getByTestId('tile-garden-4').click();
  await page.getByTestId('act-write').click();
  await page.getByTestId(/^word-/).first().click();
  await page.getByTestId('sign-write').click();
  await expect(page.getByTestId('world-line')).toContainText('panneau');
  await expect(page.getByTestId('project-step-3')).toContainText('✓');
  await page.screenshot({ path: `${SHOTS}/66-world-project.png` });

  // The library: a book about my world, written from what is really there.
  await page.getByTestId('zone-library').click();
  await page.getByTestId('make-world-book').click();
  await expect(page.getByTestId('world-reader')).toBeVisible();
  await expect(page.getByTestId('world-reader-text')).toContainText('jardin');
  await page.screenshot({ path: `${SHOTS}/67-world-book.png` });
  for (let i = 0; i < 10 && (await page.getByTestId('world-reader-next').isVisible()); i++) await page.getByTestId('world-reader-next').click();
  await page.getByTestId('world-reader-close').click();

  // The newer territories: a shape in the sand, a show on the stage.
  await page.getByTestId('zone-beach').click();
  await expect(page.getByTestId('scene-beach')).toBeVisible();
  await page.getByTestId('open-draw').click();
  await page.getByTestId('draw-star').click();
  await expect(page.getByTestId('world-line')).toContainText('sable');
  await page.screenshot({ path: `${SHOTS}/68-world-beach.png` });
  await page.getByTestId('zone-stage').click();
  await page.getByTestId('open-supplies').click();
  await page.getByTestId('supply-drum').click();
  await page.getByTestId('basket-drum').click();
  await page.getByTestId('tile-stage-5').click();
  await page.getByTestId('act-show').click();
  await expect(page.getByTestId('world-line')).toContainText('tambour');
  await page.screenshot({ path: `${SHOTS}/69-world-stage.png` });
  await page.getByTestId('zone-village').click();
  await expect(page.getByTestId('scene-village')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/70-world-village.png` });
  await page.getByTestId('zone-forest').click();
  await expect(page.getByTestId('learn-here')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/71-world-forest.png` });

  expect(outside).toEqual([]);

  // Back online, reload: the world is exactly as it was left.
  await context.setOffline(false);
  await page.goto('/world');
  await expect(page.getByTestId('scene-garden')).toBeVisible();
  await expect(page.getByTestId('tile-garden-0')).toHaveAttribute('aria-label', /dinosaure/);
  await expect(page.getByTestId('tile-garden-2')).toHaveAttribute('aria-label', /barrière/);

  // My adventure: the first chapter begins; what was done before it does not tick its steps.
  await page.goto('/adventure');
  await expect(page.getByTestId('adventure-chapter')).toBeVisible();
  await expect(page.getByTestId('adventure-title')).toContainText('Mon jardin');
  await expect(page.getByTestId('adventure-step-4')).not.toContainText('✓');
  await page.screenshot({ path: `${SHOTS}/72-adventure-chapter.png` });
  await page.getByTestId('adventure-go').click();
  await expect(page).toHaveURL(/lesson/);

  // The parent space (behind the gate): the world as evidence, and optional exports drawn with the real sprites.
  await page.goto('/parent');
  await passGate(page);
  await expect(page.getByTestId('world-card')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('world-summary')).toContainText('Projets terminés');
  await page.getByTestId('export-world').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOTS}/73-parent-world-export.png` });
  await page.getByTestId('export-world').click();
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('iframe')].some((f) => (f.srcdoc ?? '').includes('Mon jardin') && (f.srcdoc ?? '').includes('<svg')))).toBe(true);
  // What the parent gets on paper (rendered on its own for the docs).
  const sheet = await page.evaluate(() => [...document.querySelectorAll('iframe')].map((f) => f.srcdoc ?? '').find((h) => h.includes('Mon jardin'))!);
  const paper = await context.newPage();
  await paper.setContent(sheet);
  await paper.screenshot({ path: `${SHOTS}/74-export-world.png`, fullPage: true });
  await paper.close();
  await page.getByTestId('export-book').click();
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('iframe')].some((f) => (f.srcdoc ?? '').includes('sans IA')))).toBe(true);
});
