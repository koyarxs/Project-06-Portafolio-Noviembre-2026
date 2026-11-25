import { Text } from './language-provider';
import Image from 'next/image';
import { CollectionFilter } from './collection-filter';
import { publicWork, owner } from '../lib/owner';
import styles from './public-work.module.css';
import { projectStories, type FeaturedSlug } from '../lib/featured-project-stories';
import { projectOriginBySlug, projectOriginLabels, projectOrigins } from '../lib/project-origins';
import { PortfolioRibbonWalk } from './portfolio-ribbon-walk';
function GithubMark() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.54v-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.03-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1.01 1.72 2.65 1.22 3.3.93.1-.73.4-1.22.71-1.5-2.5-.28-5.12-1.25-5.12-5.57 0-1.23.44-2.23 1.16-3.01-.12-.28-.5-1.43.11-2.97 0 0 .94-.3 3.08 1.15a10.7 10.7 0 0 1 5.6 0c2.14-1.45 3.08-1.15 3.08-1.15.61 1.54.23 2.69.11 2.97.72.78 1.16 1.78 1.16 3.01 0 4.33-2.63 5.28-5.14 5.56.4.35.76 1.03.76 2.08v3.21c0 .3.21.65.78.54A11.2 11.2 0 0 0 12 .8Z"/></svg>;
}
function ExternalArrow() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg>; }
type Project = {
  slug: FeaturedSlug;
  name: string;
  image: string;
  href: string;
  site?: string;
  siteLogo?: string;
  description: string;
  private?: boolean;
};

export const featuredProjects: readonly Project[] = [
  ...publicWork,
  {
    slug: 'flymaster',
    name: 'FlyMaster',
    image: '/images/projects/flymaster-preview.jpg',
    href: 'https://github.com/koyarxs/Project-02-FlyMaster-Octubre-2026',
    site: 'https://flymaster.cl',
    siteLogo: '/images/projects/flymaster-site-mark.webp',
    description: 'Sitio comercial para explorar servicios con drones y conocer la oferta de formación para pilotos.',
    private: true,
  },
  {
    slug: 'portafolio-profesional',
    name: 'Portafolio Profesional',
    image: '/images/projects/portafolio-preview.jpg',
    href: 'https://github.com/koyarxs/Project-06-Portafolio-Noviembre-2026',
    site: '/',
    siteLogo: '/images/veltrix-chat-avatar.webp',
    description: 'Portafolio full stack con proyectos, trayectoria y enlaces a sus repositorios. Registra visitas y permite que los visitantes marquen el sitio con Me gusta.',
  },
];
const projectStates = [
  { id: 'complete', label: 'Completados' },
  { id: 'development', label: 'En desarrollo' },
  { id: 'pending', label: 'Pendientes' },
] as const;
const newProjects = { id: 'new', label: 'Nuevos' };
const projectAreas = [
  { id: 'salud', label: 'Salud' },
  { id: 'veterinaria', label: 'Veterinaria' },
  { id: 'pyme', label: 'Pyme' },
  { id: 'finanzas', label: 'Finanzas' },
  { id: 'deporte', label: 'Deporte' },
  { id: 'drones', label: 'Drones' },
] as const;
const areasByProject: Record<FeaturedSlug, readonly (typeof projectAreas)[number]['id'][]> = {
  pawly: ['salud', 'veterinaria'],
  zenvik: ['pyme'],
  fraudshield: ['finanzas'],
  'falta-uno': ['deporte'],
  flymaster: ['drones'],
  'portafolio-profesional': [],
};
type ProjectStatus = (typeof projectStates)[number]['id'] | 'unconfirmed';
export const projectStatuses: Record<FeaturedSlug, { id: ProjectStatus; label: string; newInPortfolio?: boolean }> = {
  pawly: { id: 'development', label: 'Demo en desarrollo' },
  zenvik: { id: 'development', label: 'MVP en desarrollo' },
  fraudshield: { id: 'complete', label: 'MVP académico estable' },
  'falta-uno': { id: 'development', label: 'En desarrollo' },
  flymaster: { id: 'complete', label: 'Sitio publicado' },
  'portafolio-profesional': { id: 'development', label: 'Publicado · mejoras en curso', newInPortfolio: true },
};
const ribbonLabels = { complete: 'Completado', development: 'En desarrollo', pending: 'Pendiente', new: 'Nuevo', unconfirmed: 'Estado por confirmar' };
function projectTitle(project: Project) {
  return project.slug === 'pawly' ? 'Clínica Veterinaria Porvenir' : project.name;
}

const projectSummaries: Record<FeaturedSlug, string> = {
  pawly: 'Reservas, agenda y gestión para una clínica veterinaria.',
  zenvik: 'Trabajadores, turnos y permisos en una plataforma SaaS.',
  fraudshield: 'Análisis de transacciones y clasificación de riesgo.',
  'falta-uno': 'Una comunidad para conectar personas a través del deporte.',
  flymaster: 'Sitio de servicios con drones y formación para pilotos.',
  'portafolio-profesional': 'Sitio personal con proyectos, trayectoria y contacto profesional.',
};

