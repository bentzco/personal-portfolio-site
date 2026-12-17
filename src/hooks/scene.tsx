import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import { FRESH_MS, cachedConditions, fetchConditions, hoodTime } from '../lib/hood';
import type { Conditions } from '../lib/hood';
import { SCENE_KEY, THEME_KEY, autoTheme, readScene, readTheme, save } from '../lib/scene';
import type { Scene, Theme } from '../lib/scene';
import { isHome } from '../lib/trail';
import { useMediaQuery } from './useMediaQuery';

/**
 * How long the weather service gets, from when we asked, before the first picture goes ahead with a
 * clear sky. If the code itself took longer than that to arrive, the weather gets only a moment more.
 */
const PATIENCE_MS = 1500;
const LAST_CALL_MS = 300;

interface SceneState {
  scene: Scene;
  /** False for the moment before we know the weather, so the page doesn't load a wrong picture. */
  ready: boolean;
  /** Following Mount Hood's real time and weather, rather than a picked scene. */
  live: boolean;
  /** Mount Hood's weather right now, when known. */
  conditions: Conditions | null;
  theme: Theme;
  /** Picks a scene, or goes back to live with null. */
  setScene: (scene: Scene | null) => void;
  setTheme: (theme: Theme) => void;
}

const SceneContext = createContext<SceneState | null>(null);

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function SceneProvider({ children }: { children: ReactNode }) {
  const home = isHome(useLocation().pathname);
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const [picked, setPicked] = useState(() => readScene(storage()));
  const [pickedTheme, setPickedTheme] = useState(() => readTheme(storage()));
  const [now, setNow] = useState(() => Date.now());
  const [conditions, setConditions] = useState(() => cachedConditions(storage(), Date.now()));
  const [waited, setWaited] = useState(false);

  // Keep up with the mountain while it is on show.
  useEffect(() => {
    if (!home) return;
    const abort = new AbortController();
    const refresh = async () => {
      if (!window.hoodConditions && cachedConditions(storage(), Date.now())) return;
      // src/early.ts has the first request under way already.
      const early = window.hoodConditions;
      delete window.hoodConditions;
      delete window.hoodAskedAt;
      const latest = await (early ?? fetchConditions(storage(), abort.signal));
      if (abort.signal.aborted) return;
      if (latest) setConditions(latest);
      setWaited(true);
    };
    const asked = window.hoodAskedAt ?? performance.now();
    const patience = setTimeout(
      () => {
        setWaited(true);
      },
      Math.max(LAST_CALL_MS, asked + PATIENCE_MS - performance.now()),
    );
    const clock = setInterval(() => {
      setNow(Date.now());
    }, 60_000);
    const weather = setInterval(() => {
      if (document.visibilityState === 'visible') void refresh();
    }, FRESH_MS / 3);
    void refresh();
    return () => {
      abort.abort();
      clearTimeout(patience);
      clearInterval(clock);
      clearInterval(weather);
    };
  }, [home]);

  const time = picked?.time ?? hoodTime(now);
  const weather = picked?.weather ?? conditions?.weather ?? 'sunny';
  const theme = pickedTheme ?? autoTheme(time, systemDark);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const value = useMemo<SceneState>(
    () => ({
      scene: { time, weather },
      ready: picked !== null || conditions !== null || waited,
      live: picked === null,
      conditions,
      theme,
      setScene: (next) => {
        save(storage(), SCENE_KEY, next && `${next.time}-${next.weather}`);
        setPicked(next);
      },
      setTheme: (next) => {
        // Choosing what they would get anyway means "automatic" again.
        const choice = next === autoTheme(time, systemDark) ? null : next;
        save(storage(), THEME_KEY, choice);
        setPickedTheme(choice);
      },
    }),
    [time, weather, picked, conditions, waited, theme, systemDark],
  );
  return <SceneContext value={value}>{children}</SceneContext>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useScene(): SceneState {
  const ctx = useContext(SceneContext);
  if (!ctx) throw new Error('useScene must be used inside <SceneProvider>');
  return ctx;
}
