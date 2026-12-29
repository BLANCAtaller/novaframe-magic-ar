'use client';

import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useT } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';

const ZOOM = 2.4;

/** Imagen a pantalla completa. Tocar acerca justo ahí; ya cerca, se recorre arrastrando. */
export default function ZoomDialog({ src, alt, width, height, onClose }) {
  const t = useT();
  const dialog = useRef(null);
  const scroller = useRef(null);
  const [point, setPoint] = useState(null); // null = completa; {x, y} de 0 a 1 = acercada ahí

  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = previous; el.close(); };
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!point) return;
    el.scrollLeft = point.x * el.scrollWidth - el.clientWidth / 2;
    el.scrollTop = point.y * el.scrollHeight - el.clientHeight / 2;
  }, [point]);

  const toggle = (e) => {
    if (point) { setPoint(null); return; }
    const box = e.currentTarget.getBoundingClientRect();
    // Con teclado no hay punto: se acerca al centro.
    const byKey = e.detail === 0;
    setPoint(byKey ? { x: 0.5, y: 0.5 } : { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height });
  };

  // Lado que cabe en pantalla sin deformar; de cerca es el mismo por ZOOM.
  const fit = `min(100dvw, ${(width / height).toFixed(4)} * 100dvh)`;

  return (
    <dialog
      ref={dialog}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      aria-label={alt}
      className="m-0 h-dvh max-h-none w-dvw max-w-none overflow-hidden bg-black p-0 backdrop:bg-black"
    >
      <div ref={scroller} className="flex h-full w-full overflow-auto overscroll-contain">
        <button
          type="button"
          onClick={toggle}
          aria-label={point ? t('Alejar', 'Zoom out') : t('Acercar', 'Zoom in')}
          className={cn('m-auto block shrink-0 outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-neon-blue', point ? 'cursor-zoom-out' : 'cursor-zoom-in')}
          style={{ width: point ? `calc(${fit} * ${ZOOM})` : `calc(${fit})` }}
        >
          <img src={src} alt={alt} width={width} height={height} className="block h-auto w-full" />
        </button>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="fixed right-3 top-3 flex min-h-12 items-center gap-2 rounded-full border border-white/30 bg-black/85 px-5 text-base font-bold text-white hover:border-neon-blue hover:text-neon-blue focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <X size={20} aria-hidden="true" /> {t('Cerrar', 'Close')}
      </button>
    </dialog>
  );
}
