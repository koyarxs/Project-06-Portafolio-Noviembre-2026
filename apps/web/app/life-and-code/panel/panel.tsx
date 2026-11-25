'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import {
  blankEntry, detailFields, detailSpec, entryUrl, isModule, moduleKeys, modules, photoUrl, shortDate, slugify,
  states, type Entry, type EntryInput, type Module,
} from '../../../lib/life-code/content';
import type { MediaInfo } from '../../../lib/life-code/database';
import type { CommentReview } from '../../../lib/life-code/interactions';
import type { Provider, ProviderOptions } from '../../../lib/life-code/providers';
import { opaqueWebpFrame, photoEdge, photoLimit } from '../../../lib/life-code/webp';
import { lifePost, lifeRequest, requestError } from '../client';
import styles from '../life.module.css';

type Session = { authenticated: boolean; configured: boolean };
type Records = { entries: Entry[]; more: boolean; totals: { published: number; views: number; likes: number; pending: number } | null };
type Moderation = { comments: CommentReview[]; more: boolean };
type Settings = { hidden: Module[]; providers: ProviderOptions };
const providerNames = { github: 'GitHub', wakatime: 'WakaTime', spotify: 'Spotify' } as const;
const views = { entries: 'Contenido', comments: 'Moderación', settings: 'Configuración' } as const;
type View = keyof typeof views;

