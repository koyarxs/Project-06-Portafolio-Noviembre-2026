export const navigationLocales = {
  es: {
    name: 'Español', label: 'ES', language: 'Idioma de navegación', nav: 'Principal',
    open: 'Abrir menú', close: 'Cerrar menú', menu: 'Menú', loading: 'Cargando…',
    links: ['Inicio', 'Mi stack', 'Portafolio', 'Sobre mí', 'Trayectoria', 'Life & Code'],
    contact: 'Conversemos', services: 'Servicios', servicesOverview: 'Ver todos los servicios',
  },
  en: {
    name: 'English', label: 'EN', language: 'Navigation language', nav: 'Main',
    open: 'Open menu', close: 'Close menu', menu: 'Menu', loading: 'Loading…',
    links: ['Home', 'My stack', 'Portfolio', 'About me', 'Career', 'Life & Code'],
    contact: 'Get in touch', services: 'Services', servicesOverview: 'View all services',
  },
  'pt-BR': {
    name: 'Português (Brasil)', label: 'PT', language: 'Idioma da navegação', nav: 'Principal',
    open: 'Abrir menu', close: 'Fechar menu', menu: 'Menu', loading: 'Carregando…',
    links: ['Início', 'Minha stack', 'Portfólio', 'Sobre mim', 'Trajetória', 'Life & Code'],
    contact: 'Vamos conversar', services: 'Serviços', servicesOverview: 'Ver todos os serviços',
  },
} as const;

export type NavigationLocale = keyof typeof navigationLocales;
