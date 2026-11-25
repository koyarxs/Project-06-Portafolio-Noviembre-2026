import Image from 'next/image';
import Link from 'next/link';
import { serviceDetails, services } from '../lib/portfolio-services';
import { Arrow } from './icons';
import { Text } from './language-provider';
import styles from './home-services.module.css';

export function HomeServices() {
  return <section id="servicios" className={styles.section} aria-labelledby="home-services-title">
    <div className={styles.inner}>
      <h2 id="home-services-title"><Text>Servicios</Text></h2>
      <p className={styles.intro}><Text>Preparo cada propuesta según los objetivos del proyecto y detallo el alcance y los entregables antes de comenzar.</Text></p>
      <ul className={styles.list} role="list">
        {services.map(([id, , title]) => {
          const service = serviceDetails[id];
          return <li key={id} id={id} className={styles.service}>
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
