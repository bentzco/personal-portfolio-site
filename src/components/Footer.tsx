import { ContactIcons } from './ContactIcons';
import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <ContactIcons />
        <p>
          © {new Date().getFullYear()} {'Connor Bentzley'}
        </p>
      </div>
    </footer>
  );
}
