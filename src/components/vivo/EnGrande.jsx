'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Rotate3d, Volume2, VolumeX, X } from 'lucide-react';
import AddToCartButton from '@/components/carrito/AddToCartButton';
import JuegoAlCarrito from '@/components/carrito/JuegoAlCarrito';
import { focusRing } from '@/components/home/ui';
import { useT } from '@/contexts/LanguageContext';
import { ORDER_DAYS } from '@/config/store';
import { defaultSize, dimensionsOf, isReady, priceOf, sizeLabel } from '@/data/catalog';
import { gamePrice, layoutOf } from '@/data/colecciones';
import { cn, formatNumber } from '@/lib/utils';
import Obra3D from './Obra3D';

const HOLD_MS = 15000; // un ciclo de casi todas las animaciones
// Lo que une a un juego rodea los cuadros o crece hacia arriba: se deja aire para que quepa, como en el taller.
const ROOM = {
  'rojo-japon': { width: 1.24, height: 1.24, lift: 0 },
  money: { width: 1.04, height: 1.6, lift: 0.31 },
};
const WORK_ROOM = { width: 1.3, height: 1.26, lift: 0 };
const GAME_ROOM = { width: 1.04, height: 1.3, lift: 0 };




/** Forma de lo que se ve: qué tanto aire pide y los cuadros que lo componen. */
function shapeOf({ piece, game }) {
  if (game) {
    const { aspect, places } = layoutOf(game);
    return { aspect, room: ROOM[game.id] ?? GAME_ROOM, parts: game.pieces.map((p, i) => ({ piece: p, place: places[i] })) };
  }
  const { width, height } = dimensionsOf(piece, defaultSize(piece));
  return { aspect: height / width, room: WORK_ROOM, parts: [{ piece, place: { x: 0, y: 0, w: 1, h: 1 } }] };
}

const round = 'grid h-12 min-w-12 place-items-center rounded-full border border-white/35 bg-black/55 text-white hover:border-white';

/** «Ver en grande», como en el taller: la obra a pantalla completa con su animación, que se gira y se
 *  acerca, y flechas para pasar a la que sigue. Cada uno de `items` es { id, piece } o { id, game }. */
