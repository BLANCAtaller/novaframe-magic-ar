'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { defaultSize, dimensionsOf, lowestPrice, sizeLabel } from '@/data/catalog';
import { useLang, useT } from '@/contexts/LanguageContext';
import { cn, formatNumber } from '@/lib/utils';
import Cuadro from './Cuadro';
import { flyToWork } from './vuelo';

export default function ObraCard({ piece, priority = false, className = '' }) {
  const t = useT();
  const { lang } = useLang();
  const router = useRouter();
  const href = `/obra/${piece.slug}/`;
  const isStock = piece.type === 'stock';
  const many = piece.sizes.length > 1;
  const cheapest = lowestPrice(piece);

  return (
    <Link
      href={href}
      onClick={(e) => {
        // Abrir en otra pestaña se queda como en cualquier enlace.
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (flyToWork(router, href, e.currentTarget.querySelector('img'))) e.preventDefault();
      }}
      className={cn(
        'group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-neon-blue focus-visible:ring-offset-4 focus-visible:ring-offset-black',
        className,
      )}
    >
      <Cuadro
        src={piece.thumb}
        alt={piece.description[lang === 'EN' ? 'en' : 'es']}
        accent={piece.accent}
        dimensions={dimensionsOf(piece, defaultSize(piece))}
        priority={priority}
      />
      <div className="px-2 pb-2 sm:px-4">
        <h3 className="text-lg font-black leading-tight tracking-tight text-white decoration-2 underline-offset-4 group-hover:underline sm:text-xl" style={{ textDecorationColor: piece.accent }}>
          {piece.name}
        </h3>
        <p className="mt-1.5 text-sm text-white/70 sm:text-base">
          {many
            ? t(`${piece.sizes.length} medidas a elegir`, `Choose from ${piece.sizes.length} sizes`)
            : sizeLabel(piece)}
        </p>
        <p className="mt-2 text-lg font-bold text-white sm:text-xl">
          {many && <span className="text-sm font-normal text-white/70 sm:text-base">{t('Desde ', 'From ')}</span>}
          ${formatNumber(cheapest)} <span className="text-sm font-normal text-white/70">MXN</span>
        </p>
        <p className="mt-2 flex items-start gap-2 text-sm text-white/80">
          <span aria-hidden="true" className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', isStock ? 'bg-neon-blue' : 'border-2 border-neon-pink')} />
          {isStock ? t('Lista para entregar', 'Ready to deliver') : t('Sobre pedido', 'Made to order')}
        </p>
        {piece.ar && <p className="mt-1 pl-4 text-sm font-bold text-[#ff7bff]">{t('Se mueve con la cámara', 'Moves with the camera')}</p>}
      </div>
    </Link>
  );
}
