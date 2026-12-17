import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useScene } from '../hooks/scene';
import { TIMES, WEATHERS } from '../lib/scene';
import type { TimeOfDay, Weather } from '../lib/scene';
import styles from './SceneMenu.module.css';

const SUN_RAYS =
  'M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4';
const HALF_SUN =
  'M7.5 17a4.5 4.5 0 0 1 9 0M3 17h1.5M19.5 17H21M5.6 10.6l1.1 1.1M18.4 10.6l-1.1 1.1M3 20.5h18';
const CLOUD = 'M7 15.5a3.8 3.8 0 0 1 .4-7.6 5 5 0 0 1 9.5 1.2 3.3 3.3 0 0 1 .1 6.4Z';

const TIME_ICONS: Record<TimeOfDay, ReactNode> = {
  sunrise: <path d={`${HALF_SUN}M12 9V3.5M9.6 5.7 12 3.3l2.4 2.4`} />,
  day: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d={SUN_RAYS} />
    </>
  ),
  sunset: <path d={`${HALF_SUN}M12 3.5V9M9.6 6.8 12 9.2l2.4-2.4`} />,
  night: <path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1Z" />,
};
const WEATHER_ICONS: Record<Weather, ReactNode> = {
  sunny: (
    <>
      <path d="M8 6.2V4.4M3.6 10.8H2M4.9 7.6 3.7 6.4M11.1 7.6l1.2-1.2M4.8 13.2A3.6 3.6 0 0 1 10.6 9" />
      <path d="M9.5 19a3.2 3.2 0 0 1 .3-6.4 4.3 4.3 0 0 1 8.1 1 2.8 2.8 0 0 1 .1 5.4Z" />
    </>
  ),
  cloudy: <path d={CLOUD} transform="translate(0 2)" />,
  rainy: <path d={`${CLOUD}M8.5 18.2l-1 2.6M12.5 18.2l-1 2.6M16.5 18.2l-1 2.6`} />,
  snowy: (
    <path
      d={`${CLOUD}M8 18.6v.01M12 18.6v.01M16 18.6v.01M10 21.2v.01M14 21.2v.01`}
      strokeWidth="2"
    />
  ),
};

/** A small button that says what the scene is showing and expands into a menu to change it. */
export function SceneMenu() {
  const { scene, live, conditions, setScene } = useScene();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    const onPress = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPress);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPress);
    };
  }, [open]);

  return (
    <div ref={root} className={styles.root}>
      {open ? (
        <div id={menuId} className={styles.menu}>
          <div className={styles.live}>
            <span>
              <strong>Live from Mount Hood</strong>
              <small>
                {conditions
                  ? `${conditions.summary}, ${conditions.tempF}°F at the summit`
                  : 'Weather unavailable right now'}
              </small>
            </span>
            <input
              type="checkbox"
              role="switch"
              aria-label="Live from Mount Hood"
              checked={live}
              onChange={() => {
                setScene(live ? scene : null);
              }}
            />
          </div>
          <Choice
            legend="Time of day"
            options={TIMES}
            icons={TIME_ICONS}
            value={scene.time}
            onChange={(time) => {
              setScene({ ...scene, time });
            }}
          />
          <Choice
            legend="Weather"
            options={WEATHERS}
            icons={WEATHER_ICONS}
            value={scene.weather}
            onChange={(weather) => {
              setScene({ ...scene, weather });
            }}
          />
          <p className={styles.credit}>
            Weather by{' '}
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
              Open-Meteo
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          </p>
        </div>
      ) : null}
      <button
        ref={button}
        type="button"
        className={styles.button}
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => {
          setOpen(!open);
        }}
      >
        <Icon>{scene.time === 'night' ? TIME_ICONS.night : WEATHER_ICONS[scene.weather]}</Icon>
        <span className="visually-hidden">Change the scene. Now showing: </span>
        {live && conditions ? (
          <span>
            <span className={styles.place}>Mt. Hood </span>
            {conditions.tempF}°F
          </span>
        ) : (
          capitalize(scene.time)
        )}
      </button>
    </div>
  );
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </g>
    </svg>
  );
}

interface ChoiceProps<T extends string> {
  legend: string;
  options: readonly T[];
  icons: Record<T, ReactNode>;
  value: T;
  onChange: (value: T) => void;
}

function Choice<T extends string>({ legend, options, icons, value, onChange }: ChoiceProps<T>) {
  return (
    <fieldset className={styles.group}>
      <legend>{legend}</legend>
      {options.map((o) => (
        <label key={o} className={styles.option}>
          <input
            type="radio"
            name={legend}
            value={o}
            checked={o === value}
            onChange={() => {
              onChange(o);
            }}
          />
          <Icon>{icons[o]}</Icon>
          {capitalize(o)}
        </label>
      ))}
    </fieldset>
  );
}
