'use client';

import { useCallback, useRef, useState, type FormEvent } from 'react';
import { Text, useLanguage } from '../../components/language-provider';
import { verifyContactChallenge } from './actions';
import { ContactChallenge } from './contact-challenge';
import styles from './contact.module.css';

const topics = ['Proyecto o cotización', 'Oportunidad laboral', 'Colaboración', 'Otra consulta'];

export function ContactForm({ linkedin, siteKey }: { linkedin: string; siteKey?: string }) {
  const { t } = useLanguage();
  const [draft, setDraft] = useState('');
  const [copied, setCopied] = useState(false);
  const [token, setToken] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [checking, setChecking] = useState(false);
  const [challengeError, setChallengeError] = useState(false);
  const reportChallengeError = useCallback(() => {
    setToken('');
    setChallengeError(true);
  }, []);
  const draftField = useRef<HTMLTextAreaElement>(null);

  async function compose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (checking) return;
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get('name') ?? '').trim();
    const email = String(fields.get('email') ?? '').trim();
    const message = String(fields.get('message') ?? '').trim();
    const topic = topics.find(item => item === fields.get('topic'));

    for (const input of event.currentTarget.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')) {
      input.setCustomValidity(input.required && !input.value.trim() ? t('Completa este campo.') : '');
    }
    if (!event.currentTarget.reportValidity() || !topic) return;

    if (siteKey) {
      if (!token) {
        setChallengeError(true);
        return;
      }
      setChecking(true);
      let valid = false;
      try { valid = await verifyContactChallenge(token); }
      catch { /* The retry message also covers connection errors. */ }
      finally {
        setChecking(false);
        setToken('');
        setAttempt(value => value + 1);
      }
      setChallengeError(!valid);
      if (!valid) return;
    }

    setDraft([`${t(topic)}\n\n${message}`, [name, email].filter(Boolean).join('\n')].join('\n\n'));
    setCopied(false);
  }

  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
    } catch {
      draftField.current?.focus();
      draftField.current?.select();
    }
  }

  return (
    <form className={styles.form} method="post" onSubmit={compose} onInput={event => {
      const field = event.target;
      if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) field.setCustomValidity('');
      setDraft('');
      setCopied(false);
    }}>
      <div className={styles.fields}>
        <label><Text>Nombre</Text><input name="name" autoComplete="name" required maxLength={100} /></label>
        <label><Text>Correo electrónico (opcional)</Text><input name="email" type="email" autoComplete="email" maxLength={254} /></label>
      </div>
      <label><Text>Tipo de consulta</Text>
        <select name="topic" defaultValue="" required>
          <option value="" disabled>{t('Selecciona un tema')}</option>
          {topics.map(topic => <option key={topic} value={topic}>{t(topic)}</option>)}
        </select>
      </label>
      <label><Text>Tu mensaje</Text>
        <textarea name="message" rows={4} required maxLength={1200} placeholder={t('Cuéntame qué necesitas y en qué etapa estás.')} />
      </label>
      {siteKey && <ContactChallenge key={attempt} siteKey={siteKey} onToken={setToken} onError={reportChallengeError} />}
      {challengeError && <p className={styles.note} role="alert"><Text>No se pudo completar la verificación. Intenta nuevamente o abre LinkedIn.</Text></p>}
      <button type="submit" disabled={checking}><Text>{checking ? 'Verificando…' : 'Preparar consulta'}</Text><span aria-hidden="true">↓</span></button>
      <p className={styles.note}><Text>Prepara tu mensaje para copiarlo y enviarlo por LinkedIn.</Text></p>
      {draft && <div className={styles.draft}>
        <label><Text>Consulta preparada</Text><textarea ref={draftField} readOnly value={draft} rows={5} /></label>
        <div className={styles.draftActions}>
          <button type="button" onClick={copyDraft}>{t(copied ? 'Mensaje copiado.' : 'Copiar mensaje')}</button>
          <a href={linkedin} target="_blank" rel="noopener noreferrer"><Text>Abrir LinkedIn</Text> ↗</a>
        </div>
      </div>}
      <span role="status" className="sr-only">{t(copied ? 'Mensaje copiado.' : draft ? 'Consulta preparada' : '')}</span>
    </form>
  );
}
