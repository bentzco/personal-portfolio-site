import { test, expect } from './fixtures';

test('home renders with a non-empty title', async ({ page }) => {
  await page.goto('#/');
  await expect(page.locator('h1')).toBeVisible();
  expect((await page.title()).length).toBeGreaterThan(0);
});

test('resume route renders', async ({ page }) => {
  await page.goto('#/resume');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.getByRole('heading', { name: /not found|404/i })).toHaveCount(0);
});

test('unknown route shows the 404 page with a way home', async ({ page }) => {
  await page.goto('#/definitely-not-a-page');
  await expect(page.getByRole('heading', { name: /not found|404|lost/i })).toBeVisible();
  const home = page.getByRole('link', { name: /home|back/i }).first();
  await home.click();
  await expect(page).toHaveURL(/#\/$/);
});

test('unknown project slug shows the 404 page, not a crash', async ({ page }) => {
  await page.goto('#/projects/no-such-project');
  await expect(page.getByRole('heading', { name: /not found|404|lost/i })).toBeVisible();
});

test('each route sets its own document title', async ({ page }) => {
  await page.goto('#/');
  const home = await page.title();
  await page.goto('#/resume');
  await expect.poll(() => page.title()).not.toBe(home);
});

test('browser back/forward works across routes', async ({ page }) => {
  await page.goto('#/');
  await page.goto('#/resume');
  await page.goBack();
  await expect(page).toHaveURL(/#\/$/);
  await page.goForward();
  await expect(page).toHaveURL(/#\/resume$/);
});
