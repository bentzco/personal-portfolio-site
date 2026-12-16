import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { TimeOfDay, Weather } from '../lib/scene';
import { Particles } from './Particles';
import styles from './Scenery.module.css';

const FADE_MS = 1400;

interface Props {
  time: TimeOfDay;
  weather: Weather;
  /** Laid over the pictures but under the trail; fills the view rather than the stage. */
  wash?: ReactNode;
  /** Drawn on the same stage as the pictures, so percentages line up with the landscape. */
  children?: ReactNode;
}

/**
 * The rendered landscape. Pictures come from scripts/scenery (one per hour and weather, in a wide
 * and a tall crop); clouds, mist, rain, snow and stars move on top. A change of scene loads the new
 * picture first, then fades it in over the old one. The first picture just appears.
 */
export function Scenery({ time, weather, wash, children }: Props) {
  const target = `${time}-${weather}`;
  const [layers, setLayers] = useState([target]);
  const [loaded, setLoaded] = useState<string | null>(null);
  if (layers.at(-1) !== target) {
    setLayers([...layers.filter((l) => l !== target), target]);
    setLoaded(null);
  }

  useEffect(() => {
    if (loaded !== target) return;
    const t = setTimeout(() => {
      setLayers([target]);
    }, FADE_MS);
    return () => {
      clearTimeout(t);
    };
  }, [loaded, target]);

  return (
    <div className={styles.frame}>
      <div className={styles.stage}>
        <div aria-hidden="true" data-testid="scenery" data-scene={target}>
          {layers.map((scene) => (
            <div
              key={scene}
              className={styles.layer}
              data-ready={scene !== target || loaded === target || layers.length === 1}
              data-wet={!scene.endsWith('sunny')}
            >
              <picture>
                <source media="(max-aspect-ratio: 1/1)" srcSet={`scenery/${scene}-tall.webp`} />
                <img
                  src={`scenery/${scene}-wide.webp`}
                  alt=""
                  className={styles.picture}
                  fetchPriority="high"
                  onLoad={() => {
                    if (scene === target) setLoaded(scene);
                  }}
                />
              </picture>
              <div className={styles.sky}>
                {scene === 'night-sunny' ? <Particles kind="stars" /> : null}
                <div className={styles.clouds} style={cloudImage(scene)} />
              </div>
              <div className={styles.far}>
                <div className={styles.scud} style={cloudImage(scene)} />
              </div>
            </div>
          ))}
        </div>
      </div>
      {wash}
      <div className={styles.stage}>{children}</div>
      {weather === 'sunny' ? null : (
        <div className={styles.weather} aria-hidden="true" data-testid={weather}>
          <Particles key={weather} kind={weather === 'rainy' ? 'rain' : 'snow'} />
        </div>
      )}
    </div>
  );
}

// Set directly rather than through a CSS variable: a relative url() inside a variable resolves
// against the stylesheet, which lives in assets/ once built.
function cloudImage(scene: string) {
  return { backgroundImage: `url("scenery/${scene}-clouds.webp")` };
}
