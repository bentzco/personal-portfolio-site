import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { TALL, pictureFor } from '../lib/scene';
import type { Scene } from '../lib/scene';
import { Particles } from './Particles';
import styles from './Scenery.module.css';

const FADE_MS = 1400;

interface Props {
  scene: Scene;
  /** Until this is true nothing is loaded and a plain sky stands in. */
  ready: boolean;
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
export function Scenery({ scene, ready, wash, children }: Props) {
  const { time, weather } = scene;
  const shape = useMediaQuery(TALL) ? 'tall' : 'wide';
  const target = pictureFor(scene);
  const [layers, setLayers] = useState([target]);
  const [loaded, setLoaded] = useState<string | null>(null);
  if (layers.at(-1) !== target) {
    // Nothing on show yet (still finding out the weather)? Then there is nothing to fade from.
    const fresh = loaded === null && layers.length === 1;
    setLayers(fresh ? [target] : [...layers.filter((l) => l !== target), target]);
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
        <div aria-hidden="true" data-testid="scenery" data-scene={`${time}-${weather}`}>
          {(ready ? layers : []).map((name) => (
            <div
              key={name}
              className={styles.layer}
              data-ready={name !== target || loaded === target || layers.length === 1}
              data-wet={!name.endsWith('sunny')}
            >
              <picture>
                <source media={TALL} srcSet={`scenery/${name}-tall.webp`} />
                <img
                  src={`scenery/${name}-wide.webp`}
                  alt=""
                  className={styles.picture}
                  fetchPriority="high"
                  onLoad={() => {
                    if (name === target) setLoaded(name);
                  }}
                />
              </picture>
              {/* The moving parts wait for the picture, which matters more on a slow connection. */}
              {name !== target || loaded === target ? (
                <>
                  <div className={styles.sky}>
                    {name === 'night-sunny' ? <Particles kind="stars" /> : null}
                    <div className={styles.clouds} style={cloudImage(name, shape)} />
                  </div>
                  <div className={styles.far}>
                    <div className={styles.scud} style={cloudImage(name, shape)} />
                  </div>
                </>
              ) : null}
            </div>
          ))}
        </div>
      </div>
      {wash}
      <div className={styles.stage}>{children}</div>
      {weather === 'rainy' || weather === 'snowy' ? (
        <div className={styles.weather} aria-hidden="true" data-testid={weather}>
          <Particles key={weather} kind={weather === 'rainy' ? 'rain' : 'snow'} />
        </div>
      ) : null}
    </div>
  );
}

// Set directly rather than through a CSS variable: a relative url() inside a variable resolves
// against the stylesheet, which lives in assets/ once built.
function cloudImage(name: string, shape: 'tall' | 'wide') {
  return { backgroundImage: `url("scenery/${name}-clouds-${shape}.webp")` };
}
