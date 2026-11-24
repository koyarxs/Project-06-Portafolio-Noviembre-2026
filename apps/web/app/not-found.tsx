import { Text } from '../components/language-provider';
import Link from 'next/link';
export default function NotFound() {
  return <div className="site-width page-content py-16"><p className="eyebrow"><Text>404 · PÁGINA NO DISPONIBLE</Text></p><h1 className="text-3xl mt-5 mb-4"><Text>Este camino no lleva a un proyecto público.</Text></h1><p className="text-muted mb-8"><Text>La página no existe o su contenido todavía no está disponible para consulta.</Text></p><Link href="/proyectos" className="button-primary"><Text>Explorar proyectos</Text> <span aria-hidden="true">→</span></Link></div>;
}
