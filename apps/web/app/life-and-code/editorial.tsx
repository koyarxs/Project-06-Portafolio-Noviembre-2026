import Image from 'next/image';
import Link from 'next/link';
import { blogPath, entryUrl, modules, photoUrl, progressOf, shortDate, type Entry, type Snapshot } from '../../lib/life-code/content';
import styles from './life.module.css';

export function EntryMeta({ entry, date = true }: { entry: Entry; date?: boolean }) {
  return <div className={styles.kicker}><span>{entry.category}</span>
    {date && <time dateTime={entry.publishAt}>{shortDate(entry.publishAt)}</time>}</div>;
}

export function EntryRow({ entry }: { entry: Entry }) {
  const photo = entry.photos[0];
  const progress = progressOf(entry);
  return <article className={styles.entryRow}>
    {photo && <div className={styles.thumb}><Image src={photoUrl(photo)} fill unoptimized sizes="124px" alt="" /></div>}
    <div><EntryMeta entry={entry} date={['diario', 'desarrollo', 'galeria'].includes(entry.kind)} />
      <h2><Link href={entryUrl(entry)}>{entry.title}</Link></h2>
      {entry.summary && <p>{entry.summary}</p>}
      <div className={styles.tags}>
        {entry.favorite && <span>Favorito</span>}{entry.status && <span>{entry.status}</span>}
        {entry.details.genre && <span>{entry.details.genre}</span>}
        {entry.details.collection && <span>{entry.details.collection}</span>}
        {entry.details.ranking && <span>Puesto {entry.details.ranking}</span>}
        {entry.kind === 'aprendizaje' && entry.details.started && <span>Inicio · <time dateTime={entry.details.started}>{shortDate(entry.details.started)}</time></span>}
        {entry.details.next && <span>Próxima fecha · <time dateTime={entry.details.next}>{shortDate(entry.details.next)}</time></span>}
      </div>
      {progress !== null && <progress className={styles.progress} aria-label={`Progreso de ${entry.title}`} value={progress} max={100}>{progress}%</progress>}
    </div>
    <Link href={entryUrl(entry)} className={styles.rowArrow} aria-label={`Abrir ${entry.title}`}>↗</Link>
  </article>;
}

const hours = (seconds: number) => new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 }).format(seconds / 3600) + ' h';
function ActivityChart({ snapshot }: { snapshot: Snapshot }) {
  if (!snapshot.days?.length) return null;
  const isTime = snapshot.provider === 'wakatime';
  const dayValue = (value: number) => isTime ? hours(value) : String(value);
  const max = Math.max(1, ...snapshot.days.map(day => day.value));
  const sum = (range: number) => {
    const end = Date.parse(snapshot.syncedAt.slice(0, 10));
    const first = new Date(end - (range - 1) * 86400000).toISOString().slice(0, 10);
    return snapshot.days!.reduce((total, day) => day.date >= first ? total + day.value : total, 0);
  };
  return <div className={styles.activity}>
    <EntryMetaLabel>{isTime ? 'WakaTime' : 'GitHub'}</EntryMetaLabel>
    <h3>{isTime ? 'Tiempo de programación' : 'Actividad en proyectos seleccionados'}</h3>
    <dl className={styles.counters}>{(['Último día', '7 días', '30 días'] as const).map((label, index) => <div key={label}>
      <dt>{label}</dt><dd>{dayValue(sum([1, 7, 30][index]))}</dd>
    </div>)}</dl>
    <div className={styles.chart} aria-hidden="true">{snapshot.days.map(day => (
      <span key={day.date} title={`${day.date} · ${dayValue(day.value)}`} style={{ height: `${Math.max(4, day.value / max * 100)}%` }} />
    ))}</div>
    <details className={styles.detailText}><summary>Datos por fecha</summary><ul>{snapshot.days.map(day =>
      <li key={day.date}>{shortDate(day.date)} · {dayValue(day.value)}</li>)}</ul></details>
    {snapshot.projects?.length ? <ul className={styles.inlineList}>{snapshot.projects.map(project =>
      <li key={project.name}><a href={project.url} rel="noreferrer">{project.name}</a> <span>{project.commits}{project.capped ? '+' : ''} commits</span></li>)}</ul> : null}
    {snapshot.languages?.length ? <ul className={styles.inlineList}>{snapshot.languages.map(language =>
      <li key={language.name}>{language.name} <span>{hours(language.seconds)}</span></li>)}</ul> : null}
    <p className={styles.subtle}>{isTime ? 'Horas registradas por WakaTime' : 'Commits de la rama principal por repositorio seleccionado'} · {shortDate(snapshot.syncedAt)}</p>
  </div>;
}

function EntryMetaLabel({ children }: { children: string }) {
  return <p className={styles.kicker}>{children}</p>;
}

export function Activity({ sources, musicOnly = false }: { sources: Snapshot[]; musicOnly?: boolean }) {
  const visible = sources.filter(source => musicOnly ? source.provider === 'spotify' : source.provider !== 'spotify');
  if (!visible.length) return null;
  return <div className={styles.activityGrid}>{visible.map(source => source.provider === 'spotify' ? (
    <div className={styles.activity} key={source.provider}>
      <EntryMetaLabel>Spotify</EntryMetaLabel><h3>Escuchado recientemente</h3>
      {source.tracks?.length ? <ul className={styles.inlineList}>{source.tracks.map(track =>
        <li key={track.url}><a href={track.url} rel="noreferrer">{track.title} ↗</a><span>{track.artist}</span></li>)}</ul> : <p>Sin reproducciones recientes.</p>}
    </div>
  ) : <ActivityChart snapshot={source} key={source.provider} />)}</div>;
}

export function ModuleIndex({ hidden }: { hidden: string[] }) {
  return <div className={styles.indexGrid}>{Object.entries(modules).filter(([key]) => !hidden.includes(key)).map(([key, module]) => (
    <Link key={key} href={`${blogPath}/${key}`}><strong>{module.label} <span aria-hidden="true">↗</span></strong><small>{module.description}</small></Link>
  ))}</div>;
}
