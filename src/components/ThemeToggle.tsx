import { useScene } from '../hooks/scene';
import styles from './Header.module.css';

/** Dark mode for the inner pages. It is the same setting as picking night on the home page. */
export function ThemeToggle() {
  const { theme, setTime } = useScene();
  const dark = theme === 'dark';
  return (
    <button
      type="button"
      className={styles.iconButton}
      onClick={() => {
        setTime(dark ? 'day' : 'night');
      }}
      aria-pressed={dark}
      aria-label="Dark mode"
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
        {dark ? (
          <path fill="currentColor" d="M20 15.3A8.5 8.5 0 0 1 8.7 4a8.5 8.5 0 1 0 11.3 11.3Z" />
        ) : (
          <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none" />
            <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
          </g>
        )}
      </svg>
    </button>
  );
}