export function LifePanel() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [view, setView] = useState<View>('entries');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [version, setVersion] = useState(0);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('');
  const [records, setRecords] = useState<Records | null>(null);
  const [reviews, setReviews] = useState<Moderation | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [editing, setEditing] = useState<Entry | 'new' | null>(null);
  const [editingKind, setEditingKind] = useState<Module>('diario');

  useEffect(() => {
    let active = true;
    void lifeRequest<Session>('session').then(data => { if (active) setSession(data); })
      .catch(cause => { if (active) setMessage(requestError(cause)); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!session?.authenticated) return;
    let active = true;
    const params = new URLSearchParams({ page: String(page), ...(filter && { [view === 'comments' ? 'status' : 'kind']: filter }) });
    async function load() {
      try {
        if (view === 'entries') {
          const data = await lifeRequest<Records>(`entries?${params}`);
          if (active) setRecords(data);
        } else if (view === 'comments') {
          const data = await lifeRequest<Moderation>(`comments?${params}`);
          if (active) setReviews(data);
        } else {
          const data = await lifeRequest<Settings>('settings');
          if (active) setSettings(data);
        }
      } catch (cause) {
        if (active) setMessage(requestError(cause));
      }
    }
    void load();
    return () => { active = false; };
  }, [session?.authenticated, view, filter, page, version]);

  async function run(action: () => Promise<void>, success = '') {
    setBusy(true);
    setMessage('');
    try { await action(); setMessage(success); }
    catch (cause) { setMessage(requestError(cause)); }
    finally { setBusy(false); }
  }
  const reload = () => { setVersion(previous => previous + 1); router.refresh(); };

  function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    void run(async () => {
      await lifePost('session', { password: data.get('password') });
      form.reset();
      setSession({ authenticated: true, configured: true });
    });
  }

  function logout() {
    void run(async () => {
      await lifePost('logout', {});
      setSession({ authenticated: false, configured: true });
      setEditing(null);
      setRecords(null);
      setReviews(null);
      setSettings(null);
    });
  }

  function changeView(next: View) {
    setView(next);
    setPage(1);
    setFilter(next === 'comments' ? 'pending' : '');
    setMessage('');
    setEditing(null);
  }
  function changeFilter(next: string) { setFilter(next); setPage(1); setEditing(null); }
  function save(input: EntryInput) {
    const selected = editing === 'new' ? null : editing;
    void run(async () => {
      await lifePost('entries', { id: selected?.id ?? null, revision: selected?.revision ?? 0, entry: input });
      setEditing(null);
      reload();
    }, input.visibility === 'public' ? 'Publicación guardada.' : 'Cambios guardados.');
  }

  return <div className={`${styles.shell} ${styles.inner}`}>
    <header className={styles.pageHeading}><h1>Panel de autor</h1><p>Gestiona el diario, tus bibliotecas y las conversaciones de Life &amp; Code.</p></header>
    <p className={styles.notice} role="status">{message}</p>
    {!session && !message && <p>Cargando el panel…</p>}
    {session && !session.authenticated && <section className={styles.adminBox} aria-label="Iniciar sesión">
      {session.configured ? <form onSubmit={login}>
        <label>Clave privada<input type="password" name="password" required maxLength={1024} autoComplete="current-password" /></label>
        <button className={styles.primary} disabled={busy}>Entrar</button>
      </form> : <p>Configura el secreto <code>LIFE_CODE_ADMIN_TOKEN</code> en el Worker para habilitar el acceso.</p>}
    </section>}
    {session?.authenticated && <>
      <nav className={styles.adminTabs} aria-label="Secciones del panel">
        {(Object.keys(views) as View[]).map(tab => <button key={tab} aria-pressed={view === tab}
          className={styles.button} onClick={() => changeView(tab)}>{views[tab]}</button>)}
        <button className={styles.button} onClick={logout} disabled={busy}>Cerrar sesión</button>
      </nav>
      {view === 'entries' && <>
        {records?.totals && <dl className={styles.counters}>
          <div><dt>Publicaciones</dt><dd>{records.totals.published}</dd></div><div><dt>Lecturas</dt><dd>{records.totals.views}</dd></div>
          <div><dt>Me gusta</dt><dd>{records.totals.likes}</dd></div><div><dt>Comentarios pendientes</dt><dd>{records.totals.pending}</dd></div>
        </dl>}
        {editing ? <EntryEditor key={editing === 'new' ? 'new' : editing.id} record={editing === 'new' ? blankEntry(editingKind) : editing}
          busy={busy} onSave={save} onCancel={() => setEditing(null)} /> : <>
          <div className={styles.adminTools}>
            <label>Sección<select value={filter} onChange={event => changeFilter(event.target.value)}>
              <option value="">Todas</option>{moduleKeys.map(key => <option value={key} key={key}>{modules[key].label}</option>)}
            </select></label>
            <button className={styles.primary} onClick={() => { setEditingKind(isModule(filter) ? filter : 'diario'); setEditing('new'); }}>
              Nueva entrada
            </button>
          </div>
          {records?.entries.length === 0 && <p className={styles.empty}>Todavía no hay entradas en esta sección.</p>}
          {records?.entries.map(entry => <div className={styles.adminRow} key={entry.id}>
            <div><strong>{entry.title}</strong><small>{modules[entry.kind].label} · {entry.visibility === 'public'
              ? Date.parse(entry.publishAt) > Date.now() ? `Programada · ${shortDate(entry.publishAt)}` : 'Publicada'
              : entry.visibility === 'private' ? 'Privada' : 'Borrador'}</small></div>
            <div>
              {entry.visibility === 'public' && Date.parse(entry.publishAt) <= Date.now() && <Link href={entryUrl(entry)} className={styles.button}>Ver ↗</Link>}
              <button className={styles.button} onClick={() => setEditing(entry)}>Editar</button>
              <button className={styles.button} disabled={busy} onClick={() => {
                if (window.confirm(`¿Retirar «${entry.title}» del diario?`)) void run(async () => {
                  await lifePost('entries', { operation: 'archive', id: entry.id, revision: entry.revision }); reload();
                }, 'Entrada retirada.');
              }}>Retirar</button>
            </div>
          </div>)}
          <Pager page={page} more={!!records?.more} onPage={setPage} />
        </>}
      </>}
      {view === 'comments' && <>
        <div className={styles.adminTools}><label>Estado<select value={filter} onChange={event => changeFilter(event.target.value)}>
          <option value="pending">Pendientes</option><option value="reported">Reportados</option><option value="approved">Publicados</option>
          <option value="hidden">Ocultos</option><option value="all">Todos</option>
        </select></label></div>
        {reviews?.comments.length === 0 && <p className={styles.empty}>No hay comentarios con este filtro.</p>}
        {reviews?.comments.map(comment => <article className={styles.comment} key={comment.id}>
          <div className={styles.commentMeta}><strong>{comment.name} · {comment.entry}</strong><time dateTime={comment.date}>{shortDate(comment.date)}</time></div>
          <p>{comment.text}</p>
          {comment.reports > 0 && <p>{comment.reports} reportes</p>}
          <div className={styles.adminTabs}>
            {(['approve', 'hide', 'clear-reports'] as const).filter(operation => operation !== 'clear-reports' || comment.reports > 0).map(operation =>
              <button className={styles.button} key={operation} disabled={busy} onClick={() => void run(async () => {
                await lifePost('comments', { id: comment.id, operation }); reload();
              }, 'Moderación guardada.')}>{operation === 'approve' ? 'Publicar' : operation === 'hide' ? 'Ocultar' : 'Cerrar reportes'}</button>)}
          </div>
        </article>)}
        <Pager page={page} more={!!reviews?.more} onPage={setPage} />
      </>}
      {view === 'settings' && settings && <SettingsForm key={JSON.stringify(settings)} initial={settings} busy={busy} onSave={data => void run(async () => {
        await lifePost('settings', data); reload();
      }, 'Configuración guardada.')} onSync={provider => void run(async () => {
        await lifePost('sync', { provider });
        router.refresh();
      }, `${providerNames[provider]} actualizado.`)} />}
    </>}
  </div>;
}

