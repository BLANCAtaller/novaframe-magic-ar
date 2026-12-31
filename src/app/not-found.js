'use client';

import Link from 'next/link';
import { useT } from '@/contexts/LanguageContext';
import TituloNeon from '@/components/obras/TituloNeon';

export default function NotFound() {
  const t = useT();
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:py-32">
      <TituloNeon>{t('Aquí no hay cuadro', 'No art on this wall')}</TituloNeon>
      <p className="mt-6 max-w-prose text-lg text-white/80">
        {t(
          'Esta página no existe o la pieza ya se vendió. Las que siguen disponibles están en Obras.',
          'This page does not exist, or the piece has been sold. Everything still available is under Artwork.',
        )}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/obras/" className="inline-flex min-h-12 items-center rounded-2xl bg-neon-blue px-6 text-base font-extrabold text-black hover:bg-white">
          {t('Ver las obras', 'See the artwork')}
        </Link>
        <Link href="/" className="inline-flex min-h-12 items-center rounded-2xl border border-white/40 px-6 text-base font-bold text-white hover:border-white">
          {t('Ir al inicio', 'Go to home')}
        </Link>
      </div>
    </div>
  );
}
