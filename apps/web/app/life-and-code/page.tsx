import Image from 'next/image';
import Link from 'next/link';
import { blogDescription, blogPath, blogTitle, entryUrl, modules, photoUrl, type Module, type Snapshot } from '../../lib/life-code/content';
import { hiddenModules, listPublic, snapshots } from '../../lib/life-code/database';
import { lifeCodeInMaintenance } from '../../lib/life-code/maintenance';
import { Activity, EntryMeta, EntryRow, ModuleIndex } from './editorial';
import { LifeMaintenance } from './maintenance';
import { lifeMetadata } from './metadata';
import styles from './life.module.css';

export const dynamic = 'force-dynamic';
export function generateMetadata() {
  return lifeMetadata({ title: lifeCodeInMaintenance() ? 'Life & Code en mantenimiento' : 'Life & Code — Más allá del código',
    description: blogDescription, path: blogPath, noindex: lifeCodeInMaintenance() });
}

export default async function LifeHome() {
  if (lifeCodeInMaintenance()) return <LifeMaintenance />;
  const [recent, current, gallery, hidden, sources] = await Promise.all([
    listPublic({ kind: 'diario', limit: 4 }), listPublic({ current: true, limit: 12 }),
    listPublic({ kind: 'galeria', limit: 6 }), hiddenModules(), snapshots(),
  ]).catch(() => [null, null, null, [] as Module[], [] as Snapshot[]] as const);
  const feature = recent?.entries[0];
  const diary = !hidden.includes('diario');
  const photos = gallery?.entries.filter(entry => entry.photos.length).slice(0, 3) ?? [];

  return <>
    <section className={styles.hero} aria-labelledby="life-title">
      <div className={`${styles.shell} ${styles.heroGrid}`}>
        <div className={styles.heroCopy}>
          <p className={styles.kicker}>El diario de Yerko Barrera Pantoja</p>
          <h1 id="life-title">{blogTitle}<span>.</span></h1>
          <p className={styles.heroSubhead}>Más allá del código.</p>
          <p>{blogDescription}</p>
          <div className={styles.heroActions}>
            {diary && <Link className={styles.primary} href={`${blogPath}/diario`}>Leer el diario <span aria-hidden="true">↗</span></Link>}
            <a className={styles.heroLink} href="#actualmente">Actualmente <span aria-hidden="true">↓</span></a>
          </div>
        </div>
        <div className={styles.portrait}>
          <div className={styles.portraitGrid} aria-hidden="true" />
          <Image src="/images/yerko-sobre-mi-camisa-blanca.webp" alt="Yerko Barrera Pantoja" fill sizes="(max-width: 720px) 100vw, 470px" priority />
        </div>
      </div>
    </section>
    <div className={styles.shell}>
      <div className={styles.homeGrid}>
        {diary && <section aria-labelledby="life-latest" className={styles.latest}>
          <h2 className={styles.sectionLabel} id="life-latest">Última publicación</h2>
          {feature ? <article className={styles.feature}>
            {feature.photos[0] && <div className={styles.featurePhoto}><Image src={photoUrl(feature.photos[0])} fill sizes="(max-width: 720px) 100vw, 690px" alt="" unoptimized /></div>}
            <EntryMeta entry={feature} />
            <h3><Link href={entryUrl(feature)}>{feature.title}</Link></h3>
            <p>{feature.summary}</p>
            <Link className={styles.textLink} href={entryUrl(feature)}>Leer publicación <span aria-hidden="true">↗</span></Link>
          </article> : <p className={styles.empty}>{recent ? 'Las próximas entradas del diario aparecerán aquí.' : 'Las publicaciones están temporalmente fuera de línea.'}</p>}
        </section>}
        <aside className={styles.current} id="actualmente" aria-labelledby="life-current">
          <h2 className={styles.sectionLabel} id="life-current"><span aria-hidden="true" />Actualmente</h2>
          {current?.entries.length ? <ul>{current.entries.map(entry => <li key={entry.id}>
            <small>{modules[entry.kind].label}</small>
            <Link href={entryUrl(entry)}>{entry.title} <span aria-hidden="true">↗</span></Link>
            {entry.status && <p>{entry.status}</p>}
          </li>)}</ul> : <p className={styles.subtle}>Aquí comparto lo que tengo entre manos y lo que estoy disfrutando cuando hay una novedad.</p>}
          {!hidden.includes('musica') && <Activity sources={sources} musicOnly />}
        </aside>
      </div>
      {!hidden.includes('desarrollo') && <Activity sources={sources} />}
      {recent && recent.entries.length > 1 && <section className={styles.homeSection} aria-labelledby="life-recent">
        <h2 id="life-recent">Del diario</h2>{recent.entries.slice(1).map(entry => <EntryRow key={entry.id} entry={entry} />)}
      </section>}
      {!!photos.length && <section className={styles.homeSection} aria-labelledby="life-photos"><h2 id="life-photos">Últimas fotografías</h2>
        <div className={styles.recentPhotos}>{photos.map(entry => <Link href={entryUrl(entry)} key={entry.id}>
          <Image src={photoUrl(entry.photos[0])} width={400} height={260} alt="" unoptimized /><strong>{entry.title}</strong>
        </Link>)}</div>
      </section>}
      <section className={styles.homeSection} aria-labelledby="life-index"><h2 id="life-index">Explorar Life &amp; Code</h2>
        <ModuleIndex hidden={Array.from(hidden)} />
      </section>
    </div>
  </>;
}
