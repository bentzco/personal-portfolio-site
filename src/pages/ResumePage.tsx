import { content } from '../../content';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatRange } from '../lib/dates';
import { sortProjects } from '../lib/projects';
import styles from './ResumePage.module.css';

export function ResumePage() {
  useDocumentTitle('Resume');
  const { profile, experience, education, projects, skills } = content;
  const linkedIn = profile.links.find((l) => /linkedin/i.test(l.href));

  return (
    <div className={`container ${styles.wrap}`}>
      <div className={styles.toolbar}>
        <p className={styles.note}>
          This page prints to one page. The PDF is generated from the same content.
        </p>
        <div className={styles.actions}>
          <button
            type="button"
            className="button button-ghost"
            onClick={() => {
              window.print();
            }}
          >
            Print
          </button>
          {profile.resumePdf ? (
            <a
              className="button button-primary"
              href={profile.resumePdf}
              download={`${profile.name.replace(/\s+/g, '-')}-Resume.pdf`}
            >
              Download PDF
            </a>
          ) : null}
        </div>
      </div>

      <article className={styles.sheet} aria-labelledby="page-title">
        <header className={styles.head}>
          <h1 id="page-title" tabIndex={-1}>
            {profile.name}
          </h1>
          <p className={styles.contact}>
            {profile.location} · <a href={`mailto:${profile.email}`}>{profile.email}</a>
            {linkedIn ? (
              <>
                {' '}
                · <a href={linkedIn.href}>{linkedIn.href.replace(/^https?:\/\/(www\.)?/, '')}</a>
              </>
            ) : null}
          </p>
        </header>

        <section aria-labelledby="r-edu">
          <h2 id="r-edu">Education</h2>
          {education.map((e) => (
            <div key={e.school} className={styles.entry}>
              <div className={styles.row}>
                <strong>{e.school}</strong>
                {e.note ? <span>{e.note}</span> : null}
              </div>
              <div className={styles.sub}>{e.degree}</div>
              {e.coursework.length ? (
                <div className={styles.small}>Coursework: {e.coursework.join(', ')}</div>
              ) : null}
            </div>
          ))}
        </section>

        <section aria-labelledby="r-exp">
          <h2 id="r-exp">Experience</h2>
          {experience.map((r) => (
            <div key={r.id} className={styles.entry}>
              <div className={styles.row}>
                <strong>
                  {r.org} · {r.title}
                </strong>
                <span>{formatRange(r.start, r.end)}</span>
              </div>
              <ul>
                {r.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section aria-labelledby="r-proj">
          <h2 id="r-proj">Projects</h2>
          <ul className={styles.projects}>
            {sortProjects(projects).map((p) => (
              <li key={p.slug}>
                <strong>{p.title}</strong>
                {p.status === 'in-progress' ? ' (in progress)' : ''}: {p.tagline}{' '}
                <span className={styles.small}>{p.stack.join(', ')}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="r-skills">
          <h2 id="r-skills">Skills</h2>
          <dl className={styles.skills}>
            {skills.map((g) => (
              <div key={g.name}>
                <dt>{g.name}:</dt> <dd>{g.items.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </section>
      </article>
    </div>
  );
}
