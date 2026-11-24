export const navigationLocales = {
  es: {
    name: 'Español', label: 'ES', language: 'Idioma de navegación', nav: 'Principal',
    open: 'Abrir menú', close: 'Cerrar menú', menu: 'Menú', loading: 'Cargando…',
    links: ['Inicio', 'Mi stack', 'Portafolio', 'Sobre mí', 'Trayectoria'],
    contact: 'Conversemos', services: 'Servicios', serviceHeading: 'De la idea al producto',
    serviceItems: [['Desarrollo web', 'Interfaces claras y adaptables'], ['Sistemas a medida', 'Procesos, datos y herramientas'], ['Integraciones y APIs', 'Conecta tus servicios']],
  },
  en: {
    name: 'English', label: 'EN', language: 'Navigation language', nav: 'Main',
    open: 'Open menu', close: 'Close menu', menu: 'Menu', loading: 'Loading…',
    links: ['Home', 'My stack', 'Portfolio', 'About me', 'Career'],
    contact: 'Get in touch', services: 'Services', serviceHeading: 'From idea to product',
    serviceItems: [['Web development', 'Clear, responsive interfaces'], ['Custom systems', 'Processes, data and tools'], ['Integrations and APIs', 'Connect your services']],
  },
  'pt-BR': {
    name: 'Português (Brasil)', label: 'PT', language: 'Idioma da navegação', nav: 'Principal',
    open: 'Abrir menu', close: 'Fechar menu', menu: 'Menu', loading: 'Carregando…',
    links: ['Início', 'Minha stack', 'Portfólio', 'Sobre mim', 'Trajetória'],
    contact: 'Vamos conversar', services: 'Serviços', serviceHeading: 'Da ideia ao produto',
    serviceItems: [['Desenvolvimento web', 'Interfaces claras e responsivas'], ['Sistemas sob medida', 'Processos, dados e ferramentas'], ['Integrações e APIs', 'Conecte seus serviços']],
  },
} as const;

export type NavigationLocale = keyof typeof navigationLocales;
