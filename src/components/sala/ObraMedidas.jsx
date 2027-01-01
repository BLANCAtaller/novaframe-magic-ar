'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { ChevronDown, Minus, Plus } from 'lucide-react';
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

const FEW = 6; // hasta aquí caben todas a la vista; con más se pasa de una en una o se abre la lista
const ROUND = `grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-white/35 transition-colors enabled:hover:border-white disabled:opacity-35 ${FOCUS}`;

/** Todas las medidas con su precio, en renglones: ninguna queda escondida a un lado. */
function Lista({ piece, sizes, size, onPick }) {
  const t = useT();
  const mixed = piece.type !== 'custom' && sizes.some((s) => isReady(piece, s.size)) && sizes.some((s) => !isReady(piece, s.size));
  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    // En la sala las flechas mueven el cuadro; aquí adentro eligen medida.
    e.preventDefault();
    e.stopPropagation();
    const at = sizes.findIndex((s) => s.size === size);
    const next = (at + step + sizes.length) % sizes.length;
    onPick(sizes[next].size, true);
    e.currentTarget.children[next].focus();
  };
  return (
    <>
      <div role="radiogroup" aria-label={t('Medida', 'Size')} onKeyDown={onKeyDown} className="grid grid-cols-3 gap-2">
        {sizes.map((s) => {
          const on = s.size === size;
          return (
            <button
              key={s.size} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} onClick={() => onPick(s.size)}
              className={cn('min-h-14 rounded-2xl border px-1 py-1.5 text-center leading-tight tabular-nums transition-colors', on ? 'border-neon-blue bg-neon-blue text-black' : 'border-white/35 hover:border-white', FOCUS)}
            >
              <span className="block whitespace-nowrap text-base font-bold">{sizeLabel(piece, s.size).replace(' cm', '')}<span className="sr-only"> cm</span></span>
              <span className={cn('flex items-center justify-center gap-1.5 text-sm', on ? 'text-black' : 'text-white/80')}>
                {mixed && isReady(piece, s.size) && <span className={cn('h-2 w-2 rounded-full', on ? 'bg-black' : 'bg-neon-blue')}><span className="sr-only">{t('Lista para entregar, ', 'Ready to deliver, ')}</span></span>}
                ${formatNumber(s.price)}
              </span>
            </button>
          );
        })}
      </div>
      {mixed && <p aria-hidden="true" className="mt-2 flex items-center gap-2 text-sm text-white/80"><span className="h-2 w-2 rounded-full bg-neon-blue" /> {t('Lista para entregar', 'Ready to deliver')}</p>}
    </>
  );
}

/** Con muchas medidas: más chica, más grande, o abrir la lista completa. */
function Pasos({ piece, sizes, size, onSize }) {
  const t = useT();
  const id = useId();
  const [open, setOpen] = useState(false);
  const at = sizes.findIndex((s) => s.size === size);
  useEffect(() => setOpen(false), [piece]);
  return (
    <>
      <div className="flex gap-2">
        <button type="button" disabled={at <= 0} onClick={() => onSize(sizes[at - 1].size)} aria-label={t('Más chica', 'Smaller')} className={ROUND}><Minus size={22} aria-hidden="true" /></button>
        <button
          type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}
          className={cn('flex min-h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl border px-3 leading-tight transition-colors', open ? 'border-neon-blue' : 'border-white/35 hover:border-white', FOCUS)}
        >
          <span>
            <span className="block whitespace-nowrap text-base font-bold tabular-nums">{sizeLabel(piece, size)}</span>
            <span className="block text-sm text-white/80">{open ? t('Cerrar la lista', 'Close the list') : t(`Ver las ${sizes.length} medidas`, `See all ${sizes.length} sizes`)}</span>
          </span>
          <ChevronDown size={20} aria-hidden="true" className={cn('shrink-0 transition-transform motion-reduce:transition-none', open && 'rotate-180')} />
        </button>
        <button type="button" disabled={at === sizes.length - 1} onClick={() => onSize(sizes[at + 1].size)} aria-label={t('Más grande', 'Larger')} className={ROUND}><Plus size={22} aria-hidden="true" /></button>
      </div>
      <div id={id} hidden={!open} className="mt-2 max-h-[38svh] overflow-y-auto overscroll-contain p-1">
        {/* Al tocar una se cierra, para volver a ver el cuadro; con las flechas se sigue comparando */}
        {open && <Lista piece={piece} sizes={sizes} size={size} onPick={(next, keys) => { onSize(next); if (!keys) setOpen(false); }} />}
      </div>
    </>
  );
}

/** Nombre, medidas y precio de una obra. El precio siempre es el de la lista. */
export default function ObraMedidas({ piece, size, onSize, as: Title = 'h2' }) {
  const t = useT();
  const sizes = useMemo(() => sizesToTry(piece), [piece]);
  const status = useEstado()(piece, size);
  const option = sizes.find((s) => s.size === size);

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div>
          <Title className="text-lg font-black leading-tight tracking-tight">{piece.name}</Title>
          <p aria-live="polite" className="mt-1 text-base leading-snug text-white/85">
            {sizeLabel(piece, size)}{status && `, ${status}`}
            {option.crop && t('. La imagen se recorta como la ves aquí.', '. The image is cropped as you see it here.')}
          </p>
        </div>
        <p className="whitespace-nowrap text-2xl font-black tracking-tight tabular-nums">${formatNumber(option.price)}</p>
      </div>
      {sizes.length > 1 && (
        <div className="mt-3">
          {sizes.length > FEW
            ? <Pasos piece={piece} sizes={sizes} size={size} onSize={onSize} />
            : <Lista piece={piece} sizes={sizes} size={size} onPick={(next) => onSize(next)} />}
        </div>
      )}
    </>
  );
}
