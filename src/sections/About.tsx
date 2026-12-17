import { content } from '../../content';
import styles from './About.module.css';

export function About() {
  const { profile, skills, education } = content;
  return (
    <section id="about" className="section" aria-labelledby="about-title">
      <div className={`container ${styles.grid}`}>
        <div>
          <div className={styles.head}>
            {profile.photo ? (
              <img
                className={styles.photo}
                src={profile.photo}
                alt={`Portrait of ${profile.name}`}
                width="96"
                height="96"
                loading="lazy"
              />
            ) : null}
            <h2 id="about-title" tabIndex={-1}>
              About
            </h2>
          </div>
          {profile.summary.map((p) => (
            <p key={p} className={styles.summary}>
              {p}
            </p>
          ))}
          <h3 className={styles.subhead}>Education</h3>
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
          <h3 className={styles.subhead}>Toolkit</h3>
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
      </div>
    </section>
  );
}
