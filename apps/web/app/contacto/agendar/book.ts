'use server';

import { contactTurnstileSiteKey } from '../turnstile-config';
import { verifyContactChallenge } from '../turnstile-config';
import { bookingDatabase } from './database';
import { sendBookingReceipt } from './email';
import { candidateSlots } from './schedule';
import { internationalPhone, meetingReason } from './booking-details';
import { createBookingReceipt, type ReceiptDetails } from './receipt';

export type BookingResult =
  | { status: 'idle' | 'invalid' | 'taken' | 'challenge' | 'error' }
  | { status: 'confirmed'; reference: string; start: string; emailAccepted: boolean; pdf: string };

export async function bookMeeting(_previous: BookingResult, form: FormData): Promise<BookingResult> {
  const read = (field: string) => String(form.get(field) ?? '').trim();
  const start = read('start');
  const requestId = read('requestId');
  const name = read('name');
  const email = read('email').toLowerCase();
  const phone = internationalPhone(read('phone'), read('phoneCountry'));
  const reason = read('reason');
  const reasonLabel = meetingReason(reason);
  const detail = read('topic');

  if (!/^[a-f0-9-]{36}$/i.test(requestId) || name.length < 2 || name.length > 100 ||
    email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !phone || !reasonLabel || detail.length > 640 || (reason === 'other' && detail.length < 5)) return { status: 'invalid' };

  const topic = detail ? `${reasonLabel}\n${detail}` : reasonLabel;

  try {
    const db = await bookingDatabase();
    const findPrevious = () => db.prepare('SELECT start_at AS start, reference, name, email, phone, topic, created_at AS createdAt FROM bookings WHERE request_id = ? AND email = ?')
      .bind(requestId, email).first<ReceiptDetails>();
    const confirmed = async (details: ReceiptDetails, pdf: string): Promise<BookingResult> => ({
      status: 'confirmed', reference: details.reference, start: details.start, pdf,
      emailAccepted: await sendBookingReceipt(details, pdf),
    });
    const existing = await findPrevious();
    if (existing) return confirmed(existing, await createBookingReceipt(existing));

    if (!candidateSlots().includes(start)) return { status: 'invalid' };
    if (contactTurnstileSiteKey() && !await verifyContactChallenge(read('turnstileToken'))) return { status: 'challenge' };
    const reference = crypto.randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase();
    const createdAt = new Date().toISOString();
    const details = { reference, start, createdAt, name, email, phone, topic };
    const pdf = await createBookingReceipt(details);
    const inserted = await db.prepare(`
      INSERT INTO bookings (start_at, request_id, reference, name, email, phone, topic, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT DO NOTHING
    `).bind(start, requestId, reference, name, email, phone, topic, createdAt).run();
    if (inserted.meta.changes === 1) return confirmed(details, pdf);
    const duplicate = await findPrevious();
    return duplicate ? confirmed(duplicate, await createBookingReceipt(duplicate)) : { status: 'taken' };
  } catch {
    return { status: 'error' };
  }
}
