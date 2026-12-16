import { describe, expect, it } from 'vitest';
import {
  TIME_KEY,
  defaultTime,
  readTime,
  readWeather,
  save,
  textTone,
  themeFor,
} from '../../../src/lib/scene';

describe('scene', () => {
  it('reads only valid stored choices', () => {
    expect(readTime({ getItem: () => 'sunset' })).toBe('sunset');
    expect(readTime({ getItem: () => 'teatime' })).toBeNull();
    expect(readWeather({ getItem: () => 'snowy' })).toBe('snowy');
    expect(readWeather(undefined)).toBeNull();
  });
  it('survives blocked storage', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    expect(readTime({ getItem: blocked })).toBeNull();
    expect(() => {
      save({ setItem: blocked }, TIME_KEY, 'day');
    }).not.toThrow();
  });
  it('starts at night for dark-mode visitors and follows the clock for everyone else', () => {
    expect(defaultTime(true, 12)).toBe('night');
    expect([6, 12, 18].map((h) => defaultTime(false, h))).toEqual(['sunrise', 'day', 'sunset']);
  });
  it('only night is dark, so the theme never flips with the clock', () => {
    expect(themeFor('night')).toBe('dark');
    for (let h = 0; h < 24; h++) expect(themeFor(defaultTime(false, h))).toBe('light');
  });
  it('uses dark text only over pale overcast skies', () => {
    expect(textTone('day', 'snowy')).toBe('ink');
    expect(textTone('day', 'sunny')).toBe('paper');
    expect(textTone('night', 'snowy')).toBe('paper');
  });
});
