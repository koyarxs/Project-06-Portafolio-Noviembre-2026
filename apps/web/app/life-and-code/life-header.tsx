'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef } from 'react';
import { blogPath, modules, type Module } from '../../lib/life-code/content';
import styles from './life.module.css';

export function LifeHeader({ available }: { available: Module[] }) {
  const path = usePathname();
  const mobile = useRef<HTMLDetailsElement>(null);
  const library = useRef<HTMLDetailsElement>(null);
  const close = () => {
    if (mobile.current) mobile.current.open = false;
    if (library.current) library.current.open = false;
  };
  const selected = (kind: Module) => path === `${blogPath}/${kind}` || path.startsWith(`${blogPath}/${kind}/`);
  const libraryKeys = available.filter(key => ['anime', 'cine', 'gaming', 'musica', 'galeria'].includes(key));
  const nav = (small: boolean) => <>
    <Link href={blogPath} aria-current={path === blogPath ? 'page' : undefined} onClick={close}>Portada</Link>
    {available.filter(key => key === 'diario' || key === 'desarrollo' || key === 'aprendizaje').map(key =>
      <Link key={key} href={`${blogPath}/${key}`} aria-current={selected(key) ? 'page' : undefined} onClick={close}>{modules[key].label}</Link>)}
    {small ? libraryKeys.map(key => <Link key={key} href={`${blogPath}/${key}`}
      aria-current={selected(key) ? 'page' : undefined} onClick={close}>{modules[key].label}</Link>) :
      libraryKeys.length > 0 && <details ref={library} className={styles.libraryNav}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }}
        onKeyDown={event => { if (event.key === 'Escape') { close(); event.currentTarget.querySelector('summary')?.focus(); } }}>
        <summary className={libraryKeys.some(selected) ? styles.selected : undefined}>Biblioteca <span aria-hidden="true">⌄</span></summary>
        <div>{libraryKeys.map(key => <Link key={key} href={`${blogPath}/${key}`}
          aria-current={selected(key) ? 'page' : undefined} onClick={close}>{modules[key].label}</Link>)}</div>
      </details>}
  </>;
  return <header className={styles.header}>
    <div className={styles.shell}>
      <div className={styles.headerRow}>
        <Link href={blogPath} className={styles.wordmark} onClick={close}><span aria-hidden="true">⌘</span> Life <b>&amp;</b> Code</Link>
        <nav className={styles.desktopNav} aria-label="Life & Code">{nav(false)}</nav>
        <Link href="/" className={styles.back}>Portafolio <span aria-hidden="true">↗</span></Link>
        <details ref={mobile} className={styles.mobileNav} onKeyDown={event => {
          if (event.key === 'Escape') { close(); event.currentTarget.querySelector('summary')?.focus(); }
        }}>
          <summary aria-label="Menú de Life & Code"><span className={styles.menuBars} aria-hidden="true"><i /><i /><i /></span></summary>
          <nav aria-label="Life & Code en móvil">{nav(true)}<Link href="/" onClick={close}>Volver al portafolio ↗</Link></nav>
        </details>
      </div>
    </div>
  </header>;
}
