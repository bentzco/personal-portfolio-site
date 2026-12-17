import { test, expect, axeScan } from './fixtures';
import type { Page } from './fixtures';
import { profile } from '../../content/profile';
import { projects } from '../../content/projects';
import { TIMES, WEATHERS, pictureFor } from '../../src/lib/scene';

// Taken from content, so the tests keep working when it changes.
const CASE_STUDY = `#/projects/${projects[0]!.slug}`;
const TAG = projects[0]!.tags[0]!;
const PAGES = ['About', 'Experience', 'Projects'] as const;

/** Opens the scene menu (if needed) and picks something in it. */
const pick = async (page: Page, name: string) => {
  const button = page.getByRole('button', { name: /Change the scene/ });
  if ((await button.getAttribute('aria-expanded')) === 'false') await button.click();
  await page.getByRole('radio', { name, exact: true }).check();
};
const scene = (page: Page) => page.getByTestId('scenery');

test.describe('one scrolling page', () => {
  test('scrolling runs from the mountain through every section to the contact icons', async ({
    page,
  }) => {
    await page.goto('#/');
    const header = page.locator('header').first();
    await expect(header).toHaveAttribute('data-tucked', 'true');
    const trail = page.getByRole('navigation', { name: 'Sections' });
    for (const name of PAGES) {
      await page.locator(`#${name.toLowerCase()}`).evaluate((el: HTMLElement) => {
        window.scrollTo({ top: el.offsetTop, behavior: 'instant' });
      });
      await expect(header).toHaveAttribute('data-tucked', 'false');
      await expect(trail.locator('[aria-current]')).toHaveText(name);
    }
    await page.evaluate(() => {
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' });
    });
    await expect(
      page.getByRole('contentinfo').getByRole('list', { name: 'Contact' }),
    ).toBeInViewport();
    await page.evaluate(() => {
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
    await expect(header).toHaveAttribute('data-tucked', 'true');
  });

  test('the next section peeks in at the bottom of the first screen', async ({ page }) => {
    await page.goto('#/');
    await expect(page.locator('#about')).toBeInViewport();
  });

  test('signs on the mountain lead to their sections', async ({ page }) => {
    for (const name of PAGES) {
      await page.goto('#/');
      await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click();
      await expect(page).toHaveURL(new RegExp(`#/${name.toLowerCase()}$`));
      await expect(page.getByRole('heading', { level: 2, name, exact: true })).toBeFocused();
      await expect(page.getByRole('heading', { level: 2, name, exact: true })).toBeInViewport();
    }
  });

  test('a section has its own address, from a fresh tab or another page', async ({ page }) => {
    await page.goto('#/experience');
    const heading = page.getByRole('heading', { level: 2, name: 'Experience' });
    await expect(heading).toBeInViewport();
    await page.goto('#/resume');
    await page
      .getByRole('navigation', { name: 'Sections' })
      .getByRole('link', { name: 'Experience' })
      .click();
    await expect(heading).toBeInViewport();
    // Scroll away, then use the same link again.
    await page.evaluate(() => {
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' });
    });
    await page
      .getByRole('navigation', { name: 'Sections' })
      .getByRole('link', { name: 'Experience' })
      .click();
    await expect(heading).toBeInViewport();
  });

  test('a case study marks Projects in the header and leads back there', async ({ page }) => {
    await page.goto(CASE_STUDY);
    await expect(
      page.getByRole('navigation', { name: 'Sections' }).locator('[aria-current]'),
    ).toHaveText('Projects');
    await page.getByRole('link', { name: /All projects/ }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Projects' })).toBeInViewport();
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
            'nav[aria-label="Main"] a, h1, h1 + p, #top ul[aria-label="Contact"], button[aria-expanded]',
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
      expect(boxes).toHaveLength(7);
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

test.describe('live scenery', () => {
  test('shows the time and weather on Mount Hood', async ({ page, mountain }) => {
    mountain.weather = 73;
    await mountain.setTime('2026-12-16T16:25:00-08:00');
    await page.goto('#/');
    await expect(scene(page)).toHaveAttribute('data-scene', 'sunset-snowy');
    await expect(page.getByTestId('snowy')).toBeVisible();
    const button = page.getByRole('button', { name: /Change the scene/ });
    await expect(button).toContainText('32°F');
    await button.click();
    await expect(page.getByText('Snow, 32°F at the summit')).toBeVisible();
    await expect(page.getByRole('switch', { name: 'Live from Mount Hood' })).toBeChecked();
  });

  test('loads only the picture it needs', async ({ page, mountain }) => {
    mountain.weather = 45;
    const pictures = new Set<string>();
    let forecasts = 0;
    page.on('request', (r) => {
      if (r.url().includes('open-meteo')) forecasts++;
      const m = /scenery\/(\w+-\w+)-(wide|tall)\.webp/.exec(r.url());
      if (m?.[1] && !m[1].startsWith('mask')) pictures.add(m[1]);
    });
    await page.goto('#/');
    await expect(scene(page)).toHaveAttribute('data-scene', 'day-cloudy');
    await page.waitForLoadState('networkidle');
    expect([...pictures]).toEqual(['day-rainy']);
    expect(forecasts).toBe(1);
  });

  test('still works when the weather service is down', async ({ page, mountain }) => {
    mountain.weather = 'down';
    await page.goto('#/');
    await expect(scene(page).locator('img')).toHaveAttribute('src', /day-sunny/);
    await page.getByRole('button', { name: /Change the scene/ }).click();
    await expect(page.getByText('Weather unavailable right now')).toBeVisible();
  });

  test('a picked scene stays until live is switched back on', async ({ page }) => {
    await page.goto('#/');
    await pick(page, 'Sunset');
    await pick(page, 'Rainy');
    await expect(scene(page)).toHaveAttribute('data-scene', 'sunset-rainy');
    await page.reload();
    await expect(scene(page)).toHaveAttribute('data-scene', 'sunset-rainy');
    await page.getByRole('button', { name: /Change the scene/ }).click();
    const live = page.getByRole('switch', { name: 'Live from Mount Hood' });
    await expect(live).not.toBeChecked();
    await live.check();
    await expect(scene(page)).toHaveAttribute('data-scene', 'day-sunny');
    await page.reload();
    await expect(scene(page)).toHaveAttribute('data-scene', 'day-sunny');
  });

  test('the menu closes on Escape, returning focus, and on a click elsewhere', async ({ page }) => {
    await page.goto('#/');
    const button = page.getByRole('button', { name: /Change the scene/ });
    const menu = page.getByRole('switch', { name: 'Live from Mount Hood' });
    await button.click();
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    await expect(button).toBeFocused();
    await button.click();
    await page.getByRole('heading', { level: 1 }).click({ force: true });
    await expect(menu).toHaveCount(0);
  });

  test('the open menu fits on small screens and passes axe', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const [width, height] of [
      [320, 568],
      [844, 390],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto('#/');
      await page.getByRole('button', { name: /Change the scene/ }).click();
      const menu = page.getByRole('switch', { name: 'Live from Mount Hood' }).locator('../..');
      const box = (await menu.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      // Measured from the top of the page: anything above that could never be reached.
      const top = box.y + (await page.evaluate(() => window.scrollY));
      expect(top, `${width}x${height}`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      const { blocking, summary } = await axeScan(page);
      expect(blocking, summary.join('\n')).toHaveLength(0);
      await page.reload();
    }
  });

  test('every hour and weather has its pictures', async ({ page }) => {
    test.skip(test.info().project.name !== 'desktop-chromium', 'same files everywhere');
    await page.goto('#/');
    for (const time of TIMES)
      for (const weather of WEATHERS)
        for (const part of ['wide', 'tall', 'clouds-wide', 'clouds-tall']) {
          const name = pictureFor({ time, weather });
          const url = new URL(`scenery/${name}-${part}.webp`, page.url()).toString();
          const res = await page.request.get(url);
          expect(res.headers()['content-type'], url).toContain('image/webp');
        }
  });

  test('clouds load from the right place, in the size for the screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const phone = page.waitForResponse(/-clouds-tall\.webp$/);
    await page.goto('#/');
    expect((await phone).headers()['content-type']).toContain('image/webp');
    const desktop = page.waitForResponse(/-clouds-wide\.webp$/);
    await page.setViewportSize({ width: 1280, height: 800 });
    expect((await desktop).headers()['content-type']).toContain('image/webp');
  });

  test('a silent weather service only holds the mountain up briefly', async ({
    page,
    mountain,
  }) => {
    mountain.weather = 'silent';
    // It gets 1.5 s; the rest is room for a slow machine.
    const picture = page.waitForRequest(/day-sunny-(wide|tall)\.webp$/, { timeout: 6000 });
    await page.goto('#/');
    await picture;
    await expect(scene(page).locator('img')).toHaveAttribute('src', /day-sunny/);
  });

  test('only the home page asks for the weather', async ({ page }) => {
    let forecasts = 0;
    page.on('request', (r) => {
      if (r.url().includes('open-meteo')) forecasts++;
    });
    for (const route of ['#/resume', CASE_STUDY]) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
    }
    expect(forecasts).toBe(0);
    await page.goto('#/');
    await expect(page.getByRole('button', { name: /Change the scene/ })).toContainText('32°F');
    expect(forecasts).toBe(1);
  });

  test('the new picture fades in and the old one is cleaned up', async ({ page }) => {
    await page.goto('#/');
    await expect(scene(page).locator('img')).toHaveAttribute('src', /day-sunny/);
    await pick(page, 'Night');
    const pictures = scene(page).locator('img');
    await expect(pictures).toHaveCount(1);
    await expect(pictures).toHaveAttribute('src', /night-sunny/);
    await expect(scene(page).locator('[data-ready="true"]')).toHaveCount(1);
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
      await pick(page, weather);
      const a = await frame();
      await expect.poll(frame).not.toBe(a);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      // Slow machines take a moment to notice the setting; after that it must hold still.
      await expect(async () => {
        const b = await frame();
        await page.waitForTimeout(300);
        expect(await frame()).toBe(b);
      }).toPass();
    });
});

test('the portrait loads, stays small and sits beside the About heading', async ({ page }) => {
  test.skip(!profile.photo, 'no photo set');
  await page.goto('#/about');
  const photo = page.getByRole('img', { name: `Portrait of ${profile.name}` });
  await expect(photo).toBeInViewport();
  await expect
    .poll(() => photo.evaluate((el) => (el as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  const face = (await photo.boundingBox())!;
  const title = (await page.getByRole('heading', { level: 2, name: 'About' }).boundingBox())!;
  expect(face.width).toBeLessThanOrEqual(100);
  expect(face.width).toBeCloseTo(face.height, 0);
  expect(title.x).toBeGreaterThan(face.x + face.width);
  expect(title.y).toBeLessThan(face.y + face.height);
});

test.describe('project gallery (PRT-11)', () => {
  test('tag filter narrows cards, reflects in URL and survives reload', async ({ page }) => {
    await page.goto('#/projects');
    const group = page.getByRole('group', { name: 'Filter projects by skill' });
    const cards = page.locator('#projects h3');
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
    for (const tags of await page.locator('#projects li ul[aria-label="Skills"]').allInnerTexts())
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
    await expect(page.locator('#projects h3 a')).toHaveCount(projects.length);
    const links = await page
      .locator('#projects h3 a')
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
    await page.locator('#projects h3 a').first().click();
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
  test('email, LinkedIn, GitHub and resume on every page; no phone', async ({ page }) => {
    for (const route of ['#/', '#/resume']) {
      await page.goto(route);
      const contact = page.getByRole('contentinfo').getByRole('list', { name: 'Contact' });
      await expect(contact.locator('a[href^="mailto:"]')).toHaveCount(1);
      await expect(contact.locator('a[href*="linkedin.com/in/"]')).toHaveCount(1);
      await expect(contact.locator('a[href^="https://github.com/"]')).toHaveCount(1);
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
    const main = page.locator('#projects');
    await expect(main.getByText(/No projects are tagged/)).toBeVisible();
    await expect(main.locator('h3')).toHaveCount(0);
    await expect(main.getByRole('button', { name: 'All', exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await main.getByRole('button', { name: 'Show all projects' }).click();
    await expect(main.locator('h3').first()).toBeVisible();
    await expect(page).not.toHaveURL(/tag=/);
  });

  test('route change jumps to top instantly', async ({ page }) => {
    await page.goto('#/projects');
    await page.locator('#projects h3 a').first().click();
    await page.waitForTimeout(50);
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(5);
  });
});
