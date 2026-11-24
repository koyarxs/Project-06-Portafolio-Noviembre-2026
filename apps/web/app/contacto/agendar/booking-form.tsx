'use client';

import { startTransition, useActionState, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { getCountries, getCountryCallingCode, isSupportedCountry, type CountryCode } from 'libphonenumber-js/min';
import { Text, useLanguage } from '../../../components/language-provider';
import { ContactChallenge } from '../contact-challenge';
import styles from '../contact.module.css';
import { bookMeeting, type BookingResult } from './book';
import { BookingCalendar } from './booking-calendar';
import { internationalPhone, meetingReasons } from './booking-details';
import { countryFlag } from './country-flags';
import { bookingZone, slotDuration } from './schedule';

const errors = {
  invalid: 'Revisa los datos y el horario seleccionado.',
  taken: 'Otra persona tomó esa hora. Elige un horario distinto.',
  challenge: 'No se pudo completar la verificación. Intenta nuevamente.',
  error: 'No se pudo guardar la reserva. Intenta nuevamente.',
};

export function BookingForm({ slots, siteKey }: { slots: string[]; siteKey?: string }) {
  const { locale, t } = useLanguage();
  const [result, dispatch, pending] = useActionState(bookMeeting, { status: 'idle' } as BookingResult);
  const [requestId, setRequestId] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [zone, setZone] = useState(bookingZone);
  const [lastSubmittedSlot, setLastSubmittedSlot] = useState('');
  const [country, setCountry] = useState<CountryCode>('CL');
  const [reason, setReason] = useState('');
  const [phoneError, setPhoneError] = useState(false);
  const countries = useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: 'region' });
    const collator = new Intl.Collator(locale);
    const preferred = ['CL', 'US', 'BR'];
    return getCountries().map(code => ({ code, label: names.of(code) ?? code })).sort((a, b) => {
      const left = preferred.indexOf(a.code);
      const right = preferred.indexOf(b.code);
      if (left !== -1 || right !== -1) return (left === -1 ? preferred.length : left) - (right === -1 ? preferred.length : right);
      return collator.compare(a.label, b.label);
    });
  }, [locale]);
  const [takenSlots, setTakenSlots] = useState<string[]>([]);
  const [token, setToken] = useState('');
  const [challengeError, setChallengeError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const detailsTitle = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (selectedSlot) detailsTitle.current?.focus(); }, [selectedSlot]);
  const reportChallengeError = useCallback(() => { setToken(''); setChallengeError(true); }, []);
  const ready = useCallback((value: string) => { setToken(value); if (value) setChallengeError(false); }, []);
  const date = new Intl.DateTimeFormat(locale, { timeZone: zone, dateStyle: 'full' });
  const time = new Intl.DateTimeFormat(locale, { timeZone: zone, timeStyle: 'short' });
  const zoneName = (value: Date) => new Intl.DateTimeFormat(locale, {
    timeZone: zone, timeZoneName: 'shortOffset', hour: 'numeric',
  }).formatToParts(value).find(part => part.type === 'timeZoneName')?.value ?? zone;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !selectedSlot) return;
    if (siteKey && !token) { setChallengeError(true); return; }
    const data = new FormData(event.currentTarget);
    if (!internationalPhone(String(data.get('phone') ?? '').trim(), country)) {
      setPhoneError(true);
      event.currentTarget.querySelector<HTMLInputElement>('input[name="phone"]')?.focus();
      return;
    }
    const id = requestId || crypto.randomUUID();
    setRequestId(id);
    setLastSubmittedSlot(selectedSlot);
    data.set('requestId', id);
    data.set('start', selectedSlot);
    data.set('turnstileToken', token);
    if (siteKey) {
      setToken('');
      setAttempt(value => value + 1);
    }
    startTransition(() => dispatch(data));
  }

  if (result.status === 'confirmed') {
    const start = new Date(result.start);
    const end = new Date(start.getTime() + slotDuration);
    const when = `${date.format(start)} · ${time.formatRange(start, end)} (${zoneName(start)})`;
    return <div className={styles.receipt} role="status">
      <strong><Text>Reserva confirmada</Text></strong><p>{when}</p>
      <p><Text>Comprobante</Text> <strong>{result.reference}</strong></p>
      <p className={styles.note}><Text>{result.emailAccepted ? 'Enviamos el comprobante al correo indicado.' : 'Puedes descargar el comprobante aquí.'}</Text></p>
      <a href={`data:application/pdf;base64,${result.pdf}`} download={`Veltrix-Reserva-${result.reference}.pdf`}><Text>Descargar comprobante PDF</Text></a>
    </div>;
  }

  if (!selectedSlot) {
    const available = slots.filter(slot => !takenSlots.includes(slot));
    return available.length ? <BookingCalendar key={zone} slots={available} zone={zone} onZoneChange={setZone} onChoose={setSelectedSlot} /> :
      <p role="status"><Text>Por ahora no quedan horas libres.</Text></p>;
  }

  return <form className={`${styles.form} ${styles.bookingDetails}`} method="post" onSubmit={submit} aria-busy={pending}>
    <button className={styles.changeTime} type="button" disabled={pending} onClick={() => {
      if (result.status === 'taken' && lastSubmittedSlot === selectedSlot) setTakenSlots(previous => [...previous, selectedSlot]);
      setSelectedSlot('');
    }}>← <Text>Cambiar fecha u hora</Text></button>
    <h2 ref={detailsTitle} tabIndex={-1}><Text>Tus datos</Text></h2>
    <p className={styles.selectedDay}>{date.format(new Date(selectedSlot))} · {time.format(new Date(selectedSlot))} ({zoneName(new Date(selectedSlot))})</p>
    <div className={styles.fields}>
      <label><Text>Nombre completo</Text><input name="name" autoComplete="name" required minLength={2} maxLength={100} /></label>
      <label><Text>Correo electrónico</Text><input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
    </div>
    <div className={styles.phoneFields}>
      <label><Text>País y código</Text>
        <span className={styles.countryField}>
          <span className={styles.countryFlag} style={countryFlag(country)} aria-hidden="true" />
          <select className={styles.countrySelect} name="phoneCountry" value={country} autoComplete="country" onChange={event => {
            if (isSupportedCountry(event.target.value)) setCountry(event.target.value);
            setPhoneError(false);
          }}>
            {countries.map(({ code, label }) => <option key={code} value={code} style={countryFlag(code)}>{label} (+{getCountryCallingCode(code)})</option>)}
          </select>
        </span>
      </label>
      <label><Text>Teléfono</Text>
        <input name="phone" type="tel" autoComplete="tel-national" required maxLength={32}
          aria-invalid={phoneError} aria-describedby={phoneError ? 'booking-phone-error' : undefined}
          placeholder={t('Número de teléfono')} onInput={() => setPhoneError(false)} />
      </label>
    </div>
    {phoneError && <p id="booking-phone-error" className={styles.note} role="alert"><Text>Revisa el número para el país seleccionado.</Text></p>}
    <label><Text>Motivo de la reunión</Text>
      <select name="reason" required value={reason} onChange={event => setReason(event.target.value)}>
        <option value="" disabled>{t('Selecciona un motivo')}</option>
        {Object.entries(meetingReasons).map(([key, label]) => <option key={key} value={key}>{t(label)}</option>)}
      </select>
    </label>
    <label><Text>{reason === 'other' ? 'Cuéntame el motivo' : 'Detalles adicionales (opcional)'}</Text>
      <textarea name="topic" rows={2} required={reason === 'other'} minLength={reason === 'other' ? 5 : undefined} maxLength={640} />
    </label>
    {siteKey && <ContactChallenge key={attempt} siteKey={siteKey} onToken={ready} onError={reportChallengeError} />}
    {challengeError && !token && <p className={styles.note} role="alert"><Text>{errors.challenge}</Text></p>}
    {result.status !== 'idle' && lastSubmittedSlot === selectedSlot && <p className={styles.note} role="alert"><Text>{errors[result.status]}</Text></p>}
    <button type="submit" disabled={pending}><Text>{pending ? 'Guardando…' : 'Confirmar reserva'}</Text></button>
  </form>;
}
