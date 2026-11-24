'use client';
import { Text } from '../components/language-provider';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="site-width page-content py-16"><p className="eyebrow"><Text>UN MOMENTO PARA RECONECTAR</Text></p><h1 className="text-3xl mt-5 mb-4"><Text>Algo interrumpió la visita.</Text></h1><p className="text-muted mb-8"><Text>Puedes volver a intentarlo. No hace falta empezar desde cero.</Text></p><button className="button-primary" onClick={reset}><Text>Volver a intentar</Text> <span aria-hidden="true">↻</span></button></div>;
}
