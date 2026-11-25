import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { blogPath, detailSpec, entryUrl, isModule, modules, photoUrl, progressOf, shortDate, slugPattern, type Detail } from '../../../../lib/life-code/content';
import { photosFor, publicEntry } from '../../../../lib/life-code/database';
import { lifeCodeInMaintenance } from '../../../../lib/life-code/maintenance';
import { siteUrl } from '../../../../lib/seo';
import { EntryDiscussion } from '../../discussion';
import { EntryMeta } from '../../editorial';
import { lifeMetadata } from '../../metadata';
import { PhotoViewer } from '../../photo-viewer';
import { RichText } from '../../rich-text';
import styles from '../../life.module.css';

type Props = { params: Promise<{ module: string; slug: string }> };
export const dynamic = 'force-dynamic';
const entryFor = cache(async (module: string, slug: string) => {
  if (lifeCodeInMaintenance()) redirect(blogPath);
  if (!isModule(module) || slug.length > 72 || !slugPattern.test(slug)) notFound();
  const entry = await publicEntry(module, slug);
  if (!entry) notFound();
  return entry;
});

export async function generateMetadata({ params }: Props) {
  const { module, slug } = await params;
  const entry = await entryFor(module, slug);
  return lifeMetadata({ title: `${entry.title} | Life & Code`, description: entry.summary,
    path: entryUrl(entry), article: { date: entry.publishAt, tags: entry.tags }, image: entry.photos[0] && photoUrl(entry.photos[0]) });
}

export default async function ArticlePage({ params }: Props) {
  const { module, slug } = await params;
  const entry = await entryFor(module, slug);
  const photos = await photosFor(entry);
  const progress = progressOf(entry);
  const facts = (Object.entries(entry.details) as [Detail, string][]).filter(([name]) => name !== 'progress');
  return <div className={`${styles.shell} ${styles.articleWrap}`}>
    <Link href={`${blogPath}/${entry.kind}`} className={styles.textLink}>← {modules[entry.kind].label}</Link>
    <article>
      <header className={styles.articleHeading}>
        <EntryMeta entry={entry} /><h1>{entry.title}</h1>{entry.summary && <p>{entry.summary}</p>}
        <div className={styles.byline}>Por Yerko Barrera Pantoja</div>
        <div className={styles.tags}>{[entry.favorite ? 'Favorito' : '', entry.status, ...entry.tags].filter(Boolean).map((tag, index) => <span key={`${tag}-${index}`}>{tag}</span>)}</div>
      </header>
      <PhotoViewer photos={photos} />
      {(facts.length > 0 || progress !== null) && <section className={styles.facts} aria-label="Ficha de la entrada">
        {!!facts.length && <dl>{facts.map(([name, value]) => <div key={name}>
          <dt>{detailSpec[name].label}</dt><dd>{detailSpec[name].type === 'date' ? <time dateTime={value}>{shortDate(value)}</time> : value}</dd>
        </div>)}</dl>}
        {progress !== null && <label>Progreso · {progress}%<progress max={100} value={progress} /></label>}
      </section>}
      {entry.body && <RichText source={entry.body} />}
      {entry.spoiler && <details className={styles.spoiler}><summary>Leer comentario con spoilers</summary><RichText source={entry.spoiler} /></details>}
      {entry.link && <a href={entry.link} rel="noreferrer" className={styles.textLink}>Abrir enlace relacionado ↗</a>}
    </article>
    <EntryDiscussion key={entry.id} id={entry.id} canonical={new URL(entryUrl(entry), siteUrl).href} title={entry.title} />
  </div>;
}
