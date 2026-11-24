"use client";
import { useEffect, useRef, useState } from 'react';
import { Text, useLanguage } from './language-provider';
import styles from './visitor-rail.module.css';

type Engagement = { total: number; likes: number; liked: boolean };
let openingVisit: Promise<Engagement> | undefined;

async function requestStats(init: RequestInit): Promise<Engagement> {
  const response = await fetch('/api/engagement', {
    ...init, cache: 'no-store', signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('Engagement unavailable');
  return response.json() as Promise<Engagement>;
}

export function VisitorRail() {
  const { locale, t } = useLanguage();
  const number = (value: number) => new Intl.NumberFormat(locale === 'es' ? 'es-CL' : locale).format(value);
  const [metrics, setMetrics] = useState<Engagement | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [voteFailed, setVoteFailed] = useState(false);
  const voting = useRef(false);

  useEffect(() => {
    let active = true;
    openingVisit ??= requestStats({ method: 'POST' }).finally(() => { openingVisit = undefined; });
    void openingVisit.then(
      data => { if (active) setMetrics(data); },
      () => { if (active) setMetrics(null); },
    ).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function toggleLike() {
    if (!metrics || voting.current) return;
    voting.current = true;
    setSaving(true);
    setVoteFailed(false);
    try {
      const updated = await requestStats({
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ liked: !metrics.liked }),
      });
      setMetrics(updated);
    } catch {
      setVoteFailed(true);
    } finally {
      voting.current = false;
      setSaving(false);
    }
  }

  const unavailable = loading ? 'Cargando' : 'Sin conexión';
  const likeLabel = t(metrics?.liked ? 'Quitar mi Me gusta' : 'Me gusta este portafolio');
  const voteError = t('No pudimos guardar tu Me gusta. Inténtalo de nuevo.');
  return <aside className={styles.rail} data-visitor-rail aria-label={t('Visitas y Me gusta')}>
    <div className={`${styles.circle} ${styles.views}`} tabIndex={0} aria-label={`${t('Visitas al portafolio')}: ${metrics ? number(metrics.total) : t(unavailable)}`}><svg viewBox="0 0 24 24" aria-hidden="true">
      <g className={styles.eyeBlink}>
        <path className={styles.eyeShape} d="M1.5 12s4-6 10.5-6 10.5 6 10.5 6-4 6-10.5 6-10.5-6-10.5-6Z" />
        <circle cx="12" cy="12" r="4.05" fill="currentColor" />
        <circle cx="12" cy="12" r="2.05" fill="var(--rail-depth)" />
        <circle cx="13.4" cy="10.6" r="1.05" fill="#eef8ff" />
      </g>
    </svg><strong>{metrics ? number(metrics.total) : '—'}</strong><span className={styles.tooltip}><Text>Visitas al portafolio</Text><span>{t(metrics ? 'Navegadores únicos desde la activación' : unavailable)}</span></span></div>
    <button type="button" className={`${styles.circle} ${styles.likes}`} aria-pressed={metrics?.liked ?? false} aria-label={metrics ? `${likeLabel} · ${number(metrics.likes)}` : likeLabel} aria-disabled={!metrics || saving} onClick={() => { void toggleLike(); }}><svg viewBox="0 0 24 24" aria-hidden="true">
      <g className={styles.heartbeat}>
        <path className={styles.heartShape} d="M12 21 3.5 12.8a5.4 5.4 0 0 1 7.6-7.6l.9.9.9-.9a5.4 5.4 0 0 1 7.6 7.6L12 21Z" />
        <path className={styles.heartGlint} d="M5.3 9.3a2.8 2.8 0 0 1 2.6-2.6" />
      </g>
    </svg><strong>{metrics ? number(metrics.likes) : '—'}</strong><span className={styles.tooltip}>{t(metrics?.liked ? 'Gracias por tu apoyo' : '¿Te gustó el portafolio?')}<span>{voteFailed ? voteError : t(metrics ? 'Me gusta · un voto por navegador' : unavailable)}</span></span></button>
    <span role="status" className="sr-only">{voteFailed ? voteError : ''}</span>
  </aside>;
}
