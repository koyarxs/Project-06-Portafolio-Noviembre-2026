'use client';
import Link from 'next/link';
import { useLinkStatus } from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { NavIcon, type NavIconName } from './nav-icon';
import { useLanguage } from './language-provider';
import { navigationLocales, type NavigationLocale } from './navigation-locales';
import { services as portfolioServices } from '../lib/portfolio-services';

const links: readonly [string, NavIconName][] = [['/', 'home'], ['/#stack', 'stack'], ['/#portafolio', 'stack'], ['/sobre-mi', 'person'], ['/experiencia', 'career'], ['/life-and-code', 'journal']];
const serviceLinks = portfolioServices.map(([id, , title]) => ({ id, href: `/#${id}`, title }));
const serviceOverview = '/#servicios';
const homeSections = ['stack', 'servicios', ...serviceLinks.map(({ id }) => id), 'portafolio'];
// Keep this breakpoint aligned with the mobile rules in navbar.css.
const mobileQuery = '(max-width: 1100px)';
const isMobileViewport = () => window.matchMedia(mobileQuery).matches;
const getServerViewport = () => false;
function subscribeToViewport(callback: () => void) {
  const viewport = window.matchMedia(mobileQuery);
  viewport.addEventListener('change', callback);
  return () => viewport.removeEventListener('change', callback);
}

