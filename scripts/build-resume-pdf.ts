/**
 * Prints the built site's resume page to public/resume.pdf (and dist/resume.pdf when a build exists).
 * Usage: npm run build && npm run resume:pdf
 * Needs a Chromium: Playwright's own (npx playwright install chromium) or set CHROME_PATH.
 */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { preview } from 'vite';
import { chromium } from '@playwright/test';

const out = resolve('public/resume.pdf');
const server = await preview({ preview: { port: 4174, strictPort: true }, logLevel: 'warn' });
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
);
try {
  const page = await browser.newPage();
  await page.emulateMedia({ media: 'print', colorScheme: 'light' });
  await page.addInitScript(() => {
    localStorage.setItem('pnw-theme', 'light');
  });
  await page.goto('http://localhost:4174/#/resume', { waitUntil: 'networkidle' });
  await page.getByRole('heading', { level: 1 }).waitFor();
  mkdirSync(resolve('public'), { recursive: true });
  await page.pdf({ path: out, format: 'Letter', printBackground: false, preferCSSPageSize: true });
  if (existsSync(resolve('dist'))) copyFileSync(out, resolve('dist/resume.pdf'));
  console.log(`Wrote ${out}`);
} finally {
  await browser.close();
  await new Promise<void>((done) => {
    server.httpServer.close(() => {
      done();
    });
  });
}
