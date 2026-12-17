/**
 * Runs in the <head>, before the app: vite.config.ts bundles this file and puts it inline in the
 * page. It sets the theme before first paint, so there is no flash of the wrong palette, and starts
 * the weather and the first picture downloading while the rest of the code is still on its way.
 */
import { cachedConditions, fetchConditions, hoodTime } from './lib/hood';
import type { Conditions } from './lib/hood';
import { autoTheme, pictureFor, readScene, readTheme } from './lib/scene';
import { isHome } from './lib/trail';

declare global {
  interface Window {
    /** Mount Hood's weather, already on its way when the app starts. */
    hoodConditions?: Promise<Conditions | null>;
  }
}

let storage: Storage | undefined;
try {
  storage = window.localStorage;
} catch {
  // Blocked storage: no saved choices.
}

const now = Date.now();
const picked = readScene(storage);
const time = picked?.time ?? hoodTime(now);
const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
document.documentElement.dataset.theme = readTheme(storage) ?? autoTheme(time, systemDark);

const cached = cachedConditions(storage, now);
window.hoodConditions = cached ? Promise.resolve(cached) : fetchConditions(storage);

const preload = (weather = picked?.weather) => {
  if (!weather) return;
  const tall = window.matchMedia('(max-aspect-ratio: 1/1)').matches;
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.fetchPriority = 'high';
  link.href = `scenery/${pictureFor({ time, weather })}-${tall ? 'tall' : 'wide'}.webp`;
  document.head.append(link);
};
if (isHome(window.location.hash.slice(1).split('?')[0] || '/')) {
  if (picked) preload();
  else
    void window.hoodConditions.then((c) => {
      preload(c?.weather);
    });
}
