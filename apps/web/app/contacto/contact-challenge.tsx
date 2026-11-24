'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';

type TurnstileApi = {
  render(container: HTMLElement, options: {
    sitekey: string;
    action: string;
    size: 'compact' | 'flexible';
    callback: (token: string) => void;
    'expired-callback': () => void;
    'error-callback': () => void;
  }): string;
  remove(id: string): void;
};

function turnstile() {
  return (window as Window & { turnstile?: TurnstileApi }).turnstile;
}

export function ContactChallenge({ siteKey, onToken, onError }: {
  siteKey: string;
  onToken: (value: string) => void;
  onError: () => void;
}) {
  const [ready, setReady] = useState(false);
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const api = turnstile();
    if (!ready || !api || !host.current) return;
    const id = api.render(host.current, {
      sitekey: siteKey,
      action: 'contact_draft',
      size: host.current.clientWidth < 300 ? 'compact' : 'flexible',
      callback: onToken,
      'expired-callback': () => onToken(''),
      'error-callback': onError,
    });
    return () => api.remove(id);
  }, [ready, siteKey, onToken, onError]);

  return <>
    <Script id="contact-turnstile" src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
      onReady={() => setReady(true)} onError={onError} />
    <div ref={host} />
  </>;
}
