import Link from 'next/link';
import { blogPath } from '../../lib/life-code/content';
import styles from './life.module.css';

export default function LifeNotFound() {
  return <div className={`${styles.shell} ${styles.inner}`}>
    <header className={styles.pageHeading}><h1>Esta página no está disponible</h1>
      <p>Encuentra las entradas publicadas desde la portada del diario.</p></header>
    <Link className={styles.primary} href={blogPath}>Volver a Life &amp; Code</Link>
  </div>;
}
