import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Footer } from './Footer';
import { Header } from './Header';
import { Sasquatch } from './Sasquatch';
import styles from './Layout.module.css';

export function Layout() {
  const { pathname } = useLocation();
  const lastPath = useRef<string | null>(null);
  // The home page is one full-height scene with its own trail and contact icons.
  const isHome = pathname === '/';

  useEffect(() => {
    if (lastPath.current === pathname) return;
    const isFirstLoad = lastPath.current === null;
    lastPath.current = pathname;
    if (isFirstLoad) return;
    // A new page: start at the top and move focus to its heading for screen readers.
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <>
      <a
        className={styles.skip}
        href="#/"
        onClick={(e) => {
          e.preventDefault();
          const main = document.getElementById('main');
          main?.focus();
          main?.scrollIntoView();
        }}
      >
        Skip to content
      </a>
      {isHome ? null : <Header />}
      <main id="main" tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
      {isHome ? null : <Footer />}
      <Sasquatch />
    </>
  );
}
