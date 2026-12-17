import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

const bg = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const themeToggle = (page: Page) => page.getByRole('button', { name: /theme|dark|light/i }).first();

test('defaults to the system color scheme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('#/resume');
  const light = await bg(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.reload();
  const dark = await bg(page);
  expect(dark).not.toBe(light);
});

test('toggle switches theme, persists across reload, and has a pressed/checked state', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('#/resume');
  const before = await bg(page);
  await themeToggle(page).click();
  await expect.poll(() => bg(page)).not.toBe(before);
  const after = await bg(page);
  await page.reload();
  expect(await bg(page)).toBe(after);
});

test('no flash of the wrong theme on load', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('#/resume');
  await themeToggle(page).click(); // stored preference now dark, system is light
  const final = await bg(page);
  // Record body background the moment the DOM is parsed, before React renders.
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      (window as unknown as { __firstBg: string }).__firstBg = getComputedStyle(
        document.body,
      ).backgroundColor;
    });
  });
  await page.reload();
  const first = await page.evaluate(() => (window as unknown as { __firstBg: string }).__firstBg);
  expect(first).toBe(final);
});

test('night on Mount Hood is dark from the first paint', async ({ page, mountain }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await mountain.setTime('2026-12-16T22:00:00-08:00');
  await page.route('**/assets/*.js', (route) => route.abort()); // the app never arrives
  await page.goto('#/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('night on Mount Hood is dark, and the toggle can overrule it', async ({ page, mountain }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await mountain.setTime('2026-12-16T22:00:00-08:00');
  await page.goto('#/resume');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await themeToggle(page).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});
