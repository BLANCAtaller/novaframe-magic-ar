'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { useT } from '@/contexts/LanguageContext';
import { CAMERA } from '@/config/store';
import { findPiece, priceOf } from '@/data/catalog';
import { cn, formatNumber } from '@/lib/utils';
import { useInView } from './hooks';
import { bodyText, container, primaryButton, secondaryButton, sectionTitle } from './ui';
import s from './living.module.css';

// [x %, y desde abajo %, tamaño en % del ancho, cuánto sube en % del ancho, duración s, desfase s].
// Los puntos son los montones de espuma de la obra, los mismos de la experiencia de cámara.
const BUBBLES = [
  [8, 16, 6, 92, 7.5, 0], [14, 20, 3.5, 78, 6.2, 2.1], [30, 14, 8, 98, 8.4, 1.2], [38, 14, 4, 84, 6.8, 3.6],
  [45, 14, 5.4, 90, 7.8, 5.4], [60, 18, 9.5, 88, 9, 7.6], [67, 24, 4, 74, 6.4, 5.8], [75, 28, 6.4, 80, 8, 6.9],
  [82, 32, 4.6, 66, 7, 1.7], [88, 34, 7.4, 74, 8.6, 3.2], [93, 30, 3.6, 70, 6, 5.2], [22, 15, 4.6, 86, 7.2, 6.3],
];

/** La cámara ya está publicada: se dice qué reconoce, porque no son todas las obras de la tienda. */
function CameraReady({ t }) {
  return (
    <section aria-labelledby="titulo-ar" className="py-16 sm:py-24">
      <div className={container}>
        <h2 id="titulo-ar" className={sectionTitle}>{t('Un QR para todos tus cuadros', 'One QR for all your pictures')}</h2>
        <p className={cn(bodyText, 'mt-6 max-w-[38rem]')}>
          {t('Apuntas la cámara de tu teléfono y la obra se mueve. Hoy reconoce Astronauta Wormhole, tres obras de Van Gogh y La gran ola. Las demás obras de la tienda todavía no.', 'Point your phone camera and the artwork moves. Today it recognizes Wormhole Astronaut, three works by Van Gogh and The Great Wave. The other pieces in the store do not work with it yet.')}
        </p>
        <ul className="mt-8 flex h-24 gap-2 sm:h-44 sm:gap-4">
          {CAMERA.pieces.map(({ image, name, width, height }) => (
            // Cada una crece según su forma: así las cinco caben en una fila sin recortarse.
            <li key={image} style={{ flex: `${width / height} 1 0%` }} className="flex min-w-0 items-end">
              <img src={image} alt={t(name.es, name.en)} width={width} height={height} loading="lazy" className="h-auto max-h-full w-auto max-w-full" />
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <a href={CAMERA.url} className={primaryButton}>{t('Abrir cámara', 'Open camera')}</a>
          <Link href="/realidad-aumentada/" className={secondaryButton}>{t('Ver qué cuadros reconoce', 'See which pictures it recognizes')}</Link>
        </div>
      </div>
    </section>
  );
}

/** Mientras ninguna obra a la venta tiene realidad aumentada, la frase va como lo que viene, no como algo que ya se compra. */
function OneCode({ t }) {
  return (
    <section aria-labelledby="titulo-ar" className="py-16 sm:py-24">
      <div className={container}>
        <h2 id="titulo-ar" className={sectionTitle}>{t('Un QR para todos tus cuadros', 'One QR for all your pictures')}</h2>
        <p className={cn(bodyText, 'mt-6 max-w-[38rem]')}>
          {t('Escaneas un solo código y la obra se mueve en tu teléfono, tengas un cuadro o varios. Lo estamos preparando y todavía no viene con las obras de la tienda.', 'Scan a single code and the artwork moves on your phone, whether you own one picture or several. We are working on it and it does not come with the pieces in the store yet.')}
        </p>
        <Link href="/realidad-aumentada/" className={cn(secondaryButton, 'mt-8')}>{t('Ver cómo será', 'See how it will work')}</Link>
      </div>
    </section>
  );
}

export default function LivingArt() {
  const t = useT();
  const artRef = useRef(null);
  const inView = useInView(artRef);
  const piece = findPiece('matias-bubble-bath');
  if (CAMERA.live) return <CameraReady t={t} />;
  if (!piece) return <OneCode t={t} />;

  return (
    <section aria-labelledby="titulo-ar" className={cn(s.section, 'relative overflow-x-clip py-16 sm:py-24')} style={{ '--accent': piece.accent }}>
      <div className={cn(container, 'grid items-center gap-16 lg:grid-cols-[1.15fr_1fr] lg:gap-14')}>
        <div ref={artRef} className={cn(s.scene, !inView && s.paused)}>
          <img
            src={piece.thumb}
            srcSet={`${piece.thumb} 600w, ${piece.image} 1400w`}
            sizes="(min-width: 1024px) 620px, 92vw"
            width="1400"
            height="1155"
            loading="lazy"
            alt={piece.name}
            className={s.art}
          />
          <div aria-hidden="true">
            {BUBBLES.map(([x, y, size, rise, duration, offset]) => (
              <span
                key={`${x}-${y}`}
                className={s.bubble}
                style={{ left: `${x}%`, bottom: `${y}%`, width: `${size}%`, '--rise': `${rise}cqw`, animationDuration: `${duration}s`, animationDelay: `${-offset}s` }}
              />
            ))}
          </div>
        </div>
        <div>
          <h2 id="titulo-ar" className={sectionTitle}>{t('Este baño se sale del cuadro', 'This bath spills out of the frame')}</h2>
          <p className={cn(bodyText, 'mt-6')}>
            {t(
              'Apuntas la cámara del teléfono a Matías y el agua se mueve, sube el humo y las burbujas flotan fuera de la lona. Se abre en el navegador, sin instalar nada.',
              'Point your phone camera at Matías and the water moves, the smoke rises and the bubbles float off the picture. It opens in your browser, nothing to install.',
            )}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/realidad-aumentada/" className={primaryButton}>{t('Ver cómo cobra vida', 'See it come alive')}</Link>
            <Link href={`/obra/${piece.slug}/`} className={secondaryButton}>
              {t('Matías desde', 'Matías from')} ${formatNumber(priceOf(piece))}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
