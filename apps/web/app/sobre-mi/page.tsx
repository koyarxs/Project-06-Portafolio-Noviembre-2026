import { Text } from '../../components/language-provider';
import Image from 'next/image';
import Link from 'next/link';
import { Arrow } from '../../components/icons';
import { FooterIcon } from '../../components/premium-footer';
import { getProfile } from '../../lib/api';
import { owner } from '../../lib/owner';
import { safeUrl } from '../../lib/presentation';
import { pageMetadata } from '../../lib/seo';
import styles from './about.module.css';

export const metadata = pageMetadata('Sobre mí', 'Perfil profesional de Yerko Barrera, ingeniero en Computación e Informática y desarrollador Full Stack.', '/sobre-mi');

const icons = {
  education: 'm2 9 10-5 10 5-10 5Zm4 2v6c3 3 9 3 12 0v-6m4-2v7',
  contact: 'M3 5h18v14H3zM3 7l9 6 9-6',
  pin: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z M14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  workflow: 'M4 3.5h5v5H4zM15 15.5h5v5h-5zM6.5 8.5v7a2.5 2.5 0 0 0 2.5 2.5h6M9 6h6a2.5 2.5 0 0 1 2.5 2.5v3m-2.3-2.3 2.3 2.3 2.3-2.3',
  code: 'M5 4.5h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2ZM3 8.5h18m-12 3.5-2 2 2 2m6-4 2 2-2 2m-2.2-4.5-1.6 5',
  quality: 'm12 3 7.5 3v5c0 4.1-2.7 7.2-7.5 10-4.8-2.8-7.5-5.9-7.5-10V6L12 3Zm-3 9 2 2 4-4',
  detail: 'M16.5 10.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-1.7 4.3L20 20m-9.5-12v5M8 10.5h5',
  communication: 'M5 4.5h14a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2ZM7 9h10m-10 3h7',
  adapt: 'M4.5 9a8 8 0 0 1 13-3L20 8.5M20 4v4.5h-4.5M19.5 15a8 8 0 0 1-13 3L4 15.5M4 20v-4.5h4.5',
  download: 'M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5',
};

const strengths = [
  { icon: 'workflow', title: 'Entiendo cómo trabaja tu equipo',
    description: 'Escucho a las personas que usarán el sistema y reviso cómo trabajan hoy. Así podemos priorizar qué resolver primero y acordar qué debería hacer la primera versión.' },
  { icon: 'code', title: 'Conecto interfaz, API y datos',
    description: 'Puedo construir una aplicación desde la pantalla que usa tu equipo hasta la base de datos, con herramientas como React, Next.js, NestJS y PostgreSQL.' },
  { icon: 'quality', title: 'Pruebo y documento lo que entrego',
    description: 'Compruebo los recorridos más importantes, reviso los permisos de acceso y documento cómo usar y mantener la aplicación.' },
  { icon: 'detail', title: 'Cuido los detalles',
    description: 'Soy meticuloso al revisar formularios, mensajes y pantallas. Me fijo en situaciones que suelen pasar desapercibidas, como campos vacíos o interrupciones de conexión.' },
  { icon: 'communication', title: 'Mantengo una comunicación clara',
    description: 'Te cuento qué avancé, qué decisiones necesitan tu opinión y si aparece algún imprevisto que pueda afectar la entrega.' },
  { icon: 'adapt', title: 'Me adapto a los cambios',
    description: 'Si aparecen nuevas necesidades, reviso contigo el alcance y ajusto las prioridades antes de seguir.' },
] as const;

function AboutIcon({ kind }: { kind: keyof typeof icons }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icons[kind]} /></svg>;
}