function Pager({ page, more, onPage }: { page: number; more: boolean; onPage: (page: number) => void }) {
  if (page === 1 && !more) return null;
  return <nav className={styles.pages} aria-label="Páginas del panel">
    {page > 1 && <button className={styles.button} onClick={() => onPage(page - 1)}>← Anterior</button>}
    <span>Página {page}</span>{more && <button className={styles.button} onClick={() => onPage(page + 1)}>Siguiente →</button>}
  </nav>;
}

function localDate(value: string) {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function EntryEditor({ record, busy, onSave, onCancel }: { record: EntryInput; busy: boolean; onSave: (entry: EntryInput) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(record);
  const [date, setDate] = useState(() => localDate(record.publishAt));
  const [tags, setTags] = useState(record.tags.join(', '));
  const [uploading, setUploading] = useState(false);
  const [mediaError, setMediaError] = useState('');
  const [names, setNames] = useState<Record<string, string>>({});
  const set = <Field extends keyof EntryInput,>(field: Field, value: EntryInput[Field]) => setDraft(previous => ({ ...previous, [field]: value }));
  const tracking = states[draft.kind] ?? [];
  async function upload(form: HTMLFormElement) {
    setMediaError('');
    const data = new FormData(form);
    const file = data.get('file');
    if (!(file instanceof File) || !file.size || draft.photos.length >= 12) return;
    setUploading(true);
    try {
      const image = await stripImage(file);
      const photo = await lifeRequest<MediaInfo>('media', { method: 'POST', body: image,
        headers: { 'Content-Type': 'image/webp', 'x-photo-alt': encodeURIComponent(String(data.get('alt'))),
          'x-photo-caption': encodeURIComponent(String(data.get('caption'))) } });
      setNames(previous => ({ ...previous, [photo.id]: photo.alt }));
      setDraft(previous => ({ ...previous, photos: [...previous.photos, photo.id] }));
      form.reset();
    } catch (cause) { setMediaError(requestError(cause)); }
    finally { setUploading(false); }
  }
  return <div className={styles.editor}>
    <form id="life-entry-editor" className={styles.adminBox} onSubmit={event => {
      event.preventDefault();
      onSave({ ...draft, slug: draft.slug || slugify(draft.title), tags: tags.split(',').map(tag => tag.trim()).filter(Boolean),
        publishAt: date ? new Date(date).toISOString() : '' });
    }}>
      <h2>{'id' in record ? 'Editar entrada' : 'Nueva entrada'}</h2>
      <div className={styles.fields}>
        <label>Sección<select value={draft.kind} onChange={event => {
          const kind = event.target.value;
          if (isModule(kind)) setDraft(previous => ({ ...previous, kind, status: '', category: modules[kind].category, details: {} }));
        }}>{moduleKeys.map(key => <option key={key} value={key}>{modules[key].label}</option>)}</select></label>
        <label>Visibilidad<select value={draft.visibility} onChange={event => set('visibility', event.target.value as EntryInput['visibility'])}>
          <option value="draft">Borrador</option><option value="private">Privada</option><option value="public">Pública</option>
        </select></label>
        <label className={styles.wide}>Título<input required maxLength={120} value={draft.title} onChange={event => set('title', event.target.value)} /></label>
        <label>Dirección de la entrada<input value={draft.slug} maxLength={72} pattern="[a-z0-9]+(-[a-z0-9]+)*"
          placeholder={slugify(draft.title) || 'se-genera-del-titulo'} onChange={event => set('slug', event.target.value)} /></label>
        <label>Fecha de publicación · hora local<input type="datetime-local" value={date} onChange={event => setDate(event.target.value)} /></label>
        <label className={styles.wide}>Descripción breve<textarea maxLength={280} rows={2} value={draft.summary} onChange={event => set('summary', event.target.value)} /></label>
        <label>Categoría<input required maxLength={45} value={draft.category} onChange={event => set('category', event.target.value)} /></label>
        <label>Etiquetas separadas por coma<input maxLength={340} value={tags} onChange={event => setTags(event.target.value)} /></label>
        <label className={styles.wide}>Texto<textarea maxLength={30000} rows={9} value={draft.body} onChange={event => set('body', event.target.value)} />
          <small>Admite encabezados con #, listas con -, negrita y bloques de código con tres acentos graves.</small></label>
        {['anime', 'cine', 'gaming'].includes(draft.kind) && <label className={styles.wide}>Opinión con spoilers<textarea maxLength={12000} rows={4}
          value={draft.spoiler} onChange={event => set('spoiler', event.target.value)} /></label>}
        {!!tracking.length && <label>Estado<select value={draft.status} onChange={event => set('status', event.target.value)}>
          <option value="">Sin indicar</option>{tracking.map(status => <option key={status}>{status}</option>)}
        </select></label>}
        <label>Enlace relacionado (HTTPS)<input type="url" maxLength={500} value={draft.link} onChange={event => set('link', event.target.value)} /></label>
        {detailFields[draft.kind].map(name => {
          const field = detailSpec[name];
          return <label key={name}>{field.label}<input type={field.type} max={field.max} min={field.type === 'number' ? 0 : undefined}
            maxLength={240} value={draft.details[name] ?? ''} onChange={event => set('details', { ...draft.details, [name]: event.target.value })} /></label>;
        })}
        <label className={styles.check}><input type="checkbox" checked={draft.current} onChange={event => set('current', event.target.checked)} /> Mostrar en Actualmente</label>
        <label className={styles.check}><input type="checkbox" checked={draft.favorite} onChange={event => set('favorite', event.target.checked)} /> Marcar como favorito</label>
      </div>
    </form>
    <section className={styles.adminBox} aria-label="Fotografías de la entrada">
      <h2>Fotografías</h2>
      <form onSubmit={event => { event.preventDefault(); void upload(event.currentTarget); }}>
        <div className={styles.fields}>
          <label>Archivo propio o autorizado<input type="file" name="file" accept="image/png,image/jpeg,image/webp" required /></label>
          <label>Descripción accesible<input name="alt" maxLength={180} required /></label>
          <label className={styles.wide}>Pie de foto<input name="caption" maxLength={300} /></label>
        </div>
        <button className={styles.button} disabled={busy || uploading || draft.photos.length >= 12}>{uploading ? 'Optimizando…' : 'Adjuntar foto'}</button>
      </form>
      <p className={styles.notice} role="status">{mediaError}</p>
      {!!draft.photos.length && <div className={styles.attachments}>{draft.photos.map((id, index) =>
        <div key={id}><Image width={100} height={68} src={photoUrl(id)} alt={names[id] ?? `Foto ${index + 1}`} unoptimized />
          <button className={styles.button} type="button" onClick={() => set('photos', draft.photos.filter(photo => photo !== id))}
            aria-label={`Quitar foto ${index + 1}`}>Quitar</button></div>)}</div>}
    </section>
    <div className={styles.adminTabs}>
      <button form="life-entry-editor" className={styles.primary} disabled={busy || uploading}>Guardar entrada</button>
      <button className={styles.button} onClick={onCancel} disabled={busy || uploading}>Cancelar</button>
    </div>
  </div>;
}

async function stripImage(file: File) {
  if (file.size > 15_000_000 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('Usa una foto JPEG, PNG o WebP de hasta 15 MB.');
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    let scale = Math.min(1, photoEdge / Math.max(bitmap.width, bitmap.height));
    for (const quality of [0.86, 0.72, 0.65, 0.6]) {
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext('2d', { alpha: false });
      if (!context) throw new Error('El navegador no pudo optimizar la imagen.');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', quality));
      if (blob?.type === 'image/webp' && blob.size <= photoLimit) {
        const frame = opaqueWebpFrame(new Uint8Array(await blob.arrayBuffer()));
        if (frame) return new Blob([frame], { type: 'image/webp' });
      }
      scale *= 0.8;
    }
    throw new Error('No se pudo generar una versión WebP de hasta 900 KB.');
  } finally { bitmap.close(); }
}

function SettingsForm({ initial, busy, onSave, onSync }: { initial: Settings; busy: boolean; onSave: (data: Settings) => void; onSync: (provider: Provider) => void }) {
  const [hidden, setHidden] = useState(initial.hidden);
  const [sources, setSources] = useState(initial.providers);
  const [repos, setRepos] = useState(initial.providers.repositories.join(', '));
  const [waka, setWaka] = useState((initial.providers.wakaProjects ?? []).join(', '));
  return <form className={styles.adminBox} onSubmit={event => {
    event.preventDefault();
    onSave({ hidden, providers: { ...sources, repositories: repos.split(',').map(value => value.trim()).filter(Boolean),
      wakaProjects: waka.split(',').map(value => value.trim()).filter(Boolean) } });
  }}>
    <h2>Visibilidad e integraciones</h2>
    <fieldset className={styles.fields}><legend>Secciones públicas</legend>
      {moduleKeys.map(kind => <label className={styles.check} key={kind}><input type="checkbox" checked={!hidden.includes(kind)}
        onChange={event => setHidden(previous => event.target.checked ? previous.filter(item => item !== kind) : [...previous, kind])} />{modules[kind].label}</label>)}
    </fieldset>
    <fieldset className={styles.fields}><legend>Fuentes autorizadas</legend>
      {(Object.keys(providerNames) as Provider[]).map(provider => <div className={styles.source} key={provider}>
        <label className={styles.check}><input type="checkbox" checked={sources[provider]}
          onChange={event => setSources(previous => ({ ...previous, [provider]: event.target.checked }))} /> {providerNames[provider]}</label>
        {initial.providers[provider] && <button className={styles.button} type="button" disabled={busy} onClick={() => onSync(provider)}>Sincronizar</button>}
      </div>)}
      <label className={styles.wide}>Repositorios públicos de koyarxs<input maxLength={405} value={repos} onChange={event => setRepos(event.target.value)} />
        <small>Hasta cuatro nombres, separados por coma. La sincronización consulta solo estos proyectos.</small></label>
      <label className={styles.wide}>Proyectos de WakaTime<input maxLength={405} value={waka} onChange={event => setWaka(event.target.value)} />
        <small>Hasta cuatro nombres del panel de WakaTime, separados por coma. El diario muestra solo sus métricas agregadas.</small></label>
    </fieldset>
    <button className={styles.primary} disabled={busy}>Guardar configuración</button>
  </form>;
}
