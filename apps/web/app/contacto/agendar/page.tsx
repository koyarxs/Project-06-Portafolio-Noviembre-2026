import Link from 'next/link';
import Image from 'next/image';
import { Text } from '../../../components/language-provider';
import { owner } from '../../../lib/owner';
import { contactTurnstileSiteKey } from '../turnstile-config';
import styles from '../contact.module.css';
import { bookingDatabase } from './database';
import { candidateSlots } from './schedule';
import { BookingForm } from './booking-form';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Agendar reunión' };

async function availableSlots() {
  try {
    const db = await bookingDatabase();
    const possible = candidateSlots();
    const { results } = await db.prepare('SELECT start_at FROM bookings WHERE start_at BETWEEN ? AND ?')
      .bind(possible[0], possible.at(-1)!).all<{ start_at: string }>();
    const taken = new Set(results.map(row => row.start_at));
    return possible.filter(slot => !taken.has(slot));
  } catch {
    return null;
  }
}

export default async function BookingPage() {
  const slots = await availableSlots();

  return <div className={styles.page}>
    <div className={`site-width ${styles.booking}`}>
      <Link href="/contacto" className={styles.bookingBack}>← <Text>Volver a contacto</Text></Link>
      <section className={styles.scheduler} aria-labelledby="meeting-title">
        <aside className={styles.schedulerHost}>
          <div className={styles.schedulerPortrait}>
            <Image src="/images/yerko-linkedin.jpg" width={86} height={86} alt="" unoptimized />
          </div>
          <p className={styles.schedulerName}>{owner.name}</p>
          <h1 id="meeting-title"><Text>Agendar reunión</Text></h1>
          <ul className={styles.schedulerMeta}>
            <li><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><Text>30 minutos</Text></li>
            <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>Santiago, Chile</li>
          </ul>
        </aside>
        <div className={styles.schedulerBody}>
          {slots?.length ? <BookingForm slots={slots} siteKey={contactTurnstileSiteKey()} /> :
            <p role="status"><Text>{slots ? 'Por ahora no quedan horas libres.' : 'No se pudieron cargar los horarios. Recarga la página para volver a intentar.'}</Text></p>}
        </div>
      </section>
    </div>
  </div>;
}