export default function EnGrande({ items, start, onClose }) {
  const t = useT();
  const dialog = useRef(null);
  const art = useRef(null);
  const alive = useRef(null);
  const strip = useRef(null);
  const pointers = useRef(new Map());
  const [index, setIndex] = useState(() => Math.max(0, items.findIndex((item) => item.id === start)));
  const [playing, setPlaying] = useState(true);
  const [auto, setAuto] = useState(false);
  const [live, setLive] = useState(false);
  const [turned, setTurned] = useState(false);
  const [sound, setSound] = useState(false);
  const player = useRef(null);

  const item = items[index];
  const { piece, game } = item;
  const { aspect, room, parts } = useMemo(() => shapeOf(item), [item]);
  const name = piece?.name ?? game.name;
  const accent = piece?.accent ?? game.color;
  const go = useCallback((step) => setIndex((i) => (i + step + items.length) % items.length), [items.length]);
  const subject = useMemo(() => (game ? { slug: item.id, game: game.id, image: null } : piece), [item, game, piece]);

  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(false);
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = previous; el.close(); player.current?.encender(false); };
  }, []);

  useEffect(() => {
    if (!auto || !playing || !live) return undefined;
    const timer = setTimeout(() => go(1), HOLD_MS);
    return () => clearTimeout(timer);
  }, [auto, playing, live, index, go]);

  // La miniatura elegida siempre a la vista, y la imagen que sigue ya bajando.
  useEffect(() => {
    const row = strip.current;
    const current = row?.querySelector('[aria-current="true"]');
    if (current) row.scrollTo({ left: current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2, behavior: 'smooth' });
    if (!live) return;
    const next = items[(index + 1) % items.length];
    import('./escena').then(({ warm }) => (next.game?.pieces ?? [next.piece]).forEach((p) => warm(p.slug))).catch(() => {});
  }, [index, items, live]);

  // El sonido se conecta a lo que se está viendo. Nace apagado: solo suena si la persona lo pide.
  useEffect(() => {
    const scene = alive.current?.scene;
    const music = player.current;
    if (!music || !live || !scene) return undefined;
    const { animation, video } = scene.sound;
    music.setAnimacion({ sonido: animation.sonido ?? 'ninguno', volumen: animation.volumen ?? 60 });
    music.setVideo(video);
    music.andar(playing);
    music.encender(sound);
    scene.onEvent = (...event) => music.momento(...event);
    return () => { scene.onEvent = null; music.setVideo(null); };
  }, [live, index, sound, playing]);
  useEffect(() => { if (!live) player.current?.encender(false); }, [live]);
  useEffect(() => {
    const onHide = () => player.current?.esconder(document.hidden);
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  const toggleSound = async () => {
    if (!player.current) {
      try {
        const { crearSonido } = await import('@/lib/magic/taller/sonidos');
        player.current = crearSonido();
      } catch { return; } // sin red: se queda en silencio
    }
    // Dentro del toque: después el teléfono ya no deja abrir el audio.
    if (!sound && live) player.current.encender(true);
    setSound(!sound);
  };

  const turn = (dx, dy) => { alive.current?.turn(dx, dy); setTurned(true); setAuto(false); };
  const onPointerDown = (e) => {
    if (e.button > 0) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    const map = pointers.current;
    const from = map.get(e.pointerId);
    if (!from) return;
    const to = { x: e.clientX, y: e.clientY };
    if (map.size === 1) turn(to.x - from.x, to.y - from.y);
    else {
      const other = [...map].find(([id]) => id !== e.pointerId)[1];
      const gap = (p) => Math.hypot(p.x - other.x, p.y - other.y) || 1;
      alive.current?.zoom(gap(to) / gap(from), (to.x - from.x) / 2, (to.y - from.y) / 2);
      setAuto(false);
    }
    map.set(e.pointerId, to);
  };
  const onPointerEnd = (e) => pointers.current.delete(e.pointerId);

  const onKeyDown = (e) => {
    // Dentro del carrito, que se abre encima, las flechas son del carrito.
    if (!e.currentTarget.contains(e.target)) return;
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) { e.preventDefault(); go(step); }
  };

  const price = game ? gamePrice(game) : null;
  const size = piece && defaultSize(piece);
  const widthOf = `min(${(94 / room.width).toFixed(2)}cqw, ${(96 / room.height / aspect).toFixed(2)}cqh)`;

  return (
    <dialog
      ref={dialog}
      aria-label={t('Ver en grande', 'Full screen view')}
      onCancel={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); onClose(); } }}
      onKeyDown={onKeyDown}
      data-engrande=""
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-black p-0 text-white backdrop:bg-black"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-45 transition-[background] duration-500"
        style={{ background: `radial-gradient(70% 55% at 50% 40%, ${accent}, transparent 75%)` }}
      />
      <div className="relative grid h-full grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto]">
        <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
          <button
            type="button"
            aria-pressed={auto}
            onClick={() => { setAuto(!auto); if (!auto) setPlaying(true); }}
            className={cn('min-h-12 rounded-full border px-4 text-base font-bold', auto ? 'border-white bg-white text-black' : 'border-white/35 bg-black/55 hover:border-white', focusRing)}
          >
            {t('Pasar solas', 'Autoplay')}
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={toggleSound} aria-pressed={sound} aria-label={t('Sonido', 'Sound')} className={cn(round, focusRing)}>
              {sound ? <Volume2 size={20} aria-hidden="true" /> : <VolumeX size={20} aria-hidden="true" />}
            </button>
            <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? t('Pausar el movimiento', 'Pause the motion') : t('Reanudar el movimiento', 'Resume the motion')} className={cn(round, focusRing)}>
              {playing ? <Pause size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
            </button>
            <button type="button" onClick={onClose} aria-label={t('Cerrar', 'Close')} className={cn(round, focusRing)}>
              <X size={22} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          className="relative min-h-0 cursor-grab touch-none select-none active:cursor-grabbing"
          style={{ containerType: 'size' }}
          data-escenario=""
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onWheel={(e) => { alive.current?.zoom(Math.exp(-e.deltaY * 0.0015)); setAuto(false); }}
        >
          <div className="absolute inset-0 grid place-items-center">
            <div
              key={item.id}
              ref={art}
              className={cn('relative transition-opacity duration-300', live && 'opacity-0')}
              style={{ width: widthOf, aspectRatio: `1 / ${aspect}`, top: `calc(${widthOf} * ${(aspect * room.lift).toFixed(4)})` }}
            >
              {parts.map(({ piece: p, place }) => (
                <img
                  key={p.slug}
                  src={p.image}
                  alt=""
                  draggable={false}
                  className="absolute object-cover"
                  style={{ left: `${place.x * 100}%`, bottom: `${place.y * 100}%`, width: `${place.w * 100}%`, height: `${place.h * 100}%`, background: `url("${p.thumb}") center / cover` }}
                />
              ))}
            </div>
          </div>
          {live && !turned && (
            <p className="pointer-events-none absolute bottom-1 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-black/70 px-4 py-2 text-sm font-bold">
              <Rotate3d size={18} aria-hidden="true" /> {t('Arrastra para girar, dos dedos para acercar', 'Drag to turn, pinch to zoom')}
            </p>
          )}
        </div>

        <div className="relative z-10 grid grid-cols-[minmax(0,1fr)] gap-3 bg-gradient-to-t from-black via-black/85 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)] lg:items-end lg:gap-10">
          <div className="min-w-0" aria-live="polite">
            <h2 className="text-balance text-[clamp(1.75rem,7vw,4.25rem)] font-black leading-[0.95] tracking-tighter">{name}</h2>
            <p className="mt-2 text-base text-white/85">
              {game ? t(game.text.es, game.text.en) : sizeLabel(piece, size)}
              {piece && (isReady(piece, size)
                ? <span className="ml-3 inline-block rounded-full bg-neon-blue px-2.5 py-1 text-sm font-bold leading-tight text-black">{t('Lista para entregar', 'Ready to deliver')}</span>
                : <span className="ml-3">{t(`Sobre pedido, ${ORDER_DAYS.es}`, `Made to order, ${ORDER_DAYS.en}`)}</span>)}
            </p>
            <p className="mt-1 text-xl font-black tabular-nums">
              {game ? (
                <>
                  {price.together < price.apart && <><s className="mr-2 text-base font-normal text-white/75"><span className="sr-only">{t('Por separado', 'Separately')} </span>${formatNumber(price.apart)}</s></>}
                  ${formatNumber(price.together)}
                </>
              ) : <>${formatNumber(priceOf(piece, size))}</>}
              <span className="ml-1 text-base font-bold text-white/85">MXN{game && t(`, los ${game.pieces.length} cuadros`, `, all ${game.pieces.length} pictures`)}</span>
            </p>
          </div>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              {game
                ? <JuegoAlCarrito game={game} className="flex-1" />
                : <AddToCartButton key={piece.slug} slug={piece.slug} size={size} className="flex-1 px-4" />}
              {piece && (
                <Link href={`/obra/${piece.slug}/`} className={cn('inline-flex min-h-12 items-center text-base font-bold underline underline-offset-4 hover:text-neon-blue', focusRing)}>
                  {piece.sizes.length > 1 ? t('Otras medidas', 'Other sizes') : t('Ver detalles', 'See details')}
                </Link>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => go(-1)} aria-label={t('Anterior', 'Previous')} className={cn(round, 'shrink-0', focusRing)}><ChevronLeft size={24} aria-hidden="true" /></button>
              <div ref={strip} role="group" aria-label={t('Elige una obra', 'Choose a work')} className="relative flex min-w-0 flex-1 gap-1.5 overflow-x-auto overscroll-contain py-1 [scrollbar-width:none]">
                {items.map((other, i) => (
                  <button
                    key={other.id}
                    type="button"
                    aria-label={other.piece?.name ?? `${t('Juego', 'Set')} ${other.game.name}`}
                    aria-current={i === index}
                    onClick={() => setIndex(i)}
                    className={cn('flex h-14 min-w-11 shrink-0 items-center justify-center gap-0.5 rounded-lg border-2 p-0.5', i === index ? 'border-white' : 'border-transparent opacity-70 hover:opacity-100', focusRing)}
                  >
                    {(other.game?.pieces ?? [other.piece]).map((p) => (
                      <img key={p.slug} src={p.thumb} alt="" loading="lazy" draggable={false} className="h-full w-auto max-w-[3.75rem] rounded object-cover" />
                    ))}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => go(1)} aria-label={t('Siguiente', 'Next')} className={cn(round, 'shrink-0', focusRing)}><ChevronRight size={24} aria-hidden="true" /></button>
            </div>
          </div>
        </div>
        {/* El lienzo cubre toda la pantalla: lo que se sale del cuadro no se corta en una orilla. */}
        <Obra3D ref={alive} piece={subject} art={art} playing={playing} visible free onLive={setLive} className="pointer-events-none absolute inset-0 transition-opacity duration-300" />
      </div>
    </dialog>
  );
}
