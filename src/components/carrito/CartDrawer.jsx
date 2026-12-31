'use client';

import { X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useCart } from '@/contexts/CartContext';
import { DELIVERY } from '@/config/store';
import { useLang, useT } from '@/contexts/LanguageContext';
import { cn, formatNumber } from '@/lib/utils';
import { depositAmount, needsDeposit } from '@/lib/cart';
import CartLines, { FOCUS } from './CartLines';
import Descuentos from './Descuentos';
import { takeFlight } from './flight';

const CLOSE_MS = 260;
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Lleva una copia de la miniatura desde el botón hasta su renglón, para que se vea a dónde fue. */
function flyToLine(dialog, panel, flight) {
  const line = dialog.querySelector(`[data-line="${CSS.escape(flight.key)}"]`);
  const thumb = line?.querySelector('[data-thumb]');
  if (!thumb) return;
  line.scrollIntoView({ block: 'nearest' });
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // El panel todavía viene entrando: se descuenta su desplazamiento para saber dónde quedará.
  const offset = panel.getBoundingClientRect().left - (window.innerWidth - panel.offsetWidth);
  const box = thumb.getBoundingClientRect();
  const ghost = thumb.cloneNode(true);
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, {
    position: 'fixed', margin: 0, left: `${box.left - offset}px`, top: `${box.top}px`, zIndex: 2, pointerEvents: 'none',
  });
  dialog.append(ghost);
  thumb.style.opacity = '0';

  const dx = flight.x - (box.left - offset + box.width / 2);
  const dy = flight.y - (box.top + box.height / 2);
  const animation = ghost.animate([
    { transform: `translate(${dx}px, ${dy}px) scale(0.5) rotate(-8deg)`, opacity: 0 },
    { transform: `translate(${dx * 0.75}px, ${dy * 0.8 - 40}px) scale(1.35) rotate(-4deg)`, opacity: 1, offset: 0.3 },
    { transform: 'none', opacity: 1 },
  ], { duration: 720, easing: 'cubic-bezier(0.3, 0, 0.15, 1)' });
  const finish = () => { ghost.remove(); thumb.style.opacity = ''; };
  animation.onfinish = finish;
  animation.oncancel = finish;
}

