'use client';

import Link from 'next/link';
import { useT } from '@/contexts/LanguageContext';
import { DELIVERY } from '@/config/store';
import { cn } from '@/lib/utils';
import { container, primaryButton, sectionTitle } from './ui';

export default function HowToBuy() {
  const t = useT();
  const steps = [
    [t('Eliges', 'You choose'), t('Agrega al carrito las obras y medidas que quieras.', 'Add the artworks and sizes you want to the cart.')],
    [t('Mandas tu pedido', 'You send your order'), t('Se abre WhatsApp con el mensaje ya escrito. Solo lo envías.', 'WhatsApp opens with the message already written. You just send it.')],
    [t('Nos ponemos de acuerdo', 'We work out the details'), t('Por el mismo chat acordamos la entrega y el pago.', 'We agree on delivery and payment in the same chat.')],
  ];

  return (
    <section aria-labelledby="titulo-comprar" className="bg-black py-16 sm:py-24">
      <div className={container}>
        <h2 id="titulo-comprar" className={sectionTitle}>{t('Comprar es así de fácil', 'Buying is this easy')}</h2>
        <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          {steps.map(([title, text], i) => (
            <li key={title} className="flex gap-5 md:block">
              <span aria-hidden="true" className="w-12 shrink-0 text-6xl font-black leading-[0.8] tracking-tighter text-[#ff00ff] md:mb-6 md:block md:w-auto md:text-8xl">{i + 1}</span>
              <div>
                <h3 className="text-2xl font-black tracking-tight">{title}</h3>
                <p className="mt-2 max-w-[24rem] text-base leading-relaxed text-white/80">{text}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-16 grid gap-8 border-t border-white/20 pt-8 md:grid-cols-[1fr_1fr_auto] md:items-center">
          {[DELIVERY.home, DELIVERY.shipping].map((option) => {
            const text = t(option.es, option.en);
            return (
              <div key={option.id}>
                <h3 className="text-lg font-bold">{text.title}</h3>
                <p className="mt-1 text-base text-white/80">{text.note}</p>
              </div>
            );
          })}
          <Link href="/obras/" className={cn(primaryButton, 'w-full md:w-auto')}>{t('Elegir mi obra', 'Choose my artwork')}</Link>
        </div>
      </div>
    </section>
  );
}
