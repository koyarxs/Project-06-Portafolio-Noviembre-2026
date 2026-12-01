'use client';

import { useCallback, useRef, useState, type FormEvent } from 'react';
import { Text, useLanguage } from '../../components/language-provider';
import { sendContactMessage } from './actions';
import { ContactChallenge } from './contact-challenge';
import { contactTopics } from './topics';
import styles from './contact.module.css';

export function ContactForm({ siteKey }: { siteKey?: string }) {
  const { t } = useLanguage();
  const [token, setToken] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<Awaited<ReturnType<typeof sendContactMessage>> | null>(null);
  const submissionId = useRef('');
  const pending = useRef(false);
  const reportChallengeError = useCallback(() => {
    setToken('');
    setResult('challenge');
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;

    for (const input of form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[required], textarea[required]')) {
      input.setCustomValidity(input.value.trim() ? '' : t('Completa este campo.'));
    }
    if (!form.reportValidity()) return;

    if (siteKey && !token) {
      setResult('challenge');
      return;
    }

    const fields = new FormData(form);
    pending.current = true;
    setSending(true);
    setResult(null);
    try {
      submissionId.current ||= crypto.randomUUID();
      const status = await sendContactMessage(fields, token, submissionId.current);
      if (status === 'sent') {
        form.reset();
        submissionId.current = '';
      }
      setResult(status);
    } catch {
      setResult('failed');
    } finally {
      if (siteKey) {
        setToken('');
        setAttempt(value => value + 1);
      }
      pending.current = false;
      setSending(false);
    }
  }

  return (
    <form className={styles.form} method="post" onSubmit={submit} onInput={event => {
      const field = event.target;
      if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) field.setCustomValidity('');
      if (field instanceof HTMLInputElement && field.type === 'hidden') return;
      submissionId.current = '';
      setResult(null);
    }}>
      <fieldset className={styles.formFields} disabled={sending}>
        <div className={styles.fields}>
          <label><Text>Nombre</Text><input name="name" autoComplete="name" required maxLength={100} /></label>
          <label><Text>Correo electrónico (opcional)</Text><input name="email" type="email" autoComplete="email" maxLength={254} /></label>
        </div>
        <label><Text>Tipo de consulta</Text>
          <select name="topic" defaultValue="" required>
            <option value="" disabled>{t('Selecciona un tema')}</option>
            {contactTopics.map(topic => <option key={topic} value={topic}>{t(topic)}</option>)}
          </select>
        </label>
        <label><Text>Tu mensaje</Text>
          <textarea name="message" rows={4} required maxLength={1200} placeholder={t('Cuéntame qué necesitas y en qué etapa estás.')} />
        </label>
      </fieldset>
      {siteKey && <ContactChallenge key={attempt} siteKey={siteKey} onToken={setToken} onError={reportChallengeError} />}
      <button type="submit" disabled={sending}><Text>{sending ? 'Enviando…' : 'Enviar consulta'}</Text></button>
      <p className={result === 'sent' ? styles.note : 'sr-only'} role="status">
        {result === 'sent' && <Text>Tu consulta se envió correctamente.</Text>}
      </p>
      {result === 'challenge' && <p className={styles.note} role="alert"><Text>No se pudo completar la verificación. Intenta nuevamente o abre LinkedIn.</Text></p>}
      {result === 'invalid' && <p className={styles.note} role="alert"><Text>Revisa los campos del formulario e inténtalo nuevamente.</Text></p>}
      {result === 'failed' && <p className={styles.note} role="alert"><Text>No se pudo enviar tu consulta. Intenta nuevamente.</Text></p>}
    </form>
  );
}
