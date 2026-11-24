import { FooterIcon } from '../../components/premium-footer';
import Link from 'next/link';
import { Text } from '../../components/language-provider';
import { ExternalLink } from '../../components/ui';
import { getProfile } from '../../lib/api';
import { owner } from '../../lib/owner';
import { safeUrl } from '../../lib/presentation';
import { pageMetadata } from '../../lib/seo';
import { ContactForm } from './contact-form';
import { contactTurnstileSiteKey } from './turnstile-config';
import styles from './contact.module.css';

export const metadata = pageMetadata('Contacto', 'Canales profesionales públicos para conversar sobre desarrollo Full Stack e ingeniería de software.', '/contacto');

export default async function ContactPage() {
  const result = await getProfile();
  const profile = result.status === 'ok' ? result.data.data : null;
  const linkedin = safeUrl(profile?.linkedinUrl) || owner.linkedin;
  const socials = [
    { name: 'LinkedIn', icon: 'linkedin', url: linkedin },
    { name: 'GitHub', icon: 'github', url: safeUrl(profile?.githubUrl) || owner.github },
  ] as const;

  return (
    <div className={styles.page}>
      <header className={`site-width ${styles.intro}`}>
        <h1><Text>¿Tienes un proyecto en mente?</Text></h1>
        <p><Text>Cuéntame tu idea, proyecto u oportunidad.</Text></p>
        <div className={styles.introActions}>
          <a href="#contact-form-title"><Text>Ir al formulario</Text> <span aria-hidden="true">↓</span></a>
          <Link href="/contacto/agendar"><Text>Agendar reunión</Text> <span aria-hidden="true">↗</span></Link>
        </div>
      </header>
      <div className={`site-width ${styles.layout}`}>
        <section className={styles.formColumn} aria-labelledby="contact-form-title">
          <h2 id="contact-form-title"><Text>Formulario de contacto</Text></h2>
          <ContactForm linkedin={linkedin} siteKey={contactTurnstileSiteKey()} />
        </section>
        <aside className={styles.sideColumn} aria-labelledby="contact-social-title">
          <h2 id="contact-social-title"><Text>Mis redes profesionales</Text></h2>
          <p className={styles.name}>{profile?.fullName || owner.name}</p>
          {profile?.location && <p className={styles.note}>{profile.location}</p>}
          <ul className={styles.socials}>
            {socials.map(social => (
              <li key={social.name}>
                <a className={styles[social.icon]} href={social.url} target="_blank" rel="noopener noreferrer">
                  <span className={styles.mark}><FooterIcon name={social.icon} /></span>
                  {social.name}<span aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
          {profile?.resumeUrl && <div className={styles.resume}><ExternalLink href={profile.resumeUrl}><Text>Consultar currículum</Text></ExternalLink></div>}
        </aside>
      </div>
    </div>
  );
}
