import { content } from '../../content';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatRange } from '../lib/dates';
import styles from './ExperiencePage.module.css';

export function ExperiencePage() {
  useDocumentTitle('Experience');
  return (
    <section className="container page" aria-labelledby="page-title">
      <h1 id="page-title" tabIndex={-1}>
        Experience
      </h1>
      <ul role="list">
        {content.experience.map((r) => (
          <li key={r.id} className={styles.role}>
            <p className={styles.dates}>{formatRange(r.start, r.end)}</p>
            <div>
              <h2 className={styles.title}>{r.title}</h2>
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
    </section>
  );
}
