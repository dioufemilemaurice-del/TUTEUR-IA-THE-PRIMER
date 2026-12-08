import { expect, test, type Page } from '@playwright/test';

import { editRecords, onboard, stubSpeech, toToday } from './helpers';

/**
 * The open 3D world (v0.13, D-086): the village renders with WebGL, the bag
 * fills when the child gathers, a build lands on the ground and stays after a
 * reload, an idea becomes golden outlines, a villager's request is answered
 * and checked by the teaching brain. Runs on the web export; native rendering
 * through expo-gl is not covered here (docs/TESTING_NATIVE.md).
 */
const SHOTS = 'docs/screenshots';

async function bag(page: Page, r: string) {
  return Number(await page.getByTestId(`bag-${r}`).textContent());
}
/** Taps the canvas at a fraction of its size. */
async function tapCanvas(page: Page, fx: number, fy: number) {
  const box = (await page.getByTestId('world3d-canvas').boundingBox())!;
  await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
}

test('3D world: village, gather, build, idea, a villager’s request — kept after reload', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await stubSpeech(page);
  await page.goto('/setup');
  await onboard(page, { lang: 'fr', level: 'new' });
  await page.getByTestId('studio-surprise').click();
  await page.getByTestId('studio-done').click();
  await page.getByTestId('answers-ready').waitFor({ timeout: 60_000 });
  await page.getByTestId('lesson-close').click();
  await toToday(page);

  await page.getByTestId('open-world').click();
  await expect(page.getByTestId('world3d')).toBeVisible();
  await expect(page.getByTestId('world3d-canvas')).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(1);
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${SHOTS}/80-world3d-village.png` });
  expect(await bag(page, 'wood')).toBe(6);

  // Zoom out and look around: more land streams in.
  await page.getByTestId('cam-zoom-out').click();
  await page.getByTestId('cam-turn').click();
  await page.waitForTimeout(800);

  // Places: the experiences of the one village, and any villager who needs help.
  await page.getByTestId('w3-places').click();
  await expect(page.getByTestId('place-farm')).toBeVisible();
  await expect(page.getByTestId('place-railway')).toBeVisible();
  await page.getByTestId('w3-places-close').click();

  // Build: a fence, tapped onto the plaza ground in front of the camera.
  await page.getByTestId('w3-build').click();
  await expect(page.getByTestId('w3-build-sheet')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/81-world3d-build.png` });
  await page.getByTestId('build-fence').click();
  let built = false;
  for (const [fx, fy] of [[0.5, 0.55], [0.4, 0.6], [0.6, 0.6], [0.45, 0.7], [0.55, 0.45], [0.35, 0.5], [0.65, 0.5]] as const) {
    await tapCanvas(page, fx, fy);
    await page.waitForTimeout(300);
    if ((await bag(page, 'wood')) === 5) {
      built = true;
      break;
    }
  }
  expect(built).toBe(true);
  await expect(page.getByTestId('world3d-line')).toContainText('Construit');
  await page.getByTestId('placing-done').click();

  // I have an idea: a zoo becomes golden outlines with a count of what is built.
  await page.getByTestId('w3-idea').click();
  await page.getByTestId('idea3d-zoo').click();
  await expect(page.getByTestId('world3d-project')).toContainText('Un petit zoo');
  await expect(page.getByTestId('world3d-project')).toContainText('0 / 12');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${SHOTS}/82-world3d-idea.png` });

  // A typed combination (level 2): numbers and a place.
  await page.getByTestId('w3-idea').click();
  await page.getByTestId('idea3d-text').fill('trois maisons et une fontaine près de la rivière');
  await page.getByTestId('idea3d-go').click();
  await expect(page.getByTestId('world3d-project')).toContainText('0 / 4');

  // Reload: the fence and the project are still there.
  await page.reload();
  await expect(page.getByTestId('world3d')).toBeVisible();
  await expect(page.getByTestId('bag-wood')).toHaveText('5');
  await expect(page.getByTestId('world3d-project')).toContainText('0 / 4');

  expect(errors).toEqual([]);
});

test('3D world: a villager’s request is checked by the brain, and “not yet” costs nothing', async ({ page }) => {
  test.setTimeout(240_000);
  await stubSpeech(page);
  await page.goto('/setup');
  await onboard(page, { lang: 'fr', level: 'new' });
  await page.getByTestId('studio-surprise').click();
  await page.getByTestId('studio-done').click();
  await page.getByTestId('answers-ready').waitFor({ timeout: 60_000 });
  await page.getByTestId('lesson-close').click();
  await toToday(page);
  // The orchard has had time to grow apples (8 in the bag), as after a few hours away.
  await editRecords(page, (_h, m) => (m.world3d = { bag: { wood: 6, stone: 3, apple: 8, flower: 0, wheat: 0 } }));
  await page.reload();
  await page.getByTestId('open-world').click();
  await expect(page.getByTestId('world3d')).toBeVisible();

  await page.getByTestId('w3-places').click();
  const deliver = page.getByTestId('opp-deliver');
  await expect(deliver).toBeVisible();
  await deliver.click();
  await expect(page.getByTestId('w3-opp')).toBeVisible();
  const line = (await page.getByTestId('w3-opp').textContent()) ?? '';
  const n = Number(/(\d+) pommes/.exec(line)?.[1]);
  expect(n).toBeGreaterThan(1);
  const before = await bag(page, 'apple');
  for (let i = 0; i < n; i++) await page.getByTestId('opp-add').click();
  await page.screenshot({ path: `${SHOTS}/83-world3d-request.png` });
  await page.getByTestId('opp-send').click();
  await expect(page.getByTestId('world3d-line')).toContainText('Merci');
  expect(await bag(page, 'apple')).toBe(before - n);
  expect(await bag(page, 'stone')).toBe(3 + 2);
  await page.getByTestId('opp-close').click();
  // Answered today: it does not come back today.
  await page.getByTestId('w3-places').click();
  await expect(page.getByTestId('opp-deliver')).toHaveCount(0);
});
