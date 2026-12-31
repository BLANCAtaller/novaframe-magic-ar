'use client';

import { Check, ShoppingBag } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useT } from '@/contexts/LanguageContext';
import { defaultSize } from '@/data/catalog';
import { cn } from '@/lib/utils';

/** Agrega las obras del juego que todavía no están en el carrito, en la medida en que se enseñan.
 *  `sizes` (slug → medida): las que eligió el cliente; con ellas la misma obra en otra medida no cuenta. */
export default function JuegoAlCarrito({ game, sizes, className, children }) {
  const t = useT();
  const { add, has, lines, open } = useCart();
  const sizeOf = (piece) => sizes?.[piece.slug] ?? defaultSize(piece);
  const missing = game.pieces.filter((piece) => (sizes ? !lines.some((l) => l.slug === piece.slug && l.size === sizeOf(piece)) : !has(piece.slug)));
  const Icon = missing.length ? ShoppingBag : Check;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => {
        missing.forEach((piece) => add({ slug: piece.slug, size: sizeOf(piece) }));
        open();
      }}
      className={cn('inline-flex min-h-[52px] items-center justify-center gap-3 rounded-2xl bg-white px-5 text-base font-bold leading-tight text-black transition-colors hover:bg-neon-blue', className)}
    >
      <Icon size={20} aria-hidden="true" className="shrink-0" />
      <span>{missing.length ? children ?? t('Agregar el juego', 'Add the set') : t('Ver en tu carrito', 'See it in your cart')}</span>
    </button>
  );
}
