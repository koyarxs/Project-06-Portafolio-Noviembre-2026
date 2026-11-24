import Image from 'next/image';
import { Text } from './language-provider';
import styles from './project-process.module.css';

const stages = [
  {
    title: 'Alineación y alcance',
    description: 'Conversamos sobre el problema y quién usará la solución. Acordamos qué funciones priorizar y dejamos por escrito el alcance de la primera versión.',
    photo: '/images/process/alcance.webp',
    icon: 'M3 6h18v11H9l-6 4V6ZM7 10h10m-10 3h6',
  },
  {
    title: 'Desarrollo y revisión',
    description: 'Desarrollo por etapas y te muestro avances que puedes revisar. Así podemos hacer ajustes antes de la entrega.',
    photo: '/images/process/desarrollo.webp',
    icon: 'm7 7-5 5 5 5m10-10 5 5-5 5m-3-13-4 16',
  },
  {
    title: 'Validación y entrega',
    description: 'Pruebo las funciones principales y te entrego la documentación acordada para que puedas usar y mantener la solución.',
    photo: '/images/process/entrega.webp',
    icon: 'M8 5H5v16h14V5h-3M8 3h8v4H8zM8 14l2.5 2.5 5.5-5.5',
  },
] as const;

export function ProjectProcess() {
  return <section id="proceso-de-desarrollo" className={styles.section} aria-labelledby="project-process-title">
    <div className={styles.inner}>
      <h2 id="project-process-title"><Text>De la primera conversación a la entrega</Text></h2>
      <ol className={styles.stages} role="list">
        {stages.map(stage => <li key={stage.title} className={styles.stage}>
          <div className={styles.photo}>
            <Image src={stage.photo} alt="" fill
              sizes="(max-width: 619px) calc(100vw - 40px), (max-width: 900px) 35vw, (max-width: 1268px) 30vw, 370px" />
          </div>
          <div className={styles.copy}>
            <div className={styles.stageHeading}>
              <span className={styles.marker} aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
                  strokeLinecap="round" strokeLinejoin="round">
                  <path d={stage.icon} />
                </svg>
              </span>
              <h3><Text>{stage.title}</Text></h3>
            </div>
            <p><Text>{stage.description}</Text></p>
          </div>
        </li>)}
      </ol>
    </div>
  </section>;
}
