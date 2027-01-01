'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView } from '@/components/home/hooks';

/** Enciende el dibujo cerca de la pantalla, lo pausa fuera de ella y lo suelta al salir. */
export function useMotor(canvas, { id, first, second }) {
  const near = useInView(canvas, { margin: '400px', once: true });
  const seen = useInView(canvas);
  const motor = useRef(null);
  const now = useRef({});
  now.current = { id, first, second, seen };
  const [state, setState] = useState('loading'); // loading | ready | off
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!near) return undefined;
    let current = true;
    import('./motor').then(({ crearPapel }) => {
      if (!current) return;
      const { id: chosen, first: a, second: b, seen: visible } = now.current;
      motor.current = crearPapel(canvas.current, { primera: chosen, alCambiar: setOpen });
      motor.current.escribir(a, b);
      motor.current.andar(visible);
      setState('ready');
    }).catch((error) => {
      console.error('No abrió el papel en 3D.', error);
      if (current) setState('off');
    });
    return () => { current = false; motor.current?.soltar(); motor.current = null; };
  }, [near, canvas]);

  useEffect(() => { motor.current?.andar(seen); }, [seen, state]);
  useEffect(() => { motor.current?.escribir(first, second); }, [first, second]);

  // Primero se ve el papel como llega; al momento cobra vida. Quien lo cierra, lo deja cerrado.
  useEffect(() => {
    if (state !== 'ready' || !seen) return undefined;
    const timer = setTimeout(() => motor.current?.abrir(true), 1300);
    return () => clearTimeout(timer);
  }, [state, id, seen]);

  return { motor, state, open };
}
