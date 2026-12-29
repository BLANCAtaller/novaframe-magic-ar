'use client';

import { useEffect, useRef } from 'react';

/** Aro de luz que acompaña al puntero. El puntero normal nunca se esconde: se elige una
 *  obra con precisión, y en la cámara o con teclado el aro no estorba. */
export default function CustomCursor() {
  const ringRef = useRef(null);

  useEffect(() => {
    const allowed = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    if (!allowed.matches) return;
    const ring = ringRef.current;
    const at = { x: 0, y: 0, scale: 1 };
    const to = { x: 0, y: 0, scale: 1 };
    let frame = 0;

    // Solo pide cuadros mientras el aro va en camino; quieto no gasta nada.
    const step = () => {
      for (const key of ['x', 'y', 'scale']) at[key] += (to[key] - at[key]) * 0.28;
      ring.style.transform = `translate3d(${at.x}px, ${at.y}px, 0) scale(${at.scale})`;
      const isMoving = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.1 || Math.abs(to.scale - at.scale) > 0.01;
      frame = isMoving ? requestAnimationFrame(step) : 0;
    };
    const onMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      if (ring.style.opacity !== '1') {
        ring.style.opacity = '1';
        at.x = e.clientX;
        at.y = e.clientY;
      }
      to.x = e.clientX;
      to.y = e.clientY;
      to.scale = e.target.closest?.('a, button, summary, label, [role="button"]') ? 1.5 : 1;
      if (!frame) frame = requestAnimationFrame(step);
    };
    const onLeave = () => { ring.style.opacity = '0'; };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      style={{ opacity: 0 }}
      className="pointer-events-none fixed -left-4 -top-4 z-[60] size-8 rounded-full border border-neon-blue/60 transition-opacity duration-200"
    />
  );
}
