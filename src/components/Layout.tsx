import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Bigfoot } from './Bigfoot';
import { Footer } from './Footer';
import { isHome } from '../lib/trail';
import { Header } from './Header';
import styles from './Layout.module.css';

export function Layout() {
  const { pathname } = useLocation();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (lastPath.current === pathname) return;
    const isFirstLoad = lastPath.current === null;
    lastPath.current = pathname;
    // The home page finds its own place: it has several addresses.
    if (isFirstLoad || isHome(pathname)) return;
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
      <Header />
      <main id="main" tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
      <Footer />
      <Bigfoot />
    </>
  );
}
