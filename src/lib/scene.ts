export const TIMES = ['sunrise', 'day', 'sunset', 'night'] as const;
export const WEATHERS = ['sunny', 'cloudy', 'rainy', 'snowy'] as const;
export type TimeOfDay = (typeof TIMES)[number];
export type Weather = (typeof WEATHERS)[number];
export type Theme = 'light' | 'dark';
export interface Scene {
  time: TimeOfDay;
  weather: Weather;
}

export const SCENE_KEY = 'pnw-scene';
export const THEME_KEY = 'pnw-theme';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined;

function read(storage: Store, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Saves a choice, or forgets it when the value is null. */
export function save(storage: Store, key: string, value: string | null): void {
  try {
    if (value === null) storage?.removeItem(key);
    else storage?.setItem(key, value);
  } catch {
    // Blocked storage: the choice simply won't persist.
  }
}

/** The scene someone picked, stored as "sunset-snowy"; null means follow Mount Hood live. */
export function readScene(storage: Store): Scene | null {
  const [t, w] = (read(storage, SCENE_KEY) ?? '').split('-');
  const time = TIMES.find((x) => x === t);
  const weather = WEATHERS.find((x) => x === w);
  return time && weather ? { time, weather } : null;
}

export function readTheme(storage: Store): Theme | null {
  const v = read(storage, THEME_KEY);
  return v === 'light' || v === 'dark' ? v : null;
}

/** Without a choice of their own, people get dark pages at night or if their system asks for them. */
export function autoTheme(time: TimeOfDay, systemPrefersDark: boolean): Theme {
  return systemPrefersDark || time === 'night' ? 'dark' : 'light';
}

/** Screens at least as tall as they are wide get their own crop. Scenery.module.css agrees. */
export const TALL = '(max-aspect-ratio: 1/1)';

/** Which rendered picture a scene uses. Cloudy is the rainy picture without the rain. */
export function pictureFor({ time, weather }: Scene): string {
  return `${time}-${weather === 'cloudy' ? 'rainy' : weather}`;
}

/** Overcast daylight is pale, so text over it has to be dark; everywhere else it is light. */
export function textTone({ time, weather }: Scene): 'ink' | 'paper' {
  return time !== 'night' && weather !== 'sunny' ? 'ink' : 'paper';
}
