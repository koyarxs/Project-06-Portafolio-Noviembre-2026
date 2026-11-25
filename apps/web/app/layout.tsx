import { VisitorRail } from '../components/visitor-rail';
import { PortfolioAssistant } from '../components/portfolio-assistant';
import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/manrope';
import '@fontsource-variable/newsreader';
import './site.css';
import { EpicIntro } from '../components/epic-intro';
import { Header, Footer } from '../components/shell';
import { siteUrl } from '../lib/seo';
import { LanguageProvider } from '../components/language-provider';
import { SiteFrame } from '../components/site-frame';

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: { default: 'Portafolio · Ingeniería Full Stack', template: '%s · Portafolio Full Stack' },
  description: 'Portafolio profesional de ingeniería en Computación e Informática. Desarrollo Full Stack con React, Next.js, TypeScript y Node.js.',
  openGraph: { type: 'website', locale: 'es_CL', siteName: 'Portafolio · Full Stack' },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#faf9f6' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es" data-scroll-behavior="smooth"><body className="min-h-screen flex flex-col"><LanguageProvider>
    <SiteFrame header={<Header />} footer={<Footer />} intro={<EpicIntro />} extras={<><VisitorRail /><PortfolioAssistant /></>}>
      {children}
    </SiteFrame>
  </LanguageProvider></body></html>;
}
