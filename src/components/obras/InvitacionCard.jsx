'use client';

import Link from 'next/link';
import { ArrowRight, ImagePlus, LayoutGrid } from 'lucide-react';
import { CUSTOM_PIECE, dimensionsOf } from '@/data/catalog';
import { PRICE_LIST } from '@/config/store';
import { useT } from '@/contexts/LanguageContext';
import { formatNumber } from '@/lib/utils';
import Cuadro from './Cuadro';

const focus = 'outline-none focus-visible:ring-2 focus-visible:ring-neon-blue focus-visible:ring-offset-4 focus-visible:ring-offset-black';

/** Cierra el catálogo: un lienzo vacío para la foto del cliente y el paso a armar la pared. */
export default function InvitacionCard({ className }) {
  const t = useT();
  return (
    <div className={className}>
      <Link href="/tu-foto/" className={`group block rounded-sm ${focus}`}>
        <Cuadro accent={CUSTOM_PIECE.accent} dimensions={dimensionsOf(CUSTOM_PIECE, '50x70cm')}>
          <span className="absolute inset-0 grid place-items-center border-2 border-dashed border-neon-blue bg-black/70 text-neon-blue">
            <ImagePlus aria-hidden="true" className="h-1/3 w-1/3" strokeWidth={1.25} />
          </span>
        </Cuadro>
        <div className="px-2 sm:px-4">
          <h3 className="text-lg font-black leading-tight tracking-tight text-white decoration-neon-blue decoration-2 underline-offset-4 group-hover:underline sm:text-xl">
            {t('Tu foto en un cuadro', 'Your photo as wall art')}
          </h3>
          <p className="mt-1.5 text-sm text-white/70 sm:text-base">{t(`${CUSTOM_PIECE.sizes.length} medidas a elegir`, `Choose from ${CUSTOM_PIECE.sizes.length} sizes`)}</p>
          <p className="mt-2 text-lg font-bold text-white sm:text-xl">
            <span className="text-sm font-normal text-white/70 sm:text-base">{t('Desde ', 'From ')}</span>
            ${formatNumber(Math.min(...Object.values(PRICE_LIST)))} <span className="text-sm font-normal text-white/70">MXN</span>
          </p>
        </div>
      </Link>
      <Link href="/arma-tu-pared/" className={`mx-2 mt-1 flex min-h-11 items-center gap-2 rounded-sm text-sm font-bold text-neon-blue underline-offset-4 hover:underline sm:mx-4 sm:text-base ${focus}`}>
        <LayoutGrid aria-hidden="true" className="h-4 w-4 shrink-0" />
        <span>{t('O arma tu pared', 'Or build your wall')}</span>
        <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
      </Link>
    </div>
  );
}
