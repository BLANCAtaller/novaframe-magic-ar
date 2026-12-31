'use client';

import { useT } from '@/contexts/LanguageContext';
import { cartTotal, needsQuote, orderTotal, shippingCost } from '@/lib/cart';
import { formatNumber } from '@/lib/utils';
import Descuentos from './Descuentos';

/** Total del pedido. Con envío a otra ciudad se desglosa, para que nadie se sorprenda en WhatsApp. */
export default function Totales({ lines, delivery }) {
  const t = useT();
  const shipping = shippingCost(lines, delivery);
  const row = 'flex items-baseline justify-between gap-4';
  return (
    <div aria-live="polite">
      <Descuentos lines={lines} />
      {delivery === 'shipping' && (
        <div className="mb-3 space-y-1 text-base tabular-nums text-white/85">
          <p className={row}><span>{t('Obras', 'Pieces')}</span><span>${formatNumber(cartTotal(lines))}</span></p>
          <p className={row}><span>{t('Envío', 'Shipping')}</span><span>{shipping ? `$${formatNumber(shipping)}` : t('Gratis', 'Free')}</span></p>
        </div>
      )}
      <p className={row}>
        <span className="text-lg">Total</span>
        <span className="text-4xl font-black tabular-nums tracking-tight">
          ${formatNumber(orderTotal(lines, delivery))} <span className="text-lg font-bold">MXN</span>
        </span>
      </p>
      {needsQuote(lines) && (
        <p className="mt-2 text-base text-white/85">{t('Falta sumar lo que se cotiza aparte. Te damos el precio por WhatsApp antes de cobrarte.', 'Items quoted separately are not included yet. We give you the price over WhatsApp before charging you.')}</p>
      )}
    </div>
  );
}