export default function CartDrawer() {
  const t = useT();
  const lang = useLang().lang === 'EN' ? 'en' : 'es';
  const pathname = usePathname();
  const { items, lines, count, total, isOpen, close } = useCart();
  const dialogRef = useRef(null);
  const panelRef = useRef(null);
  const titleRef = useRef(null);
  const [shown, setShown] = useState(false);

  // <dialog> modal: el navegador ya vuelve inerte el fondo y regresa el foco al cerrar.
  useIsoLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen) {
      setShown(false);
      takeFlight();
      if (!dialog.open) return undefined;
      const timer = setTimeout(() => dialog.close(), CLOSE_MS);
      return () => clearTimeout(timer);
    }
    if (!dialog.open) dialog.showModal();
    titleRef.current.focus({ preventScroll: true });
    panelRef.current.getBoundingClientRect(); // fija el punto de partida de la transición
    setShown(true);
    const flight = takeFlight();
    if (flight) flyToLine(dialog, panelRef.current, flight);

    const root = document.documentElement;
    const previous = { overflow: root.style.overflow, padding: root.style.paddingRight };
    const scrollbar = window.innerWidth - root.clientWidth;
    root.style.overflow = 'hidden';
    if (scrollbar > 0) root.style.paddingRight = `${scrollbar}px`;
    return () => {
      root.style.overflow = previous.overflow;
      root.style.paddingRight = previous.padding;
    };
  }, [isOpen]);

  // Cambiar de página (incluido el botón atrás) cierra el panel.
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    // Sin esperar la animación: mientras el <dialog> sigue abierto, la página nueva no acepta toques ni teclado.
    if (dialogRef.current?.open) dialogRef.current.close();
    closeRef.current();
  }, [pathname]);

  const keepFocusInside = (event) => {
    if (event.key !== 'Tab') return;
    const focusable = [...dialogRef.current.querySelectorAll('a[href], button:not([disabled])')];
    const first = focusable[0];
    const last = focusable.at(-1);
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === titleRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="cart-drawer-title"
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClose={() => { if (isOpen) close(); }}
      onKeyDown={keepFocusInside}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none cursor-auto overflow-hidden bg-transparent p-0 text-white backdrop:bg-transparent"
    >
      <div
        aria-hidden="true"
        onClick={close}
        className={cn('absolute inset-0 bg-black/75 transition-opacity duration-300 motion-reduce:transition-none', shown ? 'opacity-100' : 'opacity-0')}
      />
      <div
        ref={panelRef}
        className={cn(
          'absolute inset-y-0 right-0 flex w-full max-w-[460px] flex-col border-l border-white/20 bg-black transition-transform ease-out motion-reduce:transition-none',
          shown ? 'translate-x-0 duration-300' : 'translate-x-full duration-[250ms]',
        )}
      >
        <header className="flex items-center justify-between gap-4 px-5 pb-3 pt-5 sm:px-7">
          <h2 ref={titleRef} id="cart-drawer-title" tabIndex={-1} className="text-3xl font-black uppercase tracking-tighter outline-none">
            {t('Tu carrito', 'Your cart')}
            {count > 0 && <span className="text-neon-blue"> ({count})</span>}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label={t('Cerrar el carrito', 'Close cart')}
            className={cn('-mr-2 flex h-12 w-12 items-center justify-center rounded-full hover:bg-white/10', FOCUS)}
          >
            <X size={24} aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-4 sm:px-7">
          {items.length === 0 && (
            <div className="py-10">
              <p className="text-2xl font-bold leading-tight">{t('Todavía no eliges ninguna obra.', 'You haven’t picked a piece yet.')}</p>
              <p className="mt-3 text-base text-white/75">{t('Agrega la que te guste y la verás aquí.', 'Add one you like and you’ll see it here.')}</p>
            </div>
          )}
          <CartLines key={isOpen ? 'open' : 'closed'} onNavigate={close} />
        </div>

        <footer className="border-t border-white/20 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:px-7">
          {items.length > 0 ? (
            <>
              <Descuentos lines={lines} />
              <p className="flex items-baseline justify-between gap-4">
                <span className="text-base">Total</span>
                <span className="text-3xl font-black tabular-nums tracking-tight">${formatNumber(total)} <span className="text-base font-bold">MXN</span></span>
              </p>
              <p className="mt-1 text-sm text-white/75">
                {DELIVERY.home[lang].title}. {DELIVERY.home[lang].note}. {DELIVERY.shipping[lang].title}: {DELIVERY.shipping[lang].note}.
              </p>
              {needsDeposit(lines) && (
                <p className="mt-2 text-base font-bold">
                  {t('Las piezas grandes se piden con 50% de anticipo', 'Large pieces need a 50% deposit')}: ${formatNumber(depositAmount(lines))} MXN
                </p>
              )}
              <Link
                href="/carrito/"
                onClick={close}
                className={cn('mt-4 flex min-h-14 items-center justify-center rounded-2xl bg-white px-6 text-lg font-bold text-black transition-colors hover:bg-neon-blue', FOCUS)}
              >
                {t('Terminar mi pedido', 'Finish my order')}
              </Link>
              <button type="button" onClick={close} className={cn('mt-1 min-h-12 w-full text-base font-bold underline-offset-4 hover:underline', FOCUS)}>
                {t('Seguir viendo', 'Keep browsing')}
              </button>
            </>
          ) : (
            <Link
              href="/obras/"
              onClick={close}
              className={cn('flex min-h-14 items-center justify-center rounded-2xl bg-white px-6 text-lg font-bold text-black transition-colors hover:bg-neon-blue', FOCUS)}
            >
              {t('Ver las obras', 'See the pieces')}
            </Link>
          )}
        </footer>
      </div>
    </dialog>
  );
}
