'use client';

import Link from 'next/link';
import TituloNeon from '@/components/obras/TituloNeon';
import { CAMERA } from '@/config/store';
import { useLang, useT } from '@/contexts/LanguageContext';
import { findPiece } from '@/data/catalog';

const container = 'mx-auto max-w-[90rem] px-4 sm:px-6';
const heading = 'text-3xl font-black tracking-tight sm:text-4xl';
const button = 'inline-flex min-h-14 items-center justify-center rounded-2xl px-7 text-lg font-extrabold transition-colors';

/** La pestaña con la cámara ya publicada. Enseña qué cuadros reconoce antes de abrirla: quien
 *  apunte a otra obra de la tienda no vería nada y pensaría que está descompuesta. */
export default function Camara() {
  const t = useT();
  const { lang } = useLang();
  const steps = [
    [t('Abre la cámara', 'Open the camera'), t('Tu teléfono te pide permiso: toca Permitir. Se abre en Safari o Chrome, sin instalar nada.', 'Your phone asks for permission: tap Allow. It opens in Safari or Chrome, with nothing to install.')],
    [t('Encuadra el cuadro completo', 'Fit the whole picture in the frame'), t('De frente, con buena luz y sin reflejos. Sostén firme un par de segundos.', 'Face it straight on, with good light and no glare. Hold steady for a couple of seconds.')],
    [t('Muévete alrededor', 'Move around it'), t('La animación sigue al cuadro mientras lo tengas a la vista. Lo que ve la cámara no sale de tu teléfono.', 'The animation follows the picture while you keep it in view. What the camera sees never leaves your phone.')],
  ];

  return (
    <>
      <section className="bg-[radial-gradient(60rem_40rem_at_80%_30%,rgb(0_255_255/0.16),transparent_70%),radial-gradient(50rem_36rem_at_10%_90%,rgb(255_0_255/0.16),transparent_70%)] pb-16 pt-8 lg:pb-24 lg:pt-14">
        <div className={container}>
          <TituloNeon className="text-[clamp(2.7rem,12vw,5.5rem)] leading-[0.9] lg:text-[clamp(4rem,6.4vw,6.5rem)] lg:leading-[0.9]">
            {t('Mira tus cuadros cobrar vida', 'Watch your pictures come alive')}
          </TituloNeon>
          <p className="mt-6 max-w-[40rem] text-lg text-white/85">
            {t('Abre la cámara, apúntale al cuadro y míralo moverse. Hoy reconoce estos; las demás obras de la tienda todavía no.', 'Open the camera, point it at the picture and watch it move. Today it recognizes these; the other pieces in the store do not work with it yet.')}
          </p>
          <a href={CAMERA.url} className={`${button} mt-8 w-full bg-neon-blue text-black hover:bg-white sm:w-auto`}>{t('Abrir cámara', 'Open camera')}</a>

          <h2 className={`${heading} mt-16`}>{t('Los cuadros que reconoce', 'The pictures it recognizes')}</h2>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-5 lg:gap-x-8">
            {CAMERA.pieces.map(({ slug, name, author, image, width, height }) => {
              const label = lang === 'EN' ? name.en : name.es;
              return (
                <li key={image} className="flex flex-col">
                  <div className="relative aspect-[4/5]">
                    <img src={image} alt="" width={width} height={height} loading="lazy" className="absolute bottom-0 left-0 h-auto max-h-full w-auto max-w-full" />
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold leading-tight">{label}</h3>
                  {author && <p className="mt-1 text-base text-white/75">{author}</p>}
                  {/* Una pieza única desaparece del catálogo al venderse: el enlace se va con ella. */}
                  {slug && findPiece(slug) && (
                    <Link href={`/obra/${slug}/`} className="inline-flex min-h-11 items-center self-start text-base font-bold underline underline-offset-4 hover:text-neon-blue">
                      {t('Ver en la tienda', 'See it in the store')}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="border-t border-white/10 bg-black py-16 lg:py-24">
        <div className={container}>
          <h2 className={heading}>{t('Cómo funciona', 'How it works')}</h2>
          <ol className="mt-8 grid gap-8 lg:grid-cols-3 lg:gap-12">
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
          <p className="mt-10 max-w-[40rem] text-base text-white/80">
            {t('Si llegaste desde Instagram o Facebook y la cámara no abre, copia el enlace y ábrelo en Safari o Chrome.', 'If you came from Instagram or Facebook and the camera does not open, copy the link and open it in Safari or Chrome.')}
          </p>
        </div>
      </section>
    </>
  );
}
