import { Text } from '../../components/language-provider';
import Link from 'next/link';
import Image from 'next/image';
import type { ReactNode } from 'react';
import { CertificateGallery } from '../../components/certificate-gallery';
import { DeveloperAvatarHead } from '../../components/developer-avatar-head';
import { PortfolioRibbonWalk } from '../../components/portfolio-ribbon-walk';
import { pageMetadata } from '../../lib/seo';
import { careerSource, careerExperience, careerEducation, careerCertifications } from '../../lib/career';
import { CareerMotion } from './career-motion';
import { countryFlag } from '../contacto/agendar/country-flags';
import './career.css';

export const metadata = pageMetadata(
  'Trayectoria · Yerko Barrera',
  'Trayectoria profesional de Yerko Barrera en ingeniería de software, desarrollo Full Stack y YB Veltrix Solutions. Formación y certificaciones.',
  '/experiencia',
);

const sections = [
  ['experiencia', 'Experiencia', 'journey'],
  ['formacion', 'Títulos y grado académico', 'education'],
  ['idiomas', 'Idiomas', 'language'],
  ['credenciales', 'Credenciales', 'certificate'],
] as const;

const cvUrl = '/documents/Yerko-Barrera-CV.pdf';
const cvName = 'CV-Yerko-Barrera.pdf';

const [engineering, programming] = careerEducation;
const academicHighlights = [
  { label: 'Título técnico', name: programming.degree, institution: programming.institution, logo: 'aiep', certificate: 'certificado-titulo-tecnico' },
  { label: 'Título profesional', name: 'Ingeniero en Computación e Informática', institution: engineering.institution, logo: 'unab', certificate: 'certificado-titulo-profesional' },
  { label: 'Grado académico', name: 'Licenciado en Ingeniería', institution: engineering.institution, logo: 'unab', certificate: 'certificado-licenciatura' },
] as const;

const companyLogos: Record<string, string> = {
  reimpact: 'reimpact',
  belator: 'belator',
  'tic-services': 'tic-services',
  nutech: 'unab',
};

const timeline = [...careerExperience, ...careerEducation]
  .sort((a, b) => b.end.localeCompare(a.end) || b.start.localeCompare(a.start));
const expressions = ['smiling', 'laughing', 'winking', 'cheerful'] as const;

function CareerExpression({ index, academic }: { index: number; academic: boolean }) {
  const expression = expressions[index % expressions.length];
  return <span className="career-expression" data-expression={expression} aria-hidden="true">
    <svg viewBox="195 8 124 148" fill="none">
      <DeveloperAvatarHead skin="#e8ae88" hair="#29232b" expression={expression} />
    </svg>
    {academic && <span className="career-expression-academic"><CareerIcon kind="education" /></span>}
  </span>;
}

const iconPaths = {
  journey: 'M3 20v-4m5 4v-7m5 7v-5m5 5V9M3 12l5-5 5 4 7-8m-4 0h4v4',
  education: 'M2 9l10-5 10 5-10 5L2 9Zm4 2v6c3 3 9 3 12 0v-6m4-2v7',
  organization: 'M3 21h18M5 21V8l7-4 7 4v13M10 21v-4h4v4M8 10h.01m4 0h.01m4 0h.01M8 13h.01m4 0h.01m4 0h.01',
  language: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0 0c5-4 5-16 0-20m0 20c-5-4-5-16 0-20M2 12h20',
  certificate: 'M4 4h16v13h-5m-6 0H4V4Zm4 4h8m-8 4h4m4 7v3l-2-1-2 1v-3m2 1a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
};

function CareerIcon({ kind }: { kind: keyof typeof iconPaths }) {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={iconPaths[kind]} /></svg>;
}

function Period({ start, end, period }: { start: string; end?: string | null; period: string }) {
  const [from, to] = period.split(' — ');
  return <p className="career-period">
    <time dateTime={start}><Text>{from}</Text></time><span aria-hidden="true"> — </span>
    {end ? <time dateTime={end}><Text>{to}</Text></time> : <span className="career-current"><Text>{"Actualidad"}</Text></span>}
  </p>;
}

function TimelineItem({ title, organization, logo, start, end, period, illustration, children }: {
  title: string; organization: string; logo?: string;
  start: string; end: string; period: string; illustration: ReactNode; children: ReactNode;
}) {
  return <li className="career-entry" data-career-reveal>
    <span className="career-marker" aria-hidden="true">{end.slice(0, 4)}</span>
    <article className="career-entry-body">
      <Period start={start} end={end} period={period} />
      <div className="career-identity">
        {logo ? <Image src={`/images/career/${logo}.jpg`} alt="" width={42} height={42} /> :
          <span className="career-logo-fallback"><CareerIcon kind="organization" /></span>}
        <div><h3><Text>{title}</Text></h3><p className="career-organization">{organization}</p></div>
      </div>
      {children}
    </article>
    {illustration}
  </li>;
}

function Responsibilities({ items, visible = 2 }: { items: readonly string[]; visible?: number }) {
  const highlights = items.slice(0, visible);
  const more = items.slice(visible);
  return <>
    <ul className="career-contributions">{highlights.map(item => <li key={item}><Text>{item}</Text></li>)}</ul>
    {more.length > 0 && <details className="career-more">
      <summary><Text>Más responsabilidades</Text> <span aria-hidden="true">+</span></summary>
      <ul className="career-contributions">{more.map(item => <li key={item}><Text>{item}</Text></li>)}</ul>
    </details>}
  </>;
}

