'use client';

import { Check, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useCart } from '@/contexts/CartContext';
import { useT } from '@/contexts/LanguageContext';
import { findPiece, isReady, priceOf } from '@/data/catalog';
import { addLine, extrasKey, lineKey } from '@/lib/cart';
import { cn } from '@/lib/utils';
import { setFlight } from './flight';

export default function AddToCartButton({ slug, size, quantity = 1, landscape = false, extras = {}, onAdd, className = '', children }) {
  const t = useT();
  const { add, lines, open } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!justAdded) return undefined;
    const timer = setTimeout(() => setJustAdded(false), 1800);
    return () => clearTimeout(timer);
  }, [justAdded]);

  const piece = findPiece(slug);
  const finalSize = size ?? piece?.sizes[0];
  const available = Boolean(piece) && priceOf(piece, finalSize) != null;
  const [wanted] = available ? addLine([], { slug: piece.slug, size: finalSize, quantity, landscape, ...extras }) : [];
  const inCart = available && isReady(piece, finalSize) && lines.find((l) => lineKey(l) === lineKey(wanted));
  const alreadyIn = Boolean(inCart) && extrasKey(inCart) === extrasKey(wanted);

  const handleClick = (event) => {
    if (!alreadyIn) {
      const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
      setFlight({ key: lineKey(wanted), x: left + width / 2, y: top + height / 2 });
      add(wanted);
      onAdd?.(wanted);
      setJustAdded(true);
    }
    open();
  };

  const Icon = justAdded || alreadyIn ? Check : ShoppingBag;
  let label = children ?? t('Agregar al carrito', 'Add to cart');
  if (!available) label = t('No disponible', 'Not available');
  else if (alreadyIn) label = t('Ver en tu carrito', 'See it in your cart');
  else if (justAdded) label = t('Agregado', 'Added');
  // La pieza única ya está en el carrito, pero con otro marco u otra luz.
  else if (inCart) label = t('Actualizar en mi carrito', 'Update in my cart');

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!available}
      aria-haspopup="dialog"
      className={cn(
        'inline-flex min-h-[52px] items-center justify-center gap-3 rounded-2xl bg-white px-7 py-3 text-base font-bold text-black transition-[background-color,transform] duration-200 hover:bg-neon-blue active:scale-[0.98] motion-reduce:transform-none',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neon-blue',
        'disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/70',
        className,
      )}
    >
      <Icon size={20} aria-hidden="true" className="shrink-0" />
      <span>{label}</span>
    </button>
  );
}
