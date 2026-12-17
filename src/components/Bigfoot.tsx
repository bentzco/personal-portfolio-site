import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { createSequenceMatcher } from '../lib/konami';
import styles from './Bigfoot.module.css';

const STRIP = 'scenery/bigfoot.webp';
/** Matches one stride of the walk cycle to the ground covered, so the feet don't slide. */
const PX_PER_SECOND = 138;
const STILL_MS = 4000;

/** ↑ ↑ ↓ ↓ ← → ← → B A, and Bigfoot strolls past. Frames come from scripts/scenery/bigfoot.js. */
export function Bigfoot() {
  const [walkMs, setWalkMs] = useState<number | null>(null);
  const still = usePrefersReducedMotion();

  useEffect(() => {
    const matches = createSequenceMatcher();
    let mounted = true;
    const onKey = (e: KeyboardEvent) => {
      if (!matches(e.key)) return;
      const appear = () => {
        // The width of the page plus the figure, so he starts and ends out of sight.
        if (mounted) setWalkMs(((window.innerWidth + 240) / PX_PER_SECOND) * 1000);
      };
      // Load the frames first, so he doesn't walk half the way invisible.
      const strip = new Image();
      strip.src = STRIP;
      strip.decode().then(appear, appear);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      mounted = false;
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (walkMs === null) return;
    const t = setTimeout(
      () => {
        setWalkMs(null);
      },
      still ? STILL_MS : walkMs,
    );
    return () => {
      clearTimeout(t);
    };
  }, [walkMs, still]);

  if (walkMs === null) return null;
  return (
    <div
      className={styles.wrap}
      data-testid="bigfoot"
      data-still={String(still)}
      style={{ '--walk': `${walkMs}ms` } as CSSProperties}
    >
      <p className={styles.caption} role="status">
        Bigfoot sighting. Nobody will believe you.
      </p>
      <div
        className={styles.figure}
        style={{ backgroundImage: `url("${STRIP}")` }}
        aria-hidden="true"
      />
    </div>
  );
}
