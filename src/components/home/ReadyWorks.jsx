'use client';

import Link from 'next/link';
import ObraCard from '@/components/obras/ObraCard';
import { useT } from '@/contexts/LanguageContext';
import { STOCK } from '@/data/catalog';
import { cn } from '@/lib/utils';
import { bodyText, container, secondaryButton, sectionTitle } from './ui';

export default function ReadyWorks() {
  const t = useT();
  if (!STOCK.length) return null;
  return (
    <section aria-labelledby="titulo-listas" className="bg-black py-16 sm:py-24">
      <div className={container}>
        <h2 id="titulo-listas" className={sectionTitle}>{t('Listas para tu pared', 'Ready for your wall')}</h2>
        <p className={cn(bodyText, 'mt-5')}>
          {t('Ya están impresas y hay una de cada una. Toca la que te guste para verla de cerca.', 'Already printed, one of each. Tap the one you like for a closer look.')}
        </p>
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:gap-x-8 lg:gap-y-12">
          {STOCK.map((piece) => (
            <li key={piece.slug} className="min-w-0"><ObraCard piece={piece} className="h-full" /></li>
          ))}
        </ul>
        <Link href="/obras/" className={cn(secondaryButton, 'mt-10 w-full sm:w-auto')}>
          {t('Ver todas las obras', 'See all the artworks')}
        </Link>
      </div>
    </section>
  );
}
