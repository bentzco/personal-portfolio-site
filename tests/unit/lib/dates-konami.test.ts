import { describe, expect, it } from 'vitest';
import {
  currentYearMonth,
  formatRange,
  formatYearMonth,
  toYearFraction,
} from '../../../src/lib/dates';
import { KONAMI, createSequenceMatcher } from '../../../src/lib/konami';

describe('dates', () => {
  it('formats year-month', () => {
    expect(formatYearMonth('2023-08')).toBe('Aug 2023');
    expect(formatYearMonth('2023-12')).toBe('Dec 2023');
  });
  it('passes through malformed input instead of printing "undefined"', () => {
    expect(formatYearMonth('2023-13')).toBe('2023-13');
    expect(formatYearMonth('junk')).toBe('junk');
  });
  it('open-ended range reads Present', () => {
    expect(formatRange('2024-06')).toBe('Jun 2024 – Present');
    expect(formatRange('2022-01', '2022-08')).toBe('Jan 2022 – Aug 2022');
  });
  it('year fraction', () => {
    expect(toYearFraction('2024-01')).toBe(2024);
    expect(toYearFraction('2024-07')).toBeCloseTo(2024.5);
  });
  it('current year-month is zero-padded', () => {
    expect(currentYearMonth(new Date(2026, 2, 5))).toBe('2026-03');
  });
});

describe('konami matcher', () => {
  it('fires on the full sequence, case-insensitive letters', () => {
    const m = createSequenceMatcher();
    const keys = [...KONAMI.slice(0, -2), 'B', 'A'];
    expect(keys.map(m).at(-1)).toBe(true);
  });
  it('tolerates junk before the sequence and resets after firing', () => {
    const m = createSequenceMatcher();
    ['x', 'ArrowUp', ...KONAMI.slice(0, -1)].forEach(m);
    expect(m('a')).toBe(true);
    expect(m('a')).toBe(false);
  });
  it('does not fire on a near miss', () => {
    const m = createSequenceMatcher();
    expect([...KONAMI.slice(0, -1), 'x'].map(m).some(Boolean)).toBe(false);
  });
});
