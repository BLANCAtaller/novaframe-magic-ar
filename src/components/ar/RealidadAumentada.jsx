'use client';

import Link from 'next/link';
import TituloNeon from '@/components/obras/TituloNeon';
import { AR_PATH } from '@/config/store';
import { useT } from '@/contexts/LanguageContext';
import { findPiece, priceOf, sizeLabel } from '@/data/catalog';
import { formatNumber } from '@/lib/utils';
import CuadroVivo from './CuadroVivo';
import QrPrueba from './QrPrueba';

const container = 'mx-auto max-w-[90rem] px-4 sm:px-6';
const heading = 'text-[clamp(2.25rem,6vw,4.5rem)] font-black uppercase leading-[0.9] tracking-tighter text-balance';
const primary = 'inline-flex min-h-14 items-center justify-center rounded-lg bg-neon-blue px-7 text-lg font-extrabold text-black transition-colors hover:bg-white';

export default function RealidadAumentada() {
  const t = useT();
  const piece = findPiece('matias-bubble-bath');

  const steps = [
    [
      t('Abre la cámara desde aquí', 'Open the camera from here'),
      t('Con el código QR o el botón. Tu teléfono te pide permiso para usar la cámara: toca Permitir.', 'With the QR code or the button. Your phone asks for permission to use the camera: tap Allow.'),
    ],
    [
      t('Encuadra a Matías completo', 'Fit all of Matías in the frame'),
      t('Acércate hasta que el cuadro llene casi toda la pantalla y sostén firme un par de segundos.', 'Move closer until the picture almost fills the screen and hold steady for a couple of seconds.'),
    ],
    [
      t('Muévete alrededor', 'Move around it'),
      t('Las burbujas y el humo flotan frente al cuadro mientras lo tengas a la vista.', 'Bubbles and smoke float in front of the picture for as long as you keep it in view.'),
    ],
  ];

  const needs = [
    [t('Teléfono o tableta con cámara', 'A phone or tablet with a camera'), t('Se usa la cámara trasera. No hay que instalar ninguna app.', 'It uses the rear camera. There is no app to install.')],
    [t('Safari o Chrome', 'Safari or Chrome'), t('El navegador interno de Instagram o Facebook puede bloquear la cámara. Si pasa, copia el enlace y ábrelo en Safari o Chrome.', 'The browser inside Instagram or Facebook may block the camera. If so, copy the link and open it in Safari or Chrome.')],
    [t('Internet para abrirla', 'Internet to open it'), t('La primera vez descarga la animación y tarda unos segundos.', 'The first time, it downloads the animation and takes a few seconds.')],
    [t('Buena luz, sin reflejos', 'Good light, no glare'), t('Si una lámpara se refleja en el cuadro o en la pantalla, muévete a un lado.', 'If a lamp reflects on the picture or the screen, step to one side.')],
    [t('Tu imagen se queda contigo', 'Your image stays with you'), t('Lo que ve la cámara se procesa en tu teléfono. No se guarda ni se envía.', 'What the camera sees is processed on your phone. It is not saved or sent.')],
  ];

  return (
    <>
      {/* `relative` marca hasta dónde pueden subir las burbujas: todo este bloque. */}
      <section className="relative overflow-hidden bg-[radial-gradient(60rem_40rem_at_75%_55%,rgb(47_214_168/0.22),transparent_70%)] pb-16 pt-8 lg:pb-24 lg:pt-14">
        <div className={`${container} grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-14`}>
          <div>
            <TituloNeon className="text-[clamp(2.9rem,13.5vw,5.5rem)] lg:text-[clamp(4rem,6.4vw,6.5rem)] leading-[0.9] lg:leading-[0.9]">
              {t('Despierta a Matías', 'Wake up Matías')}
            </TituloNeon>
            <p className="mt-5 max-w-[34rem] text-lg text-white/85">
              {t(
                'Así se ve este cuadro a través de la cámara del teléfono: respira, parpadea y las burbujas se salen del marco.',
                'This is how the picture looks through a phone camera: he breathes, he blinks and the bubbles leave the frame.',
              )}
            </p>
          </div>
          <CuadroVivo piece={piece} className="w-full max-w-[46rem] px-[4%] lg:justify-self-end" />
        </div>
      </section>

      <section id="probar" className="border-t border-white/10 bg-black py-16 lg:py-24">
        <div className={container}>
          <h2 className={heading}>{t('Pruébalo con tu cámara, sin comprar', 'Try it with your camera, no purchase')}</h2>

          {/* Computadora: la pantalla hace de cuadro. */}
          <div className="mt-10 hidden gap-14 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={piece.image} alt={t('Matías en la Bañera, para apuntarle con el teléfono', 'Matías in the Bathtub, to point your phone at')} width="1400" height="1155" loading="lazy" className="mx-auto max-h-[80vh] w-auto max-w-full" />
            <div>
              <QrPrueba />
              <p className="mt-6 text-lg text-white/85">
                {t('Escanea el código con tu teléfono, abre la cámara y apúntala a este Matías en tu pantalla.', 'Scan the code with your phone, open the camera and point it at this Matías on your screen.')}
              </p>
              <p className="mt-4 text-base text-white/70">
                <a href={AR_PATH} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-white">
                  {t('Abrir la cámara en este dispositivo', 'Open the camera on this device')}
                </a>
              </p>
            </div>
          </div>

          {/* Teléfono y tableta: la cámara está aquí, el cuadro está en otra parte. */}
          <div className="mt-6 lg:hidden">
            <p className="max-w-[36rem] text-lg text-white/85">
              {t(
                'Necesitas a Matías frente a ti: el cuadro impreso o esta misma página abierta en la pantalla de una computadora. Luego abre la cámara y apúntale.',
                'You need Matías in front of you: the printed picture, or this same page open on a computer screen. Then open the camera and point at him.',
              )}
            </p>
            <a href={AR_PATH} className={`${primary} mt-6 w-full sm:w-auto`}>{t('Abrir cámara', 'Open camera')}</a>
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 bg-black py-16 lg:py-24">
        <div className={`${container} grid gap-14 lg:grid-cols-2 lg:gap-20`}>
          <div>
            <h2 className={heading}>{t('Cómo funciona', 'How it works')}</h2>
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
          <div>
            <h2 className={heading}>{t('Qué necesitas', 'What you need')}</h2>
            <dl className="mt-8 divide-y divide-white/15 border-y border-white/15">
              {needs.map(([title, text]) => (
                <div key={title} className="py-4">
                  <dt className="text-lg font-bold">{title}</dt>
                  <dd className="mt-1 max-w-[36rem] text-base text-white/80">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 bg-[radial-gradient(50rem_30rem_at_20%_100%,rgb(47_214_168/0.25),transparent_70%)] py-16 lg:py-24">
        <div className={`${container} flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between`}>
          <div>
            <h2 className={heading}>{t('Llévate a Matías', 'Take Matías home')}</h2>
            <p className="mt-5 max-w-[36rem] text-lg text-white/85">
              {t(
                `Se imprime en la medida que elijas, desde ${sizeLabel(piece)}. Hoy es la única obra de la tienda con realidad aumentada.`,
                `Printed in the size you choose, from ${sizeLabel(piece)}. Today it is the only piece in the store with augmented reality.`,
              )}
            </p>
          </div>
          <Link href={`/obra/${piece.slug}/`} className={`${primary} shrink-0`}>
            {t('Comprar desde', 'Buy from')} ${formatNumber(priceOf(piece))} MXN
          </Link>
        </div>
      </section>
    </>
  );
}
