'use client';

import { useEffect } from 'react';
import { useT } from '@/contexts/LanguageContext';
import { NOVAFRAME_WHATSAPP } from '@/lib/phone';

export default function Error({ error, reset }) {
  const t = useT();

  // El detalle técnico no le sirve a quien compra; queda en la consola para revisarlo.
  useEffect(() => { console.error(error); }, [error]);

  const message = t('Hola, la página de NovaFrame me marcó un error.', 'Hi, the NovaFrame site showed me an error.');

  return (
    <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:py-32">
      <h1 className="text-4xl font-black uppercase leading-none tracking-tighter sm:text-6xl">
        {t('Esta parte no cargó', 'This part did not load')}
      </h1>
      <p className="mt-6 max-w-prose text-lg text-white/80">
        {t(
          'Vuelve a intentarlo. Lo que tenías en el carrito sigue guardado. Si se repite, escríbenos y te atendemos por WhatsApp.',
          'Try again. Your cart is still saved. If it happens again, message us and we will help you on WhatsApp.',
        )}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="inline-flex min-h-12 items-center rounded-2xl bg-neon-blue px-6 text-base font-extrabold text-black hover:bg-white">
          {t('Intentar de nuevo', 'Try again')}
        </button>
        <a
          href={`https://wa.me/${NOVAFRAME_WHATSAPP}?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center rounded-2xl border border-white/40 px-6 text-base font-bold text-white hover:border-white"
        >
          {t('Escribir por WhatsApp', 'Message us on WhatsApp')}
        </a>
      </div>
    </div>
  );
}
