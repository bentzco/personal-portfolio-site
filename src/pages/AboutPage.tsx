import { content } from '../../content';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import styles from './AboutPage.module.css';

export function AboutPage() {
  useDocumentTitle('About');
  const { profile, skills, education } = content;
  return (
    <section className={`container page ${styles.grid}`} aria-labelledby="page-title">
      <div>
        <h1 id="page-title" tabIndex={-1}>
          About
        </h1>
        {profile.summary.map((p) => (
          <p key={p} className={styles.summary}>
            {p}
          </p>
        ))}
        <h2 className={styles.subhead}>Education</h2>
        <ul role="list" className={styles.education}>
          {education.map((e) => (
            <li key={e.school}>
              <strong>{e.degree}</strong>
              {e.note ? <span className={styles.note}> · {e.note}</span> : null}
              <br />
              <span className={styles.school}>{e.school}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.skills}>
        <h2 className={styles.subhead}>Toolkit</h2>
        <dl>
          {skills.map((g) => (
            <div key={g.name} className={styles.group}>
              <dt>{g.name}</dt>
              <dd>
                <ul role="list" className={styles.items}>
                  {g.items.map((s) => (
                    <li key={s} className="tag">
                      {s}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
