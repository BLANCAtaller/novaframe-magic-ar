'use client';

import Link from 'next/link';
import TituloNeon from '@/components/obras/TituloNeon';
import { useT } from '@/contexts/LanguageContext';
import { NOVAFRAME_WHATSAPP } from '@/lib/phone';

const button = 'inline-flex min-h-14 items-center justify-center rounded-lg px-7 text-lg font-extrabold transition-colors';

/** La pestaña mientras ninguna obra de la tienda tiene realidad aumentada: explica qué es
 *  (con la frase que eligió Jesus, 29-dic-2026) y deja pedir aviso, sin prometer fecha ni enseñar una pieza que no se vende aquí. */
export default function ProximaObra() {
  const t = useT();
  const notify = `https://wa.me/${NOVAFRAME_WHATSAPP}?text=${encodeURIComponent(
    t('Hola, avísame cuando haya un cuadro con realidad aumentada en la página.', 'Hi, let me know when there is a print with augmented reality on the site.'),
  )}`;
  const steps = [
    [t('Cuelgas tu cuadro', 'You hang your picture'), t('Es una lona impresa, igual que las demás.', 'It is a printed canvas, like the others.')],
    [t('Escaneas el QR y le apuntas', 'You scan the QR and point at it'), t('Es el mismo código para todos tus cuadros y se abre en Safari o Chrome.', 'It is the same code for all your pictures and it opens in Safari or Chrome.')],
    [t('La obra se mueve', 'The artwork moves'), t('La animación aparece sobre el cuadro mientras lo tengas a la vista. Lo que ve la cámara no sale de tu teléfono.', 'The animation appears over the picture while you keep it in view. What the camera sees never leaves your phone.')],
  ];

  return (
    <section className="bg-[radial-gradient(60rem_40rem_at_80%_30%,rgb(0_255_255/0.16),transparent_70%),radial-gradient(50rem_36rem_at_10%_90%,rgb(255_0_255/0.16),transparent_70%)] pb-20 pt-8 lg:pb-28 lg:pt-14">
      <div className="mx-auto grid max-w-[90rem] gap-14 px-4 sm:px-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center lg:gap-20">
        <div>
          <TituloNeon className="text-[clamp(2.7rem,12vw,5.5rem)] leading-[0.9] lg:text-[clamp(4rem,6.4vw,6.5rem)] lg:leading-[0.9]">
            {t('Un QR para todos tus cuadros', 'One QR for all your pictures')}
          </TituloNeon>
          <p className="mt-6 max-w-[36rem] text-lg text-white/85">
            {t(
              'Escaneas un solo código y cobra vida el cuadro que tengas enfrente, o varios a la vez. Todavía no está disponible: escríbenos y te avisamos cuando salga la primera obra.',
              'Scan a single code and the picture in front of you comes alive, or several at once. It is not available yet: message us and we will tell you when the first piece is out.',
            )}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href={notify} target="_blank" rel="noopener noreferrer" className={`${button} bg-neon-blue text-black hover:bg-white`}>{t('Avísame por WhatsApp', 'Tell me on WhatsApp')}</a>
            <Link href="/obras/" className={`${button} border-2 border-white/50 text-white hover:border-white`}>{t('Ver las obras', 'See the pieces')}</Link>
          </div>
        </div>
        <div>
          <h2 className="text-3xl font-black tracking-tight sm:text-4xl">{t('Cómo funciona', 'How it works')}</h2>
          <ol className="mt-8 space-y-7">
            {steps.map(([title, text], i) => (
              <li key={title} className="grid grid-cols-[3.25rem_1fr]">
                <span aria-hidden="true" className="text-5xl font-black leading-none tracking-tighter text-neon-blue">{i + 1}</span>
                <div>
                  <h3 className="text-xl font-extrabold">{title}</h3>
                  <p className="mt-1 max-w-[34rem] text-base text-white/80">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
