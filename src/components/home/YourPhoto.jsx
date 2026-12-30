'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useT } from '@/contexts/LanguageContext';
import { CUSTOM_PIECE, dimensionsOf, lowestPrice, priceOf, sizeLabel } from '@/data/catalog';
import { cn, formatNumber } from '@/lib/utils';
import { bodyText, container, focusRing, primaryButton, sectionTitle } from './ui';

// Muestra de tamaños bien distintos entre sí; la lista completa está en /tu-foto/.
const SHOWN = ['30x40cm', '50x70cm', '60x90cm', '80x100cm', '100x140cm'].filter((size) => priceOf(CUSTOM_PIECE, size));
const largest = dimensionsOf(CUSTOM_PIECE, SHOWN.at(-1));

export default function YourPhoto() {
  const t = useT();
  const [size, setSize] = useState('60x90cm');
  const chosen = dimensionsOf(CUSTOM_PIECE, size);

  return (
    <section aria-labelledby="titulo-foto" className="bg-black py-16 sm:py-24">
      <div className={cn(container, 'grid items-center gap-12 lg:grid-cols-2 lg:gap-20')}>
        <div>
          <h2 id="titulo-foto" className={sectionTitle}>{t('Tu foto también es arte', 'Your photo is art too')}</h2>
          <p className={cn(bodyText, 'mt-6')}>{t(CUSTOM_PIECE.description.es, CUSTOM_PIECE.description.en)}</p>
          <p className="mt-6 text-lg font-bold sm:text-xl">
            {t('Desde', 'From')} ${formatNumber(lowestPrice(CUSTOM_PIECE))} MXN, {t(`en ${CUSTOM_PIECE.sizes.length} medidas`, `in ${CUSTOM_PIECE.sizes.length} sizes`)}
          </p>
          <p className="mt-6 text-4xl font-black tabular-nums tracking-tight" aria-live="polite">
            ${formatNumber(priceOf(CUSTOM_PIECE, size))} <span className="text-lg font-bold">MXN</span>
            <span className="mt-1 block text-base font-normal tracking-normal text-white/80">{sizeLabel(CUSTOM_PIECE, size)}</span>
          </p>
          <Link href={`/tu-foto/?medida=${size}`} className={cn(primaryButton, 'mt-8 w-full sm:w-auto')}>{t('Hacer un cuadro con mi foto', 'Turn my photo into a print')}</Link>
        </div>

        <div role="group" aria-label={t('Compara medidas', 'Compare sizes')} className="relative mx-auto w-full max-w-[25rem]" style={{ aspectRatio: `${largest.width} / ${largest.height}` }}>
          {/* A escala entre sí. La más grande va al fondo para que todas se puedan tocar. */}
          {[...SHOWN].reverse().map((option) => {
            const { width, height } = dimensionsOf(CUSTOM_PIECE, option);
            const on = option === size;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={on}
                onClick={() => setSize(option)}
                className={cn(
                  'absolute bottom-0 left-0 border-2 bg-black transition-colors',
                  on ? 'border-white/40 text-white' : 'border-white/40 text-white/80 hover:border-white hover:text-white',
                  focusRing,
                )}
                style={{ width: `${(width / largest.width) * 100}%`, height: `${(height / largest.height) * 100}%` }}
              >
                <span className="absolute right-2 top-2 text-sm font-bold leading-tight tabular-nums">{width} × {height}</span>
              </button>
            );
          })}
          {/* Encima de todas y sin estorbar los toques: así la elegida se ve completa. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 border-[3px] border-[#00ffff] bg-gradient-to-br from-[#00ffff]/40 via-white/10 to-[#ff00ff]/50"
            style={{ width: `${(chosen.width / largest.width) * 100}%`, height: `${(chosen.height / largest.height) * 100}%` }}
          />
        </div>
      </div>
    </section>
  );
}
