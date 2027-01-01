'use client';

import { ImagePlus, Minus, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useCart } from '@/contexts/CartContext';
import { useT } from '@/contexts/LanguageContext';
import { extrasRows, hasExtras } from '@/config/acabados';
import { needsCheck, sizeLabel } from '@/data/catalog';
import { cn, formatNumber } from '@/lib/utils';
import { useMiFoto } from './FotoMini';

export const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-blue';
const MAX_QUANTITY = 20; // el mismo tope que aplica src/lib/cart.js

export function PieceThumb({ piece, photo, className = '', ...rest }) {
  const mine = useMiFoto(photo);
  const src = mine?.url ?? piece.thumb;
  return (
    <div
      {...rest}
      className={cn('relative flex h-24 w-20 shrink-0 items-center justify-center', className)}
    >
      {/* La luz de cada renglón sale del color de su obra. */}
      <div aria-hidden="true" className="absolute inset-1 opacity-50 blur-xl" style={{ background: piece.accent }} />
      {src ? (
        <img
          src={src}
          alt=""
          width={80}
          height={96}
          decoding="async"
          className="relative max-h-full w-auto max-w-full object-contain"
        />
      ) : (
        <span className={cn('relative flex w-full items-center justify-center border border-dashed border-neon-blue/60 bg-black/70 text-neon-blue', piece.landscape ? 'aspect-[4/3]' : 'h-full')}>
          <ImagePlus size={26} aria-hidden="true" />
        </span>
      )}
    </div>
  );
}

const pieceHref = (piece) => (piece.type === 'custom' ? '/tu-foto/' : `/obra/${piece.slug}/`);

/** Renglones editables: los mismos en el panel y en /carrito/. */
export default function CartLines({ onNavigate }) {
  const t = useT();
  const { items, add, remove, setQuantity } = useCart();
  const [removed, setRemoved] = useState(null);
  const undoRef = useRef(null);

  // Al quitar, el botón enfocado desaparece: el foco pasa a "Deshacer" para no perderse.
  useEffect(() => { if (removed) undoRef.current?.focus(); }, [removed]);

  const stepButton = cn('flex h-11 w-11 items-center justify-center text-white hover:text-neon-blue disabled:text-white/30', FOCUS);

  return (
    <>
      <ul className="divide-y divide-white/15">
        {items.map((line) => (
          <li key={line.key} data-line={line.key} className="flex gap-4 py-5">
            <PieceThumb piece={line.piece} photo={line.photo} data-thumb="" />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <Link
                  href={pieceHref(line.piece)}
                  onClick={onNavigate}
                  className={cn('-my-2.5 inline-block py-2.5 text-lg font-bold leading-snug underline-offset-4 hover:underline', FOCUS)}
                >
                  {line.piece.name}
                </Link>
                <button
                  type="button"
                  onClick={() => { setRemoved(line); remove(line.key); }}
                  aria-label={`${t('Quitar', 'Remove')} ${line.piece.name}, ${sizeLabel(line.piece, line.size)}`}
                  className={cn('-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white', FOCUS)}
                >
                  <Trash2 size={19} aria-hidden="true" />
                </button>
              </div>
              <p className="text-sm text-white/75">{sizeLabel(line.piece, line.size)}</p>
              <p className="text-sm text-white/75">
                {line.ready
                  ? t('Pieza única, ya impresa', 'One of a kind, already printed')
                  : t('Se imprime sobre pedido', 'Printed to order')}
                {needsCheck(line.piece, line.size) && t('. Confirmamos la medida por WhatsApp', '. We confirm the size over WhatsApp')}
              </p>
              {hasExtras(line) && (
                <ul className="mt-1 text-sm text-white/85">
                  {extrasRows(line, t('es', 'en')).map(({ text, price, included }) => (
                    <li key={text} className="[overflow-wrap:anywhere]">+ {text}{included ? '' : ', '}{included ? null : price ? `$${formatNumber(price * line.units)}` : <strong className="text-[#ff7bff]">{t('por cotizar', 'to be quoted')}</strong>}</li>
                  ))}
                </ul>
              )}
              <div className="mt-2 flex min-h-11 flex-wrap items-center justify-between gap-x-3">
                {line.ready ? <span /> : (
                  <div
                    role="group"
                    aria-label={`${t('Cantidad de', 'Quantity of')} ${line.piece.name}`}
                    className="flex items-center rounded-full border border-white/40"
                  >
                    <button
                      type="button"
                      className={cn(stepButton, 'rounded-l-full')}
                      disabled={line.quantity <= 1}
                      onClick={() => setQuantity(line.key, line.quantity - 1)}
                      aria-label={t('Una menos', 'One less')}
                    >
                      <Minus size={17} aria-hidden="true" />
                    </button>
                    <span aria-live="polite" className="min-w-7 text-center text-base font-bold tabular-nums">{line.quantity}</span>
                    <button
                      type="button"
                      className={cn(stepButton, 'rounded-r-full')}
                      disabled={line.quantity >= MAX_QUANTITY}
                      onClick={() => setQuantity(line.key, line.quantity + 1)}
                      aria-label={t('Una más', 'One more')}
                    >
                      <Plus size={17} aria-hidden="true" />
                    </button>
                  </div>
                )}
                <span className="text-lg font-bold tabular-nums">${formatNumber(line.total)}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {removed && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-x-4 rounded-xl bg-white/10 px-4 py-1 text-base">
          <span className="py-2">{t('Quitaste', 'You removed')} {removed.piece.name}</span>
          <button
            ref={undoRef}
            type="button"
            onClick={() => { add(removed); setRemoved(null); }}
            className={cn('min-h-11 px-2 font-bold text-neon-blue underline underline-offset-4', FOCUS)}
          >
            {t('Deshacer', 'Undo')}
          </button>
        </div>
      )}
    </>
  );
}
