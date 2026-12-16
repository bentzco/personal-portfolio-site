import { describe, expect, it } from 'vitest';
import { allTags, filterByTag, sortProjects } from '../../../src/lib/projects';
import { WAYPOINTS, smoothPath } from '../../../src/lib/trail';
import type { Project } from '../../../src/content/schema';

const p = (slug: string, o: Partial<Project> = {}): Project => ({
  slug,
  title: slug,
  tagline: 't',
  status: 'complete',
  featured: false,
  tags: ['SQL'],
  stack: ['x'],
  problem: 'p',
  approach: ['a'],
  result: 'r',
  links: [],
  ...o,
});

describe('projects', () => {
  const list = [
    p('old', { year: 2020, tags: ['SQL', 'Python'] }),
    p('feat', { featured: true, year: 2019, tags: ['React'] }),
    p('new', { year: 2025, tags: ['SQL'] }),
    p('undated', { tags: ['Python', 'SQL'] }),
  ];
  it('tags: most used first, then alphabetical', () => {
    expect(allTags(list)).toEqual(['SQL', 'Python', 'React']);
  });
  it('sort: featured, then newest, then content order', () => {
    expect(sortProjects(list).map((x) => x.slug)).toEqual(['feat', 'new', 'old', 'undated']);
  });
  it('sort does not mutate input', () => {
    const copy = [...list];
    sortProjects(list);
    expect(list).toEqual(copy);
  });
  it('filter', () => {
    expect(filterByTag(list, 'Python').map((x) => x.slug)).toEqual(['old', 'undated']);
    expect(filterByTag(list, null)).toHaveLength(4);
    expect(filterByTag(list, 'Nope')).toEqual([]);
  });
});

describe('trail', () => {
  it('visits the three pages in order', () => {
    expect(WAYPOINTS.map((w) => w.label)).toEqual(['About', 'Experience', 'Projects']);
  });
  it('produces a valid SVG path that starts and ends on the given points', () => {
    const d = smoothPath([
      [0, 10],
      [20, 5],
      [40, 30],
    ]);
    expect(d).toMatch(/^M [\d.]+ [\d.]+( C( [\d.-]+){6})+$/);
    expect(d.startsWith('M 0 10 ')).toBe(true);
    expect(d.endsWith(' 40 30')).toBe(true);
  });
  it('handles 0 and 1 points', () => {
    expect(smoothPath([])).toBe('');
    expect(smoothPath([[1, 2]])).toBe('M 1 2');
  });
});
