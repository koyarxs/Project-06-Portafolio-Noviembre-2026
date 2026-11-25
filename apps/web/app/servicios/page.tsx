import { Text } from '../../components/language-provider';
import Link from 'next/link';
import Image from 'next/image';
import { Arrow } from '../../components/icons';
import { pageMetadata } from '../../lib/seo';
import { serviceDetails, services } from '../../lib/portfolio-services';
import styles from './services.module.css';

export const metadata = pageMetadata('Servicios', 'Desarrollo web, sistemas a medida e integraciones. Alcance y entregables de cada servicio de YB Veltrix Solutions.', '/servicios');

export default function Services() {
  return <div className={styles.page}>
    <header className={styles.header}>
      <Link href="/#servicios" className={styles.back}><Arrow /><Text>Volver a Servicios en el inicio</Text></Link>
      <h1 id="services-title"><Text>Servicios de desarrollo</Text></h1>
      <p><Text>Consulte qué puede incluir cada servicio y qué se define al preparar la propuesta.</Text></p>
      <nav className={styles.index} aria-labelledby="services-title">
        {services.map(([id, , title]) => <Link key={id} href={`#${id}`}><Text>{title}</Text> <span aria-hidden="true">↓</span></Link>)}
      </nav>
    </header>

    {services.map(([id, , title]) => {
      const service = serviceDetails[id];
      return <section className={styles.service} id={id} key={id} aria-labelledby={`service-title-${id}`}>
        <div className={styles.visual}>
          <Image src={`/images/services/${id}-ilustracion.webp`} alt="" fill
            sizes="(max-width: 700px) calc(100vw - 40px), (max-width: 1268px) 34vw, 380px" />
        </div>
        <div>
          <h2 id={`service-title-${id}`}><Text>{title}</Text></h2>
          <p><Text>{service.description}</Text></p>
          <h3><Text>Puede incluir</Text></h3>
          <ul>
            {service.deliverables.map(item => <li key={item}><Text>{item}</Text></li>)}
          </ul>
          <h3><Text>Qué se define al comenzar</Text></h3>
          <p><Text>{service.planning}</Text></p>
          <Link href="/contacto" className={styles.contact}><Text>Consultar por este servicio</Text> <Arrow diagonal /></Link>
        </div>
      </section>;
    })}
    <Link href="/#portafolio" className={styles.contact}><Text>Explorar proyectos</Text> <Arrow /></Link>
  </div>;
}
