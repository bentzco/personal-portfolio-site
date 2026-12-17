export type Point = readonly [x: number, y: number];

/** The three stops on the site, in order. Each is a section of the home page with its own address. */
export const WAYPOINTS = [
  { id: 'about', to: '/about', label: 'About' },
  { id: 'experience', to: '/experience', label: 'Experience' },
  { id: 'projects', to: '/projects', label: 'Projects' },
] as const;
export type SectionId = (typeof WAYPOINTS)[number]['id'];

/** Which section an address points at; null for the top of the page or another page entirely. */
export function sectionAt(pathname: string): SectionId | null {
  return WAYPOINTS.find((w) => w.to === pathname)?.id ?? null;
}

/** Addresses that all show the one scrolling home page. */
export function isHome(pathname: string): boolean {
  return pathname === '/' || sectionAt(pathname) !== null;
}

/** Catmull-Rom spline through the points, as cubic Béziers. */
export function smoothPath(points: readonly Point[]): string {
  const [first] = points;
  if (!first) return '';
  const f = (n: number) => Number(n.toFixed(2));
  let d = `M ${f(first[0])} ${f(first[1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    if (!p1 || !p2) continue;
    const p0 = points[i - 1] ?? p1;
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}
