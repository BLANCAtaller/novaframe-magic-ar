'use client';

import Link from 'next/link';
import { useState } from 'react';
import { bodyText, container, focusRing, primaryButton, secondaryButton, sectionTitle } from '@/components/home/ui';
import { CAMERA } from '@/config/store';
import { useT } from '@/contexts/LanguageContext';
import { PIECES, lowestPrice } from '@/data/catalog';
import { clipOf } from '@/data/vivas';
import { cn, formatNumber } from '@/lib/utils';
import Telefono from './Telefono';

const ALIVE = PIECES.filter((piece) => clipOf(piece.slug));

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
          <h2 id="titulo-ar" className={sectionTitle}>{t('Un QR para todos tus cuadros', 'One QR for all your pictures')}</h2>
          <p className={cn(bodyText, 'mt-5')}>
            {t('En la pared está quieto. En tu teléfono se sale del marco. Arrastra el teléfono y descúbrelo.', 'On the wall it stays still. On your phone it spills out of the frame. Drag the phone and find out.')}
          </p>
        </div>

        <div className="-mx-5 sm:mx-0 lg:col-start-2 lg:row-span-2 lg:row-start-1"><Telefono key={slug} piece={piece} clip={clipOf(slug)} /></div>

        <div className="lg:self-start">
          <div role="group" aria-label={t('Elige un cuadro', 'Choose a picture')} className="flex gap-3">
            {ALIVE.map((p) => (
              <button
                key={p.slug} type="button" aria-label={p.name} aria-pressed={p.slug === slug} onClick={() => setSlug(p.slug)}
                className={cn('h-16 w-16 overflow-hidden rounded-xl border-2 transition-opacity', p.slug === slug ? 'border-white' : 'border-transparent opacity-60 hover:opacity-100', focusRing)}
              >
                <img src={p.thumb} alt="" width="64" height="64" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
          <p className="mt-4 text-lg"><strong className="font-black">{piece.name}</strong>, {t('desde', 'from')} ${formatNumber(lowestPrice(piece))} MXN</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row lg:flex-wrap">
            <Link href={`/obra/${slug}/`} className={primaryButton}>{t('Quiero este cuadro', 'I want this picture')}</Link>
            <a href={CAMERA.url} className={secondaryButton}>{t('Abrir cámara', 'Open camera')}</a>
          </div>
          <p className="mt-5 max-w-[34rem] text-base text-white/75">
            {t('Grabación de la animación real. Hoy la cámara reconoce tres obras de Van Gogh y La gran ola; las demás de la tienda todavía no.', 'Recording of the real animation. Today the camera recognizes three works by Van Gogh and The Great Wave; the other pieces in the store do not work with it yet.')}
          </p>
        </div>
      </div>
    </section>
  );
}
