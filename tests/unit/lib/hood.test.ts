import { describe, expect, it, vi } from 'vitest';
import {
  FRESH_MS,
  cachedConditions,
  fetchConditions,
  hoodTime,
  parseConditions,
  sunElevation,
} from '../../../src/lib/hood';

const at = (iso: string) => Date.parse(iso);
const answer = (weather_code: number, temperature_2m = 21.4) => ({
  current: { weather_code, temperature_2m },
});
const memory = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
};

describe('time of day on Mount Hood', () => {
  it('knows how high the sun gets at noon', () => {
    // Latitude 45.37: noon heights at the solstices are 90 - 45.37 ± 23.44.
    expect(sunElevation(at('2026-06-21T13:09:00-07:00'))).toBeCloseTo(68.1, 0);
    expect(sunElevation(at('2026-12-21T12:05:00-08:00'))).toBeCloseTo(21.2, 0);
  });
  it('follows the real day, summer and winter', () => {
    const cases = [
      ['2026-12-16T03:00:00-08:00', 'night'],
      ['2026-12-16T07:40:00-08:00', 'sunrise'],
      ['2026-12-16T12:00:00-08:00', 'day'],
      ['2026-12-16T16:25:00-08:00', 'sunset'],
      ['2026-12-16T18:00:00-08:00', 'night'],
      ['2026-06-21T05:20:00-07:00', 'sunrise'],
      ['2026-06-21T18:00:00-07:00', 'day'],
      ['2026-06-21T20:55:00-07:00', 'sunset'],
    ] as const;
    for (const [when, expected] of cases) expect(hoodTime(at(when)), when).toBe(expected);
  });
});

describe('weather on Mount Hood', () => {
  it('turns weather codes into a scene and words', () => {
    expect(parseConditions(answer(0))).toEqual({ weather: 'sunny', summary: 'Clear', tempF: 21 });
    expect(parseConditions(answer(45))?.weather).toBe('cloudy');
    expect(parseConditions(answer(63))?.weather).toBe('rainy');
    expect(parseConditions(answer(75))?.summary).toBe('Heavy snow');
  });
  it('rejects anything unexpected instead of guessing', () => {
    for (const bad of [null, {}, 'oops', answer(1234), { current: { weather_code: 0 } }])
      expect(parseConditions(bad)).toBeNull();
  });
  it('remembers an answer for a while, then asks again', async () => {
    const cache = memory();
    vi.stubGlobal('fetch', () => Promise.resolve(Response.json(answer(71))));
    const signal = new AbortController().signal;
    expect((await fetchConditions(cache, signal))?.weather).toBe('snowy');
    expect(cachedConditions(cache, Date.now())?.weather).toBe('snowy');
    expect(cachedConditions(cache, Date.now() + FRESH_MS + 1)).toBeNull();
    vi.unstubAllGlobals();
  });
  it('gives up quietly when the service is down', async () => {
    const signal = new AbortController().signal;
    for (const fails of [
      () => Promise.reject(new Error('offline')),
      () => Promise.resolve(new Response('busy', { status: 503 })),
    ]) {
      vi.stubGlobal('fetch', fails);
      expect(await fetchConditions(memory(), signal)).toBeNull();
    }
    vi.unstubAllGlobals();
    expect(cachedConditions({ getItem: () => '{broken', setItem: () => undefined }, 0)).toBeNull();
  });
});
