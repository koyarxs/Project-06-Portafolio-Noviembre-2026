export const services = [
  ['desarrollo-web', '01', 'Desarrollo web', 'Sitios e interfaces adaptables, con atención al diseño, la accesibilidad y la experiencia de quienes los usan.'],
  ['sistemas', '02', 'Sistemas a medida', 'Herramientas para organizar procesos, gestionar información y conectar la interfaz con la lógica de tu negocio.'],
  ['integraciones', '03', 'Integraciones y APIs', 'Conexiones entre aplicaciones, servicios y bases de datos para que la información fluya de principio a fin.'],
] as const;

export const serviceDetails = {
  'desarrollo-web': {
    description: 'Diseño sitios web para presentar su empresa y facilitar el contacto con sus clientes. Organizo el contenido y la navegación según el propósito del sitio para que la información más importante sea fácil de encontrar.',
    planning: 'Reviso qué páginas necesita el sitio, qué material está disponible y qué acciones deben poder realizar los visitantes. También acordamos qué pruebas se harán antes de publicar.',
    deliverables: [
      'Páginas adaptadas a celulares y computadores.',
      'Formularios de contacto y solicitud de cotización.',
      'Revisión de accesibilidad, rendimiento y configuración para buscadores.',
    ],
  },
  sistemas: {
    description: 'Desarrollo aplicaciones adaptadas a los procesos de su organización para gestionar el trabajo en un solo lugar. Para diseñar el sistema, reviso qué tareas debe cubrir y cómo se registrará y consultará la información en cada etapa.',
    planning: 'Identifico quién registra la información, quién revisa cada solicitud y qué decisiones toma cada persona. Con eso se define qué flujos y permisos requiere la primera versión.',
    deliverables: [
      'Paneles para gestionar turnos, solicitudes y aprobaciones.',
      'Permisos de acceso según el rol de cada usuario.',
      'Historial de cambios, filtros y reportes.',
    ],
  },
  integraciones: {
    description: 'Integro aplicaciones y servicios para automatizar tareas y mantener la información actualizada. En cada integración defino qué datos se comparten, cuándo se actualizan y qué ocurre si un envío requiere revisión.',
    planning: 'Reviso qué acceso ofrece cada herramienta y cuál será el origen de los datos. Acordamos qué envíos se validarán, cómo se registrarán los errores y qué información debe quedar documentada.',
    deliverables: [
      'APIs documentadas para conectar aplicaciones y bases de datos.',
      'Validación de datos y registro de errores.',
      'Avisos, confirmaciones y comprobantes automáticos.',
    ],
  },
} satisfies Record<(typeof services)[number][0], {
  description: string;
  planning: string;
  deliverables: readonly string[];
}>;
