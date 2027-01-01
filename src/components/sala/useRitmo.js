'use client';

import { useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

const SAMPLE = 24; // cuadros que se miran antes de decidir
const SLOW = 0.03; // segundos por cuadro
const LAST = 3;

/** Cuánto le cuesta la sala a este teléfono: 0 va bien, 1 menos nitidez, 2 animaciones ligeras, 3 una sola viva.
 *  Solo baja: subir otra vez haría que la imagen cambiara a cada rato. */
export function useRitmo() {
  const setDpr = useThree((s) => s.setDpr);
  const [level, setLevel] = useState(0);
  const times = useRef([]);
  useFrame((_, delta) => {
    // Un salto largo es la sala que estaba quieta o una obra que se estaba armando.
    if (level === LAST || delta > 0.25) return;
    times.current.push(delta);
    if (times.current.length < SAMPLE) return;
    // La mediana, no el promedio: unos cuantos saltos mientras se arma una obra no quieren decir que el equipo sea lento.
    const slow = times.current.sort((a, b) => a - b)[SAMPLE / 2] > SLOW;
    times.current = [];
    if (!slow) return;
    if (level === 0) setDpr(1);
    setLevel(level + 1);
  });
  return level;
}
