import Image from 'next/image';
import Link from 'next/link';
import { Text } from '../../components/language-provider';
import styles from './life.module.css';

export function LifeMaintenance() {
  return <section className={styles.maintenance} aria-labelledby="maintenance-title">
    <div className={styles.maintenanceContent}>
      <Image className={styles.maintenanceLogo} src="/images/veltrix-footer-logo.webp"
        alt="YB Veltrix Solutions" width={640} height={195} sizes="(max-width: 420px) 76vw, 340px" priority />
      <h1 id="maintenance-title"><Text>Life & Code en mantenimiento</Text></h1>
      <p><Text>Estoy preparando el diario personal. Mientras tanto, puede conocer mis proyectos y servicios en el portafolio.</Text></p>
      <Link href="/" className={styles.maintenanceLink}><span aria-hidden="true">←</span> <Text>Volver al portafolio</Text></Link>
    </div>
  </section>;
}