export function PublicWork() {
  const orderedProjects = [...featuredProjects].sort((first, second) =>
    Number(Boolean(projectStatuses[second.slug].newInPortfolio)) -
    Number(Boolean(projectStatuses[first.slug].newInPortfolio)));
  return <PortfolioRibbonWalk><CollectionFilter label="Filtrar proyectos por estado" allLabel="Todos" options={[...projectStates, newProjects]} areas={projectAreas} origins={projectOrigins}
    gridClassName={styles.grid} showCounts items={orderedProjects.map(p => {
      const status = projectStatuses[p.slug];
      const ribbon = status.newInPortfolio ? 'new' : status.id;
      const origin = projectOriginBySlug[p.slug];
      const { width, height } = projectStories[p.slug].cover;
      return { id: p.slug, category: status.id, extraCategories: status.newInPortfolio ? ['new'] : undefined, origin, areas: areasByProject[p.slug], content:
        <article className={styles.compactCard} aria-labelledby={'work-' + p.slug} data-ribbon-project={p.slug}>
          <div className={styles.ribbon} data-ribbon={ribbon}><span><Text>{ribbonLabels[ribbon]}</Text></span></div>
          <div className={styles.monitor}>
            <div className={styles.monitorFrame}>
              <div className={styles.compactCover}>
                <Image src={p.image} alt="" width={width} height={height}
                  sizes="(max-width: 620px) 85vw, (max-width: 980px) 42vw, 325px" />
              </div>
              <div className={styles.monitorChin} aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.05 12.536c.03 3.633 3.187 4.843 3.222 4.858-.027.086-.504 1.724-1.662 3.416-1.001 1.463-2.04 2.921-3.678 2.951-1.61.03-2.128-.954-3.968-.954-1.84 0-2.415.924-3.94.984-1.582.06-2.785-1.583-3.795-3.04-2.064-2.981-3.643-8.423-1.525-12.102 1.052-1.827 2.932-2.985 4.972-3.014 1.554-.03 3.021 1.047 3.971 1.047.95 0 2.73-1.292 4.604-1.102.784.033 2.985.317 4.399 2.388-.114.071-2.626 1.533-2.6 4.568ZM14.026 3.811c.839-1.015 1.403-2.429 1.249-3.834-1.209.049-2.672.806-3.539 1.821-.778.898-1.459 2.336-1.275 3.714 1.347.104 2.726-.686 3.565-1.701Z" transform="translate(1 0)" />
                </svg>
              </div>
            </div>
            <span className={styles.monitorStand} aria-hidden="true" />
          </div>
          <div className={styles.compactBody}>
            <h3 id={'work-' + p.slug}>{projectTitle(p)}</h3>
            <span className={styles.origin} data-origin={origin}><Text>{projectOriginLabels[origin]}</Text></span>
            <p><Text>{projectSummaries[p.slug]}</Text></p>
            <div className={styles.compactActions}>
              <a className={styles.githubButton} href={p.href} target="_blank" rel="noopener noreferrer"
                aria-label={'GitHub · ' + projectTitle(p) + (p.private ? ' · privado' : '')}>
                <GithubMark /><Text>{p.private ? 'GitHub · privado' : 'GitHub'}</Text>
              </a>
              {p.site && <a className={styles.deploymentButton} href={p.site} target="_blank" rel="noopener noreferrer"
                aria-describedby={'work-' + p.slug}>
                {p.siteLogo && <Image className={styles.siteBrand} src={p.siteLogo} width={19} height={19} alt="" />}
                <Text>Ver sitio</Text><ExternalArrow />
              </a>}
            </div>
          </div>
        </article>
      };
    })} /></PortfolioRibbonWalk>;
}
export function PortfolioSection() {
  return <section id="portafolio" className={styles.section} aria-labelledby="portfolio-title">
    <header className={styles.bannerInner}>
      <div>
        <h2 id="portfolio-title"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.55"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 10h24v15a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#b5e7ff" />
          <path d="M11 10V7a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3M4 16l12 4 12-4" />
          <rect x="13.5" y="16.5" width="5" height="5" rx="1" fill="#ffca8d" />
        </svg><Text>Portafolio Profesional</Text></h2>
        <p className={styles.bannerDescription}><Text>Explora mis proyectos en GitHub y visita los que ya están publicados.</Text></p>
        <a className={styles.profileLink} href={owner.github} target="_blank" rel="noopener noreferrer"><GithubMark /> <Text>Explorar mi GitHub</Text> <ExternalArrow /></a>
      </div>
      <div className={styles.bannerVisual}>
        <Image src="/images/portfolio-banner-illustration.webp" alt="" width={950} height={633}
          sizes="(max-width: 700px) 320px, (max-width: 1050px) 42vw, 465px" />
      </div>
    </header>
    <div className={styles.inner}><PublicWork /></div>
  </section>;
}
