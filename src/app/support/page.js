'use client';

import Link from 'next/link';
import Preguntas from '@/components/ayuda/Preguntas';
import TituloNeon from '@/components/obras/TituloNeon';
import { CAMERA, DELIVERY, DEPOSIT_SIZES, PAYMENT, PHOTO_PRICE_LIST, PRICE_LIST } from '@/config/store';
import { useLang, useT } from '@/contexts/LanguageContext';
import { NOVAFRAME_WHATSAPP } from '@/lib/phone';
import { formatNumber } from '@/lib/utils';

const heading = 'text-[clamp(1.9rem,4.5vw,3rem)] font-black uppercase leading-[0.95] tracking-tighter text-balance';
const body = 'max-w-[40rem] text-lg text-white/85';
const link = 'font-bold text-white underline underline-offset-4 decoration-neon-blue hover:text-neon-blue';

const sizeText = (size) => `${size.replace('cm', '').replace('x', ' × ')} cm`;

function Topic({ id, title, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-24 border-t border-white/15 py-12 lg:py-16">
      <h2 id={`${id}-titulo`} className={heading}>{title}</h2>
      <div className="mt-6 space-y-4">{children}</div>
    </section>
  );
}

export default function SupportPage() {
  const t = useT();
  const { lang } = useLang();
  const locale = lang === 'EN' ? 'en' : 'es';
  const whatsapp = `https://wa.me/${NOVAFRAME_WHATSAPP}?text=${encodeURIComponent(t('Hola, tengo una pregunta sobre los cuadros de NovaFrame.', 'Hi, I have a question about NovaFrame prints.'))}`;

  const topics = [
    ['preguntas', t('Dudas frecuentes', 'Common questions')],
    ['comprar', t('Cómo compro', 'How to buy')],
    ['entrega', t('Entrega', 'Delivery')],
    ['precios', t('Medidas y precios', 'Sizes and prices')],
    ['tu-foto', t('Un cuadro con tu foto', 'A print of your photo')],
    ['realidad-aumentada', t('Realidad aumentada', 'Augmented reality')],
    ['cuidado', t('Colgarlo y cuidarlo', 'Hanging and care')],
  ];
  const title = Object.fromEntries(topics);

  return (
    <div className="bg-black">
      <div className="mx-auto max-w-[90rem] px-4 pb-16 pt-10 sm:px-6 lg:pb-24 lg:pt-16">
        <TituloNeon className="leading-[0.85]">{t('Ayuda', 'Help')}</TituloNeon>
        <p className="mt-6 max-w-[40rem] text-lg text-white/85">
          {t('Si no encuentras tu respuesta aquí, pregúntanos.', 'If your answer is not here, ask us.')}
        </p>
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex min-h-14 items-center rounded-2xl bg-[#25d366] px-7 text-lg font-extrabold text-black transition-colors hover:bg-white"
        >
          {t('Preguntar por WhatsApp', 'Ask on WhatsApp')}
        </a>

        <div className="mt-12 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-20">
          <nav aria-label={t('Temas de ayuda', 'Help topics')} className="mb-10 lg:mb-0">
            <ul className="lg:sticky lg:top-28">
              {topics.map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`} className="flex min-h-11 items-center text-lg font-bold text-white/80 hover:text-neon-blue">{label}</a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <Topic id="preguntas" title={title.preguntas}>
              <Preguntas />
            </Topic>

            <Topic id="comprar" title={title.comprar}>
              <ol className={`${body} list-decimal space-y-3 pl-6 marker:font-extrabold marker:text-neon-blue`}>
                <li>{t('Elige una obra y su medida, y agrégala al carrito.', 'Choose a piece and its size, and add it to your cart.')}</li>
                <li>{t('En el carrito escribe tu nombre, tu teléfono y cómo quieres recibirla.', 'In the cart, enter your name, your phone number and how you want to receive it.')}</li>
                <li>{t('El pedido se abre escrito en WhatsApp. Envíalo y ahí acordamos contigo el pago y la entrega.', 'Your order opens in WhatsApp, already written. Send it and we will arrange payment and delivery with you there.')}</li>
              </ol>
              <p className={body}>
                {t('En la página no se paga nada ni se piden datos de tarjeta. Las piezas marcadas como listas ya están impresas y hay una de cada una; las demás se imprimen sobre pedido.', 'You do not pay on this site, and we never ask for card details here. Pieces marked as ready are already printed and there is one of each; the rest are printed to order.')}{' '}
                {t('También puedes pedir una obra en otra medida: confirmamos por WhatsApp que quede bien antes de cobrarte.', 'You can also order an artwork in another size: we confirm over WhatsApp that it looks right before charging you.')}
              </p>
              <p className={body}><strong className="text-white">{t('Formas de pago:', 'Ways to pay:')}</strong> {PAYMENT[locale]}.</p>
              <p><Link href="/obras/" className={`${link} inline-flex min-h-11 items-center text-lg`}>{t('Ver las obras', 'See the artwork')}</Link></p>
            </Topic>

            <Topic id="entrega" title={title.entrega}>
              <dl className="max-w-[40rem] space-y-4 text-lg">
                {[DELIVERY.home, DELIVERY.shipping].map((option) => (
                  <div key={option.id}>
                    <dt className="font-bold">{option[locale].title}</dt>
                    <dd className="text-white/85">{option[locale].note}.</dd>
                  </div>
                ))}
              </dl>
              <p className={body}>{t('El día de entrega lo confirmamos contigo por WhatsApp.', 'We confirm the delivery day with you over WhatsApp.')}</p>
            </Topic>

            <Topic id="precios" title={title.precios}>
              <p className={body}>
                {t('Precios en pesos mexicanos. Cualquier medida puede ir vertical u horizontal, según la imagen.', 'Prices in Mexican pesos. Any size can be vertical or horizontal, depending on the image.')}
              </p>
              <table className="w-full max-w-[40rem] text-left text-lg tabular-nums">
                <thead>
                  <tr className="border-b border-white/40">
                    <th scope="col" className="py-3 font-bold">{t('Medida', 'Size')}</th>
                    <th scope="col" className="py-3 text-right font-bold">{t('Obras', 'Artworks')}</th>
                    <th scope="col" className="py-3 pl-4 text-right font-bold">{t('Tu foto', 'Your photo')}</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(PRICE_LIST).map(([size, price]) => (
                    <tr key={size} className="border-b border-white/15">
                      <th scope="row" className="py-2.5 font-normal">
                        {sizeText(size)}
                        {DEPOSIT_SIZES.includes(size) && <span className="block text-base text-white/75">{t('Se pide con 50% de anticipo', 'Ordered with a 50% deposit')}</span>}
                      </th>
                      <td className="py-2.5 text-right align-top font-bold">${formatNumber(price)}</td>
                      <td className="py-2.5 pl-4 text-right align-top font-bold">${formatNumber(PHOTO_PRICE_LIST[size])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className={body}>{t('No todas las obras se imprimen en todas las medidas: cada ficha muestra las suyas.', 'Not every piece is printed in every size: each page shows the ones available.')}</p>
            </Topic>

            <Topic id="tu-foto" title={title['tu-foto']}>
              <p className={body}>
                {t('Eliges la medida, haces el pedido y nos mandas la imagen por WhatsApp. Envíala como documento o archivo: como foto normal, WhatsApp le baja la calidad.', 'Choose the size, place the order and send us the image over WhatsApp. Send it as a document or file: sent as a regular photo, WhatsApp lowers its quality.')}
              </p>
              <p className={body}>
                {t('Usa la foto original, no una captura de pantalla. Mientras más grande el cuadro, más importa que la foto sea nítida.', 'Use the original photo, not a screenshot. The larger the print, the more a sharp photo matters.')}
              </p>
              <p><Link href="/tu-foto/" className={`${link} inline-flex min-h-11 items-center text-lg`}>{t('Pedir un cuadro con mi foto', 'Order a print of my photo')}</Link></p>
            </Topic>

            <Topic id="realidad-aumentada" title={title['realidad-aumentada']}>
              <p className={body}>
                {CAMERA.live ? t('Apuntas la cámara de tu teléfono al cuadro y se mueve en la pantalla. De las obras de la tienda, hoy reconoce La noche estrellada y La gran ola. Se abre en Safari o Chrome, sin instalar una app, y la imagen de tu cámara no sale del teléfono.', 'Point your phone camera at the picture and it moves on screen. Of the pieces in the store, today it recognizes The Starry Night and The Great Wave. It opens in Safari or Chrome with no app to install, and your camera image never leaves the phone.') : t('Apuntas la cámara de tu teléfono al cuadro y se mueve en la pantalla. Por ahora ninguna obra de la tienda la incluye; te avisamos por WhatsApp cuando llegue la primera. Se abre en Safari o Chrome, sin instalar una app, y la imagen de tu cámara no sale del teléfono.', 'Point your phone camera at the picture and it moves on screen. No piece in the store includes it yet; we will tell you over WhatsApp when the first one arrives. It opens in Safari or Chrome with no app to install, and your camera image never leaves the phone.')}
              </p>
              <p className={body}>
                {t('Si no lo reconoce, busca buena luz, evita reflejos y encuadra el cuadro completo. Si bloqueaste la cámara, permítela en los ajustes del navegador y recarga.', 'If it is not recognized, find good light, avoid glare and fit the whole picture in the frame. If you blocked the camera, allow it in your browser settings and reload.')}
              </p>
              <p><Link href="/realidad-aumentada/" className={`${link} inline-flex min-h-11 items-center text-lg`}>{CAMERA.live ? t('Ver la cámara y qué cuadros reconoce', 'See the camera and which pictures it recognizes') : t('Ver qué es y pedir aviso', 'See what it is and get notified')}</Link></p>
            </Topic>

            <Topic id="cuidado" title={title.cuidado}>
              <ul className={`${body} list-disc space-y-3 pl-6 marker:text-neon-blue`}>
                <li>{t('Usa un clavo o taquete adecuado para tu muro y para el tamaño del cuadro. Si dudas, pregunta en tu ferretería.', 'Use a nail or wall anchor suited to your wall and to the size of the picture. If unsure, ask at your hardware store.')}</li>
                <li>{t('Evita el sol directo, la humedad y las fuentes de calor.', 'Keep it away from direct sun, humidity and heat sources.')}</li>
                <li>{t('Quita el polvo con un paño suave y seco, sin tallar. No uses solventes ni limpiadores abrasivos.', 'Dust it with a soft, dry cloth, without rubbing. Do not use solvents or abrasive cleaners.')}</li>
                <li>{t('No la dobles ni recargues objetos contra la imagen.', 'Do not fold it or lean objects against the image.')}</li>
              </ul>
            </Topic>
          </div>
        </div>
      </div>
    </div>
  );
}
