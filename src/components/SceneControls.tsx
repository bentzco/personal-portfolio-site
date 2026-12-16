import type { ReactNode } from 'react';
import { useScene } from '../hooks/scene';
import { TIMES, WEATHERS } from '../lib/scene';
import type { TimeOfDay, Weather } from '../lib/scene';
import styles from './SceneControls.module.css';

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
  rainy: <path d={`${CLOUD}M8.5 18.2l-1 2.6M12.5 18.2l-1 2.6M16.5 18.2l-1 2.6`} />,
  snowy: (
    <path
      d={`${CLOUD}M8 18.6v.01M12 18.6v.01M16 18.6v.01M10 21.2v.01M14 21.2v.01`}
      strokeWidth="2"
    />
  ),
};

/** Pick the hour and the weather for the scenery. */
export function SceneControls() {
  const { time, weather, setTime, setWeather } = useScene();
  return (
    <div className={styles.bar}>
      <Choice
        legend="Time of day"
        options={TIMES}
        icons={TIME_ICONS}
        value={time}
        onChange={setTime}
      />
      <Choice
        legend="Weather"
        options={WEATHERS}
        icons={WEATHER_ICONS}
        value={weather}
        onChange={setWeather}
      />
    </div>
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
      <legend className="visually-hidden">{legend}</legend>
      {options.map((o) => {
        const label = o.charAt(0).toUpperCase() + o.slice(1);
        return (
          <label key={o} className={styles.option} title={label}>
            <input
              type="radio"
              name={legend}
              value={o}
              checked={o === value}
              onChange={() => {
                onChange(o);
              }}
              aria-label={label}
            />
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
              <g
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {icons[o]}
              </g>
            </svg>
          </label>
        );
      })}
    </fieldset>
  );
}
