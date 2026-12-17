import { test, expect } from './fixtures';

test('first Tab reaches a skip link that moves focus to main', async ({ page }) => {
  await page.goto('#/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: /skip to (main )?content/i });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible(); // must become visible on focus
  await page.keyboard.press('Enter');
  await expect
    .poll(() => page.evaluate(() => !!document.activeElement?.closest('main')))
    .toBe(true);
});

test('focused elements show a visible focus indicator', async ({ page }) => {
  await page.goto('#/');
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    const ring = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return 'none';
      // A hidden radio shows its focus ring on the label around it.
      const s = getComputedStyle(el.closest('label') ?? el);
      const outline = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0;
      const shadow = s.boxShadow !== 'none';
      return outline || shadow ? 'ok' : `${el.tagName}.${el.className}`;
    });
    expect(ring, 'element without focus style').toMatch(/ok|none/);
  }
});

test('nav stays visible after scrolling', async ({ page }) => {
  await page.goto('#/experience');
  const nav = page.getByRole('navigation').first();
  // Not mouse.wheel: mobile WebKit does not support it.
  await page.evaluate(() => {
    window.scrollBy(0, 2500);
  });
  await page.waitForTimeout(300);
  await expect(nav).toBeInViewport();
});
