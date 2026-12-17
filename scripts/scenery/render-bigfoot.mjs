// Renders the easter egg's walk cycle to public/scenery/bigfoot.webp. Same needs as render.mjs.
//   node scripts/scenery/render-bigfoot.mjs [--png=FILE]   (--png also keeps a lossless copy)
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const keep = process.argv.find((a) => a.startsWith('--png='))?.slice(6);
const server = createServer((q, r) => {
  const js = q.url === '/bigfoot.js';
  r.setHeader('content-type', js ? 'text/javascript' : 'text/html');
  r.end(
    js ? readFileSync(join(import.meta.dirname, 'bigfoot.js')) : '<!doctype html><title>b</title>',
  );
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
});
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const { url, hairs } = await page.evaluate(async () =>
    (await import('/bigfoot.js')).renderStrip(),
  );
  const png = keep ? resolve(keep) : join(tmpdir(), `bigfoot-${process.pid}.png`);
  writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'));
  const webp = resolve('public/scenery/bigfoot.webp');
  execFileSync('cwebp', ['-quiet', '-m', '6', '-q', '68', '-alpha_q', '80', png, '-o', webp]);
  if (!keep) rmSync(png);
  console.log(`${hairs} hairs, ${(statSync(webp).size / 1024).toFixed(0)} KB`);
} finally {
  await browser.close();
  server.close();
}
