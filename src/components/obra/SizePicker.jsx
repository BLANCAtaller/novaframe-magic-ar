'use client';

import { useT } from '@/contexts/LanguageContext';
import { dimensionsOf, priceOf, sizeLabel } from '@/data/catalog';
import { cn, formatNumber } from '@/lib/utils';

/** Medidas con su silueta dibujada a la misma escala: se comparan de un vistazo. */
export default function SizePicker({ piece, value, onChange, compact = false }) {
  const t = useT();
  const tallest = Math.max(...piece.sizes.map((s) => dimensionsOf(piece, s).height));
  const widest = Math.max(...piece.sizes.map((s) => dimensionsOf(piece, s).width));
  // --b: tamaño en pantalla del lado mayor de la medida más grande.
  const part = (cm) => `calc(var(--b) * ${(cm / Math.max(tallest, widest)).toFixed(4)})`;

  return (
    <div role="group" aria-label={t(`Medida de ${piece.name}`, `Size of ${piece.name}`)} className={cn('grid gap-2', compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4')}>
      {piece.sizes.map((size) => {
        const { width, height } = dimensionsOf(piece, size);
        const on = size === value;
        return (
          <button
            key={size}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(size)}
            className={cn(
              'flex min-h-14 gap-2.5 rounded-sm border-2 p-2.5 sm:gap-3 sm:p-3 text-left transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white',
              compact ? 'items-center p-2' : 'items-center sm:flex-col sm:items-start lg:flex-row lg:items-center xl:flex-col xl:items-start',
              on ? 'border-neon-blue bg-neon-blue/10' : 'border-white/20 hover:border-white/60',
            )}
          >
            {!compact && (
              <span aria-hidden="true" className="flex shrink-0 items-end [--b:44px] sm:[--b:68px] lg:[--b:52px] xl:[--b:68px]" style={{ height: part(tallest), width: part(widest) }}>
                <span
                  className={cn('block', on ? 'bg-neon-blue' : 'bg-white/35')}
                  style={{ width: part(width), height: part(height) }}
                />
              </span>
            )}
            <span>
              <span className="block whitespace-nowrap text-base font-bold text-white">{sizeLabel(piece, size)}</span>
              <span className="block text-base text-white/75">${formatNumber(priceOf(piece, size))}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
