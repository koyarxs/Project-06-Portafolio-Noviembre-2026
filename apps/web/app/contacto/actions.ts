'use server';

import { contactTopics } from './topics';
import { contactTurnstileSiteKey, verifyContactChallenge } from './turnstile-config';

export async function sendContactMessage(fields: FormData, token: string, submissionId: string) {
  const name = readField(fields, 'name');
  const email = readField(fields, 'email');
  const message = readField(fields, 'message');
  const topic = contactTopics.find(item => item === fields.get('topic'));
  if (!name || name.length > 100 || email === undefined || email.length > 254 ||
      (email && !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*$/i.test(email)) ||
      !message || message.length > 1200 || !topic ||
      typeof submissionId !== 'string' || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(submissionId)) {
    return 'invalid' as const;
  }

  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.CONTACT_EMAIL_FROM?.trim() || process.env.BOOKING_EMAIL_FROM?.trim();
  if (!key || !from) return 'failed' as const;
  if (contactTurnstileSiteKey() && !await verifyContactChallenge(token)) return 'challenge' as const;

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `veltrix-contact-${submissionId}`,
      },
      body: JSON.stringify({
        from,
        to: ['bpyerko@gmail.com'],
        reply_to: email || undefined,
        subject: `Contacto Veltrix · ${topic}`,
        text: `Nombre: ${name}\nCorreo: ${email || 'Sin correo de respuesta'}\n\n${message}`,
      }),
      signal: AbortSignal.timeout(5000),
      cache: 'no-store',
    });
    return response.ok ? 'sent' as const : 'failed' as const;
  } catch {
    return 'failed' as const;
  }
}

function readField(fields: FormData, key: string) {
  const value = fields.get(key);
  if (typeof value === 'string') return value.trim();
}
