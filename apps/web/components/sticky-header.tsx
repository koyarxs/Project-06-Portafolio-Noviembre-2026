'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export function StickyHeader({ children }: { children: ReactNode }) {
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = header.current;
    if (!element) return;

    const update = () => {
      const compact = window.scrollY > (element.dataset.compact === 'true' ? 48 : 90);
      element.dataset.compact = String(compact);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('pageshow', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('pageshow', update);
    };
  }, []);

  return <header ref={header} className="site-header">{children}</header>;
}
