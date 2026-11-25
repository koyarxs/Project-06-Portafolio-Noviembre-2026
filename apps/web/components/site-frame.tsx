'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Text } from './language-provider';

export function SiteFrame({ children, header, footer, intro, extras }: {
  children: ReactNode; header: ReactNode; footer: ReactNode; intro: ReactNode; extras: ReactNode;
}) {
  const path = usePathname();
  if (path === '/life-and-code' || path.startsWith('/life-and-code/')) return children;

  return <>{intro}<div data-intro-content className="min-h-screen flex flex-col">
    <a className="skip-link" href="#contenido"><Text>Saltar al contenido</Text></a>
    {header}<main id="contenido" tabIndex={-1} className="flex-1">{children}</main>{footer}{extras}
  </div></>;
}
