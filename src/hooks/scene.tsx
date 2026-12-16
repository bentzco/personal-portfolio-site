import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  TIME_KEY,
  WEATHER_KEY,
  defaultTime,
  readTime,
  readWeather,
  save,
  themeFor,
} from '../lib/scene';
import type { Theme, TimeOfDay, Weather } from '../lib/scene';
import { useMediaQuery } from './useMediaQuery';

interface SceneState {
  time: TimeOfDay;
  weather: Weather;
  theme: Theme;
  setTime: (time: TimeOfDay) => void;
  setWeather: (weather: Weather) => void;
}

const SceneContext = createContext<SceneState | null>(null);

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** One source of truth for the hour and the weather. The light/dark theme follows the hour. */
export function SceneProvider({ children }: { children: ReactNode }) {
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const [hour] = useState(() => new Date().getHours());
  const [chosenTime, setChosenTime] = useState(() => readTime(storage()));
  const [weather, setWeatherState] = useState<Weather>(() => readWeather(storage()) ?? 'sunny');
  const time = chosenTime ?? defaultTime(systemDark, hour);
  const theme = themeFor(time);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const setTime = useCallback((next: TimeOfDay) => {
    save(storage(), TIME_KEY, next);
    setChosenTime(next);
  }, []);
  const setWeather = useCallback((next: Weather) => {
    save(storage(), WEATHER_KEY, next);
    setWeatherState(next);
  }, []);

  const value = useMemo(
    () => ({ time, weather, theme, setTime, setWeather }),
    [time, weather, theme, setTime, setWeather],
  );
  return <SceneContext value={value}>{children}</SceneContext>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useScene(): SceneState {
  const ctx = useContext(SceneContext);
  if (!ctx) throw new Error('useScene must be used inside <SceneProvider>');
  return ctx;
}
