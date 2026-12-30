'use client';

import Link from 'next/link';
import { useRef } from 'react';
import Capas from '@/components/regalos/Capas';
import { useT } from '@/contexts/LanguageContext';
import { PIECES } from '@/data/catalog';
import { cn } from '@/lib/utils';
import { useInView } from './hooks';
import { bodyText, container, primaryButton, sectionTitle } from './ui';

const PHOTOS = PIECES.slice(0, 3).map((piece) => piece.thumb);

/** El regalo se abre en capas al llegar a la mitad de la pantalla. */
export default function GiftStory() {
  const t = useT();
  const ref = useRef(null);
  const apart = useInView(ref, { margin: '-38% 0px -38% 0px' });
  return (
    <section aria-labelledby="titulo-regalo" className="overflow-x-clip bg-black py-16 sm:py-24">
      <div className={cn(container, 'grid items-center gap-4 lg:grid-cols-2 lg:gap-16')}>
        <div className="lg:order-2">
          <h2 id="titulo-regalo" className={sectionTitle}>{t('Regala su historia', 'Give them their story')}</h2>
          <p className={cn(bodyText, 'mt-6')}>{t('Sus fotos, sus nombres y la canción que se abre al escanear el cuadro. Con luz LED, si quieres.', 'Their photos, their names and the song that opens when the print is scanned. With LED light, if you like.')}</p>
          <Link href="/regalos/" className={cn(primaryButton, 'mt-8 w-full sm:w-auto')}>{t('Armar un regalo', 'Build a gift')}</Link>
        </div>
        <div ref={ref}>
          <Capas photos={PHOTOS} names="A + M" song="" light="rgb" frame="none" apart={apart} label={t('Ejemplo de regalo: collage con iniciales, onda de sonido y luz LED, separado en capas', 'Gift example: collage with initials, sound wave and LED light, pulled apart in layers')} />
        </div>
      </div>
    </section>
  );
}
