'use client';

import Link from 'next/link';
import { useState } from 'react';
import { DELIVERY_DAYS, SHIPPING } from '@/config/store';
import { useT } from '@/contexts/LanguageContext';
import { cn, formatNumber } from '@/lib/utils';
import Particulas from './Particulas';
import { container, focusRing, sectionTitle } from './ui';

/** Las tres dudas antes de comprar. La figura de partículas cambia con la que se abre. */
export default function Promises() {
  const t = useT();
  const [open, setOpen] = useState('truck');
  const items = [
    ['truck', t('Llega hasta tu puerta', 'It comes to your door'),
      t(`Gratis en la ciudad de Chihuahua, en ${DELIVERY_DAYS.es} si la obra ya está impresa. Al resto de México cuesta $${SHIPPING.perPiece} por pieza, y es gratis si tus obras suman más de $${formatNumber(SHIPPING.freeOver)}.`, `Free in Chihuahua city, in ${DELIVERY_DAYS.en} if the piece is already printed. To the rest of Mexico it costs $${SHIPPING.perPiece} MXN per piece, and it is free when your pieces add up to more than $${formatNumber(SHIPPING.freeOver)} MXN.`),
      '/support/#entrega', t('Cómo entregamos', 'How we deliver')],
    ['canvas', t('Impreso en lona', 'Printed on canvas'),
      t('Escoge entre 16 medidas y, si quieres, ponle marco o luz LED. Si tu foto no alcanza para el tamaño, te lo decimos antes de imprimir.', 'Choose from 16 sizes and add a frame or LED light if you like. If your photo is not sharp enough for the size, we tell you before printing.'),
      '/tu-foto/', t('Hacer uno con mi foto', 'Make one with my photo')],
    ['eye', t('Lo ves antes de pedirlo', 'You see it before ordering'),
      t('Cuélgalo a su tamaño real en una sala en 3D o sobre una foto de tu propia pared.', 'Hang it at its real size in a 3D room or over a photo of your own wall.'),
      '/arma-tu-pared/', t('Verlo en mi pared', 'See it on my wall')],
  ];

  return (
    <section aria-labelledby="titulo-promesas" className="border-t border-white/15 bg-black py-16 sm:py-24">
      <div className={cn(container, 'grid items-center gap-8 lg:grid-cols-2 lg:gap-20')}>
        <Particulas shape={open} className="aspect-[4/3] w-full" />
        <div>
          <h2 id="titulo-promesas" className={sectionTitle}>{t('Compra sin dudas', 'Buy without doubts')}</h2>
          <div className="mt-8 border-t border-white/20">
            {items.map(([id, title, text, href, action]) => (
              <div key={id} className="border-b border-white/20">
                <h3>
                  <button
                    type="button" aria-expanded={open === id} aria-controls={`promesa-${id}`} onClick={() => setOpen(id)}
                    className={cn('min-h-[4.25rem] w-full text-left text-2xl font-black tracking-tight transition-colors sm:text-3xl', open === id ? 'text-[#00ffff]' : 'text-white/75 hover:text-white', focusRing)}
                  >{title}</button>
                </h3>
                <div id={`promesa-${id}`} hidden={open !== id} className="pb-5">
                  <p className="max-w-[34rem] text-lg leading-relaxed text-white/85">{text}</p>
                  <Link href={href} className={cn('mt-2 inline-flex min-h-11 items-center text-lg font-bold underline decoration-[#00ffff] decoration-2 underline-offset-4 hover:text-[#00ffff]', focusRing)}>{action}</Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
