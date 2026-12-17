import { test, expect } from './fixtures';
import type { Page } from './fixtures';
import { projects } from '../../content/projects';
import { TIMES, WEATHERS } from '../../src/lib/scene';

// Taken from content, so the tests keep working when it changes.
const CASE_STUDY = `#/projects/${projects[0]!.slug}`;
const TAG = projects[0]!.tags[0]!;
const PAGES = ['About', 'Experience', 'Projects'] as const;

test.describe('trail navigation', () => {
  for (const start of ['#/', '#/resume']) {
    test(`waypoints lead to each page, starting from ${start}`, async ({ page }) => {
      for (const name of PAGES) {
        await page.goto(start);
        const nav = page.getByRole('navigation', { name: 'Main' });
        await expect(nav.getByRole('link')).toHaveText([...PAGES]);
        await nav.getByRole('link', { name }).click();
        await expect(page).toHaveURL(new RegExp(`#/${name.toLowerCase()}$`));
        await expect(page.getByRole('heading', { level: 1, name })).toBeFocused();
        await expect(nav.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
      }
    });
  }

  test('the Projects waypoint stays current inside a case study', async ({ page }) => {
    await page.goto(CASE_STUDY);
    await expect(
      page.getByRole('navigation', { name: 'Main' }).locator('[aria-current="page"]'),
    ).toHaveText('Projects');
  });

  test('home waypoints stay on screen and clear of everything else', async ({ page }) => {
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [390, 844],
      [768, 1024],
      [800, 800],
      [1024, 768],
      [844, 390],
      [1280, 720],
      [1440, 900],
      [2560, 1080],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto('#/');
      const boxes = await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            'nav[aria-label="Main"] a, h1, h1 + p, ul[aria-label="Contact"], fieldset',
          ),
        ].map((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const r = (el.matches('h1, p') ? range : el).getBoundingClientRect();
          return {
            name: (el.textContent || el.tagName).slice(0, 24),
            l: r.left,
            t: r.top,
            r: r.right,
            b: r.bottom,
          };
        }),
      );
      const size = `${width}x${height}`;
      expect(boxes).toHaveLength(8);
      for (const b of boxes) {
        expect(b.l, `${b.name} left at ${size}`).toBeGreaterThanOrEqual(0);
        expect(b.r, `${b.name} right at ${size}`).toBeLessThanOrEqual(width);
        expect(b.t, `${b.name} top at ${size}`).toBeGreaterThanOrEqual(0);
        expect(b.b, `${b.name} bottom at ${size}`).toBeLessThanOrEqual(height);
      }
      for (const [i, a] of boxes.entries())
        for (const b of boxes.slice(i + 1)) {
          const overlap = a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
          expect(overlap, `"${a.name}" overlaps "${b.name}" at ${size}`).toBe(false);
        }
    }
  });
});

