import { content } from '../../content';
import { ContactIcons } from './ContactIcons';
import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <ContactIcons />
        <p>
          © {new Date().getFullYear()} {content.profile.name}
        </p>
      </div>
    </footer>
  );
}
