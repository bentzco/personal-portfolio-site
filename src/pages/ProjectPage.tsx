import { Link, useParams } from 'react-router';
import { content } from '../../content';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { sortProjects } from '../lib/projects';
import { NotFoundPage } from './NotFoundPage';
import styles from './ProjectPage.module.css';

export function ProjectPage() {
  const { slug } = useParams();
  const ordered = sortProjects(content.projects);
  const index = ordered.findIndex((p) => p.slug === slug);
  const project = ordered[index];
  useDocumentTitle(project?.title ?? 'Not found');
  if (!project) return <NotFoundPage />;
  const next = ordered[(index + 1) % ordered.length];

  return (
    <article className={`container ${styles.page}`} aria-labelledby="page-title">
      <nav aria-label="Breadcrumb" className={styles.crumbs}>
        <Link to="/projects">← All projects</Link>
      </nav>
      <header className={styles.header}>
        <p className="eyebrow">
          Case study{project.year ? ` · ${project.year}` : ''}
          {project.status === 'in-progress' ? ' · In progress' : ''}
        </p>
        <h1 id="page-title" tabIndex={-1}>
          {project.title}
        </h1>
        <p className="lede">{project.tagline}</p>
        <ul role="list" className={styles.tags} aria-label="Skills">
          {project.tags.map((t) => (
            <li key={t} className="tag">
              {t}
            </li>
          ))}
        </ul>
      </header>

      <div className={styles.body}>
        <div className={styles.main}>
          <section aria-labelledby="problem">
            <h2 id="problem">Problem</h2>
            <p>{project.problem}</p>
          </section>
          <section aria-labelledby="approach">
            <h2 id="approach">Approach</h2>
            <ol className={styles.steps}>
              {project.approach.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </section>
          <section aria-labelledby="result">
            <h2 id="result">Result</h2>
            <p>{project.result}</p>
          </section>
        </div>
        <aside className={styles.side} aria-label="Project details">
          <h2 className={styles.sideTitle}>Stack</h2>
          <ul role="list" className={styles.stack}>
            {project.stack.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          {project.links.length > 0 ? (
            <>
              <h2 className={styles.sideTitle}>Links</h2>
              <ul role="list" className={styles.links}>
                {project.links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} target="_blank" rel="noreferrer">
                      {l.label}
                      <span className="visually-hidden"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </aside>
      </div>

      {next && next.slug !== project.slug ? (
        <nav aria-label="Next project" className={styles.next}>
          <span className={styles.nextLabel}>Next project</span>
          <Link to={`/projects/${next.slug}`}>{next.title} →</Link>
        </nav>
      ) : null}
    </article>
  );
}
