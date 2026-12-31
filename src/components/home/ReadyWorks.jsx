'use client';

import Link from 'next/link';
import ObraCard from '@/components/obras/ObraCard';
import { useT } from '@/contexts/LanguageContext';
import { PIECES } from '@/data/catalog';
import { FEATURED } from '@/data/portada';
import { cn } from '@/lib/utils';
import { bodyText, container, primaryButton, sectionTitle } from './ui';

/** Una probada de la tienda; el resto se ve en /obras/. */
export default function ReadyWorks() {
  const t = useT();
  return (
    <section aria-labelledby="titulo-listas" className="bg-black py-16 sm:py-24">
      <div className={container}>
        <h2 id="titulo-listas" className={sectionTitle}>{t('¿Cuál va a despertar en tu casa?', 'Which one will wake up in your home?')}</h2>
        <p className={cn(bodyText, 'mt-5')}>
          {t('Estas cuatro se mueven con la cámara de tu teléfono. Toca tu favorita para verla de cerca.', 'These four move with your phone camera. Tap your favorite for a closer look.')}
        </p>
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 lg:gap-x-8">
          {FEATURED.map((piece) => (
            <li key={piece.slug} className="min-w-0"><ObraCard piece={piece} className="h-full" /></li>
          ))}
        </ul>
        <Link href="/obras/" className={cn(primaryButton, 'mt-10 w-full sm:w-auto')}>
          {t(`Ver las ${PIECES.length} obras`, `See all ${PIECES.length} artworks`)}
        </Link>
      </div>
    </section>
  );
}
