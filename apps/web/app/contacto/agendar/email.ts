import 'server-only';
import { bookingZone, slotDuration } from './schedule';
import { receiptFilename, type ReceiptDetails } from './receipt';

export async function sendBookingReceipt({ reference, start, email, name }: ReceiptDetails, pdf: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.BOOKING_EMAIL_FROM;
  const notify = process.env.BOOKING_NOTIFY_EMAIL;
  if (!key || !from) return false;

  const format = new Intl.DateTimeFormat('es-CL', {
    timeZone: bookingZone, dateStyle: 'full', timeStyle: 'short',
  });
  const date = new Date(start);
  const end = new Date(date.getTime() + slotDuration);

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `veltrix-${reference}`,
      },
      body: JSON.stringify({
        from, to: [email], bcc: notify ? [notify] : undefined,
        subject: `Reserva confirmada · Veltrix ${reference}`,
        text: `Hola ${name},\n\nConfirmamos tu reunión con YB Veltrix Solutions.\n${format.formatRange(date, end)} (hora de Santiago de Chile).\nReferencia: ${reference}.\n\nAdjuntamos tu comprobante de reserva en PDF.`,
        attachments: [{ filename: receiptFilename(reference), content: pdf }],
      }),
      signal: AbortSignal.timeout(5000),
      cache: 'no-store',
    });
    return response.ok;
  } catch {
    return false;
  }
}
