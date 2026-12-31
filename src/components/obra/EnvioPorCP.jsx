'use client';

import { useState } from 'react';
import { DELIVERY_DAYS, ORDER_DAYS, SHIPPING } from '@/config/store';
import { useT } from '@/contexts/LanguageContext';
import { CUSTOM_PIECE } from '@/data/catalog';
import { shippingCost } from '@/lib/cart';
import { deliveryFor, zoneOf } from '@/lib/envio';
import { CUSTOMER_KEY, parseCustomer } from '@/lib/pedido';
import { cn, formatNumber } from '@/lib/utils';

/** Deja elegida la entrega en el carrito, sin tocar lo que el cliente ya haya escrito. */
function rememberDelivery(delivery) {
  try {
    const customer = parseCustomer(localStorage.getItem(CUSTOMER_KEY));
    localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ ...customer, delivery }));
  } catch {
    // Modo privado: en el carrito se elige a mano.
  }
}

/** Cuánto cuesta mandarlo, con el código postal. `line` es la pieza que se está viendo. */
export default function EnvioPorCP({ line, ready, check = false }) {
  const t = useT();
  const [value, setValue] = useState('');
  const [asked, setAsked] = useState(null);
  const zone = asked && zoneOf(asked);
  const cost = shippingCost([line], 'shipping');

  const calculate = (e) => {
    e.preventDefault();
    setAsked(value || '-');
    const found = zoneOf(value);
    if (found) rememberDelivery(deliveryFor(found));
  };

  return (
    <div>
      <form onSubmit={calculate} noValidate>
        <label htmlFor="codigo-postal" className="block text-base text-white/85">{t('Escribe tu código postal y te decimos cuánto cuesta.', 'Enter your postal code and we will tell you the cost.')}</label>
        <div className="mt-3 flex gap-2">
          <input
            id="codigo-postal" name="codigo-postal" value={value} inputMode="numeric" autoComplete="postal-code" maxLength={5} placeholder="31120"
            aria-invalid={asked && !zone ? true : undefined} aria-describedby="envio-resultado"
            onChange={(e) => { setValue(e.target.value.replace(/\D/g, '')); setAsked(null); }}
            className="min-h-[52px] w-full min-w-0 rounded-2xl border-2 border-white/30 bg-black px-4 text-lg tabular-nums outline-none placeholder:text-white/45 focus:border-neon-blue"
          />
          <button type="submit" className="min-h-[52px] shrink-0 rounded-2xl border-2 border-neon-blue px-5 text-base font-bold text-neon-blue transition-colors hover:bg-neon-blue hover:text-black focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-white">
            {t('Calcular', 'Calculate')}
          </button>
        </div>
      </form>
      <div id="envio-resultado" role="status" className={cn('mt-4 border-l-4 pl-4 empty:hidden', zone ? 'border-neon-blue' : 'border-neon-pink')}>
        {asked && !zone && <p className="text-base">{t('Ese código no parece de México. Son 5 números.', 'That does not look like a Mexican postal code. It has 5 digits.')}</p>}
        {zone === 'city' && (
          <>
            <p className="text-2xl font-black tracking-tight">{t('Entrega gratis', 'Free delivery')}</p>
            <p className="mt-1 text-base text-white/85">
              {ready
                ? t(`A tu casa en la ciudad de Chihuahua, en ${DELIVERY_DAYS.es}.`, `To your home in Chihuahua city, in ${DELIVERY_DAYS.en}.`)
                : line.slug === CUSTOM_PIECE.slug
                  ? t('A tu casa en la ciudad de Chihuahua. Se imprime sobre pedido: la fecha la acordamos por WhatsApp.', 'To your home in Chihuahua city. It is printed to order: we agree on the date over WhatsApp.')
                  : check
                    ? t('A tu casa en la ciudad de Chihuahua. Primero confirmamos la medida por WhatsApp, y ahí mismo la fecha.', 'To your home in Chihuahua city. First we confirm the size over WhatsApp, and the date with it.')
                    : t(`A tu casa en la ciudad de Chihuahua. La imprimimos y armamos en ${ORDER_DAYS.es}.`, `To your home in Chihuahua city. We print and assemble it in ${ORDER_DAYS.en}.`)}
            </p>
          </>
        )}
        {(zone === 'mexico' || zone === 'nearby') && (
          <>
            <p className="text-2xl font-black tracking-tight">{cost ? `$${formatNumber(cost)} MXN` : t('Envío gratis', 'Free shipping')}</p>
            <p className="mt-1 text-base text-white/85">
              {cost
                ? t(`$${SHIPPING.perPiece} por pieza. Gratis si tus obras suman más de $${formatNumber(SHIPPING.freeOver)}.`, `$${SHIPPING.perPiece} MXN per piece. Free when your pieces add up to more than $${formatNumber(SHIPPING.freeOver)} MXN.`)
                : t(`Tus obras suman más de $${formatNumber(SHIPPING.freeOver)}.`, `Your pieces add up to more than $${formatNumber(SHIPPING.freeOver)} MXN.`)}
              {' '}
              {zone === 'nearby'
                ? t('Estás cerca: pregúntanos por WhatsApp si te lo podemos llevar.', 'You are close: ask us over WhatsApp whether we can bring it to you.')
                : ready || check || line.slug === CUSTOM_PIECE.slug
                  ? t('La fecha la confirmamos por WhatsApp.', 'We confirm the date over WhatsApp.')
                  : t(`Está lista en ${ORDER_DAYS.es}; el viaje se suma aparte y la fecha la confirmamos por WhatsApp.`, `It is ready in ${ORDER_DAYS.en}; travel time is extra and we confirm the date over WhatsApp.`)}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
