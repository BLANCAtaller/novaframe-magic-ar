'use client';

import Link from 'next/link';
import { Expand } from 'lucide-react';
import JuegoAlCarrito from '@/components/carrito/JuegoAlCarrito';
import { focusRing } from '@/components/home/ui';
import { CAMERA, GAME_DISCOUNT } from '@/config/store';
import { useT } from '@/contexts/LanguageContext';
import { gamePrice, layoutOf } from '@/data/colecciones';
import { cn, formatNumber } from '@/lib/utils';

/** Un juego completo: sus cuadros a escala entre sí, el precio junto y por separado. */
export default function JuegoCard({ game, onOpen }) {
  const t = useT();
  const { aspect, places } = layoutOf(game);
  const { apart, together } = gamePrice(game);
  const saves = together < apart;
  const wall = (
    <span className="relative mx-auto block" style={{ width: `min(100%, calc(17rem / ${aspect.toFixed(4)}))`, aspectRatio: `1 / ${aspect}` }}>
      {game.pieces.map((piece, i) => (
        <img
          key={piece.slug}
          src={piece.thumb}
          alt=""
          loading="lazy"
          draggable={false}
          className="absolute object-cover shadow-[0_18px_30px_rgb(0_0_0/0.45)] transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none"
          style={{ left: `${places[i].x * 100}%`, bottom: `${places[i].y * 100}%`, width: `${places[i].w * 100}%`, height: `${places[i].h * 100}%` }}
        />
      ))}
    </span>
  );
  const stage = 'grid w-full place-items-center px-5 pb-1 pt-6 md:h-[19rem]';
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl" style={{ background: game.color }}>
      {game.joint && CAMERA.live ? (
        <button type="button" onClick={() => onOpen(game)} aria-label={t(`Ver juntos los cuadros de ${game.name}`, `See the ${game.name} pictures together`)} className={cn('group', stage, focusRing, '-outline-offset-4')}>{wall}</button>
      ) : <div className={cn('group', stage)}>{wall}</div>}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="text-3xl font-black leading-none tracking-tight">{game.name}</h3>
        <p className="mt-2 text-base leading-snug">{t(game.text.es, game.text.en)}</p>
        <ul className="mt-3 flex flex-wrap gap-x-4">
          {game.pieces.map((piece) => (
            <li key={piece.slug}><Link href={`/obra/${piece.slug}/`} className={cn('inline-flex min-h-11 items-center text-base font-bold underline underline-offset-4', focusRing)}>{piece.name}</Link></li>
          ))}
        </ul>
        <p className="mt-auto flex flex-wrap items-baseline gap-x-3 pt-4 tabular-nums">
          <span className="text-3xl font-black tracking-tight">${formatNumber(together)} <span className="text-base font-bold">MXN</span></span>
          {saves && <span className="text-base"><s>${formatNumber(apart)}</s> {t('por separado', 'separately')}</span>}
        </p>
        {saves && <p className="text-base font-bold">{t(`${Math.round(GAME_DISCOUNT * 100)}% menos al llevarte el juego completo`, `${Math.round(GAME_DISCOUNT * 100)}% off when you take the full set`)}</p>}
        <div className="mt-4 flex flex-wrap gap-3">
          <JuegoAlCarrito game={game} className="flex-1" />
          {game.joint && CAMERA.live && (
            <button type="button" onClick={() => onOpen(game)} className={cn('inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-2xl border-2 border-white/70 bg-black/25 px-5 text-base font-bold hover:border-white hover:bg-black/45', focusRing)}>
              <Expand size={18} aria-hidden="true" /> {t('Ver juntos', 'See together')}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
