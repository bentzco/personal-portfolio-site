import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { WAYPOINTS, smoothPath } from '../lib/trail';
import type { Point } from '../lib/trail';
import styles from './SceneTrail.module.css';

interface Route {
  /** Size of the matching scenery frame; points are in these units. */
  size: Point;
  path: readonly Point[];
  /** Where About, Experience and Projects sit. Each is also a point on the path. */
  stops: readonly [Point, Point, Point];
}

// Hand-placed on the rendered scenery: up out of the firs, across the foothills, then the summit.
const WIDE: Route = {
  size: [1600, 900],
  path: [
    [716, 910],
    [742, 800],
    [800, 712],
    [930, 672],
    [1080, 622],
    [1168, 549],
    [1104, 487],
    [1000, 452],
    [968, 398],
    [1030, 330],
    [1072, 262],
    [1112, 166],
  ],
  stops: [
    [800, 712],
    [1168, 549],
    [968, 398],
  ],
};
const TALL: Route = {
  size: [1080, 2100],
  path: [
    [420, 2110],
    [300, 1900],
    [270, 1740],
    [320, 1600],
    [450, 1510],
    [590, 1450],
    [600, 1350],
    [480, 1275],
    [350, 1210],
    [330, 1115],
    [440, 1000],
    [510, 910],
    [537, 826],
  ],
  stops: [
    [320, 1600],
    [600, 1350],
    [330, 1115],
  ],
};

/** The site's main navigation on the home page: a trail through the scenery with three stops. */
export function SceneTrail() {
  return (
    <nav aria-label="Main" className={styles.nav}>
      {[WIDE, TALL].map((r) => (
        <svg
          key={r.size[0]}
          className={r === WIDE ? styles.wide : styles.tall}
          viewBox={`0 0 ${r.size[0]} ${r.size[1]}`}
          aria-hidden="true"
          focusable="false"
        >
          <path className={styles.casing} d={smoothPath(r.path)} />
          <path className={styles.dots} d={smoothPath(r.path)} />
        </svg>
      ))}
      <ol role="list">
        {WAYPOINTS.map((w, i) => (
          <li
            key={w.to}
            className={styles.stop}
            style={
              {
                '--wx': percent(WIDE, i, 0),
                '--wy': percent(WIDE, i, 1),
                '--tx': percent(TALL, i, 0),
                '--ty': percent(TALL, i, 1),
              } as CSSProperties
            }
          >
            <Link to={w.to} className={styles.link}>
              <span className={styles.dot} aria-hidden="true" />
              <span className={styles.label}>{w.label}</span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function percent(route: Route, stop: number, axis: 0 | 1): string {
  return `${((route.stops[stop]?.[axis] ?? 0) / route.size[axis]) * 100}%`;
}
