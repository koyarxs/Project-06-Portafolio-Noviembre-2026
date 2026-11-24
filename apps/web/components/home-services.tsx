import Image from 'next/image';
import Link from 'next/link';
import { services } from '../lib/portfolio-services';
import { Arrow } from './icons';
import { Text } from './language-provider';
import styles from './home-services.module.css';

const details = {
  'desarrollo-web': {
    description: 'Diseño sitios web para presentar su empresa y facilitar el contacto con sus clientes. Organizo el contenido y la navegación según el propósito del sitio para que la información más importante sea fácil de encontrar.',
    deliverables: [
      'Páginas adaptadas a celulares y computadores.',
      'Formularios de contacto y solicitud de cotización.',
      'Revisión de accesibilidad, rendimiento y configuración para buscadores.',
    ],
  },
  sistemas: {
    description: 'Desarrollo aplicaciones adaptadas a los procesos de su organización para gestionar el trabajo en un solo lugar. Para diseñar el sistema, reviso qué tareas debe cubrir y cómo se registrará y consultará la información en cada etapa.',
    deliverables: [
      'Paneles para gestionar turnos, solicitudes y aprobaciones.',
      'Permisos de acceso según el rol de cada usuario.',
      'Historial de cambios, filtros y reportes.',
    ],
  },
  integraciones: {
    description: 'Integro aplicaciones y servicios para automatizar tareas y mantener la información actualizada. En cada integración defino qué datos se comparten, cuándo se actualizan y qué ocurre si un envío requiere revisión.',
    deliverables: [
      'APIs documentadas para conectar aplicaciones y bases de datos.',
      'Validación de datos y registro de errores.',
      'Avisos, confirmaciones y comprobantes automáticos.',
    ],
  },
} satisfies Record<(typeof services)[number][0], {
  description: string;
  deliverables: readonly string[];
}>;

export function HomeServices() {
  return <section id="servicios" className={styles.section} aria-labelledby="home-services-title">
    <div className={styles.inner}>
      <h2 id="home-services-title"><Text>Servicios</Text></h2>
      <p className={styles.intro}><Text>Preparo cada propuesta según los objetivos del proyecto y detallo el alcance y los entregables antes de comenzar.</Text></p>
      <ul className={styles.list} role="list">
        {services.map(([id, , title]) => {
          const service = details[id];
          return <li key={id} className={styles.service}>
            <div className={styles.visual}>
              <Image src={`/images/services/${id}-ilustracion.webp`} alt="" fill
                sizes="(max-width: 700px) calc(100vw - 40px), (max-width: 1268px) 37vw, 440px" />
            </div>
            <div className={styles.copy}>
              <h3><Link href={`/servicios#${id}`} className={styles.link}><Text>{title}</Text> <Arrow diagonal /></Link></h3>
              <p><Text>{service.description}</Text></p>
              <p className={styles.deliverablesTitle}><Text>Puede incluir</Text></p>
              <ul className={styles.deliverables}>
                {service.deliverables.map(deliverable => <li key={deliverable}><Text>{deliverable}</Text></li>)}
              </ul>
            </div>
          </li>;
        })}
      </ul>
    </div>
  </section>;
}
