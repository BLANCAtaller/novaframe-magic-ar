'use client';

import { GAME_DISCOUNT } from '@/config/store';
import { useT } from '@/contexts/LanguageContext';
import { gameDiscounts, piecesTotal } from '@/lib/cart';
import { formatNumber } from '@/lib/utils';

const PERCENT = Math.round(GAME_DISCOUNT * 100);

/** Renglones del descuento por juego completo. Sin un juego completo no se dibuja nada. */
export default function Descuentos({ lines }) {
  const t = useT();
  const discounts = gameDiscounts(lines);
  if (!discounts.length) return null;
  const row = 'flex items-baseline justify-between gap-4';
  return (
    <div className="mb-3 space-y-1 text-base tabular-nums text-white/85">
      <p className={row}><span>{t('Por separado', 'Bought separately')}</span><span>${formatNumber(piecesTotal(lines))}</span></p>
      {discounts.map((d) => (
        <p key={d.id} className={`${row} font-bold text-neon-blue`}>
          <span>{t(`Juego ${d.name}, ${PERCENT}% menos`, `${d.name} set, ${PERCENT}% off`)}{d.sets > 1 && ` ×${d.sets}`}</span>
          <span className="whitespace-nowrap">-${formatNumber(d.amount)}</span>
        </p>
      ))}
    </div>
  );
}
