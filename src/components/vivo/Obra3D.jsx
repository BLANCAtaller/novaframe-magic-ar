'use client';

import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/** La obra con su animación, que se puede girar. Se dibuja encima de la imagen quieta (`art`), que se
 *  queda si el teléfono no puede con esto. `ref.turn(dx, dy)` la gira y `ref.zoom` la acerca.
 *  `piece.game` es el id de un juego completo. Con `free` la obra puede no ir al centro del lienzo. */
export default function Obra3D({ ref, piece, art, playing, visible, onLive, free = false, className }) {
  const holder = useRef(null);
  const scene = useRef(null);
  const [ready, setReady] = useState(false);
  const [live, setLive] = useState(null);
  const [asked, setAsked] = useState(false);
  const shown = useRef(null);

  useImperativeHandle(ref, () => ({
    turn(dx, dy) { setAsked(true); scene.current?.turn(dx, dy); },
    zoom(...args) { scene.current?.zoom(...args); },
    get scene() { return scene.current; },
  }), []);

  // Con ahorro de datos, solo se descarga si la persona intenta girarla.
  const wanted = asked || (playing && visible);
  const [needed, setNeeded] = useState(false);
  useEffect(() => { if (wanted && (asked || !navigator.connection?.saveData)) setNeeded(true); }, [wanted, asked]);

  useEffect(() => {
    if (!needed) return undefined;
    let gone = false;
    // El lienzo se crea aquí: uno que ya soltó su WebGL no se puede volver a usar.
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100%;height:100%';
    const parent = holder.current;
    const onLost = (e) => { e.preventDefault(); setReady(false); setLive(null); };
    canvas.addEventListener('webglcontextlost', onLost);
    import('./escena').then(({ createScene }) => {
      if (gone) return;
      parent.append(canvas);
      scene.current = createScene(canvas);
      parent.escena = scene.current;
      setReady(true);
    }).catch(() => canvas.remove());
    return () => {
      gone = true;
      canvas.removeEventListener('webglcontextlost', onLost);
      scene.current?.dispose();
      scene.current = null;
      canvas.remove();
      setReady(false);
      setLive(null);
    };
  }, [needed]);

  useEffect(() => {
    if (!ready) return undefined;
    const el = holder.current;
    const measure = () => {
      if (!art.current) return;
      const next = { width: el.clientWidth, height: el.clientHeight, art: art.current.offsetWidth };
      if (free) {
        const a = el.getBoundingClientRect();
        const b = art.current.getBoundingClientRect();
        next.x = b.left + b.width / 2 - a.left - a.width / 2;
        next.y = b.top + b.height / 2 - a.top - a.height / 2;
      }
      scene.current?.resize(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    observer.observe(art.current);
    return () => observer.disconnect();
  }, [ready, art, piece.slug, free]);

  useEffect(() => {
    if (!ready) return undefined;
    let current = true;
    scene.current.show(piece.slug, piece.image, piece.game)
      .then((ok) => { if (ok && current) setLive(piece.slug); })
      .catch(() => {}); // sin la imagen o sin WebGL se queda la obra quieta
    return () => { current = false; };
  }, [ready, piece.slug, piece.image, piece.game]);

  const isLive = live === piece.slug;
  shown.current = onLive;
  useEffect(() => { shown.current?.(isLive); }, [isLive]);

  useEffect(() => {
    if (!isLive || !visible) return undefined;
    let frame = requestAnimationFrame(function step(time) {
      scene.current?.tick(time, playing);
      frame = requestAnimationFrame(step);
    });
    return () => { cancelAnimationFrame(frame); scene.current?.rest(); };
  }, [isLive, visible, playing]);

  return <div ref={holder} aria-hidden="true" data-viva={isLive ? 'si' : 'no'} className={cn(className, !isLive && 'opacity-0')} />;
}
