'use client';

import { useMemo, useState } from 'react';
import { Text, useLanguage } from '../../../components/language-provider';
import { bookingZone } from './schedule';
import styles from '../contact.module.css';

function dayKey(value: string, formatter: Intl.DateTimeFormat) {
  const parts = formatter.formatToParts(new Date(value));
  const part = (name: string) => parts.find(item => item.type === name)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function monthIndex(day: string) {
  const [year, month] = day.split('-').map(Number);
  return year * 12 + month - 1;
}

const zones = [
  [bookingZone, 'Santiago'], ['America/Bogota', 'Bogotá'], ['America/Sao_Paulo', 'São Paulo'],
  ['America/Mexico_City', 'Ciudad de México'], ['America/New_York', 'Nueva York'], ['Europe/Madrid', 'Madrid'], ['UTC', 'UTC'],
] as const;

export function BookingCalendar({ slots, zone, onZoneChange, onChoose }: {
  slots: string[]; zone: string; onZoneChange: (value: string) => void; onChoose: (value: string) => void;
}) {
  const { locale, t } = useLanguage();
  const days = useMemo(() => {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
    });
    const grouped = new Map<string, string[]>();
    for (const slot of slots) {
      const key = dayKey(slot, formatter);
      const list = grouped.get(key);
      if (list) list.push(slot);
      else grouped.set(key, [slot]);
    }
    return grouped;
  }, [slots, zone]);
  const dates = [...days.keys()];
  const firstMonth = monthIndex(dates[0]);
  const lastMonth = monthIndex(dates.at(-1)!);
  const [selectedDay, setSelectedDay] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [month, setMonth] = useState(firstMonth);
  const year = Math.floor(month / 12);
  const monthOfYear = month % 12;
  const first = new Date(Date.UTC(year, monthOfYear, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(year, monthOfYear + 1, 0)).getUTCDate();
  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(first);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
  const fullDate = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' });
  const displayTime = new Intl.DateTimeFormat(locale, { timeStyle: 'short', timeZone: zone });
  const offsetDate = new Date(days.get(selectedDay)?.[0] ?? slots[0]);

  function goMonth(next: number) {
    if (next < firstMonth || next > lastMonth) return;
    setMonth(next);
    setSelectedDay('');
    setSelectedTime('');
  }

  return <div className={`${styles.calendarLayout} ${!selectedDay ? styles.calendarOnly : ''}`}>
    <div className={styles.calendar}>
      <div className={styles.calendarHeading}>
        <span className={styles.calendarIcon}><svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 10h18m-12 6 2 2 4-4"/>
        </svg></span>
        <div>
          <h2><Text>Selecciona una fecha y hora</Text></h2>
          <p><Text>Elige el día que mejor te acomode.</Text></p>
        </div>
      </div>
      <div className={styles.monthBar}>
        <button type="button" aria-label={t('Mes anterior')} disabled={month <= firstMonth} onClick={() => goMonth(month - 1)}>‹</button>
        <strong aria-live="polite">{monthLabel}</strong>
        <button type="button" aria-label={t('Mes siguiente')} disabled={month >= lastMonth} onClick={() => goMonth(month + 1)}>›</button>
      </div>
      <div className={styles.calendarGrid} role="group" aria-label={monthLabel}>
        {Array.from({ length: 7 }, (_, i) => <span className={styles.weekday} key={i}>{weekday.format(Date.UTC(2024, 0, i + 1))}</span>)}
        {Array.from({ length: offset }, (_, i) => <span key={`empty-${i}`} aria-hidden="true" />)}
        {Array.from({ length: count }, (_, i) => {
          const date = new Date(Date.UTC(year, monthOfYear, i + 1));
          const key = date.toISOString().slice(0, 10);
          return <button key={key} type="button" disabled={!days.has(key)} aria-label={fullDate.format(date)}
            aria-pressed={selectedDay === key} onClick={() => { setSelectedDay(key); setSelectedTime(''); }}>{i + 1}</button>;
        })}
      </div>
      <label className={styles.timeZone}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>
        <span><Text>Zona horaria</Text></span>
        <select value={zone} onChange={event => onZoneChange(event.target.value)}>
          {zones.map(([value, label]) => {
            const offsetLabel = new Intl.DateTimeFormat('en', {
              timeZone: value, timeZoneName: 'longOffset', hour: 'numeric',
            }).formatToParts(offsetDate).find(part => part.type === 'timeZoneName')?.value;
            return <option key={value} value={value}>{value === 'UTC' ? 'UTC' : `${t(label)} (${offsetLabel})`}</option>;
          })}
        </select>
      </label>
    </div>
    {selectedDay && <section className={styles.timeColumn} aria-labelledby="times-title">
      <h2 id="times-title"><Text>Horas disponibles</Text></h2>
      {selectedDay && <p className={styles.selectedDay} aria-live="polite">{fullDate.format(new Date(`${selectedDay}T00:00:00Z`))}</p>}
      <div className={styles.timeGrid}>
        {days.get(selectedDay)?.map(slot => <div key={slot} className={styles.timeRow}>
          <button type="button" aria-pressed={selectedTime === slot} onClick={() => setSelectedTime(slot)}>{displayTime.format(new Date(slot))}</button>
          {selectedTime === slot && <button type="button" className={styles.nextStep} onClick={() => onChoose(slot)}><Text>Continuar</Text></button>}
        </div>)}
      </div>
    </section>}
  </div>;
}
