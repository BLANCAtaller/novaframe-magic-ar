'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useT } from '@/contexts/LanguageContext';
import { isReady, needsCheck, sizeLabel, sizesToTry } from '@/data/catalog';
import { cn, formatNumber } from '@/lib/utils';

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-blue';

/** Cómo se consigue una obra en esa medida, en pocas palabras. */
export function useEstado() {
  const t = useT();
  return (piece, size) => {
    if (piece.type === 'custom') return '';
    if (isReady(piece, size)) return t('lista para entregar', 'ready to deliver');
    return needsCheck(piece, size) ? t('la confirmamos por WhatsApp', 'we confirm it over WhatsApp') : t('se imprime sobre pedido', 'printed to order');
  };
}

/** Nombre, medidas y precio de una obra. El precio siempre es el de la lista. */
export default function ObraMedidas({ piece, size, onSize, as: Title = 'h2' }) {
  const t = useT();
  const sizes = useMemo(() => sizesToTry(piece), [piece]);
  const status = useEstado()(piece, size);
  const option = sizes.find((s) => s.size === size);
  const list = useRef(null);
  // Solo se corre la fila: scrollIntoView también movería la página.
  useEffect(() => {
    const row = list.current;
    const on = row.querySelector('[aria-checked=true]');
    if (on) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
  }, [piece]);

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div>
          <Title className="text-lg font-black leading-tight tracking-tight">{piece.name}</Title>
          <p aria-live="polite" className="mt-1 text-base text-white/85">
            {sizeLabel(piece, size)}{status && `, ${status}`}
            {option.crop && t('. La imagen se recorta como la ves aquí.', '. The image is cropped as you see it here.')}
          </p>
        </div>
        <p className="whitespace-nowrap text-2xl font-black tracking-tight tabular-nums">${formatNumber(option.price)}</p>
      </div>
      <div ref={list} role="radiogroup" aria-label={t('Medida', 'Size')} className="relative -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]">
        {sizes.map((s) => (
          <button
            key={s.size} type="button" role="radio" aria-checked={s.size === size} onClick={() => onSize(s.size)}
            className={cn('min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 text-base font-bold tabular-nums transition-colors', s.size === size ? 'border-neon-blue bg-neon-blue text-black' : 'border-white/35 hover:border-white', FOCUS)}
          >
            {sizeLabel(piece, s.size)}
          </button>
        ))}
      </div>
    </>
  );
}
