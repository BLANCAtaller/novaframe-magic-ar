'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { findPiece } from '@/data/catalog';
import { useCart } from '@/contexts/CartContext';
import { useT } from '@/contexts/LanguageContext';
import { NOVAFRAME_WHATSAPP } from '@/lib/phone';
import { cn } from '@/lib/utils';

// Aquí hay controles de compra fijos abajo en teléfono; el botón los taparía.
const HAS_BOTTOM_BAR = /^\/tu-foto(\/|$)/;

/** El mensaje llega con el tema puesto, para que Jesus sepa de qué le hablan. */
function firstMessage(pathname, t) {
  const slug = pathname?.match(/^\/obra\/([^/]+)/)?.[1];
  const piece = findPiece(slug);
  if (piece) return t(`Hola, tengo una duda sobre el cuadro "${piece.name}".`, `Hi, I have a question about "${piece.name}".`);
  if (pathname?.startsWith('/tu-foto')) return t('Hola, quiero un cuadro con mi foto y tengo una duda.', 'Hi, I want a print of my photo and I have a question.');
  if (pathname?.startsWith('/regalos')) return t('Hola, quiero un regalo y tengo una duda.', 'Hi, I want a gift and I have a question.');
  if (pathname?.startsWith('/realidad-aumentada')) return t('Hola, tengo una duda sobre los cuadros con realidad aumentada.', 'Hi, I have a question about the augmented reality prints.');
  return t('Hola, vi la página de NovaFrame y tengo una duda.', 'Hi, I saw the NovaFrame site and I have a question.');
}

export default function WhatsAppFAB() {
  const pathname = usePathname();
  const t = useT();
  const { isOpen: isCartOpen } = useCart();
  const [isTucked, setIsTucked] = useState(false);

  // En teléfono se guarda al bajar, para no tapar precios, y vuelve al subir.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setIsTucked(y > last && y > 80);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (isCartOpen) return null;

  return (
    <aside aria-label={t('Ayuda por WhatsApp', 'WhatsApp help')}>
      <a
        href={`https://wa.me/${NOVAFRAME_WHATSAPP}?text=${encodeURIComponent(firstMessage(pathname, t))}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('Preguntar por WhatsApp', 'Ask on WhatsApp')}
        className={cn(
          'group fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-40 grid size-14 place-items-center rounded-full bg-[#25d366] text-black shadow-[0_0.5rem_1.5rem_rgb(0_0_0/0.6)] transition-transform duration-200 motion-reduce:transition-none lg:right-6',
          HAS_BOTTOM_BAR.test(pathname ?? '') && 'max-lg:hidden',
          // En el carrito el único WhatsApp es el del pedido ya escrito; en la ficha y la pared taparía la compra.
          /^\/(carrito|obra|arma-tu-pared)(\/|$)/.test(pathname ?? '') && 'hidden',
          isTucked && 'max-lg:invisible max-lg:translate-y-24',
        )}
      >
        <MessageCircle aria-hidden="true" size={28} />
        <span aria-hidden="true" className="absolute -inset-1.5 rounded-full border border-dashed border-[#25d366] opacity-0 transition-opacity group-hover:opacity-100 motion-safe:group-hover:animate-[spin_12s_linear_infinite]" />
      </a>
    </aside>
  );
}
