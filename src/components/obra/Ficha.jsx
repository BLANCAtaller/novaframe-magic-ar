'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, MessageCircle, Minus, Plus, Share2 } from 'lucide-react';
import AddToCartButton from '@/components/carrito/AddToCartButton';
import ObraCard from '@/components/obras/ObraCard';
import { DELIVERY, DEPOSIT_SIZES, ORDER_DAYS, PAYMENT } from '@/config/store';
import { useLang, useT } from '@/contexts/LanguageContext';
import { finishPrice } from '@/config/acabados';
import { PIECES, defaultSize, findPiece, isReady, needsCheck, priceOf, sizeLabel, sizesToTry } from '@/data/catalog';
import { shareLink } from '@/lib/compartir';
import { NOVAFRAME_WHATSAPP } from '@/lib/phone';
import { cn, formatNumber } from '@/lib/utils';
import Acabados from './Acabados';
import EnvioPorCP from './EnvioPorCP';
import SizePicker from './SizePicker';
import Visor from './Visor';

const FOCUS = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-white';
const MAX_QUANTITY = 20; // el mismo tope que aplica el carrito

/** Cuatro obras para seguir viendo, empezando por la que sigue en el catálogo. */
function others(piece) {
  const i = PIECES.findIndex((p) => p.slug === piece.slug);
  return [...PIECES.slice(i + 1), ...PIECES.slice(0, i)].slice(0, 4);
}

