'use client';

import { Check, Copy, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { DELIVERY } from '@/config/store';
import { useLang, useT } from '@/contexts/LanguageContext';
import { sizeLabel } from '@/data/catalog';
import { cartTotal, detailLines, needsDeposit, orderMessage } from '@/lib/cart';
import { depositAmount, whatsappUrl } from '@/lib/pedido';
import { NOVAFRAME_WHATSAPP } from '@/lib/phone';
import { cn, formatNumber } from '@/lib/utils';
import { FOCUS, PieceThumb } from './CartLines';
import { DOUBLE_TAP_MS } from './CheckoutForm';

const TITLE = 'max-w-5xl text-[clamp(2.75rem,10vw,6.5rem)] font-black uppercase leading-[0.9] tracking-tighter outline-none';

/** Copia sin depender de navigator.clipboard, que no existe en navegadores viejos o sin https. */
async function copyText(text, fallbackField) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    fallbackField.focus();
    fallbackField.select();
    try { return document.execCommand('copy'); } catch { return false; }
  }
}

function useFocusOnMount() {
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return ref;
}

export function OrderPending({ order, onOpen, onEdit, onSent }) {
  const t = useT();
  const lang = useLang().lang === 'EN' ? 'en' : 'es';
  const titleRef = useFocusOnMount();
  const textRef = useRef(null);
  const [copy, setCopy] = useState('idle');
  // El segundo golpe de un doble toque cae sobre esta pantalla recién puesta: se ignora.
  const lastAction = useRef(0);
  useEffect(() => { lastAction.current = Date.now(); }, []);
  const isDoubleTap = () => Date.now() - lastAction.current < DOUBLE_TAP_MS;

  const items = detailLines(order.lines);
  const text = orderMessage(order);
  const { customer } = order;
  const delivery = DELIVERY[customer.delivery === 'shipping' ? 'shipping' : 'home'];

  const reopen = (event) => {
    if (isDoubleTap()) {
      event.preventDefault();
      return;
    }
    lastAction.current = Date.now();
    onOpen();
  };

  return (
    <>
      <h1 ref={titleRef} tabIndex={-1} className={TITLE}>
        {t('Falta enviar el mensaje en WhatsApp', 'One step left: send the WhatsApp message')}
      </h1>
      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_440px] lg:gap-16">
        <div>
          <p className="max-w-xl text-xl leading-relaxed">
            {t(
              'Tu pedido ya está escrito en el chat. Toca enviar en WhatsApp para que nos llegue; hasta entonces no lo hemos recibido.',
              'Your order is already written in the chat. Tap send in WhatsApp so it reaches us; until then we haven’t received it.',
            )}
          </p>
          {items.some((l) => l.piece.type === 'custom') && (
            <p className="mt-4 max-w-xl text-xl font-bold leading-relaxed">
              {t('Después manda tu foto en ese mismo chat.', 'Then send your photo in that same chat.')}
            </p>
          )}

          <div className="mt-8 flex max-w-xl flex-col gap-3">
            <button
              type="button"
              onClick={() => { if (!isDoubleTap()) onSent(); }}
              className={cn('flex min-h-16 items-center justify-center gap-3 rounded-2xl bg-neon-blue px-6 text-lg font-black text-black transition-colors hover:bg-white', FOCUS)}
            >
              <Check size={24} aria-hidden="true" />
              {t('Ya lo envié', 'I sent it')}
            </button>
            <a
              href={whatsappUrl(NOVAFRAME_WHATSAPP, text)}
              target="_blank"
              rel="noopener"
              onClick={reopen}
              className={cn('flex min-h-14 items-center justify-center gap-3 rounded-2xl border border-white/60 px-6 text-center text-lg font-bold transition-colors hover:border-neon-blue hover:text-neon-blue', FOCUS)}
            >
              <MessageCircle size={22} aria-hidden="true" className="shrink-0" />
              {t('Volver a abrir WhatsApp', 'Open WhatsApp again')}
            </a>
          </div>

          <div className="mt-10 max-w-xl border-t border-white/25 pt-6">
            <p className="text-base text-white/80">
              {t('¿No se abrió? Copia el pedido y mándalo a este número por WhatsApp:', 'Didn’t open? Copy the order and send it to this number on WhatsApp:')}{' '}
              <span className="whitespace-nowrap font-bold text-white">+{NOVAFRAME_WHATSAPP.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3 $4')}</span>
            </p>
            <button
              type="button"
              onClick={async () => setCopy((await copyText(text, textRef.current)) ? 'done' : 'manual')}
              className={cn('mt-2 flex min-h-12 items-center gap-3 text-lg font-bold underline underline-offset-4 hover:text-neon-blue', FOCUS)}
            >
              {copy === 'done' ? <Check size={20} aria-hidden="true" /> : <Copy size={20} aria-hidden="true" />}
              {copy === 'done' ? t('Pedido copiado', 'Order copied') : t('Copiar el pedido', 'Copy the order')}
            </button>
            <p role="status" className={copy === 'manual' ? 'mt-1 text-base' : 'sr-only'}>
              {copy === 'done' && t('Pedido copiado', 'Order copied')}
              {copy === 'manual' && t('Mantén presionado el texto para copiarlo.', 'Press and hold the text to copy it.')}
            </p>
            {/* Fuera de vista hasta que haga falta: también sirve para copiar en navegadores viejos. */}
            <textarea
              ref={textRef}
              readOnly
              value={text}
              rows={10}
              tabIndex={copy === 'manual' ? 0 : -1}
              aria-hidden={copy === 'manual' ? undefined : true}
              aria-label={t('Texto del pedido', 'Order text')}
              className={copy === 'manual' ? 'mt-3 w-full rounded-xl border border-white/40 bg-white/[0.06] p-4 text-base' : 'sr-only'}
            />
          </div>
        </div>

        <section aria-labelledby="pedido-resumen" className="lg:border-l lg:border-white/20 lg:pl-12">
          <h2 id="pedido-resumen" className="text-2xl font-bold tracking-tight">{t('Pedido', 'Order')} <span className="whitespace-nowrap text-neon-blue">{order.folio}</span></h2>
          <ul className="mt-2 divide-y divide-white/15">
            {items.map((line) => (
              <li key={line.key} className="flex items-center gap-4 py-4">
                <PieceThumb piece={line.piece} className="h-20 w-16" />
                <div className="min-w-0 flex-1">
                  <p className="text-base font-bold">{line.piece.name}{line.quantity > 1 && ` ×${line.quantity}`}</p>
                  <p className="text-sm text-white/75">{sizeLabel(line.piece, line.size)}</p>
                </div>
                <span className="text-base font-bold tabular-nums">${formatNumber(line.total)}</span>
              </li>
            ))}
          </ul>
          <p className="flex items-baseline justify-between gap-4 border-t border-white/40 pt-4">
            <span className="text-lg">Total</span>
            <span className="text-3xl font-black tabular-nums tracking-tight">${formatNumber(cartTotal(order.lines))} <span className="text-base font-bold">MXN</span></span>
          </p>
          {customer.delivery === 'shipping' && <p className="mt-1 text-right text-base text-white/80">{t('más el envío, que te cotizamos', 'plus shipping, which we’ll quote')}</p>}
          {needsDeposit(order.lines) && (
            <p className="mt-3 text-base">{t('Anticipo del 50% en piezas grandes', '50% deposit on large pieces')}: ${formatNumber(depositAmount(order.lines))} MXN</p>
          )}
          <div className="mt-6 text-base leading-relaxed text-white/80">
            <p className="break-words">{customer.name}, {customer.phone}</p>
            <p className="break-words">{delivery[lang].title}: {customer.zone}</p>
            {customer.notes && <p className="whitespace-pre-line break-words">{customer.notes}</p>}
          </div>
          {items.some((l) => l.piece.type === 'stock') && (
            <p className="mt-6 text-base text-white/80">{t('Apartamos la pieza cuando confirmemos por WhatsApp.', 'We set the piece aside once we confirm over WhatsApp.')}</p>
          )}
          <button type="button" onClick={onEdit} className={cn('mt-2 min-h-11 text-base font-bold underline underline-offset-4 hover:text-neon-blue', FOCUS)}>
            {t('Cambiar algo del pedido', 'Change something in the order')}
          </button>
        </section>
      </div>
    </>
  );
}

