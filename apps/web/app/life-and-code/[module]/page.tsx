import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { blogPath, isModule, modules, states, type Module } from '../../../lib/life-code/content';
import { hiddenModules, listPublic, publicCategories, publicTopics, snapshots } from '../../../lib/life-code/database';
import { lifeCodeInMaintenance } from '../../../lib/life-code/maintenance';
import { Activity, EntryRow } from '../editorial';
import { lifeMetadata } from '../metadata';
import styles from '../life.module.css';

type Query = Record<string, string | string[] | undefined>;
type Props = { params: Promise<{ module: string }>; searchParams: Promise<Query> };
export const dynamic = 'force-dynamic';
const param = (query: Query, name: string, max: number) => typeof query[name] === 'string' ? query[name].trim().slice(0, max) : '';

export async function generateMetadata({ params, searchParams }: Props) {
  if (lifeCodeInMaintenance()) redirect(blogPath);
  const { module } = await params;
  if (!isModule(module) || (await hiddenModules()).includes(module)) notFound();
  return lifeMetadata({ title: `${modules[module].label} | Life & Code`, description: modules[module].description,
    path: `${blogPath}/${module}`, noindex: Object.keys(await searchParams).length > 0 });
}

export default async function ModulePage({ params, searchParams }: Props) {
  if (lifeCodeInMaintenance()) redirect(blogPath);
  const [{ module }, query] = await Promise.all([params, searchParams]);
  if (!isModule(module) || (await hiddenModules()).includes(module)) notFound();
  const kind: Module = module;
  const path = `${blogPath}/${kind}`;
  const q = param(query, 'q', 90);
  const selectedCategory = param(query, 'categoria', 45);
  const rawMonth = param(query, 'mes', 7);
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(rawMonth) ? rawMonth : '';
  const allowed = states[kind] ?? [];
  const state = param(query, 'estado', 25);
  const favorite = query.favoritos === '1';
  const topic = param(query, 'coleccion', 240);
  const requestedOrder = param(query, 'orden', 12);
  const canRank = kind === 'anime' || kind === 'gaming';
  const hasCalendar = kind === 'anime' || kind === 'cine';
  const order = requestedOrder === 'ranking' && canRank ? 'ranking' : requestedOrder === 'next' && hasCalendar ? 'next' :
    kind === 'aprendizaje' ? 'timeline' : undefined;
  const page = /^[1-9]\d{0,2}$/.test(param(query, 'pagina', 3)) ? Number(query.pagina) : 1;
  const [results, categories, topics, sources] = await Promise.all([
    listPublic({ kind, q, category: selectedCategory, month, state: allowed.includes(state) ? state : '', favorite, page, order, topic }),
    publicCategories(kind), publicTopics(kind), kind === 'desarrollo' || kind === 'musica' ? snapshots() : [],
  ]);
  function pageLink(number: number) {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries({ q, categoria: selectedCategory, mes: month, estado: state, favoritos: favorite ? '1' : '',
      coleccion: topic, orden: order !== 'timeline' ? order : undefined })) {
      if (value) next.set(key, value);
    }
    if (number > 1) next.set('pagina', String(number));
    return next.size ? `${path}?${next}` : path;
  }
  return <div className={`${styles.shell} ${styles.inner}`}>
    <Link href={blogPath} className={styles.textLink}>← Portada</Link>
    <header className={styles.pageHeading}><h1>{modules[kind].label}</h1><p>{modules[kind].description}</p></header>
    {(kind === 'desarrollo' || kind === 'musica') && <Activity sources={sources} musicOnly={kind === 'musica'} />}
    <form action={path} method="get" className={styles.filters} role="search" aria-label={`Filtrar ${modules[kind].label}`}>
      <label>Buscar<input type="search" name="q" maxLength={90} defaultValue={q} placeholder="Título, tema o etiqueta" /></label>
      {!!categories.length && <label>Categoría<select name="categoria" defaultValue={categories.includes(selectedCategory) ? selectedCategory : ''}>
        <option value="">Todas</option>{categories.map(category => <option key={category}>{category}</option>)}
      </select></label>}
      <label>Mes de publicación<input type="month" name="mes" defaultValue={month} placeholder="AAAA-MM" /></label>
      {!!allowed.length && <label>Estado<select name="estado" defaultValue={allowed.includes(state) ? state : ''}>
        <option value="">Todos</option>{allowed.map(item => <option key={item}>{item}</option>)}
      </select></label>}
      {!!topics.length && <label>{kind === 'galeria' ? 'Álbum' : 'Género'}<select name="coleccion" defaultValue={topics.includes(topic) ? topic : ''}>
        <option value="">Todos</option>{topics.map(item => <option key={item}>{item}</option>)}
      </select></label>}
      {(canRank || hasCalendar) && <label>Mostrar<select name="orden" defaultValue={order ?? ''}>
        <option value="">Biblioteca</option>{canRank && <option value="ranking">Ranking personal</option>}
        {hasCalendar && <option value="next">Próximos episodios y estrenos</option>}
      </select></label>}
      {['anime', 'cine', 'gaming', 'musica'].includes(kind) && <label className={styles.check}><input type="checkbox" name="favoritos" value="1" defaultChecked={favorite} /> Favoritos</label>}
      <button type="submit" className={styles.button}>Filtrar</button>
      {(q || month || selectedCategory || state || favorite || topic || requestedOrder) && <Link className={styles.textLink} href={path}>Limpiar</Link>}
    </form>
    {results.entries.length ? <div className={`${styles.entries} ${kind === 'aprendizaje' ? styles.goalTimeline : ''}`}>{results.entries.map(entry => <EntryRow key={entry.id} entry={entry} />)}</div>
      : <p className={styles.empty}>{q || selectedCategory || month || state || favorite || topic || requestedOrder ? 'No hay entradas con estos filtros.' : 'Todavía no hay entradas publicadas en esta sección.'}</p>}
    {(page > 1 || results.more) && <nav className={styles.pages} aria-label="Páginas de resultados">
      {page > 1 && <Link href={pageLink(page - 1)}>← Anterior</Link>}<span>Página {page}</span>{results.more && <Link href={pageLink(page + 1)}>Siguiente →</Link>}
    </nav>}
  </div>;
}
