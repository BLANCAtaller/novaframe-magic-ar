'use client';

import { useEffect, useRef, useState } from 'react';
import { STYLES } from '@/config/foto-arte';
import { useT } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';
import { cropOf } from './encuadre';

/** Los estilos, cada uno ya pintado con la foto del cliente: se escoge viendo, no leyendo. */
export default function Estilos({ art, photo, value, onChange, light = false, className }) {
  const t = useT();
  const shelf = useRef(null);
  const [off, setOff] = useState(false); // este equipo no puede pintar estilos

  useEffect(() => {
    if (!art || !photo) return undefined;
    const crop = cropOf(photo, { width: 1, height: 1 }, { x: 0.5, y: photo.height > photo.width ? 0.25 : 0.5, zoom: 1 });
    let next = 0;
    let frame;
    // Una por cuadro de pantalla, para que abrir la foto no se sienta trabado.
    const paint = () => {
      const style = STYLES[next];
      const made = art.paint(crop, style.id, 260);
      if (!made) { setOff(true); onChange('none'); return; }
      const slot = shelf.current?.querySelector(`[data-style="${style.id}"]`);
      slot?.getContext('2d').drawImage(made, 0, 0, slot.width, slot.height);
      next += 1;
      if (next < STYLES.length) frame = requestAnimationFrame(paint);
    };
    frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);
  }, [art, photo]); // eslint-disable-line react-hooks/exhaustive-deps

  if (off) {
    return <p className="text-base">{t('Este equipo no puede mostrar los estilos. Pide el que quieras por WhatsApp.', 'This device cannot show the styles. Ask for the one you want over WhatsApp.')}</p>;
  }
  return (
    <div ref={shelf} role="group" aria-label={t('Estilo de la foto', 'Photo style')} className={cn('grid grid-cols-3 items-start gap-x-2 gap-y-4 sm:grid-cols-6 sm:gap-3', className)}>
      {STYLES.map((style) => {
        const on = style.id === value;
        return (
          <button
            key={style.id} type="button" aria-pressed={on} onClick={() => onChange(style.id)}
            className={cn('group min-w-0 text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4', light ? 'focus-visible:outline-black' : 'focus-visible:outline-white')}
          >
            <span className={cn(
              'block overflow-hidden rounded-2xl ring-offset-2 transition-shadow', light ? 'bg-black/10 ring-offset-[#e9e7e4]' : 'bg-white/10 ring-offset-black',
              on ? cn('ring-4', light ? 'ring-black' : 'ring-neon-blue') : cn('group-hover:ring-2', light ? 'ring-black/50' : 'ring-white/60'),
            )}
            >
              <canvas data-style={style.id} width="260" height="260" aria-hidden="true" className="block aspect-square w-full" />
            </span>
            <span className={cn('mt-2 block text-base leading-tight', on ? 'font-black' : 'font-medium')}>{t(style.es, style.en)}</span>
          </button>
        );
      })}
    </div>
  );
}
