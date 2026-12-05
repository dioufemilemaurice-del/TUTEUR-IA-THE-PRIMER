import { expect, test } from '@playwright/test';

/**
 * Web airplane mode (D-078): after one online visit, the browser keeps LEON's
 * own files, so screens never opened before still load with the network cut.
 */
test('web: after one visit, every screen opens offline', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.getByText('LEON').first()).toBeVisible();
  // Wait until the service worker has installed and holds every route's code.
  await page.waitForFunction(async () => {
    const reg = await navigator.serviceWorker.ready;
    if (!reg.active) return false;
    const keys = (await caches.keys()).filter((k) => k.startsWith('leon-app-'));
    if (!keys.length) return false;
    const reqs = await (await caches.open(keys[keys.length - 1])).keys();
    return reqs.some((r) => r.url.includes('/world-')) && reqs.some((r) => r.url.includes('/privacy-'));
  }, undefined, { timeout: 60_000 });
  await context.setOffline(true);
  // A fresh load of a screen never visited: shell, its code and fonts all come from the device.
  await page.goto('/privacy');
  await expect(page.getByTestId('privacy-policy')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('privacy-policy')).toBeVisible();
});
