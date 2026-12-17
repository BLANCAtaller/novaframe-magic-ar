'use client';

/**
 * Carcasa React de "Villa Pug: El Hechizo del Estambre Púrpura".
 *
 * Todo el juego (motor, escena 3D, sonido e interfaz) vive en ./villa/ en JS
 * puro, para que la misma versión corra aquí y en el artifact de claude.ai.
 * Este componente solo le da un marco de pantalla completa.
 *
 * Ver docs/JUEGO_MATIAS.md
 */

import { useEffect, useRef } from 'react';
import { montarVillaPug } from './villa/interfaz';

export default function VillaPug() {
  const marco = useRef(null);

  useEffect(() => {
    if (!marco.current) return undefined;
    const desmontar = montarVillaPug(marco.current);
    return () => desmontar();
  }, []);

  return (
    <div className="flex w-full justify-center bg-[#140c1c]" style={{ minHeight: 'calc(100svh - 5rem)' }}>
      <div
        ref={marco}
        className="relative w-full max-w-[560px] select-none overflow-hidden"
        style={{ height: 'calc(100svh - 5rem)', touchAction: 'none', overscrollBehavior: 'none' }}
      />
    </div>
  );
}