export function OrderDone({ order }) {
  const t = useT();
  const titleRef = useFocusOnMount();

  // Los colores del confeti son los de las obras que eligió.
  useEffect(() => {
    let active = true;
    let confetti;
    import('canvas-confetti').then((module) => {
      if (!active) return;
      confetti = module.default;
      confetti({
        particleCount: 140,
        spread: 100,
        startVelocity: 48,
        origin: { y: 0.55 },
        colors: ['#00ffff', '#ff00ff', ...detailLines(order.lines).map((l) => l.piece.accent)],
        disableForReducedMotion: true,
      });
    }).catch(() => {}); // sin confeti, la pantalla dice lo mismo
    return () => { active = false; confetti?.reset(); };
  }, [order]);

  return (
    <div className="min-h-[60vh]">
      <h1 ref={titleRef} tabIndex={-1} className={cn(TITLE, 'break-words')}>
        {t('Gracias', 'Thank you')}, {order.customer.name.split(' ')[0]}
      </h1>
      <p className="mt-8 max-w-xl text-xl leading-relaxed">
        {t(
          'Cuando leamos tu mensaje te contestamos por WhatsApp para confirmar las piezas y la entrega.',
          'Once we read your message we’ll reply on WhatsApp to confirm the pieces and the delivery.',
        )}
      </p>
      <p className="mt-4 text-xl">{t('Tu folio es', 'Your order number is')} <strong className="whitespace-nowrap text-neon-blue">{order.folio}</strong>.</p>
      <Link href="/obras/" className={cn('mt-10 inline-flex min-h-14 items-center justify-center rounded-2xl bg-white px-8 text-lg font-bold text-black transition-colors hover:bg-neon-blue', FOCUS)}>
        {t('Seguir viendo obras', 'Keep browsing pieces')}
      </Link>
    </div>
  );
}
