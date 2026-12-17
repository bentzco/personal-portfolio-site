import { describe, expect, it } from 'vitest';
import {
  SCENE_KEY,
  THEME_KEY,
  autoTheme,
  pictureFor,
  readScene,
  readTheme,
  save,
  textTone,
} from '../../../src/lib/scene';

const store = (initial: Record<string, string> = {}) => {
  const m = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
};

describe('scene', () => {
  it('reads only valid stored choices', () => {
    expect(readScene(store({ [SCENE_KEY]: 'sunset-snowy' }))).toEqual({
      time: 'sunset',
      weather: 'snowy',
    });
    for (const bad of ['teatime-snowy', 'sunset', 'sunset-frogs', ''])
      expect(readScene(store({ [SCENE_KEY]: bad }))).toBeNull();
    expect(readTheme(store({ [THEME_KEY]: 'dark' }))).toBe('dark');
    expect(readTheme(store({ [THEME_KEY]: 'purple' }))).toBeNull();
    expect(readScene(undefined)).toBeNull();
  });
  it('saves a choice and forgets it again', () => {
    const s = store();
    save(s, SCENE_KEY, 'day-rainy');
    expect(readScene(s)).toEqual({ time: 'day', weather: 'rainy' });
    save(s, SCENE_KEY, null);
    expect(readScene(s)).toBeNull();
  });
  it('survives blocked storage', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    const s = { getItem: blocked, setItem: blocked, removeItem: blocked };
    expect(readScene(s)).toBeNull();
    expect(() => {
      save(s, SCENE_KEY, 'day-sunny');
    }).not.toThrow();
  });
  it('goes dark at night, or when the system asks', () => {
    expect(autoTheme('night', false)).toBe('dark');
    expect(autoTheme('day', true)).toBe('dark');
    expect(autoTheme('day', false)).toBe('light');
  });
  it('cloudy borrows the rainy picture', () => {
    expect(pictureFor({ time: 'day', weather: 'cloudy' })).toBe('day-rainy');
    expect(pictureFor({ time: 'day', weather: 'snowy' })).toBe('day-snowy');
  });
  it('uses dark text only over pale overcast skies', () => {
    expect(textTone({ time: 'day', weather: 'cloudy' })).toBe('ink');
    expect(textTone({ time: 'day', weather: 'sunny' })).toBe('paper');
    expect(textTone({ time: 'night', weather: 'snowy' })).toBe('paper');
  });
});
