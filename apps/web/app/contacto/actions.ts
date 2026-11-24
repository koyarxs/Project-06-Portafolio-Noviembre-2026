'use server';

import { siteUrl } from '../../lib/seo';
import { contactTurnstileSecret, useLocalTurnstileKeys } from './turnstile-config';

export async function verifyContactChallenge(token: string): Promise<boolean> {
  const localTest = useLocalTurnstileKeys();
  const secret = contactTurnstileSecret();
  if (!secret || typeof token !== 'string' || !token || token.length > 2048) return false;

  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(6000),
      cache: 'no-store',
    });
    if (!response.ok) return false;
    const result: { success?: boolean; hostname?: string; action?: string } = await response.json();
    if (result.success !== true) return false;
    if (localTest) return result.hostname === 'example.com';
    return result.hostname === siteUrl.hostname && result.action === 'contact_draft';
  } catch {
    return false;
  }
}
