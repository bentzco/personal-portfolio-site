import { test, expect, axeScan, ROUTES } from './fixtures';

for (const scheme of ['light', 'dark'] as const) {
  for (const route of ROUTES) {
    test(`axe: no serious/critical violations on ${route} (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      const { blocking, summary } = await axeScan(page);
      expect(blocking, summary.join('\n')).toHaveLength(0);
    });
  }
}

test('every page has exactly one h1 and a main landmark', async ({ page }) => {
  for (const route of ROUTES) {
    await page.goto(route);
    await expect(page.locator('h1'), route).toHaveCount(1);
    await expect(page.getByRole('main'), route).toHaveCount(1);
  }
});

test('html has a lang attribute', async ({ page }) => {
  await page.goto('#/');
  await expect(page.locator('html')).toHaveAttribute('lang', /^en/);
});
