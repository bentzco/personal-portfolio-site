import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { content } from '../../content';
import { allTags, filterByTag, sortProjects } from '../lib/projects';
import styles from './Projects.module.css';

export function Projects() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const tags = useMemo(() => allTags(content.projects), []);
  const requested = params.get('tag');
  const active = requested && tags.includes(requested) ? requested : null;
  // A tag in the URL that no project uses (an old or mistyped link) gets an explicit empty state.
  const unknownTag = requested !== null && active === null ? requested : null;
  const shown = useMemo(
    () => (unknownTag ? [] : filterByTag(sortProjects(content.projects), active)),
    [active, unknownTag],
  );

  const choose = (tag: string | null) => {
    const next = new URLSearchParams(params);
    if (tag) next.set('tag', tag);
    else next.delete('tag');
    // `stay` keeps the page where it is; a reload or a shared link opens on this section.
    void navigate(
      { pathname: '/projects', search: next.toString() },
      { replace: true, state: { stay: true } },
    );
  };

  return (
    <section id="projects" className="section" aria-labelledby="projects-title">
      <div className="container">
        <h2 id="projects-title" tabIndex={-1}>
          Projects
        </h2>
        <div className={styles.filters} role="group" aria-label="Filter projects by skill">
          <button
            type="button"
            className={styles.filter}
            aria-pressed={active === null && unknownTag === null}
            onClick={() => {
              choose(null);
            }}
          >
            All
          </button>
          {tags.map((t) => (
            <button
              key={t}
              type="button"
              className={styles.filter}
              aria-pressed={active === t}
              onClick={() => {
                choose(active === t ? null : t);
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <p className="visually-hidden" aria-live="polite">
          {unknownTag
            ? `No projects tagged ${unknownTag}`
            : active
              ? `Showing ${shown.length} ${active} project${shown.length === 1 ? '' : 's'}`
              : `Showing all ${shown.length} projects`}
        </p>
        {unknownTag ? (
          <div className={styles.empty}>
            <p>No projects are tagged “{unknownTag}”.</p>
            <button
              type="button"
              className="button button-ghost"
              onClick={() => {
                choose(null);
              }}
            >
              Show all projects
            </button>
          </div>
        ) : null}
        <ul role="list" className={styles.grid}>
          {shown.map((p) => (
            <li key={p.slug} className={styles.card}>
              <div className={styles.cardTop}>
                {p.status === 'in-progress' ? (
                  <span className={styles.status}>In progress</span>
                ) : null}
                {p.year ? <span className={styles.year}>{p.year}</span> : null}
              </div>
              <h3 className={styles.cardTitle}>
                <Link to={`/projects/${p.slug}`} className={styles.cardLink}>
                  {p.title}
                </Link>
              </h3>
              <p className={styles.tagline}>{p.tagline}</p>
              <ul role="list" className={styles.tags} aria-label="Skills">
                {p.tags.map((t) => (
                  <li key={t} className="tag">
                    {t}
                  </li>
                ))}
              </ul>
              <span className={styles.more} aria-hidden="true">
                Read the case study →
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