test.describe('scenery', () => {
  test('every hour and weather has its pictures', async ({ page }) => {
    test.skip(test.info().project.name !== 'desktop-chromium', 'same files everywhere');
    await page.goto('#/');
    for (const t of TIMES)
      for (const w of WEATHERS)
        for (const part of ['wide', 'tall', 'clouds']) {
          const url = new URL(`scenery/${t}-${w}-${part}.webp`, page.url()).toString();
          const res = await page.request.get(url);
          expect(res.headers()['content-type'], url).toContain('image/webp');
        }
  });

  test('controls change the scene and the choice survives a reload', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('#/');
    const scene = page.getByTestId('scenery');
    await page.getByRole('radio', { name: 'Sunset' }).check();
    await page.getByRole('radio', { name: 'Snowy' }).check();
    await expect(scene).toHaveAttribute('data-scene', 'sunset-snowy');
    await expect(page.getByTestId('snowy')).toBeVisible();
    await page.getByRole('radio', { name: 'Rainy' }).check();
    await expect(page.getByTestId('rainy')).toBeVisible();
    await expect(page.getByTestId('snowy')).toHaveCount(0);
    await page.reload();
    await expect(scene).toHaveAttribute('data-scene', 'sunset-rainy');
    await expect(page.getByRole('radio', { name: 'Sunset' })).toBeChecked();
  });

  test('clouds load from the right place in the built site', async ({ page }) => {
    const clouds = page.waitForResponse(/-clouds\.webp$/);
    await page.goto('#/');
    expect((await clouds).headers()['content-type']).toContain('image/webp');
  });

  test('the new picture fades in and the old one is cleaned up', async ({ page }) => {
    await page.goto('#/');
    await page.getByRole('radio', { name: 'Day' }).check();
    await page.getByRole('radio', { name: 'Night' }).check();
    const pictures = page.getByTestId('scenery').locator('img');
    await expect(pictures).toHaveCount(1);
    await expect(pictures).toHaveAttribute('src', /night-sunny/);
    await expect(page.getByTestId('scenery').locator('[data-ready="true"]')).toHaveCount(1);
  });

  test('night is dark mode on every page', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('#/');
    await page.getByRole('radio', { name: 'Night' }).check();
    await page.goto('#/about');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: 'Dark mode' }).click();
    await page.goto('#/');
    await expect(page.getByRole('radio', { name: 'Day' })).toBeChecked();
  });

  for (const weather of ['Rainy', 'Snowy'])
    test(`${weather.toLowerCase()} weather moves, unless reduced motion is on`, async ({
      page,
    }) => {
      const frame = () =>
        page.locator(`[data-testid="${weather.toLowerCase()}"] canvas`).evaluate((c) => {
          return (c as HTMLCanvasElement).toDataURL();
        });
      await page.goto('#/');
      await page.getByRole('radio', { name: weather }).check();
      const a = await frame();
      await expect.poll(frame).not.toBe(a);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.waitForTimeout(300);
      const b = await frame();
      await page.waitForTimeout(300);
      expect(await frame()).toBe(b);
    });
});

