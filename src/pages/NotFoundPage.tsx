import { Link } from 'react-router';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import styles from './NotFoundPage.module.css';

export function NotFoundPage() {
  useDocumentTitle('Not found');
  return (
    <section className={`container ${styles.page}`} aria-labelledby="page-title">
      <p className="eyebrow">404</p>
      <h1 id="page-title" tabIndex={-1}>
        Lost in the fog
      </h1>
      <p className="lede">
        This trail doesn’t go anywhere. The page may have moved, or the link has a typo.
      </p>
      <Link className="button button-primary" to="/">
        Back to the trailhead
      </Link>
    </section>
  );
}
