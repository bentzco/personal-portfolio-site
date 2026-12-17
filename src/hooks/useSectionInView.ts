import { useEffect, useState } from 'react';

/** The id of the section crossing the middle of the screen, or null when none of them is. */
export function useSectionInView<T extends string>(ids: readonly T[], enabled: boolean): T | null {
  const [current, setCurrent] = useState<T | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = e.target.id as T;
          setCurrent((was) => (e.isIntersecting ? id : was === id ? null : was));
        }
      },
      // A thin line a little above the middle, so a section counts once it is being read.
      { rootMargin: '-40% 0px -60% 0px' },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => {
      observer.disconnect();
    };
  }, [ids, enabled]);

  return enabled ? current : null;
}