test.describe('project gallery (PRT-11)', () => {
  test('tag filter narrows cards, reflects in URL and survives reload', async ({ page }) => {
    await page.goto('#/projects');
    const group = page.getByRole('group', { name: 'Filter projects by skill' });
    const cards = page.locator('main h2');
    // Expected counts come from content, so the test never reads a half-rendered list.
    const total = projects.length;
    const filtered = projects.filter((p) => p.tags.includes(TAG)).length;
    expect(filtered).toBeGreaterThan(0);
    await expect(cards).toHaveCount(total);
    await group.getByRole('button', { name: TAG, exact: true }).click();
    await expect(page).toHaveURL(
      (url) => new URLSearchParams(url.hash.split('?')[1]).get('tag') === TAG,
    );
    await expect(cards).toHaveCount(filtered);
    for (const tags of await page.locator('main li ul[aria-label="Skills"]').allInnerTexts())
      expect(tags).toContain(TAG);
    await page.reload();
    await expect(group.getByRole('button', { name: TAG, exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(cards).toHaveCount(filtered);
    await group.getByRole('button', { name: 'All' }).click();
    await expect(cards).toHaveCount(total);
    await expect(page).not.toHaveURL(/tag=/);
  });

  test('filtering keeps the filter buttons in view', async ({ page }) => {
    await page.goto('#/projects');
    const group = page.getByRole('group', { name: 'Filter projects by skill' });
    await group.scrollIntoViewIfNeeded();
    await group.getByRole('button', { name: TAG, exact: true }).click();
    await page.waitForTimeout(200);
    await expect(group.getByRole('button', { name: TAG, exact: true })).toBeInViewport();
  });

  test('every card opens a case study with problem, approach, result', async ({ page }) => {
    await page.goto('#/projects');
    await expect(page.locator('main h2 a')).toHaveCount(projects.length);
    const links = await page
      .locator('main h2 a')
      .evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
    expect(links.length).toBeGreaterThan(0);
    for (const href of links) {
      await page.goto(href);
      await expect(page.locator('h1')).toBeVisible();
      for (const h of ['Problem', 'Approach', 'Result'])
        await expect(page.getByRole('heading', { name: h })).toBeVisible();
    }
  });

  test('opening a case study moves focus to its heading and starts at the top', async ({
    page,
  }) => {
    await page.goto('#/projects');
    await page.locator('main h2 a').first().click();
    await expect(page.locator('h1')).toBeFocused();
    await expect
      .poll(() => page.evaluate(() => window.scrollY), { timeout: 3000 })
      .toBeLessThan(50);
  });
});

test.describe('resume (PRT-13)', () => {
  test('download link serves a PDF', async ({ page, request }) => {
    await page.goto('#/resume');
    const link = page.getByRole('link', { name: /download|pdf/i }).first();
    const href = await link.getAttribute('href');
    const res = await request.get(new URL(href!, page.url()).toString());
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('pdf');
  });

  test('prints to a single page', async ({ page, browserName, isMobile }) => {
    test.skip(browserName !== 'chromium' || isMobile, 'page.pdf is Chromium desktop only');
    await page.goto('#/resume');
    await page.emulateMedia({ media: 'print' });
    const pdf = await page.pdf({ format: 'Letter', printBackground: false });
    const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    expect(pages).toBe(1);
  });

  test('print view hides site chrome', async ({ page }) => {
    await page.goto('#/resume');
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('header').first()).toBeHidden();
  });
});

test.describe('contact icons', () => {
  test('email, LinkedIn and resume on every page; no phone', async ({ page }) => {
    for (const route of ['#/', '#/about']) {
      await page.goto(route);
      const contact = page.getByRole('list', { name: 'Contact' });
      await expect(contact.locator('a[href^="mailto:"]')).toHaveCount(1);
      await expect(contact.locator('a[href*="linkedin.com/in/"]')).toHaveCount(1);
      await expect(contact.getByRole('link', { name: 'Resume' })).toHaveCount(1);
      await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
    }
  });

  test('external links open safely', async ({ page }) => {
    for (const route of ['#/', '#/resume', CASE_STUDY]) {
      await page.goto(route);
      const unsafe = await page.$$eval('a[target="_blank"]', (as) =>
        as
          .filter((a) => !/noopener|noreferrer/.test(a.getAttribute('rel') ?? ''))
          .map((a) => a.outerHTML),
      );
      expect(unsafe, route).toEqual([]);
    }
  });
});

test.describe('easter egg (PRT-16)', () => {
  const konami = [
    'ArrowUp',
    'ArrowUp',
    'ArrowDown',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'ArrowLeft',
    'ArrowRight',
    'b',
    'a',
  ];

  // Retried as a whole: on a slow machine the first keys can land before the page is listening.
  const summon = (page: Page) =>
    expect(async () => {
      for (const k of konami) await page.keyboard.press(k);
      await expect(page.getByTestId('bigfoot')).toBeVisible({ timeout: 1500 });
    }).toPass();

  test('Konami code summons Bigfoot, who walks off on his own', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard only');
    await page.clock.install();
    await page.goto('#/');
    const strip = page.waitForResponse(/bigfoot\.webp$/);
    await summon(page);
    expect((await strip).headers()['content-type']).toContain('image/webp');
    await page.clock.runFor(15_000);
    await expect(page.getByTestId('bigfoot')).toHaveCount(0);
  });

  test('reduced motion: still figure', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard only');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('#/');
    await summon(page);
    await expect(page.getByTestId('bigfoot')).toHaveAttribute('data-still', 'true');
  });
});

test.describe('round 1 fixes', () => {
  test('unknown tag shows the empty state with a way back', async ({ page }) => {
    await page.goto('#/projects?tag=Cobol');
    const main = page.getByRole('main');
    await expect(main.getByText(/No projects are tagged/)).toBeVisible();
    await expect(main.locator('h2')).toHaveCount(0);
    await expect(main.getByRole('button', { name: 'All', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await main.getByRole('button', { name: 'Show all projects' }).click();
    await expect(main.locator('h2').first()).toBeVisible();
    await expect(page).not.toHaveURL(/tag=/);
  });

  test('route change jumps to top instantly', async ({ page }) => {
    await page.goto('#/projects');
    await page.locator('main h2 a').first().click();
    await page.waitForTimeout(50);
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(5);
  });
});
