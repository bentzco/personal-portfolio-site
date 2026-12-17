// Renders the home page scenery to public/scenery/.
//   node scripts/scenery/render.mjs                       everything, final quality
//   node scripts/scenery/render.mjs --only=day-sunny      some of it
//   node scripts/scenery/render.mjs --draft --out=DIR     quick look, PNG only
// Needs a desktop Chrome with a real GPU (CHROME_PATH to override) and cwebp on the PATH.
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { readDem } from './dem.mjs';

const arg = (k, d) => {
  const a = process.argv.find((x) => x === `--${k}` || x.startsWith(`--${k}=`));
  return a ? (a.split('=')[1] ?? true) : d;
};
const draft = !!arg('draft', false);
const out = resolve(arg('out', 'public/scenery'));
const only = arg('only', '');
const parts = arg('parts', 'wide,tall,clouds,masks').split(',');
mkdirSync(out, { recursive: true });

const dem = readDem();
const bearing = Number(arg('bearing', 300));

const here = import.meta.dirname;
const server = createServer((q, r) => {
  if (q.url === '/dem') return r.end(Buffer.from(dem.data.buffer));
  const f = { '/scene.js': 'scene.js', '/lights.js': 'lights.js' }[q.url];
  r.setHeader('content-type', f ? 'text/javascript' : 'text/html');
  r.end(f ? readFileSync(join(here, f)) : '<!doctype html><title>scenery</title>');
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));

const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'],
});
const page = await browser.newPage();
page.on('console', (m) => console.log('  [page]', m.text()));
page.on('pageerror', (e) => console.log('  [error]', e.message));
await page.goto(`http://127.0.0.1:${server.address().port}/`);

function save(name, dataUrl, args) {
  const png = join(out, `${name}.png`);
  writeFileSync(png, Buffer.from(dataUrl.split(',')[1], 'base64'));
  if (draft) return console.log(`  ${name}.png`);
  const webp = join(out, `${name}.webp`);
  execFileSync('cwebp', ['-quiet', '-m', '6', ...args, png, '-o', webp]);
  unlinkSync(png);
  console.log(`  ${name}.webp  ${(statSync(webp).size / 1024).toFixed(0)} KB`);
}

// Night needs more to avoid banding; falling snow hides a lot, and phones wait for these.
const quality = (t, k, frame) =>
  k === 'snowy' && frame === 'tall' ? '48' : t === 'night' ? '74' : '66';

try {
  console.log(
    await page.evaluate(
      async ([w, h, bearing]) => {
        const [S, L] = await Promise.all([import('/scene.js'), import('/lights.js')]);
        Object.assign(window, { S, L });
        const data = new Float32Array(await (await fetch('/dem')).arrayBuffer());
        const d = document.createElement('canvas').getContext('webgl2');
        const i = d.getExtension('WEBGL_debug_renderer_info');
        return {
          gpu: i && d.getParameter(i.UNMASKED_RENDERER_WEBGL),
          ...S.setup({ w, h, data }, bearing),
        };
      },
      [dem.w, dem.h, bearing],
    ),
  );
  const { times, kinds } = await page.evaluate(() => ({
    times: window.L.TIME_NAMES,
    kinds: window.L.WEATHER_NAMES,
  }));
  const opts = draft ? { samples: 4, scale: Number(arg('scale', 0.5)) } : { samples: 32, scale: 1 };
  for (const t of times)
    for (const k of kinds) {
      const name = `${t}-${k}`;
      if (only && !only.split(',').includes(name)) continue;
      for (const frame of ['wide', 'tall']) {
        if (!parts.includes(frame)) continue;
        const t0 = Date.now();
        const url = await page.evaluate(
          ([f, t, k, o]) => window.S.renderView(f, window.L.light(t, k), o),
          [frame, t, k, opts],
        );
        save(`${name}-${frame}`, url, ['-q', quality(t, k, frame), '-sharp_yuv']);
        console.log(`    ${((Date.now() - t0) / 1000).toFixed(1)}s`);
      }
      if (parts.includes('clouds')) {
        const url = await page.evaluate(
          ([t, k]) => window.S.renderClouds(window.L.light(t, k)),
          [t, k],
        );
        // Phones get a half-size copy: clouds are soft, so it looks the same.
        save(`${name}-clouds-tall`, url, ['-q', '62', '-alpha_q', '70', '-resize', '1090', '320']);
        save(`${name}-clouds-wide`, url, ['-q', '62', '-alpha_q', '70']);
      }
    }
  if (parts.includes('masks'))
    for (const frame of ['wide', 'tall'])
      for (const kind of ['sky', 'far']) {
        const url = await page.evaluate(
          ([f, m, o]) => window.S.renderMask(f, m, o),
          [frame, kind, { samples: draft ? 4 : 24, scale: 0.6 }],
        );
        save(`mask-${kind}-${frame}`, url, ['-q', '10', '-alpha_q', '60']);
      }
} finally {
  await browser.close();
  server.close();
}
