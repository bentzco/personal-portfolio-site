import { useEffect, useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { createSequenceMatcher } from '../lib/konami';
import styles from './Sasquatch.module.css';

/** ↑ ↑ ↓ ↓ ← → ← → B A, and a familiar figure strolls past the treeline. */
export function Sasquatch() {
  const [visible, setVisible] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const matches = createSequenceMatcher();
    const onKey = (e: KeyboardEvent) => {
      if (matches(e.key)) setVisible(true);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(
      () => {
        setVisible(false);
      },
      reducedMotion ? 4000 : 9000,
    );
    return () => {
      clearTimeout(t);
    };
  }, [visible, reducedMotion]);

  if (!visible) return null;
  return (
    <div className={styles.wrap} data-testid="sasquatch" data-still={String(reducedMotion)}>
      <p className={styles.caption} role="status">
        Sasquatch sighting. Nobody will believe you.
      </p>
      <svg
        className={styles.figure}
        viewBox="0 0 80 120"
        width="80"
        height="120"
        aria-hidden="true"
        focusable="false"
      >
        <g fill="#3a2a1e">
          <ellipse cx="40" cy="22" rx="13" ry="15" />
          <path d="M22 40 Q40 28 58 40 L62 78 Q40 86 18 78 Z" />
          <path className={styles.armL} d="M22 42 Q10 60 14 80 L20 80 Q18 62 28 48 Z" />
          <path className={styles.armR} d="M58 42 Q70 60 66 80 L60 80 Q62 62 52 48 Z" />
          <path className={styles.legL} d="M26 76 L22 112 L32 112 L36 80 Z" />
          <path className={styles.legR} d="M54 76 L58 112 L48 112 L44 80 Z" />
        </g>
        <ellipse cx="35" cy="21" rx="2" ry="1.6" fill="#f3e9d2" />
        <ellipse cx="45" cy="21" rx="2" ry="1.6" fill="#f3e9d2" />
      </svg>
    </div>
  );
}
