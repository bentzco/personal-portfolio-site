import { content } from '../../content';
import { formatRange } from '../lib/dates';
import styles from './Experience.module.css';

export function Experience() {
  return (
    <section id="experience" className="section" aria-labelledby="experience-title">
      <div className="container">
        <h2 id="experience-title" tabIndex={-1}>
          Experience
        </h2>
        <ul role="list">
          {content.experience.map((r) => (
            <li key={r.id} className={styles.role}>
              <p className={styles.dates}>{formatRange(r.start, r.end)}</p>
              <div>
                <h3 className={styles.title}>{r.title}</h3>
                <p className={styles.org}>{r.org}</p>
                <ul className={styles.bullets}>
                  {r.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
