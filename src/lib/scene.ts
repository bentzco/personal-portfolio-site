export const TIMES = ['sunrise', 'day', 'sunset', 'night'] as const;
export const WEATHERS = ['sunny', 'rainy', 'snowy'] as const;
export type TimeOfDay = (typeof TIMES)[number];
export type Weather = (typeof WEATHERS)[number];
export type Theme = 'light' | 'dark';

/** Also read by the inline script in index.html, which sets the theme before first paint. */
export const TIME_KEY = 'pnw-time';
export const WEATHER_KEY = 'pnw-weather';

type Reader = Pick<Storage, 'getItem'> | undefined;
type Writer = Pick<Storage, 'setItem'> | undefined;

function read<T extends string>(storage: Reader, key: string, allowed: readonly T[]): T | null {
  try {
    const v = storage?.getItem(key);
    return allowed.find((a) => a === v) ?? null;
  } catch {
    return null;
  }
}

export const readTime = (storage: Reader) => read(storage, TIME_KEY, TIMES);
export const readWeather = (storage: Reader) => read(storage, WEATHER_KEY, WEATHERS);

export function save(storage: Writer, key: string, value: string): void {
  try {
    storage?.setItem(key, value);
  } catch {
    // Blocked storage: the choice simply won't persist.
  }
}

/** Until someone picks, dark-mode visitors get the night scene and everyone else gets the hour. */
export function defaultTime(systemPrefersDark: boolean, hour: number): TimeOfDay {
  if (systemPrefersDark) return 'night';
  if (hour < 9) return 'sunrise';
  return hour < 16 ? 'day' : 'sunset';
}

/** Night is the site's dark mode; every other hour is light. */
export function themeFor(time: TimeOfDay): Theme {
  return time === 'night' ? 'dark' : 'light';
}

/** Overcast daylight is pale, so text over it has to be dark; everywhere else it is light. */
export function textTone(time: TimeOfDay, weather: Weather): 'ink' | 'paper' {
  return time !== 'night' && weather !== 'sunny' ? 'ink' : 'paper';
}
