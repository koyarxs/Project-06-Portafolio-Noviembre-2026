'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { shortDate, type Discussion } from '../../lib/life-code/content';
import { lifePost, lifeRequest, requestError } from './client';
import styles from './life.module.css';

type Reading = Discussion & { canInteract: boolean };
export function EntryDiscussion({ id, canonical, title }: { id: string; canonical: string; title: string }) {
  const [info, setInfo] = useState<Reading | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [reply, setReply] = useState<Reading['comments'][number] | null>(null);

  useEffect(() => {
    let active = true;
    void lifeRequest<Reading>(`discussion/${id}`).then(async data => {
      if (!active) return;
      setInfo(data);
      if (data.canInteract) {
        const counted = await lifePost<Reading>('discussion', { entry: id, operation: 'view' });
        if (active) setInfo(counted);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [id]);

  async function act(input: object, success = '') {
    setPending(true);
    setMessage('');
    try {
      setInfo(await lifePost<Reading>('discussion', { entry: id, ...input }));
      setMessage(success);
      return true;
    } catch (cause) { setMessage(requestError(cause)); return false; }
    finally { setPending(false); }
  }
  async function comment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (await act({ operation: 'comment', parent: reply?.id ?? null, name: data.get('name'), text: data.get('text'), website: data.get('website') },
      'Comentario recibido. Las respuestas se revisan antes de publicarse.')) {
      form.reset();
      setReply(null);
    }
  }
  async function share() {
    try {
      if (navigator.share) await navigator.share({ url: canonical, title });
      else { await navigator.clipboard.writeText(canonical); setMessage('Enlace copiado.'); }
    } catch (cause) { if (!(cause instanceof DOMException && cause.name === 'AbortError')) setMessage(canonical); }
  }
  const roots = info?.comments.filter(item => !item.parent) ?? [];
  const children = new Map<string, Reading['comments']>();
  for (const item of info?.comments ?? []) if (item.parent) {
    const group = children.get(item.parent) ?? [];
    group.push(item);
    children.set(item.parent, group);
  }
  function commentCopy(item: Reading['comments'][number]) {
    return <>
      <div className={styles.commentMeta}><strong>{item.name}{item.owner && <span> · Autor</span>}</strong>
        <time dateTime={item.date}>{shortDate(item.date)}</time></div>
      <p>{item.text}</p>
      {info?.canInteract && <div className={styles.commentActions}>
        {!item.parent && <a href="#comentar" onClick={() => setReply(item)}>Responder</a>}
        <button type="button" disabled={pending} onClick={() => void act({ operation: 'report', comment: item.id }, 'Reporte recibido.')}>Reportar</button>
      </div>}
    </>;
  }
  return <section className={styles.discussion} aria-label="Interacciones de la entrada">
    <div className={styles.engagement}>
      {info?.canInteract && <button className={styles.button} type="button" aria-pressed={info.liked} disabled={pending}
        onClick={() => void act({ operation: 'like', liked: !info.liked })}>{info.liked ? '♥' : '♡'} Me gusta · {info.likes}</button>}
      {info && <span>{info.views} {info.views === 1 ? 'lectura' : 'lecturas'}</span>}
      <button className={styles.button} type="button" onClick={() => void share()}>Compartir ↗</button>
    </div>
    <p className={styles.notice} role="status">{message}</p>
    {(info?.canInteract || roots.length > 0) && <><h2>Comentarios</h2>
      {roots.map(item => <article className={styles.comment} key={item.id}>
        {commentCopy(item)}
        {children.get(item.id)?.map(child => <div className={styles.reply} key={child.id}>{commentCopy(child)}</div>)}
      </article>)}
      {info?.canInteract && <form className={styles.commentForm} onSubmit={comment} id="comentar">
        {reply && <p>Respuesta a {reply.name} · <button type="button" onClick={() => setReply(null)}>Cancelar</button></p>}
        <label>Nombre visible<input name="name" maxLength={60} required autoComplete="given-name" /></label>
        <label>Tu comentario<textarea name="text" minLength={4} maxLength={1500} rows={4} required /></label>
        <div className={styles.trap} aria-hidden="true"><label>Website<input name="website" autoComplete="off" tabIndex={-1} /></label></div>
        <button className={styles.primary} type="submit" disabled={pending}>Enviar comentario</button>
      </form>}
    </>}
  </section>;
}
