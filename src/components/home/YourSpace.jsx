'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '@/contexts/LanguageContext';
import { PIECES, findPiece, sizeLabel } from '@/data/catalog';
import { cn } from '@/lib/utils';
import { useInView } from './hooks';
import { bodyText, container, focusRing, primaryButton, sectionTitle } from './ui';

const Loading = () => <div className="h-full w-full animate-pulse bg-white/5 motion-reduce:animate-none" />;
const SalaPreview = dynamic(() => import('@/components/sala/SalaPreview'), { ssr: false, loading: Loading });

const MAX_ON_WALL = 3;
// Tres del mismo formato y paleta: se ven como un conjunto desde el primer momento.
const SUGGESTED = ['astronauta-nubes-rosas', 'estatua-bubblegum', 'city-reflection'].filter((slug) => findPiece(slug));

export default function YourSpace() {
  const t = useT();
  const roomRef = useRef(null);
  const near = useInView(roomRef, { margin: '500px', once: true });
  const [saveData, setSaveData] = useState(false);
  const [chosen, setChosen] = useState(SUGGESTED.length ? SUGGESTED : [PIECES[0].slug]);

  // Con ahorro de datos activado, la sala se carga solo si la persona la pide.
  useEffect(() => setSaveData(Boolean(navigator.connection?.saveData)), []);

  const items = useMemo(
    () => chosen.map((slug) => findPiece(slug)).map((piece) => ({ piece, size: piece.sizes[0] })),
    [chosen],
  );

  const toggle = (slug) => setChosen((now) => {
    if (now.includes(slug)) return now.length > 1 ? now.filter((s) => s !== slug) : now;
    // Al llenarse la pared sale la más antigua, para que tocar siempre haga algo.
    return [...now, slug].slice(-MAX_ON_WALL);
  });

  return (
    <section aria-labelledby="titulo-espacio" className="bg-black py-16 sm:py-24">
      <div className={container}>
        <div className="grid gap-5 lg:grid-cols-2 lg:items-end lg:gap-12">
          <h2 id="titulo-espacio" className={sectionTitle}>{t('Mídela antes de colgarla', 'Size it up before you hang it')}</h2>
          <p className={bodyText}>
            {t('Cada cuadro aparece con su medida real en centímetros. Toca las obras para ponerlas o quitarlas de la pared.', 'Every piece appears at its real size in centimeters. Tap the artworks to put them on the wall or take them off.')}
          </p>
        </div>
      </div>

      <div ref={roomRef} className="mx-auto mt-10 h-[min(118vw,72svh)] max-w-[100rem] overflow-hidden bg-[#0a0a0a] sm:h-[min(56vw,680px)]">
        {near && !saveData && <SalaPreview items={items} room="sala" className="h-full w-full" />}
        {saveData && (
          <div className="grid h-full place-items-center">
            <button type="button" onClick={() => setSaveData(false)} className={primaryButton}>{t('Mostrar la sala', 'Show the room')}</button>
          </div>
        )}
      </div>

      <div className={cn(container, 'mt-6 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between')}>
        <div role="group" aria-label={t('Obras en la pared', 'Artworks on the wall')} className="flex flex-wrap gap-2 sm:gap-3">
          {PIECES.map((piece) => {
            const on = chosen.includes(piece.slug);
            return (
              <button
                key={piece.slug}
                type="button"
                aria-pressed={on}
                aria-label={`${piece.name}, ${sizeLabel(piece)}`}
                onClick={() => toggle(piece.slug)}
                className={cn('h-[76px] w-[68px] overflow-hidden rounded-sm border-2 p-1 transition-opacity', on ? 'border-[#00ffff]' : 'border-white/20 opacity-60 hover:opacity-100', focusRing)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={piece.thumb} alt="" width="60" height="68" loading="lazy" className="h-full w-full object-cover" />
              </button>
            );
          })}
        </div>
        <Link href="/arma-tu-pared/" className={cn(primaryButton, 'shrink-0')}>{t('Arma tu pared', 'Build your wall')}</Link>
      </div>
    </section>
  );
}
