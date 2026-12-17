import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { sectionAt } from '../lib/trail';
import { About } from '../sections/About';
import { Experience } from '../sections/Experience';
import { Hero } from '../sections/Hero';
import { Projects } from '../sections/Projects';

/** One long page. /about, /experience and /projects are addresses for places along it. */
export function HomePage() {
  useDocumentTitle();
  const location = useLocation();
  const { pathname, key } = location;
  const state = location.state as { stay?: boolean } | null;
  const lastKey = useRef<string | null>(null);

  useEffect(() => {
    if (lastKey.current === key) return;
    const arriving = lastKey.current === null;
    lastKey.current = key;
    if (!arriving && state?.stay) return;
    const id = sectionAt(pathname);
    // Opening the site at the top needs no help; everything else goes to its section.
    if (arriving && !id && key === 'default') return;
    // Jump when coming from elsewhere, glide when already on the page (if motion is welcome).
    const behavior = arriving ? 'instant' : 'auto';
    document.getElementById(id ?? 'top')?.scrollIntoView({ behavior, block: 'start' });
    document.getElementById(id ? `${id}-title` : 'page-title')?.focus({ preventScroll: true });
  }, [key, pathname, state]);

  return (
    <>
      <Hero />
      <About />
      <Experience />
      <Projects />
    </>
  );
}
