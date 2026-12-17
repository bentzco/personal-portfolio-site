import type { TimeOfDay, Weather } from './scene';

const LAT = 45.3735;
const LON = -121.6959;

/** The sun's height above Mount Hood's horizon, in degrees. Good to about a tenth of a degree. */
export function sunElevation(ms: number): number {
  const r = Math.PI / 180;
  const d = ms / 864e5 - 10957.5; // days since noon on 1 January 2000
  const g = (357.529 + 0.98560028 * d) * r;
  const l = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r;
  const e = 23.439 * r;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
  const dec = Math.asin(Math.sin(e) * Math.sin(l));
  const h = ((18.697374558 + 24.06570982441908 * d) * 15 + LON) * r - ra;
  return (
    Math.asin(Math.sin(LAT * r) * Math.sin(dec) + Math.cos(LAT * r) * Math.cos(dec) * Math.cos(h)) /
    r
  );
}

/** Sunrise and sunset scenes run from civil twilight until the sun is clear of the horizon. */
export function hoodTime(ms: number): TimeOfDay {
  const now = sunElevation(ms);
  if (now < -6) return 'night';
  if (now > 6) return 'day';
  return sunElevation(ms + 6e5) > now ? 'sunrise' : 'sunset';
}

export interface Conditions {
  weather: Weather;
  /** In words, e.g. "Light snow". */
  summary: string;
  tempF: number;
}

/** WMO weather codes, as reported by Open-Meteo. */
const CODES: [codes: number[], weather: Weather, summary: string][] = [
  [[0], 'sunny', 'Clear'],
  [[1], 'sunny', 'Mostly clear'],
  [[2], 'sunny', 'Partly cloudy'],
  [[3], 'cloudy', 'Overcast'],
  [[45, 48], 'cloudy', 'Fog'],
  [[51, 53, 55], 'rainy', 'Drizzle'],
  [[56, 57], 'rainy', 'Freezing drizzle'],
  [[61, 80], 'rainy', 'Light rain'],
  [[63, 81], 'rainy', 'Rain'],
  [[65, 82], 'rainy', 'Heavy rain'],
  [[66, 67], 'rainy', 'Freezing rain'],
  [[71, 77, 85], 'snowy', 'Light snow'],
  [[73], 'snowy', 'Snow'],
  [[75, 86], 'snowy', 'Heavy snow'],
  [[95, 96, 99], 'rainy', 'Thunderstorm'],
];

/** Turns Open-Meteo's answer into conditions, or null if it isn't what we expect. */
export function parseConditions(json: unknown): Conditions | null {
  const current = (json as { current?: Record<string, unknown> } | null)?.current;
  const code = current?.weather_code;
  const temp = current?.temperature_2m;
  const match = CODES.find(([codes]) => codes.some((c) => c === code));
  if (!match || typeof temp !== 'number') return null;
  return { weather: match[1], summary: match[2], tempF: Math.round(temp) };
}

const FORECAST_URL = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&current=temperature_2m,weather_code&temperature_unit=fahrenheit`;
const CACHE_KEY = 'hood-conditions';
export const FRESH_MS = 15 * 60_000;

type Cache = Pick<Storage, 'getItem' | 'setItem'> | undefined;

export function cachedConditions(cache: Cache, now: number): Conditions | null {
  try {
    const saved = JSON.parse(cache?.getItem(CACHE_KEY) ?? 'null') as {
      at: number;
      conditions: Conditions;
    } | null;
    return saved && now - saved.at < FRESH_MS ? saved.conditions : null;
  } catch {
    return null;
  }
}

/** Mount Hood's weather now. Null on any failure: the page works fine without it. */
export async function fetchConditions(
  cache: Cache,
  signal?: AbortSignal,
): Promise<Conditions | null> {
  try {
    const res = await fetch(FORECAST_URL, signal ? { signal } : {});
    const conditions = res.ok ? parseConditions(await res.json()) : null;
    if (conditions) cache?.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), conditions }));
    return conditions;
  } catch {
    return null;
  }
}