export default async function AboutPage() {
  const result = await getProfile();
  const profile = result.status === 'ok' ? result.data.data : null;
  const availability = profile?.availabilityStatus === 'AVAILABLE' ? 'Disponible para nuevos proyectos' :
    profile?.availabilityStatus === 'OPEN_TO_OPPORTUNITIES' ? 'Abierto a oportunidades' : null;
  const socials = [
    { name: 'GitHub', icon: 'github', url: safeUrl(profile?.githubUrl) ?? owner.github },
    { name: 'LinkedIn', icon: 'linkedin', url: safeUrl(profile?.linkedinUrl) ?? owner.linkedin },
  ] as const;

  return <div className={styles.page}>
    <div className={styles.width}>
      <header className={styles.hero}>
        <div id="quien-soy" className={styles.intro}>
          <h1><Text>Soy Yerko Barrera Pantoja</Text></h1>
          <div className={styles.story}>
            <p><Text>Entre 2017 y 2020 estudié Programación Computacional en AIEP. En agosto de 2021 comencé a trabajar en soporte TI en la Universidad Andrés Bello. Pasé al Hospital Gustavo Fricke en diciembre de 2022, donde presté soporte hasta febrero de 2025.</Text></p>
            <p><Text>En marzo de 2024, mientras trabajaba en soporte, empecé a estudiar Ingeniería en Computación e Informática en la UNAB. En julio de 2025 me incorporé a Grupo Belator, donde trabajé en continuidad operativa hasta mayo de 2026. Entre septiembre y noviembre de 2025 también desarrollé software a medida en Reimpact.</Text></p>
            <p><Text>Fundé YB Veltrix Solutions en julio de 2025 para llevar lo que aprendí en soporte y programación a problemas concretos. En septiembre de 2026 obtuve el título de Ingeniero en Computación e Informática y el grado de Licenciado en Ingeniería en la Universidad Andrés Bello. Hoy estoy dando mis primeros pasos como desarrollador Full Stack independiente en YB Veltrix Solutions.</Text></p>
            <p><Text>Sé que esta etapa será exigente. Quiero seguir aprendiendo, escuchar a quienes usan lo que construyo y mejorar con cada entrega.</Text></p>
          </div>
          <div className={styles.heroMeta}>
            <p className={styles.degree}><AboutIcon kind="education" /><span><Text>Ingeniero en Computación e Informática</Text> · Universidad Andrés Bello</span></p>
            <p className={styles.location}><AboutIcon kind="pin" />{profile?.location ?? <Text>Valparaíso, Chile</Text>}</p>
            {availability && <p className={styles.availability}><Text>{availability}</Text></p>}
          </div>
          <div className={styles.actions}>
            <Link href="/experiencia" className={styles.primary}><Text>Ver mi trayectoria</Text> <Arrow /></Link>
            <a href="/documents/Yerko-Barrera-CV.pdf" download="CV-Yerko-Barrera.pdf" className={styles.secondary}>
              <AboutIcon kind="download" /> <Text>Descargar CV</Text>
            </a>
          </div>
        </div>
        <div className={styles.portrait}>
          <Image src="/images/yerko-sobre-mi-camisa-blanca.webp" alt="Retrato de Yerko Barrera Pantoja" width={720} height={720}
            sizes="(max-width: 640px) 225px, (max-width: 1060px) 37vw, 410px" preload />
          <ul className={styles.portraitLinks}>
            {socials.map(social => <li key={social.name}>
              <a href={social.url} aria-label={social.name} title={social.name} className={styles.social}
                data-network={social.icon} target="_blank" rel="noopener noreferrer">
                <FooterIcon name={social.icon} />
              </a>
            </li>)}
          </ul>
        </div>
      </header>

      <section className={styles.strengths} aria-labelledby="como-trabajo">
        <div className={styles.sectionHeading}>
          <h2 id="como-trabajo"><Text>Mis fortalezas</Text></h2>
          <div className={styles.sectionLinks}>
            <Link href="/#stack" className={styles.textLink}><Text>Ver mi stack técnico</Text> <Arrow /></Link>
            <Link href="/#portafolio" className={styles.textLink}><Text>Ver proyectos</Text> <Arrow /></Link>
          </div>
        </div>
        <ul className={styles.strengthGrid}>
          {strengths.map(({ icon, title, description }) => <li key={icon} data-strength={icon}>
            <span className={styles.strengthIcon}><AboutIcon kind={icon} /></span>
            <h3><Text>{title}</Text></h3>
            <p><Text>{description}</Text></p>
          </li>)}
        </ul>
      </section>

      <section id="veltrix" className={styles.contact} aria-labelledby="about-contact">
        <h2 id="about-contact"><Text>¿Tienes un proyecto en mente?</Text></h2>
        <p><Text>Cuéntame qué necesitas para preparar un presupuesto según el alcance de tu proyecto.</Text></p>
        <Link href="/contacto" className={styles.quote}><AboutIcon kind="contact" /> <Text>Solicitar presupuesto</Text></Link>
        <div className={styles.contactLinks}>
          {socials.map(social => <a key={social.name} href={social.url} className={styles.social}
            data-network={social.icon} target="_blank" rel="noopener noreferrer">
            <FooterIcon name={social.icon} />{social.name}
          </a>)}
        </div>
      </section>
    </div>
  </div>;
}
