'use client';

import { useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

const SAMPLE = 24; // cuadros que se promedian antes de decidir
const SLOW = 0.03; // segundos por cuadro
const LAST = 3;

/** Cuánto le cuesta la sala a este teléfono: 0 va bien, 1 menos nitidez, 2 animaciones ligeras, 3 una sola viva.
 *  Solo baja: subir otra vez haría que la imagen cambiara a cada rato. */
export function useRitmo() {
  const setDpr = useThree((s) => s.setDpr);
  const [level, setLevel] = useState(0);
  const m = useRef({ frames: 0, time: 0 });
  useFrame((_, delta) => {
    // Un salto largo es la sala que estaba quieta o una obra que se estaba armando.
    if (level === LAST || delta > 0.25) return;
    m.current.frames += 1;
    m.current.time += delta;
    if (m.current.frames < SAMPLE) return;
    const slow = m.current.time / m.current.frames > SLOW;
    m.current = { frames: 0, time: 0 };
    if (!slow) return;
    if (level === 0) setDpr(1);
    setLevel(level + 1);
  });
  return level;
}
