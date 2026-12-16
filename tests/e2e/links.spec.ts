import { test, expect } from './fixtures';

/**
 * Crawls every hash route reachable from home, fails on any internal link that
 * lands on the 404 page, any same-origin asset that returns >= 400, and (unless
 * SKIP_EXTERNAL_LINKS=1) any external link that does not answer < 400.
 */
test('no broken internal, asset, or external links', async ({ page, request }) => {
  test.setTimeout(120_000);
  test.skip(test.info().project.name !== 'desktop-chromium', 'crawl once');
  const badAssets: string[] = [];
  page.on('response', (r) => {
    if (r.url().startsWith('http://localhost') && r.status() >= 400)
      badAssets.push(`${r.status()} ${r.url()}`);
  });

  const toVisit = ['#/'];
  const seen = new Set<string>();
  const external = new Set<string>();
  const broken: string[] = [];

  while (toVisit.length) {
    const route = toVisit.shift()!;
    if (seen.has(route)) continue;
    seen.add(route);
    await page.goto(route);
    await page.waitForLoadState('networkidle');
    if (route !== '#/' && (await page.getByRole('heading', { name: /not found|404/i }).count())) {
      broken.push(`internal ${route}`);
      continue;
    }
    const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')!));
    for (const href of hrefs) {
      if (href.startsWith('#/')) toVisit.push(href.split('?')[0] ?? href);
      else if (href.startsWith('#')) {
        const id = href.slice(1);
        if (id && !(await page.locator(`[id="${id}"]`).count()))
          broken.push(`anchor ${href} on ${route}`);
      } else if (/^https?:/.test(href)) external.add(href);
      else if (href.startsWith('mailto:'))
        expect(href).toMatch(/^mailto:[^@\s]+@[^@\s]+\.[a-z]+$/i);
      else if (href.startsWith('tel:')) broken.push(`phone number exposed: ${href}`);
      else {
        const res = await request.get(new URL(href, page.url()).toString());
        if (res.status() >= 400) broken.push(`${res.status()} ${href} on ${route}`);
      }
    }
  }

  if (process.env.SKIP_EXTERNAL_LINKS !== '1') {
    for (const url of external) {
      if (/linkedin\.com/.test(url)) continue; // LinkedIn returns 999 to bots; format-checked below
      const res = await request
        .head(url, { failOnStatusCode: false, timeout: 15_000 })
        .catch(() => null);
      const ok =
        res && res.status() < 400
          ? true
          : (await request.get(url, { timeout: 15_000 }).catch(() => null))?.ok();
      if (!ok) broken.push(`external ${url}`);
    }
  }
  for (const url of external)
    if (/linkedin\.com/.test(url))
      expect(url).toMatch(/^https:\/\/(www\.)?linkedin\.com\/in\/[\w-]+\/?$/);

  expect([...broken, ...badAssets]).toEqual([]);
});
