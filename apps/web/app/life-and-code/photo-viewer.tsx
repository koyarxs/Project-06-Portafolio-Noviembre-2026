'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import type { MediaInfo } from '../../lib/life-code/database';
import { photoUrl } from '../../lib/life-code/content';
import styles from './life.module.css';

export function PhotoViewer({ photos }: { photos: MediaInfo[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const active = photos[index];
  if (!active) return null;
  function move(step: number) { setIndex(previous => (previous + step + photos.length) % photos.length); }
  return <>
    <div className={styles.photoGrid}>{photos.map((photo, position) => <button type="button"
      className={styles.photoButton} key={photo.id} onClick={() => { setIndex(position); dialog.current?.showModal(); }}
      aria-label={`Ampliar foto: ${photo.alt}`}>
      <Image src={photoUrl(photo.id)} width={600} height={400} alt={photo.alt} unoptimized />
      {photo.caption && <span>{photo.caption}</span>}
    </button>)}</div>
    <dialog ref={dialog} className={styles.viewer} aria-label="Visualizador de fotografías" onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        move(event.key === 'ArrowLeft' ? -1 : 1);
      }
    }}>
      <div className={styles.viewerBar}><span>{index + 1} de {photos.length}</span>
        <button type="button" aria-label="Cerrar fotografía" onClick={() => dialog.current?.close()}>×</button></div>
      <Image src={photoUrl(active.id)} width={1100} height={800} alt={active.alt} unoptimized />
      <div className={styles.viewerBar}>
        {photos.length > 1 && <button type="button" onClick={() => move(-1)} aria-label="Fotografía anterior">←</button>}
        <span aria-live="polite">{active.caption || active.alt}</span>
        {photos.length > 1 && <button type="button" onClick={() => move(1)} aria-label="Fotografía siguiente">→</button>}
      </div>
    </dialog>
  </>;
}
