import { test, expect } from './fixtures';

const endless = () =>
  document
    .getAnimations()
    .filter((a) => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity)
    .length;

test('clouds drift when motion is allowed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('#/');
  await expect.poll(() => page.evaluate(endless)).toBeGreaterThan(0);
});

test('reduced motion: nothing animates forever', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('#/');
  await page.waitForLoadState('networkidle');
  expect(await page.evaluate(endless)).toBe(0);
});
