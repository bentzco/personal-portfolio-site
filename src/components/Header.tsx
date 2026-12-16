import { Link, NavLink } from 'react-router';
import { content } from '../../content';
import { WAYPOINTS, smoothPath } from '../lib/trail';
import { ThemeToggle } from './ThemeToggle';
import styles from './Header.module.css';

// The home page trail in miniature. x is in sixths of the width, so the stops sit at 1, 3 and 5;
// y matches the dot heights in Header.module.css.
const PATH = smoothPath([
  [0, 25],
  [1, 22],
  [2, 23],
  [3, 15],
  [4, 17],
  [5, 8],
  [6, 4],
]);

export function Header() {
  return (
    <header className={styles.header}>
      <div className={`container ${styles.bar}`}>
        <Link to="/" className={styles.brand} aria-label={`${content.profile.name}, home`}>
          <svg viewBox="0 0 64 64" width="28" height="28" aria-hidden="true" focusable="false">
            <path d="M4 52 L24 18 L32 30 L40 16 L60 52 Z" fill="var(--accent)" />
          </svg>
          <span className={styles.name}>{content.profile.name}</span>
        </Link>
        <nav aria-label="Main" className={styles.trail}>
          <svg viewBox="0 0 6 30" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d={PATH} />
          </svg>
          <ol role="list">
            {WAYPOINTS.map((w) => (
              <li key={w.to}>
                <NavLink to={w.to}>
                  <span className={styles.dot} aria-hidden="true" />
                  {w.label}
                </NavLink>
              </li>
            ))}
          </ol>
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
