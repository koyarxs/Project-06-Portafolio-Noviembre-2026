import type { Metadata } from 'next';
const configured = process.env.SITE_URL ?? 'http://127.0.0.1:3000';
export const siteUrl = new URL(configured);

const homeTitle = 'YB Veltrix Solutions | Full Stack Developer';
const homeDescription = 'Portafolio profesional de desarrollo Full Stack, soluciones SaaS y aplicaciones web con React, Next.js, TypeScript, NestJS y PostgreSQL.';
const homeUrl = new URL('/', siteUrl);
const socialImage = {
  url: new URL('/images/veltrix-social-card.jpg', siteUrl),
  width: 1200,
  height: 630,
  alt: 'YB Veltrix Solutions · Full Stack Developer',
};

export const homeMetadata: Metadata = {
  title: { absolute: homeTitle },
  description: homeDescription,
  alternates: { canonical: homeUrl },
  openGraph: {
    title: homeTitle,
    description: homeDescription,
    url: homeUrl,
    type: 'website',
    locale: 'es_CL',
    siteName: 'YB Veltrix Solutions',
    images: [{ ...socialImage, type: 'image/jpeg' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: homeTitle,
    description: homeDescription,
    images: [socialImage],
  },
};

export function pageMetadata(title: string, description: string, path: string): Metadata {
  return { title, description, alternates: { canonical: path }, openGraph: {
    title, description, url: path, type: 'website', locale: 'es_CL', siteName: 'Portafolio · Full Stack',
  } };
}
