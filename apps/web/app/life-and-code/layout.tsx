import Link from 'next/link';
import type { ReactNode } from 'react';
import { owner } from '../../lib/owner';
import { blogPath, moduleKeys, type Module } from '../../lib/life-code/content';
import { hiddenModules } from '../../lib/life-code/database';
import { lifeCodeInMaintenance } from '../../lib/life-code/maintenance';
import { LifeHeader } from './life-header';
import styles from './life.module.css';

export const dynamic = 'force-dynamic';

export default async function LifeLayout({ children }: { children: ReactNode }) {
  if (lifeCodeInMaintenance()) return <main id="contenido" tabIndex={-1}>{children}</main>;
  const hidden = await hiddenModules().catch((): Module[] => []);
  return <div className={styles.site} lang="es">
    <a className="skip-link" href="#contenido">Saltar al diario</a>
    <LifeHeader available={moduleKeys.filter(kind => !hidden.includes(kind))} />
    <main id="contenido" tabIndex={-1} className={styles.main}>{children}</main>
    <footer className={styles.footer}>
      <div className={`${styles.shell} ${styles.footerRow}`}>
        <div><Link href={blogPath} className={styles.wordmark}>Life <b>&amp;</b> Code</Link><p>Un diario personal de Yerko Barrera Pantoja.</p></div>
        <nav aria-label="Enlaces de Yerko Barrera">
          <Link href="/">Portafolio</Link><a href={owner.github}>GitHub</a><a href={owner.linkedin}>LinkedIn</a><Link href="/contacto">Contacto</Link>
        </nav>
      </div>
    </footer>
  </div>;
}
