import 'server-only';
import { siteUrl } from '../../lib/seo';

export function useLocalTurnstileKeys() {
  return process.env.NODE_ENV === 'development' &&
    process.env.TURNSTILE_TEST_MODE === '1' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(siteUrl.hostname) &&
    !process.env.TURNSTILE_SITE_KEY?.trim() && !process.env.TURNSTILE_SECRET_KEY?.trim();
}

export function contactTurnstileSiteKey() {
  if (useLocalTurnstileKeys()) return '1x00000000000000000000AA';

  const siteKey = process.env.TURNSTILE_SITE_KEY?.trim();
  if (siteKey && !isTurnstileTestKey(siteKey) && contactTurnstileSecret()) return siteKey;
}

export function contactTurnstileSecret() {
  if (useLocalTurnstileKeys()) return '1x0000000000000000000000000000000AA';

  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (secret && !isTurnstileTestKey(secret)) return secret;
}

function isTurnstileTestKey(value: string) {
  return /^[123]x0{20,}[A-Z]{2}$/.test(value);
}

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
