import type { Project } from '../content/schema';

/** Every tag used by any project, most-used first, then alphabetical. */
export function allTags(projects: readonly Project[]): string[] {
  const counts = new Map<string, number>();
  for (const p of projects) for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([t]) => t);
}

/** Featured first, then newest, keeping content order for ties. */
export function sortProjects(projects: readonly Project[]): Project[] {
  return projects
    .map((p, i) => ({ p, i }))
    .sort(
      (a, b) =>
        Number(b.p.featured) - Number(a.p.featured) ||
        (b.p.year ?? 0) - (a.p.year ?? 0) ||
        a.i - b.i,
    )
    .map(({ p }) => p);
}

export function filterByTag(projects: readonly Project[], tag: string | null): Project[] {
  return tag ? projects.filter((p) => p.tags.includes(tag)) : [...projects];
}
