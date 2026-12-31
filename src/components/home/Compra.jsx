'use client';

import Link from 'next/link';
import { useState } from 'react';
import { DELIVERY_DAYS, ORDER_DAYS, SHIPPING } from '@/config/store';
import { useT } from '@/contexts/LanguageContext';
import { cn, formatNumber } from '@/lib/utils';
import Particulas from './Particulas';
import { container, focusRing, primaryButton, sectionTitle } from './ui';

/** De elegir a recibir, en tres pasos. La figura de partículas cambia con el paso que se abre. */
export default function Compra() {
  const t = useT();
  const [open, setOpen] = useState('eye');
  const free = formatNumber(SHIPPING.freeOver);
  const steps = [
    ['eye', t('La ves en tu pared', 'You see it on your wall'),
      t('Cuélgala a su tamaño real en una sala en 3D o sobre una foto de tu casa. Cuando te guste, la agregas al carrito.', 'Hang it at its real size in a 3D room or over a photo of your home. When you like it, add it to the cart.'),
      '/arma-tu-pared/', t('Verla en mi pared', 'See it on my wall')],
    ['chat', t('Mandas tu pedido', 'You send your order'),
      t('Se abre WhatsApp con el mensaje ya escrito. Por ahí acordamos el pago: transferencia, o efectivo al recibirlo en la ciudad de Chihuahua.', 'WhatsApp opens with the message already written. We agree on payment there: bank transfer, or cash on delivery in Chihuahua city.'),
      '/support/', t('Resolver una duda', 'Get an answer')],
    ['truck', t('Llega hasta tu puerta', 'It comes to your door'),
      t(`En la ciudad de Chihuahua, en ${DELIVERY_DAYS.es} si la obra ya está impresa. Las que van sobre pedido se imprimen en tu medida y están listas en ${ORDER_DAYS.es}.`, `In Chihuahua city, in ${DELIVERY_DAYS.en} if the piece is already printed. Made-to-order pieces are printed in your size and ready in ${ORDER_DAYS.en}.`),
      '/support/#entrega', t('Cómo entregamos', 'How we deliver')],
  ];

  return (
    <section aria-labelledby="titulo-comprar" className="bg-black py-16 sm:py-24">
      <div className={cn(container, 'grid items-center gap-8 lg:grid-cols-2 lg:gap-20')}>
        <Particulas shape={open} className="aspect-[2/1] w-full sm:aspect-[4/3]" />
        <div>
          <h2 id="titulo-comprar" className={sectionTitle}>{t('Comprar es así de fácil', 'Buying is this easy')}</h2>
          <ol className="mt-8 border-t border-white/20">
            {steps.map(([id, title, text, href, action], i) => (
              <li key={id} className="border-b border-white/20">
                <h3>
                  <button
                    type="button" aria-expanded={open === id} aria-controls={`paso-${id}`} onClick={() => setOpen(id)}
                    className={cn('flex min-h-[4.25rem] w-full items-center gap-4 text-left text-2xl font-black tracking-tight transition-colors sm:text-3xl', open === id ? 'text-[#00ffff]' : 'text-white/75 hover:text-white', focusRing)}
                  >
                    <span className="w-8 shrink-0 text-4xl tracking-tighter text-[#ff00ff] sm:text-5xl">{i + 1}</span>{title}
                  </button>
                </h3>
                <div id={`paso-${id}`} hidden={open !== id} className="pb-5 pl-12">
                  <p className="max-w-[34rem] text-lg leading-relaxed text-white/85">{text}</p>
                  <Link href={href} className={cn('mt-2 inline-flex min-h-11 items-center text-lg font-bold underline decoration-[#00ffff] decoration-2 underline-offset-4 hover:text-[#00ffff]', focusRing)}>{action}</Link>
                </div>
              </li>
            ))}
          </ol>
          {/* El costo de envío siempre a la vista: es lo que más frena una compra. */}
          <p className="mt-6 text-lg leading-relaxed">
            <strong className="font-black">{t('Envío gratis en la ciudad de Chihuahua.', 'Free delivery in Chihuahua city.')}</strong>{' '}
            {t(`Al resto de México, $${SHIPPING.perPiece} por pieza, y gratis si tus obras suman más de $${free}.`, `To the rest of Mexico, $${SHIPPING.perPiece} MXN per piece, and free when your pieces add up to more than $${free} MXN.`)}
          </p>
          <Link href="/obras/" className={cn(primaryButton, 'mt-6 w-full sm:w-auto')}>{t('Elegir mi obra', 'Choose my artwork')}</Link>
        </div>
      </div>
    </section>
  );
}
