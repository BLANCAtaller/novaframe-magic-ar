'use client';

import { Plus } from 'lucide-react';
import { FRAME_PRICE, LIGHT_PRICE } from '@/config/acabados';
import { SHIPPING } from '@/config/store';
import { useT } from '@/contexts/LanguageContext';
import { formatNumber } from '@/lib/utils';

export default function Preguntas() {
  const t = useT();
  const questions = [
    [t('¿Cómo sé dónde va mi pedido?', 'How do I track my order?'), t('En Chihuahua acordamos el día contigo por WhatsApp. Si va por paquetería, ahí mismo te mandamos el número de guía cuando sale.', 'In Chihuahua we agree on the day with you over WhatsApp. If it goes by courier, we send you the tracking number there once it ships.')],
    [t('¿Qué pasa si llega con un defecto?', 'What if it arrives with a defect?'), t('Mándanos una foto por WhatsApp. Si es un defecto de impresión o de armado, lo resolvemos.', 'Send us a photo over WhatsApp. If it is a printing or assembly defect, we will fix it.')],
    [t('¿Puedo cambiar el diseño después de pedirlo?', 'Can I change the design after ordering?'), t('Sí, mientras no hayamos empezado a imprimir. Avísanos lo antes posible.', 'Yes, as long as we have not started printing. Let us know as soon as you can.')],
    [t('¿Hacen envíos a todo México?', 'Do you ship throughout Mexico?'), t(`Sí. Cuesta $${SHIPPING.perPiece} por pieza y es gratis si tus obras suman más de $${formatNumber(SHIPPING.freeOver)}.`, `Yes. It costs $${SHIPPING.perPiece} MXN per piece and is free when your pieces add up to more than $${formatNumber(SHIPPING.freeOver)} MXN.`)],
    // Lona y canvas no son lo mismo: la tela de canvas solo se imprime por encargo.
    [t('¿La lona es canvas?', 'Is it canvas?'), t('No. Imprimimos en lona, que es un vinil resistente. Si lo prefieres en tela tipo canvas, pídelo por WhatsApp y te lo cotizamos aparte.', 'No. We print on vinyl, a tough banner material. If you prefer fabric canvas, ask on WhatsApp and we will quote it separately.')],
    [t('¿Cuánto cuestan el marco y la luz LED?', 'How much are the frame and LED light?'), t(`El marco suma $${FRAME_PRICE} y la luz LED $${LIGHT_PRICE}. En 80 x 100 cm y medidas más grandes te los cotizamos por WhatsApp antes de cobrarte.`, `The frame adds $${FRAME_PRICE} MXN and the LED light $${LIGHT_PRICE} MXN. For 80 x 100 cm and larger, we quote them over WhatsApp before charging you.`)],
  ];
  return (
    <div className="max-w-[44rem] border-t border-white/20">
      {questions.map(([question, answer]) => (
        <details key={question} className="group border-b border-white/20">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-3 text-xl font-bold leading-tight transition-colors hover:text-neon-blue group-open:text-neon-blue focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white [&::-webkit-details-marker]:hidden">
            {question}
            <Plus size={24} aria-hidden="true" className="shrink-0 text-neon-blue transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none" />
          </summary>
          <p className="pb-6 pr-10 text-lg leading-relaxed text-white/85">{answer}</p>
        </details>
      ))}
    </div>
  );
}
