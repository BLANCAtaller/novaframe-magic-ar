'use client';

import { useRef } from 'react';
import { cn } from '@/lib/utils';
import styles from './Cuadro.module.css';

/**
 * Un cuadro como objeto: lona con canto, sombra y luz de su propio color,
 * recargado en una repisa. Con cursor se inclina hacia donde apuntas.
 *
 * WALL es el pedazo de pared que se dibuja, en cm. Todas las tarjetas usan el
 * mismo, por eso un 42 × 82 se ve de verdad más grande que un 34 × 56.
 */
const WALL = { width: 72, height: 94 };

export function wallScale({ width, height }) {
  // Lo que no cabe en la pared se reduce sin deformarse.
  const fit = Math.min(1, (WALL.width * 0.9) / width, (WALL.height * 0.95) / height);
  return (width * fit * 100) / WALL.width;
}

export default function Cuadro({ src, alt = '', accent, dimensions, priority = false, className, children }) {
  const frame = useRef(null);

  const tilt = (e) => {
    if (e.pointerType !== 'mouse' || !frame.current) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    frame.current.style.setProperty('--ry', `${x * 34}deg`);
    frame.current.style.setProperty('--rx', `${-y * 10}deg`);
  };
  const rest = () => {
    frame.current?.style.removeProperty('--ry');
    frame.current?.style.removeProperty('--rx');
  };

  return (
    <div
      className={cn(styles.wall, className)}
      style={{ '--accent': accent, '--w': `${wallScale(dimensions)}%` }}
      onPointerMove={tilt}
      onPointerLeave={rest}
    >
      <div className={styles.light} aria-hidden="true" />
      <div
        ref={frame}
        className={styles.frame}
        style={{ aspectRatio: `${dimensions.width} / ${dimensions.height}` }}
      >
        {src ? (
          <>
            <span className={cn(styles.side, styles.right)} style={{ backgroundImage: `url("${src}")` }} aria-hidden="true" />
            <span className={cn(styles.side, styles.left)} style={{ backgroundImage: `url("${src}")` }} aria-hidden="true" />
            <img
              src={src}
              alt={alt}
              width={Math.round(dimensions.width * 10)}
              height={Math.round(dimensions.height * 10)}
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : 'auto'}
              decoding="async"
              draggable={false}
              className={styles.art}
            />
          </>
        ) : children}
      </div>
      <div className={styles.shelf} aria-hidden="true" />
    </div>
  );
}
