'use client';

import { MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DELIVERY, PAYMENT } from '@/config/store';
import { useCart } from '@/contexts/CartContext';
import { useLang, useT } from '@/contexts/LanguageContext';
import { needsCheck } from '@/data/catalog';
import { depositAmount, needsDeposit, newFolio, orderMessage } from '@/lib/cart';
import {
  CUSTOMER_KEY, EMPTY_CUSTOMER, LIMITS, orderSignature, parseCustomer,
  toOrderCustomer, validateCustomer, whatsappUrl, zoneField,
} from '@/lib/pedido';
import { NOVAFRAME_WHATSAPP } from '@/lib/phone';
import { cn, formatNumber } from '@/lib/utils';
import CartLines, { FOCUS } from './CartLines';
import Totales from './Totales';

export const DOUBLE_TAP_MS = 900;

function readCustomer() {
  try { return parseCustomer(localStorage.getItem(CUSTOMER_KEY)); } catch { return { ...EMPTY_CUSTOMER }; }
}

export default function CheckoutForm({ previous, onOpen, onPreviousSent, onForget }) {
  const t = useT();
  const lang = useLang().lang === 'EN' ? 'en' : 'es';
  const { items, lines } = useCart();
  const [customer, setCustomer] = useState(readCustomer);
  const [attempted, setAttempted] = useState(false);
  const [left, setLeft] = useState({}); // campos que el cliente ya dejó escritos
  const [draftFolio] = useState(() => newFolio());
  const lastOpen = useRef(0);

  useEffect(() => {
    try {
      const isEmpty = Object.keys(LIMITS).every((k) => !customer[k]);
      if (isEmpty) localStorage.removeItem(CUSTOMER_KEY);
      else localStorage.setItem(CUSTOMER_KEY, JSON.stringify(customer));
    } catch {
      // Modo privado: los datos solo viven en esta visita.
    }
  }, [customer]);

  const errors = validateCustomer(customer);
  const zone = zoneField(customer);
  const isShipping = customer.delivery === 'shipping';
  const hasData = Object.keys(LIMITS).some((k) => customer[k]);

  const order = useMemo(() => {
    const orderCustomer = toOrderCustomer(customer);
    const signature = orderSignature(lines, orderCustomer);
    const isSame = previous && orderSignature(previous.lines, previous.customer) === signature;
    return { folio: isSame ? previous.folio : draftFolio, lines, customer: orderCustomer };
  }, [customer, lines, previous, draftFolio]);

  const messages = {
    name: t('Escribe tu nombre para saber de quién es el pedido.', 'Write your name so we know whose order it is.'),
    'phone-empty': t('Escribe tu teléfono de 10 dígitos.', 'Write your 10-digit phone number.'),
    'phone-invalid': t('Revisa el teléfono: deben ser 10 dígitos, con o sin +52.', 'Check the phone number: it needs 10 digits, with or without +52.'),
    colonia: t('Escribe tu colonia.', 'Write your neighborhood.'),
    ciudad: t('Escribe la ciudad y el estado.', 'Write the city and state.'),
  };
  const errorFor = (field) => (errors[field] && (attempted || (left[field] && customer[field].trim())) ? messages[errors[field]] : null);

  const change = (field) => (e) => setCustomer((c) => ({ ...c, [field]: e.target.value }));
  const leave = (field) => () => setLeft((l) => ({ ...l, [field]: true }));
  const fieldProps = (field) => ({
    id: `pedido-${field}`,
    name: field,
    value: customer[field],
    maxLength: LIMITS[field],
    error: errorFor(field),
    onChange: change(field),
    onBlur: leave(field),
  });

  // Este toque abre WhatsApp por sí solo (es un enlace): aquí no puede haber ningún await,
  // o el teléfono lo toma por ventana emergente y lo bloquea.
  const handleSend = (event) => {
    const firstError = Object.keys(errors)[0];
    if (firstError) {
      event.preventDefault();
      setAttempted(true);
      document.getElementById(`pedido-${firstError}`)?.focus();
      return;
    }
    const now = Date.now();
    if (now - lastOpen.current < DOUBLE_TAP_MS) {
      event.preventDefault();
      return;
    }
    lastOpen.current = now;
    onOpen(order);
  };

  // "Siguiente" en el teclado del teléfono pasa al campo que sigue en vez de no hacer nada.
  const nextField = (event) => {
    if (event.key !== 'Enter' || event.target.tagName !== 'INPUT' || event.target.type === 'radio') return;
    event.preventDefault();
    const fields = [...event.currentTarget.querySelectorAll('input:not([type=radio]), textarea, a[data-send]')];
    fields[fields.indexOf(event.target) + 1]?.focus();
  };

  const forget = () => {
    setCustomer({ ...EMPTY_CUSTOMER });
    setAttempted(false);
    setLeft({});
    onForget(); // el pedido abierto antes también lleva nombre y teléfono
    document.getElementById('pedido-name')?.focus();
  };

  return (
    <>
      <h1 className="text-[clamp(3rem,13vw,8rem)] font-black uppercase leading-[0.88] tracking-tighter">
        {t('Tu carrito', 'Your cart')}
      </h1>

      {previous && (
        <div className="mt-8 rounded-2xl border border-neon-pink/70 p-5">
          <p className="text-base">
            {t(
              `Antes abriste el pedido ${previous.folio} en WhatsApp. Si ya lo enviaste, quitamos esas piezas para no pedirlas dos veces.`,
              `You opened order ${previous.folio} in WhatsApp earlier. If you already sent it, we’ll remove those pieces so you don’t order them twice.`,
            )}
          </p>
          <button type="button" onClick={onPreviousSent} className={cn('mt-1 min-h-11 text-left font-bold text-neon-blue underline underline-offset-4', FOCUS)}>
            {t('Sí lo envié, quitar esas piezas', 'I did send it, remove those pieces')}
          </button>
        </div>
      )}

      <div className="mt-8 grid gap-12 lg:grid-cols-[1fr_440px] lg:gap-16">
        <section aria-labelledby="pedido-obras">
          <h2 id="pedido-obras" className="text-2xl font-bold tracking-tight">{t('Tus obras', 'Your pieces')}</h2>
          <CartLines />
          <div className="mt-2 border-t border-white/40 pt-5">
            <Totales lines={lines} delivery={customer.delivery} />
          </div>
          <div className="mt-6 space-y-3 text-base text-white/80">
            {needsDeposit(lines) && (
              <p className="font-bold text-white">
                {t(
                  `Las piezas desde 90 × 120 cm se piden con 50% de anticipo: $${formatNumber(depositAmount(lines))} MXN. Lo acordamos por WhatsApp, aquí no se cobra nada.`,
                  `Pieces from 90 × 120 cm need a 50% deposit: $${formatNumber(depositAmount(lines))} MXN. We arrange it over WhatsApp; nothing is charged here.`,
                )}
              </p>
            )}
            <p><strong className="text-white">{t('Pago:', 'Payment:')}</strong> {PAYMENT[lang]}. {t('Aquí no se cobra nada.', 'Nothing is charged here.')}</p>
            {items.some((l) => l.ready) && (
              <p>{t('Las piezas únicas pueden venderse mientras tanto. Apartamos la tuya cuando confirmemos por WhatsApp.', 'One-of-a-kind pieces can sell in the meantime. We set yours aside once we confirm over WhatsApp.')}</p>
            )}
            {items.some((l) => needsCheck(l.piece, l.size)) && (
              <p>{t('Las obras en otra medida se imprimen sobre pedido. Antes de cobrarte confirmamos por WhatsApp que la imagen queda bien en esa medida.', 'Artworks in another size are printed to order. Before charging you, we confirm over WhatsApp that the image looks right in that size.')}</p>
            )}
            {items.some((l) => l.piece.type === 'custom') && (
              <p>{t('Tu foto nos la mandas en el mismo chat de WhatsApp, después del pedido.', 'You send us your photo in the same WhatsApp chat, right after the order.')}</p>
            )}
          </div>
        </section>

        <form noValidate onSubmit={(e) => e.preventDefault()} onKeyDown={nextField} aria-labelledby="pedido-datos" className="lg:border-l lg:border-white/20 lg:pl-12">
          <h2 id="pedido-datos" className="text-2xl font-bold tracking-tight">{t('Tus datos', 'Your details')}</h2>
          <div className="mt-6 space-y-6">
            <Field {...fieldProps('name')} label={t('Nombre', 'Name')} autoComplete="name" autoCapitalize="words" enterKeyHint="next" />
            <Field
              {...fieldProps('phone')}
              label={t('Teléfono', 'Phone')}
              hint={t('10 dígitos, de preferencia tu WhatsApp', '10 digits, ideally your WhatsApp')}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              enterKeyHint="next"
            />

            <fieldset>
              <legend className="text-base font-bold">{t('Entrega', 'Delivery')}</legend>
              <div className="mt-2 grid gap-3">
                {[DELIVERY.home, DELIVERY.shipping].map((option) => (
                  <label
                    key={option.id}
                    className={cn(
                      'flex min-h-16 cursor-pointer items-center gap-4 rounded-2xl border px-4 py-3 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-neon-blue',
                      customer.delivery === option.id ? 'border-neon-blue bg-neon-blue/10' : 'border-white/40 hover:border-white',
                    )}
                  >
                    <input
                      type="radio"
                      name="delivery"
                      value={option.id}
                      checked={customer.delivery === option.id}
                      onChange={change('delivery')}
                      className="h-5 w-5 shrink-0 accent-neon-blue outline-none"
                    />
                    <span>
                      <span className="block text-base font-bold">{option[lang].title}</span>
                      <span className="block text-sm text-white/80">{option[lang].note}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <Field
              key={zone}
              {...fieldProps(zone)}
              label={isShipping ? t('Ciudad y estado', 'City and state') : t('Colonia', 'Neighborhood')}
              autoComplete={isShipping ? 'address-level2' : 'address-level3'}
              autoCapitalize="words"
              enterKeyHint="next"
            />
            <Field {...fieldProps('notes')} multiline label={t('Nota (opcional)', 'Note (optional)')} />
          </div>

          <a
            data-send=""
            href={whatsappUrl(NOVAFRAME_WHATSAPP, orderMessage(order))}
            target="_blank"
            rel="noopener"
            onClick={handleSend}
            className={cn('mt-8 flex min-h-16 items-center justify-center gap-3 rounded-2xl bg-neon-blue px-5 py-3 text-center text-lg font-black leading-tight text-black transition-colors hover:bg-white', FOCUS, 'focus-visible:outline-offset-4')}
          >
            <MessageCircle size={24} aria-hidden="true" className="shrink-0" />
            {t('Enviar pedido por WhatsApp', 'Send order over WhatsApp')}
          </a>
          <p className="mt-4 text-sm leading-relaxed text-white/75">
            {t(
              'Se abre WhatsApp con tu pedido ya escrito. Lo que pones aquí se guarda solo en este dispositivo; al enviar, NovaFrame recibe también una copia del pedido.',
              'WhatsApp opens with your order already written (in Spanish). What you type stays on this device only; when you send, NovaFrame also receives a copy of the order.',
            )}{' '}
            <Link href="/privacidad/" className="inline-block py-1 font-bold underline underline-offset-4 hover:text-neon-blue">{t('Aviso de privacidad', 'Privacy notice')}</Link>
          </p>
          {hasData && (
            <button type="button" onClick={forget} className={cn('mt-1 min-h-11 text-base font-bold underline underline-offset-4 hover:text-neon-blue', FOCUS)}>
              {t('Borrar mis datos de este dispositivo', 'Delete my details from this device')}
            </button>
          )}
        </form>
      </div>
    </>
  );
}

function Field({ id, label, hint, error, multiline = false, ...props }) {
  const Tag = multiline ? 'textarea' : 'input';
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-base font-bold">{label}</label>
      {hint && <p id={`${id}-hint`} className="text-sm text-white/75">{hint}</p>}
      <Tag
        id={id}
        rows={multiline ? 3 : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'mt-2 block min-h-[52px] w-full rounded-xl border bg-white/[0.06] px-4 py-3 text-lg text-white outline-none transition-colors focus:border-neon-blue focus:ring-1 focus:ring-neon-blue',
          error ? 'border-[#ff8fa3]' : 'border-white/40 hover:border-white',
        )}
        {...props}
      />
      {error && <p id={`${id}-error`} className="mt-2 text-base text-[#ff8fa3]">{error}</p>}
    </div>
  );
}
