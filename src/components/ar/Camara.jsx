'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { Expand, Sparkles } from 'lucide-react';
import JuegoCard from '@/components/obras/JuegoCard';
import TituloNeon from '@/components/obras/TituloNeon';
import { CAMERA } from '@/config/store';
import { useT } from '@/contexts/LanguageContext';
import { lowestPrice } from '@/data/catalog';
import { ANIMATED, GAMES } from '@/data/colecciones';
import { cn, formatNumber } from '@/lib/utils';

// Solo se baja al abrir una obra: trae el motor de animación.
const EnGrande = dynamic(() => import('@/components/vivo/EnGrande'), { ssr: false });

const JOINT = GAMES.filter((game) => game.joint);
const ITEMS = [...JOINT.map((game) => ({ id: `juego-${game.id}`, game })), ...ANIMATED.map((piece) => ({ id: piece.slug, piece }))];
// Primero las que Jesus escogió como principales.
const FIRST = ['mickey-money', 'matias-rosa', 'la-noche-estrellada', 'geisha-pop-art'];
const WALL = [...ANIMATED].sort((a, b) => ((FIRST.indexOf(a.slug) + 1 || 99) - (FIRST.indexOf(b.slug) + 1 || 99)));
const container = 'mx-auto max-w-[90rem] px-4 sm:px-6';
const heading = 'text-3xl font-black tracking-tight sm:text-4xl';
const button = 'inline-flex min-h-14 items-center justify-center rounded-2xl px-7 text-lg font-extrabold transition-colors';

/** La pestaña con la cámara ya publicada. Las obras que reconoce se abren en grande con su animación,
 *  como en el taller (Jesus, 31-dic-2026), y así se sabe cuáles se mueven antes de apuntarle a otra. */
export default function Camara() {
  const t = useT();
  const [open, setOpen] = useState(null);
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
            {t('¿Todavía no tienes el tuyo? Toca una obra y mírala en grande con su animación. Si ya lo tienes en la pared, abre la cámara y apúntale.', 'Don’t have yours yet? Tap a work to see it full screen with its animation. If it is already on your wall, open the camera and point at it.')}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={() => setOpen(WALL[0].slug)} className={`${button} gap-3 bg-neon-blue text-black hover:bg-white`}>
              <Expand size={22} aria-hidden="true" /> {t('Ver en grande', 'Full screen')}
            </button>
            <a href={CAMERA.url} className={`${button} border-2 border-white/50 hover:border-white`}>{t('Abrir cámara', 'Open camera')}</a>
          </div>

          <h2 className={`${heading} mt-16`}>{t('Cuadros que cobran vida', 'Pictures that come alive')}</h2>
          <p className="mt-3 max-w-[40rem] text-base text-white/80">{t('Estos son los que la cámara reconoce. Las demás obras de la tienda todavía no se mueven.', 'These are the ones the camera recognizes. The other works in the store do not move yet.')}</p>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-6 lg:gap-x-6">
            {WALL.map((piece) => (
              <li key={piece.slug}>
                <button type="button" onClick={() => setOpen(piece.slug)} aria-label={t(`Ver ${piece.name} en grande`, `See ${piece.name} full screen`)} className="group block w-full rounded-2xl text-left">
                  <span className="relative grid aspect-[4/5] place-items-center overflow-hidden rounded-2xl p-4" style={{ background: `radial-gradient(circle at 50% 45%, ${piece.accent}99, ${piece.accent}22 75%)` }}>
                    <img src={piece.thumb} alt="" loading="lazy" className="max-h-full min-h-0 max-w-full object-contain shadow-[0_14px_28px_rgb(0_0_0/0.5)] transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none" />
                    <span aria-hidden="true" className="absolute bottom-2 right-2 grid h-10 w-10 place-items-center rounded-full bg-black/75 text-neon-blue"><Expand size={18} /></span>
                  </span>
                  <span className="mt-3 block text-lg font-extrabold leading-tight decoration-2 underline-offset-4 group-hover:underline">{piece.name}</span>
                  <span className="mt-1 block text-base text-white/80">{piece.sizes.length > 1 && t('Desde ', 'From ')}${formatNumber(lowestPrice(piece))} MXN</span>
                </button>
              </li>
            ))}
          </ul>

          {JOINT.length > 0 && (
            <>
              <h2 className={cn(heading, 'mt-20 flex items-center gap-3')}><Sparkles size={30} aria-hidden="true" className="shrink-0 text-neon-blue" /> {t('Juntos hacen algo más', 'Together they do more')}</h2>
              <p className="mt-3 max-w-[40rem] text-base text-white/80">{t('Cuelga el juego completo y sus animaciones pasan de un cuadro a otro.', 'Hang the full set and the animations pass from one picture to the next.')}</p>
              <ul className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {JOINT.map((game) => <li key={game.id}><JuegoCard game={game} onOpen={(g) => setOpen(`juego-${g.id}`)} /></li>)}
              </ul>
            </>
          )}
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
      {open && <EnGrande items={ITEMS} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}
