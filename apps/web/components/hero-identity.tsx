import { DeveloperAvatarHead } from './developer-avatar-head';
import { owner } from '../lib/owner';
import styles from './hero-identity.module.css';

export function HeroSocialLinks() {
  return (
    <nav aria-label="Redes sociales de Yerko" className={styles.socials}>
      <a aria-label="LinkedIn" title="LinkedIn" href={owner.linkedin}>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M5 8.5H2V22h3V8.5ZM3.5 2a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5ZM22 22v-7.6c0-4.1-2.2-6-5.1-6-2 0-3.2 1.1-3.7 1.9V8.5h-3V22h3v-7.7c0-2 1.1-3.1 2.8-3.1 1.6 0 2.9 1.1 2.9 3.1V22Z" />
        </svg>
      </a>
      <a aria-label="GitHub" title="GitHub" href={owner.github}>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.54v-2.1c-3.14.7-3.8-1.33-3.8-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.73 1.16 1.73 1.16 1 1.72 2.63 1.22 3.28 .94.1-.72.39-1.2.71-1.48-2.5-.29-5.14-1.26-5.14-5.57 0-1.23.44-2.23 1.16-3.02-.12-.3-.5-1.43.11-2.98 0 0 .95-.3 3.08 1.15a10.8 10.8 0 0 1 5.6 0c2.14-1.45 3.08-1.15 3.08-1.15.62 1.55.23 2.68.12 2.98.72.79 1.16 1.79 1.16 3.02 0 4.32-2.64 5.28-5.16 5.56.41.35.77 1.04.77 2.1v2.75c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .8Z" />
        </svg>
      </a>
      <a aria-label="Instagram" title="Instagram" href={owner.instagram}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" />
          <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
        </svg>
      </a>
    </nav>
  );
}

export function HeroPortrait() {
  return (
    <div className={styles.portrait}>
      <svg viewBox="193 14 128 145" role="img" aria-label="Avatar ilustrado de Yerko Barrera con lentes" className={styles.face}>
        <DeveloperAvatarHead skin="#e8ae88" hair="#29232b" expression="smiling" />
      </svg>
    </div>
  );
}
