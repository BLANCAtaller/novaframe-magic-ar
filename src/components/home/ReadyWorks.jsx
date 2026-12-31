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
        <h2 id="titulo-listas" className={sectionTitle}>{t('Elige la de tu pared', 'Pick one for your wall')}</h2>
        <p className={cn(bodyText, 'mt-5')}>
          {t('Unas ya están impresas y otras las imprimimos en la medida que escojas. Toca la que te guste para verla de cerca.', 'Some are already printed and others we print in the size you choose. Tap the one you like for a closer look.')}
        </p>
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6 lg:gap-x-5">
          {FEATURED.map((piece, i) => (
            // En teléfono bastan cuatro: seis eran casi dos pantallas.
            <li key={piece.slug} className={cn('min-w-0', i > 3 && 'hidden sm:block')}><ObraCard piece={piece} className="h-full" /></li>
          ))}
        </ul>
        <Link href="/obras/" className={cn(primaryButton, 'mt-10 w-full sm:w-auto')}>
          {t(`Ver las ${PIECES.length} obras`, `See all ${PIECES.length} artworks`)}
        </Link>
      </div>
    </section>
  );
}