export default function Ficha({ slug }) {
  const t = useT();
  const { lang } = useLang();
  const l = lang === 'EN' ? 'en' : 'es';
  const piece = findPiece(slug);
  const [size, setSize] = useState(defaultSize(piece));
  const [quantity, setQuantity] = useState(1);
  const [view, setView] = useState('obra');
  const [shared, setShared] = useState('');
  const [frame, setFrame] = useState('none');
  const [light, setLight] = useState('none');
  const finish = useMemo(() => ({ frame, light }), [frame, light]);

  const isStock = piece.type === 'stock';
  const isOrder = !isReady(piece, size);
  const check = needsCheck(piece, size);
  const otherSizes = sizesToTry(piece).filter((s) => !s.ready);
  const cropped = sizesToTry(piece).find((s) => s.size === size)?.crop;
  const price = priceOf(piece, size) + finishPrice({ size, ...finish });
  const total = price * quantity;
  const label = sizeLabel(piece, size);
  const question = t(
    `Hola, me interesa el cuadro "${piece.name}" (${label}, $${formatNumber(priceOf(piece, size))}). Tengo una duda: `,
    `Hi, I'm interested in "${piece.name}" (${label}, $${formatNumber(priceOf(piece, size))} MXN). I have a question: `,
  );
  const chooseSize = (next) => {
    setSize(next);
    // En computadora la sala está a un lado y se ve el cambio. En teléfono quedó arriba,
    // fuera de vista: cambiarla solo movería la página bajo el dedo.
    if (window.matchMedia('(min-width: 1024px)').matches) setView('espacio');
  };

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}`;
    setShared(await shareLink({ title: piece.name, text: t(`Mira este cuadro: ${piece.name}`, `Look at this artwork: ${piece.name}`), url }));
  };

  const steps = [
    t('Agregas la obra al carrito y dejas tu nombre y teléfono.', 'Add the artwork to your cart and leave your name and phone.'),
    t('Se abre WhatsApp con tu pedido ya escrito. Solo lo envías.', 'WhatsApp opens with your order already written. Just send it.'),
    isOrder
      ? t('Por ahí acordamos el pago, la fecha y la entrega, y la imprimimos en tu medida.', 'We agree on payment, date and delivery there, then print it in your size.')
      : t('Por ahí acordamos el pago y la entrega.', 'We agree on payment and delivery there.'),
  ];

  return (
    <article className="relative">
      <div className="mx-auto w-full max-w-[96rem] sm:px-8">
        <Link href="/obras/" className={cn('ml-4 inline-flex min-h-12 items-center gap-2 text-base text-white/80 hover:text-white sm:ml-0', FOCUS)}>
          <ArrowLeft size={18} aria-hidden="true" /> {t('Todas las obras', 'All artworks')}
        </Link>

        <div className="lg:grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start lg:gap-12 xl:gap-16">
          <Visor piece={piece} size={size} view={view} onView={setView} onSize={setSize} finish={finish} />

          <div className="px-5 pt-8 sm:px-0 lg:pt-4">
            <h1
              className="text-balance text-[clamp(2.75rem,12vw,4.75rem)] font-black leading-[0.88] tracking-tighter lg:text-[clamp(3.25rem,5vw,5.25rem)] lg:leading-[0.88]"
              style={{ textShadow: '0.035em 0 0 rgba(0,255,255,.55), -0.035em 0 0 rgba(255,0,255,.55)' }}
            >
              {piece.name}
            </h1>
            <p className="mt-5 max-w-[36rem] text-pretty text-lg leading-relaxed text-white/85">{piece.description[l]}</p>

            <div className="mt-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-3" aria-live="polite">
              <p className="text-5xl font-black tracking-tighter tabular-nums">
                ${formatNumber(price)} <span className="text-lg font-bold tracking-normal text-white/75">MXN</span>
              </p>
              <p className="text-lg text-white/85">{label}</p>
            </div>
            <p className="mt-3 flex items-start gap-2.5 text-base text-white/85">
              <span aria-hidden="true" className={cn('mt-[7px] h-2.5 w-2.5 shrink-0 rounded-full', isOrder ? 'border-2 border-neon-pink' : 'bg-neon-blue')} />
              {check && t('En esta medida se imprime sobre pedido. Antes de cobrarte confirmamos por WhatsApp que la imagen queda bien.', 'In this size it is printed to order. Before charging you, we confirm over WhatsApp that the image looks right.')}
              {isOrder && !check && (piece.sizes.length > 1
                ? t(`Sobre pedido: se imprime en lona en la medida que elijas y está lista en ${ORDER_DAYS.es}.`, `Made to order: printed on vinyl in the size you choose and ready in ${ORDER_DAYS.en}.`)
                : t(`Sobre pedido: se imprime en lona en esta medida y está lista en ${ORDER_DAYS.es}.`, `Made to order: printed on vinyl in this size and ready in ${ORDER_DAYS.en}.`))}
              {isOrder && cropped && t(' La imagen se recorta para llenar la medida: mírala en «En tu espacio».', ' The image is cropped to fill the size: see it under “In your room”.')}
              {!isOrder && t('Lista para entregar. Es pieza única, impresa en lona.', 'Ready to deliver. One of a kind, printed on vinyl.')}
            </p>

            {otherSizes.length > 0 && (
              <details className="group mt-6 border-y border-white/20">
                <summary className={cn('flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold hover:text-neon-blue [&::-webkit-details-marker]:hidden', FOCUS)}>
                  {t('Pedirla en otra medida', 'Order it in another size')}
                  <Plus size={20} aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-45 motion-reduce:transition-none" />
                </summary>
                <div className="pb-5">
                  <SizePicker compact piece={piece} sizes={otherSizes.map((s) => s.size)} value={size} onChange={chooseSize} />
                </div>
              </details>
            )}
            {check && (
              <button type="button" onClick={() => { chooseSize(piece.sizes[0]); setQuantity(1); }} className={cn('mt-3 min-h-11 text-left text-base font-bold text-neon-blue underline underline-offset-4', FOCUS)}>
                {isStock
                  ? t(`Volver a la que ya está lista, ${sizeLabel(piece)}`, `Back to the one that is ready, ${sizeLabel(piece)}`)
                  : t(`Volver a ${sizeLabel(piece)}`, `Back to ${sizeLabel(piece)}`)}
              </button>
            )}

            {isOrder && (
              <div className="mt-8">
                {/* Con la sala abierta en teléfono, el selector ya está junto a ella */}
                <div className={cn(view === 'espacio' && 'max-lg:hidden', (isStock || piece.sizes.length < 2) && 'hidden')}>
                  <h2 className="mb-3 text-xl font-black tracking-tight">{t('Elige la medida', 'Choose a size')}</h2>
                  <SizePicker piece={piece} value={size} onChange={chooseSize} />
                </div>
                {DEPOSIT_SIZES.includes(size) && (
                  <p className="mt-3 text-base text-white/80">{t('En esta medida se pide 50% de anticipo.', 'This size requires a 50% deposit.')}</p>
                )}
                <div className="mt-6 flex items-center justify-between gap-4">
                  <span id="cantidad" className="text-xl font-black tracking-tight">{t('Cantidad', 'Quantity')}</span>
                  <div role="group" aria-labelledby="cantidad" className="flex items-center rounded-2xl border-2 border-white/20">
                    <button type="button" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)} aria-label={t('Quitar uno', 'Remove one')} className={cn('grid h-12 w-12 place-items-center hover:text-neon-blue disabled:text-white/40', FOCUS)}><Minus size={18} aria-hidden="true" /></button>
                    <output className="w-9 text-center text-lg font-bold tabular-nums">{quantity}</output>
                    <button type="button" disabled={quantity >= MAX_QUANTITY} onClick={() => setQuantity(quantity + 1)} aria-label={t('Agregar uno', 'Add one')} className={cn('grid h-12 w-12 place-items-center hover:text-neon-blue disabled:text-white/40', FOCUS)}><Plus size={18} aria-hidden="true" /></button>
                  </div>
                </div>
              </div>
            )}

            <details className="group/acabados mt-6 border-y border-white/20">
              <summary className={cn('flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold hover:text-neon-blue [&::-webkit-details-marker]:hidden', FOCUS)}>
                {t('Ponle marco y luz', 'Add a frame and light')}
                <Plus size={20} aria-hidden="true" className="shrink-0 transition-transform group-open/acabados:rotate-45 motion-reduce:transition-none" />
              </summary>
              <div className="pb-6 pt-2">
                <Acabados size={size} frame={frame} light={light} onFrame={setFrame} onLight={setLight} />
              </div>
            </details>

            {/* En teléfono compra la barra de abajo; dos botones iguales estorban */}
            <AddToCartButton slug={slug} size={size} quantity={quantity} extras={finish} className="mt-8 hidden min-h-[60px] w-full text-lg lg:inline-flex">
              {quantity > 1 ? t(`Agregar ${quantity} al carrito, $${formatNumber(total)}`, `Add ${quantity} to cart, $${formatNumber(total)}`) : null}
            </AddToCartButton>
            <a
              href={`https://wa.me/${NOVAFRAME_WHATSAPP}?text=${encodeURIComponent(question)}`}
              target="_blank" rel="noopener noreferrer"
              className={cn('mt-8 flex min-h-[52px] items-center justify-center gap-3 rounded-2xl border-2 border-white/30 px-6 text-base font-bold transition-colors hover:border-[#25d366] hover:text-[#25d366] lg:mt-3', FOCUS)}
            >
              <MessageCircle size={20} aria-hidden="true" /> {t('Preguntar por esta obra', 'Ask about this artwork')}
            </a>
            <button
              type="button" onClick={share}
              className={cn('mt-3 flex min-h-[52px] w-full items-center justify-center gap-3 rounded-2xl px-6 text-base font-bold text-white/85 underline-offset-4 transition-colors hover:text-neon-blue hover:underline', FOCUS)}
            >
              <Share2 size={20} aria-hidden="true" /> {t('Compartir esta obra', 'Share this artwork')}
            </button>
            <p role="status" className="text-center text-base text-white/85 empty:hidden">
              {shared === 'copied' && t('Enlace copiado. Pégalo en un mensaje.', 'Link copied. Paste it in a message.')}
              {shared === 'failed' && t('No se pudo compartir. Copia la dirección de tu navegador.', 'Could not share. Copy the address from your browser.')}
            </p>

            <section className="mt-10 border-t border-white/20 pt-6">
              <h2 className="mb-2 text-xl font-black tracking-tight">{t('Entrega y pago', 'Delivery and payment')}</h2>
              <EnvioPorCP line={{ slug, size, quantity, ...finish }} ready={!isOrder} check={check} />
              <dl className="mt-6 space-y-3 text-base">
                {[DELIVERY.home, DELIVERY.shipping].map((option) => (
                  <div key={option.id}>
                    <dt className="font-bold">{option[l].title}</dt>
                    <dd className="text-white/80">{option[l].note}</dd>
                  </div>
                ))}
                <div>
                  <dt className="font-bold">{t('Pago', 'Payment')}</dt>
                  <dd className="text-white/80">{PAYMENT[l]}</dd>
                </div>
              </dl>
            </section>

            <section className="mt-8 border-t border-white/20 pt-6">
              <h2 className="text-xl font-black tracking-tight">{t('Qué pasa después', 'What happens next')}</h2>
              <ol className="mt-3 space-y-3 text-base text-white/85">
                {steps.map((step, i) => (
                  <li key={step} className="flex gap-4"><span aria-hidden="true" className="w-4 shrink-0 font-black text-neon-blue">{i + 1}</span>{step}</li>
                ))}
              </ol>
            </section>
          </div>
        </div>

        <section aria-labelledby="mas-obras" className="px-4 pb-16 pt-20 sm:px-0 lg:pt-28">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 px-1">
            <h2 id="mas-obras" className="text-balance text-4xl font-black leading-[0.92] tracking-tighter sm:text-6xl">{t('Más para tu pared', 'More for your wall')}</h2>
            <Link href={`/arma-tu-pared/?obras=${slug}:${size}`} className={cn('inline-flex min-h-[52px] items-center rounded-2xl border-2 border-neon-blue px-6 text-base font-bold text-neon-blue transition-colors hover:bg-neon-blue hover:text-black', FOCUS)}>
              {t('Combinarla en una pared', 'Combine it on a wall')}
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-y-10 lg:grid-cols-4">
            {others(piece).map((other) => <ObraCard key={other.slug} piece={other} />)}
          </div>
        </section>
      </div>

      {/* sticky y no fixed: al terminar la ficha se queda en su lugar y no tapa el pie */}
      <div className="sticky bottom-0 z-30 flex items-center justify-between gap-3 border-t border-white/20 bg-black/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:hidden">
        <p className="min-w-0 leading-tight">
          <span className="block whitespace-nowrap text-2xl font-black tracking-tighter tabular-nums">${formatNumber(total)} <span className="text-sm font-bold tracking-normal text-white/75">MXN</span></span>
          <span className="block whitespace-nowrap text-sm text-white/80">{quantity > 1 && `${quantity} × `}{label}</span>
        </p>
        <AddToCartButton slug={slug} size={size} quantity={quantity} extras={finish} className="shrink-0 gap-2 px-4" />
      </div>
    </article>
  );
}