export default function ExperiencePage() {
  return <div className="career-page">
    <header className="career-width career-header">
      <div className="career-hero-photo" aria-hidden="true">
        <Image src="/images/career/trajectory-workspace.webp" alt="" fill sizes="(max-width: 600px) 52vw, 590px" preload />
      </div>
      <div className="career-hero-inner">
        <div className="career-intro">
          <span className="career-section-mark" aria-hidden="true"><CareerIcon kind="journey" /></span>
          <h1><Text>Trayectoria</Text></h1>
          <p><Text>Diseño aplicaciones web y plataformas SaaS, desde el primer prototipo hasta su puesta en producción.</Text></p>
        </div>
        <nav className="career-index" aria-label="Secciones de Trayectoria">
          {sections.map(([id, label, icon]) => <a key={id} href={'#' + id}>
            <span className="career-index-icon"><CareerIcon kind={icon} /></span>
            <Text>{label}</Text>
          </a>)}
        </nav>
      </div>
    </header>
    <div className="career-width career-content">
      <CareerMotion>
        <section id="experiencia" className="career-section" aria-labelledby="experience-title">
          <h2 id="experience-title"><Text>Experiencia y formación</Text></h2>
          <ol className="career-timeline career-timeline-alternating">
            {timeline.map((item, index) => {
              const academic = 'degree' in item;
              return <TimelineItem key={academic ? item.institution : item.id}
                title={academic ? item.degree : item.role} organization={academic ? item.institution : item.company}
                logo={academic ? (item.institution === 'AIEP' ? 'aiep' : 'unab') : companyLogos[item.id]}
                start={item.start} end={item.end} period={item.period}
                illustration={<CareerExpression index={index} academic={academic} />}>
                {academic ? <p className="career-summary"><Text>{item.detail}</Text></p> : <>
                  {'context' in item && <p className="career-context"><Text>{item.context}</Text></p>}
                  <p className="career-meta"><Text>{item.type}</Text> · {item.location}</p>
                  <p className="career-summary"><Text>{item.summary}</Text></p>
                  <Responsibilities items={item.responsibilities} visible={1} />
                </>}
              </TimelineItem>;
            })}
          </ol>
        </section>

        <section id="formacion" className="career-section" aria-labelledby="education-title">
          <h2 id="education-title"><Text>Títulos y grado académico</Text></h2>
          <div className="career-academic-highlights">
            <PortfolioRibbonWalk><ul>
              {academicHighlights.map(item => <li key={item.label} data-ribbon-project={item.certificate} data-institution={item.logo}>
                <p><Text>{item.label}</Text></p>
                  <h3><Text>{item.name}</Text></h3>
                <span className="career-academic-institution">{item.institution}</span>
                <a className="career-academic-document" href={`/images/career/${item.certificate}.webp`}
                  target="_blank" rel="noopener noreferrer" aria-label={`Ver certificado de ${item.name} en otra pestaña`}>
                  <span className="career-academic-preview">
                    <Image src={`/images/career/${item.certificate}.webp`} alt="" width={1300} height={1680}
                      sizes="(max-width: 680px) 260px, 220px" />
                    <span className="career-academic-stamp" data-ribbon="" aria-hidden="true">
                      <span className="career-academic-diagonal">
                        <span className="career-academic-ribbon">{item.logo.toUpperCase()}</span>
                      </span>
                      <span className="career-academic-seal">
                        <Image src={`/images/career/${item.logo}.jpg`} alt="" width={42} height={42} />
                      </span>
                    </span>
                  </span>
                  <span><Text>Ver certificado</Text> <span aria-hidden="true">↗</span></span>
                </a>
              </li>)}
            </ul></PortfolioRibbonWalk>
            <p className="career-academic-note"><Text>Copias de consulta con datos personales y códigos de verificación ocultos.</Text></p>
          </div>
        </section>
      </CareerMotion>

      <section id="idiomas" className="career-section" aria-labelledby="language-title">
        <h2 id="language-title" className="career-heading-icon"><CareerIcon kind="language" /> <Text>Idiomas</Text></h2>
        <ul className="career-languages">
          <li className="career-card career-language">
            <span className="career-language-icon" aria-hidden="true">
              <span className="career-language-flag" style={countryFlag('US')} />
            </span>
            <div><h3><Text>Inglés americano hablado</Text></h3><p>B1 · <Text>Intermedio</Text></p></div>
          </li>
          <li className="career-card career-language">
            <span className="career-language-icon" aria-hidden="true">
              <span className="career-language-flag" style={countryFlag('US')} />
            </span>
            <div><h3><Text>Inglés americano escrito</Text></h3><p>B1 · <Text>Intermedio</Text></p></div>
          </li>
          <li className="career-card career-language">
            <span className="career-language-icon career-language-icon-duo" aria-hidden="true">
              <Image src="/images/career/duolingo.svg" alt="" width={34} height={34} unoptimized />
            </span>
            <div><h3>Duolingo</h3><p><Text>Nivel 20</Text></p></div>
          </li>
        </ul>
      </section>

      <section id="credenciales" className="career-section" aria-labelledby="certifications-title">
        <h2 id="certifications-title" className="career-heading-icon"><CareerIcon kind="certificate" /> <Text>Cursos y credenciales</Text></h2>
        <CertificateGallery certificates={careerCertifications} />
        <p className="career-source"><Text>Datos adaptados de</Text> <a href={careerSource} target="_blank" rel="noopener noreferrer"><Text>mi perfil de LinkedIn ↗</Text></a><Text>. Revisión de noviembre de 2026. Los vencimientos corresponden a lo publicado en el perfil.</Text></p>
      </section>

      <div className="career-outro">
        <Link href="/contacto" className="career-contact"><Text>Conversemos</Text> <span aria-hidden="true">↗</span></Link>
        <a href={cvUrl} download={cvName} className="career-link"><Text>Descargar mi CV</Text> <span aria-hidden="true">↓</span></a>
      </div>
    </div>
  </div>;
}
