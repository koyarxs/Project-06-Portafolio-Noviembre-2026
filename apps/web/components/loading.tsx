import { Text } from './language-provider';
export default function Loading() {
  return <div className="site-width py-16" role="status" aria-live="polite"><span className="sr-only"><Text>Cargando contenido…</Text></span><div className="skeleton max-w-40 mb-8" /><div className="skeleton max-w-xl h-12 mb-6" /><div className="skeleton max-w-md mb-16" /><div className="skeleton h-40" /></div>;
}
