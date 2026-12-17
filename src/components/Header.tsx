import { Link, useLocation } from 'react-router';
import { content } from '../../content';
import { useSectionInView } from '../hooks/useSectionInView';
import { WAYPOINTS, isHome, smoothPath } from '../lib/trail';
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
const PLACES = ['top', ...WAYPOINTS.map((w) => w.id)] as const;

export function Header() {
  const { pathname } = useLocation();
  const home = isHome(pathname);
  const inView = useSectionInView(PLACES, home);
  // The mountain has its own, bigger trail; this one drops in once that scrolls away.
  const tucked = home && (inView === null || inView === 'top');
  const current = home ? inView : pathname.startsWith('/projects/') ? 'projects' : null;

  return (
    <header className={styles.header} data-over={home} data-tucked={tucked} inert={tucked}>
      <div className={`container ${styles.bar}`}>
        <Link to="/" className={styles.brand} aria-label={`${content.profile.name}, home`}>
          <svg viewBox="0 0 64 64" width="28" height="28" aria-hidden="true" focusable="false">
            <path d="M4 52 L24 18 L32 30 L40 16 L60 52 Z" fill="var(--accent)" />
          </svg>
          <span className={styles.name}>{content.profile.name}</span>
        </Link>
        <nav aria-label="Sections" className={styles.trail}>
          <svg viewBox="0 0 6 30" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d={PATH} />
          </svg>
          <ol role="list">
            {WAYPOINTS.map((w) => (
              <li key={w.id}>
                <Link to={w.to} aria-current={w.id === current ? 'location' : undefined}>
                  <span className={styles.dot} aria-hidden="true" />
                  {w.label}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
