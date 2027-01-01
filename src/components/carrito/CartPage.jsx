'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useCart } from '@/contexts/CartContext';
import { useT } from '@/contexts/LanguageContext';
import { PIECES, findPiece } from '@/data/catalog';
import { lineKey } from '@/lib/cart';
import { ORDER_KEY, parseOrder, sameLines } from '@/lib/pedido';
import { forgetPhotos } from '@/lib/mis-fotos';
import { saveOrder } from '@/lib/orders';
import { cn } from '@/lib/utils';
import { FOCUS } from './CartLines';
import CheckoutForm from './CheckoutForm';
import { OrderDone, OrderPending } from './OrderSteps';

function writeOrder(order) {
  try {
    if (order) localStorage.setItem(ORDER_KEY, JSON.stringify(order));
    else localStorage.removeItem(ORDER_KEY);
  } catch {
    // Sin almacenamiento: el pedido sigue vivo mientras no se cierre la página.
  }
}

/** Carrito → datos → "falta enviar" → gracias. El paso sale de los datos guardados, así
 *  que sobrevive cuando el teléfono cierra la pestaña al pasar a WhatsApp. */
export default function CartPage() {
  const t = useT();
  const { ready, lines, clear, setQuantity } = useCart();
  const [order, setOrder] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [finished, setFinished] = useState(null);

  useEffect(() => {
    try { setOrder(parseOrder(localStorage.getItem(ORDER_KEY))); } catch { /* sin almacenamiento */ }
    setLoaded(true);
  }, []);

  const updateOrder = (next) => { writeOrder(next); setOrder(next); };

  /** Corre dentro del toque que abre WhatsApp: nada aquí puede esperar. */
  const openOrder = (next) => {
    const isNew = order?.folio !== next.folio;
    const sent = { ...next, saved: 'sent' };
    writeOrder(sent);
    // Se marca como enviado antes de saber el resultado: reabrir no puede duplicarlo.
    if (isNew || order.saved === 'failed') {
      saveOrder({ lines: next.lines, customer: next.customer, folio: next.folio }).then((ok) => {
        if (ok) return;
        setOrder((current) => {
          if (current?.folio !== next.folio) return current;
          const failed = { ...current, saved: 'failed' };
          writeOrder(failed);
          return failed;
        });
      });
    }
    // La pantalla cambia después del toque: quitar el enlace antes podría cancelar su apertura.
    setTimeout(() => { setOrder(sent); setEditing(false); window.scrollTo({ top: 0, behavior: 'instant' }); }, 0);
  };

  const finish = () => {
    setFinished(order);
    updateOrder(null);
    clear();
    forgetPhotos();
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  let content;
  if (!ready || !loaded) {
    content = <p className="min-h-[60vh] py-20 text-lg text-white/75">{t('Abriendo tu carrito…', 'Opening your cart…')}</p>;
  } else if (finished && lines.length === 0) {
    content = <OrderDone order={finished} />;
  } else if (order && !editing && sameLines(order.lines, lines)) {
    content = <OrderPending order={order} onOpen={() => openOrder(order)} onEdit={() => setEditing(true)} onSent={finish} />;
  } else if (lines.length === 0) {
    content = <EmptyCart />;
  } else {
    content = (
      <CheckoutForm
        previous={order}
        onOpen={openOrder}
        onPreviousSent={() => {
          // Ese pedido ya salió: se descuenta lo que llevaba y se queda lo que se agregó después.
          order.lines.forEach((sent) => {
            const current = lines.find((l) => lineKey(l) === lineKey(sent));
            if (current) setQuantity(lineKey(sent), current.quantity - sent.quantity);
          });
          updateOrder(null);
        }}
        onForget={() => updateOrder(null)}
      />
    );
  }

  return <div className="mx-auto w-full max-w-6xl px-5 pb-28 pt-8 sm:px-8 sm:pt-12">{content}</div>;
}

function EmptyCart() {
  const t = useT();
  const { add, lastRemoved } = useCart();
  return (
    <div>
      <h1 className="max-w-4xl text-[clamp(2.75rem,11vw,7rem)] font-black uppercase leading-[0.9] tracking-tighter">
        {t('Tu pared sigue en blanco', 'Your wall is still blank')}
      </h1>
      <p className="mt-6 max-w-xl text-lg text-white/80">
        {t('Todavía no hay obras en tu carrito. Elige una de estas o mándanos tu foto.', 'There’s nothing in your cart yet. Pick one of these or send us your photo.')}
      </p>
      {lastRemoved && (
        <p role="status" className="mt-6 text-lg">
          {t('Quitaste', 'You removed')} {findPiece(lastRemoved.slug).name}.{' '}
          <button type="button" autoFocus onClick={() => add(lastRemoved)} className={cn('min-h-11 px-1 font-bold text-neon-blue underline underline-offset-4', FOCUS)}>
            {t('Deshacer', 'Undo')}
          </button>
        </p>
      )}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/obras/" className={cn('flex min-h-14 items-center justify-center rounded-2xl bg-white px-8 text-lg font-bold text-black transition-colors hover:bg-neon-blue', FOCUS)}>
          {t('Ver las obras', 'See the pieces')}
        </Link>
        <Link href="/tu-foto/" className={cn('flex min-h-14 items-center justify-center rounded-2xl border border-white/50 px-8 text-lg font-bold transition-colors hover:border-neon-blue hover:text-neon-blue', FOCUS)}>
          {t('Usar mi foto', 'Use my photo')}
        </Link>
      </div>
      <ul className="mt-14 grid grid-cols-3 items-end gap-4 sm:gap-8">
        {PIECES.slice(0, 3).map((piece) => (
          <li key={piece.slug}>
            <Link href={`/obra/${piece.slug}/`} className={cn('group relative block', FOCUS)}>
              <div aria-hidden="true" className="absolute inset-4 opacity-40 blur-3xl transition-opacity duration-300 group-hover:opacity-80" style={{ background: piece.accent }} />
              <img src={piece.thumb} alt={piece.name} width={300} height={400} className="relative aspect-[3/4] w-full object-cover" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
