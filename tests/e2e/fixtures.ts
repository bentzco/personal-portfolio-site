import { test as base, expect, type Page } from '@playwright/test';
export type { Page };
import AxeBuilder from '@axe-core/playwright';

export const ROUTES = ['#/', '#/projects', '#/resume', '#/does-not-exist'] as const;

type Fixtures = { consoleErrors: string[]; mountain: Mountain };

/** Mount Hood as the tests see it: a clear summer noon unless a test changes it. */
interface Mountain {
  /** WMO weather code, 'down' for an outage, or 'silent' for a service that never answers. */
  weather: number | 'down' | 'silent';
  setTime: (iso: string) => Promise<void>;
}

/**
 * Every test fails if the page logs a console error or throws an uncaught exception.
 */
export const test = base.extend<Fixtures>({
  mountain: [
    async ({ page }, use) => {
      const mountain: Mountain = {
        weather: 0,
        setTime: (iso) => page.clock.setFixedTime(new Date(iso)),
      };
      await mountain.setTime('2026-06-21T12:00:00-07:00');
      await page.route('https://api.open-meteo.com/**', (route) => {
        if (mountain.weather === 'silent') return;
        return mountain.weather === 'down'
          ? route.abort()
          : route.fulfill({
              json: { current: { weather_code: mountain.weather, temperature_2m: 31.6 } },
              headers: { 'access-control-allow-origin': '*' },
            });
      });
      await use(mountain);
    },
    { auto: true },
  ],
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      // "Failed to load resource" is the browser's own network log; broken assets are caught by links.spec.
      page.on('console', (m) => {
        if (m.type() === 'error' && !m.text().startsWith('Failed to load resource'))
          errors.push(m.text());
      });
      page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
      await use(errors);
      expect(errors, 'console errors / uncaught exceptions').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export async function axeScan(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  const blocking = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  return {
    blocking,
    summary: blocking.map(
      (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
    ),
  };
}

/** Fails if the page scrolls horizontally (layout overflow). */
export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, 'horizontal overflow in px').toBeLessThanOrEqual(0);
}
