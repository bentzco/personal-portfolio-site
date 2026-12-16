import { content } from '../../content';
import { ContactIcons } from '../components/ContactIcons';
import { SceneControls } from '../components/SceneControls';
import { SceneTrail } from '../components/SceneTrail';
import { Scenery } from '../components/Scenery';
import { useScene } from '../hooks/scene';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { textTone } from '../lib/scene';
import styles from './HomePage.module.css';

export function HomePage() {
  useDocumentTitle();
  const { profile } = content;
  const { time, weather } = useScene();

  return (
    <section
      className={styles.home}
      data-tone={textTone(time, weather)}
      data-time={time}
      aria-labelledby="page-title"
    >
      <Scenery
        time={time}
        weather={weather}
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
        <SceneControls />
      </div>
    </section>
  );
}