export function Navigation() {
  const path = usePathname();
  const { locale, select, t } = useLanguage();
  const copy = navigationLocales[locale];
  const [open, setOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [section, setSection] = useState('');
  const [pendingAnchor, setPendingAnchor] = useState<{ pathname: string; id: string } | null>(null);
  const isMobile = useSyncExternalStore(subscribeToViewport, isMobileViewport, getServerViewport);
  const services = useRef<HTMLDivElement>(null);
  const servicesButton = useRef<HTMLButtonElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const menuPanel = useRef<HTMLDivElement>(null);
  const languages = useRef<HTMLDetailsElement>(null);
  const closeAll = useCallback(() => {
    setOpen(false);
    setServicesOpen(false);
    setPendingAnchor(null);
    if (languages.current) languages.current.open = false;
  }, []);

  function followLink(href: string) {
    closeAll();
    const [pathname, id] = href.split('#');
    if (id) setPendingAnchor({ pathname, id });
  }

  useEffect(() => {
    if (open || !pendingAnchor || path !== pendingAnchor.pathname) return;

    // The in-flow menu changes the anchor's position until its closing transition finishes.
    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      const animations = menuPanel.current?.getAnimations() ?? [];
      void Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
        if (cancelled) return;
        document.getElementById(pendingAnchor.id)?.scrollIntoView({ block: 'start', behavior: 'instant' });
        setPendingAnchor(null);
      });
    });
    return () => { cancelled = true; cancelAnimationFrame(frame); };
  }, [open, path, pendingAnchor]);
  useEffect(() => {
    if (path !== '/' || (isMobile && open)) return;
    const sections = homeSections.map(id => document.getElementById(id)).reverse();
    const update = () => {
      const current = sections.find(element => element && element.getBoundingClientRect().top <= 110);
      setSection(current ? `/#${current.id}` : '/');
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [isMobile, open, path]);
  useEffect(() => {
    if (!servicesOpen || isMobile) return;
    const outside = (event: PointerEvent) => { if (!services.current?.contains(event.target as Node)) setServicesOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.stopImmediatePropagation(); setServicesOpen(false); servicesButton.current?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape, true);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape, true); };
  }, [servicesOpen, isMobile]);
  useEffect(() => {
    if (!open) return;
    const handleResize = () => { if (!isMobileViewport()) closeAll(); };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeAll();
        menuButton.current?.focus();
      }
    };
    const unsubscribe = subscribeToViewport(handleResize);
    document.addEventListener('keydown', handleKey);
    return () => {
      unsubscribe();
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, closeAll]);
  const servicesCurrent = path === '/servicios' || (path === '/' &&
    (section === serviceOverview || serviceLinks.some(({ href }) => href === section)));
  return <>
    <Link href="/" className="header-compact-brand" aria-label="YB Veltrix Solutions, inicio" onClick={closeAll}>
      <span className="header-brand-logo" aria-hidden="true" />
    </Link>
    <button ref={menuButton} id="menu-toggle" className="menu-toggle" type="button" aria-label={open ? copy.close : copy.open}
      aria-expanded={open} aria-controls="navigation-panel" onClick={() => { if (open) closeAll(); else setOpen(true); }}>
      <span className="menu-toggle-label">{copy.menu}</span>
      <span className="hamburger-lines" aria-hidden="true"><span /><span /><span /></span>
    </button>
    <div ref={menuPanel} id="navigation-panel" className="navigation-panel" data-open={open} inert={isMobile && !open}>
      <div className="navigation-content">
        <nav id="primary-navigation" className="navigation" aria-label={copy.nav}>
          {links.map(([href, icon], index) => <div className="nav-entry" key={href}>
            {index === 3 && <div className="nav-services" ref={services} onBlur={event => {
              if (!isMobile && !event.currentTarget.contains(event.relatedTarget as Node | null)) setServicesOpen(false);
            }}>
              <button ref={servicesButton} type="button" className={`nav-service-toggle${servicesCurrent ? ' is-current' : ''}`} aria-expanded={servicesOpen} aria-controls="services-navigation" onClick={() => setServicesOpen(previous => !previous)}><NavIcon name="services" />{copy.services}<NavIcon name="chevron" /></button>
              <div id="services-navigation" className="nav-service-panel" data-open={servicesOpen} inert={!servicesOpen}>
                <div className="nav-service-content">
                  <div className="nav-service-links">
                    <Link className="nav-service-overview" href={serviceOverview} scroll={false}
                      aria-current={path === '/' && section === serviceOverview ? 'location' : undefined}
                      onNavigate={() => followLink(serviceOverview)}>
                      {copy.servicesOverview}<NavIcon name="arrow" />
                    </Link>
                    {serviceLinks.map(({ href, title }) => <Link key={href} href={href} scroll={false}
                      aria-current={path === '/' && section === href ? 'location' : undefined}
                      onNavigate={() => followLink(href)}>
                      {t(title)}<NavIcon name="chevron" />
                    </Link>)}
                  </div>
                </div>
              </div>
            </div>}
            <Link href={href} scroll={!href.includes('#')} onNavigate={() => followLink(href)}
              aria-current={(path === '/' ? (section || '/') === href : path === href || (href !== '/' && path.startsWith(`${href}/`))) ? (href.includes('#') ? 'location' : 'page') : undefined}>
              <NavIcon name={icon} />{copy.links[index]}<Pending label={copy.loading} />
            </Link>
          </div>)}
          <Link className="nav-contact" href="/contacto" onClick={closeAll} aria-current={path === '/contacto' ? 'page' : undefined}><NavIcon name="chat" />{copy.contact}<NavIcon name="arrow" /><Pending label={copy.loading} /></Link>
        </nav>
        <details ref={languages} className="nav-language" onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) event.currentTarget.open = false;
        }} onKeyDown={event => {
          if (!isMobile && event.key === 'Escape' && event.currentTarget.open) {
            event.currentTarget.open = false;
            event.currentTarget.querySelector('summary')?.focus();
          }
        }}>
          <summary aria-label={`${copy.language} · ${navigationLocales[locale].name}`}>
            <NavIcon name="globe" /><span className="nav-language-title">{copy.language}</span>
            <span className="nav-language-code">{copy.label}</span><NavIcon name="chevron" />
          </summary>
          <div className="nav-language-options">
            {(Object.keys(navigationLocales) as NavigationLocale[]).map(option => <button key={option} type="button" lang={option} aria-pressed={locale === option} onClick={() => {
              select(option);
              if (languages.current) {
                languages.current.open = false;
                languages.current.querySelector('summary')?.focus();
              }
            }}>{navigationLocales[option].name}</button>)}
          </div>
        </details>
      </div>
    </div>
  </>;
}
function Pending({ label }: { label: string }) {
  const { pending } = useLinkStatus();
  return pending ? <span className="nav-pending" role="status"><span className="sr-only">{label}</span></span> : null;
}
