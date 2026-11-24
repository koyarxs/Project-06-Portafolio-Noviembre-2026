import { Text } from '../../components/language-provider';
import Link from 'next/link';
import { pageMetadata } from '../../lib/seo';
import { services } from '../../lib/portfolio-services';

export const metadata = pageMetadata('Servicios', 'Desarrollo web, sistemas a medida e integraciones. Conversemos sobre tu próximo proyecto.', '/servicios');

export default function Services() {
  return <div className="site-width services-page"><p className="blue-eyebrow">VELTRIX SOLUTIONS</p><h1><Text>Ideas claras.</Text><br /><span><Text>Soluciones que conectan.</Text></span></h1><p className="services-lead"><Text>Cada proyecto comienza entendiendo lo que necesitas. Estas son las áreas en las que podemos trabajar juntos.</Text></p><div className="services-grid">{services.map(([id, number, title, description]) => <section id={id} key={id}><span>{number}</span><h2><Text>{title}</Text></h2><p><Text>{description}</Text></p><Link href="/contacto"><Text>Conversemos sobre tu idea ↗</Text></Link></section>)}</div><Link className="blue-button" href="/#portafolio"><Text>Explorar proyectos ↗</Text></Link></div>;
}
