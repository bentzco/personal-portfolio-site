import { content } from '../../content';
import { ContactIcons } from '../components/ContactIcons';
import { SceneMenu } from '../components/SceneMenu';
import { SceneTrail } from '../components/SceneTrail';
import { Scenery } from '../components/Scenery';
import { useScene } from '../hooks/scene';
import { textTone } from '../lib/scene';
import styles from './Hero.module.css';

export function Hero() {
  const { profile } = content;
  const { scene, ready } = useScene();

  return (
    <section
      id="top"
      className={styles.hero}
      data-tone={textTone(scene)}
      data-time={scene.time}
      aria-labelledby="page-title"
    >
      <Scenery
        scene={scene}
        ready={ready}
        wash={<div className={styles.wash} aria-hidden="true" />}
      >
        <SceneTrail />
      </Scenery>
      <div className={`container ${styles.intro}`}>
        <p className={styles.place}>{profile.location}</p>
        <h1 id="page-title" tabIndex={-1}>
          {profile.name}
        </h1>
        <p className={styles.headline}>{profile.headline}</p>
      </div>
      <div className={`container ${styles.bar}`}>
        <ContactIcons />
        <SceneMenu />
      </div>
    </section>
  );
}
