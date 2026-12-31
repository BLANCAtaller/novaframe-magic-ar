'use client';

import Link from 'next/link';
import { useState } from 'react';
import { bodyText, container, focusRing, primaryButton, secondaryButton } from '@/components/home/ui';
import { CAMERA } from '@/config/store';
import { useT } from '@/contexts/LanguageContext';
import { lowestPrice } from '@/data/catalog';
import { PHONE } from '@/data/portada';
import { clipOf } from '@/data/vivas';
import { cn, formatNumber } from '@/lib/utils';
import Telefono from './Telefono';

const ALIVE = PHONE.filter((piece) => clipOf(piece.slug));

/** Lo que distingue a NovaFrame, enseñado en vez de contado. */
export default function SeMueve() {
  const t = useT();
  const [slug, setSlug] = useState(ALIVE[0]?.slug);
  const piece = ALIVE.find((p) => p.slug === slug);
  if (!piece) return null;

  return (
    <section
      aria-labelledby="titulo-ar"
      className="overflow-hidden py-16 transition-colors duration-700 sm:py-24"
      style={{ background: `radial-gradient(70% 60% at 70% 45%, color-mix(in srgb, ${piece.accent} 34%, #000), #000)` }}
    >
      <div className={cn(container, 'grid items-center gap-x-14 gap-y-8 lg:grid-cols-[1fr_1.45fr]')}>
        <div className="lg:self-end">
          <h2 id="titulo-ar" className="text-balance text-[3rem] font-black leading-[0.88] tracking-tighter sm:max-w-none sm:text-7xl">
            {t('Abre la cámara y mira tus cuadros cobrar vida', 'Open the camera and watch your pictures come alive')}
          </h2>
          <p className={cn(bodyText, 'mt-5')}>
            {t('Apunta tu teléfono al cuadro y la obra se sale del marco. Pruébalo aquí: elige una y arrastra el teléfono.', 'Point your phone at the picture and the artwork spills out of its frame. Try it here: pick one and drag the phone.')}
          </p>
          {/* En el teléfono va arriba del cuadro: cada obra tiene otra altura y los botones se moverían bajo el dedo. */}
          <div role="group" aria-label={t('Elige un cuadro', 'Choose a picture')} className="mt-7 grid grid-cols-6 gap-2 sm:max-w-md sm:gap-3">
            {ALIVE.map((p) => (
              <button
                key={p.slug} type="button" aria-label={p.name} aria-pressed={p.slug === slug} onClick={() => setSlug(p.slug)}
                className={cn('aspect-square overflow-hidden rounded-xl border-2 transition-opacity', p.slug === slug ? 'border-white' : 'border-transparent opacity-60 hover:opacity-100', focusRing)}
              >
                <img src={p.thumb} alt="" width="120" height="120" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div className="-mx-5 flex items-center sm:mx-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:min-h-[min(84svh,760px)]">
          <Telefono key={slug} piece={piece} clip={clipOf(slug)} />
        </div>

        <div className="lg:self-start">
          <p className="text-lg"><strong className="font-black">{piece.name}</strong>, {t('desde', 'from')} ${formatNumber(lowestPrice(piece))} MXN</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row lg:flex-wrap">
            <Link href={`/obra/${slug}/`} className={primaryButton}>{t('Quiero este cuadro', 'I want this picture')}</Link>
            <a href={CAMERA.url} className={secondaryButton}>{t('Abrir cámara', 'Open camera')}</a>
          </div>
          <p className="mt-5 max-w-[34rem] text-base text-white/75">
            {t('Grabación de la animación real. La cámara reconoce las obras que en la tienda dicen «Se mueve con la cámara».', 'Recording of the real animation. The camera recognizes the works marked “Moves with the camera” in the store.')}
          </p>
        </div>
      </div>
    </section>
  );
}
