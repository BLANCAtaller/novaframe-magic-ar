'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Camera, Check, Share2, ShoppingBag, Shuffle, X } from 'lucide-react';
import { cropOf, cropToUrl, openPhoto } from '@/components/obras/foto';
import SizePicker from '@/components/obra/SizePicker';
import TituloNeon from '@/components/obras/TituloNeon';
import { useCart } from '@/contexts/CartContext';
import { useT } from '@/contexts/LanguageContext';
import { PIECES, defaultSize, dimensionsOf, priceOf, sizeLabel } from '@/data/catalog';
import { lineKey } from '@/lib/cart';
import { cn, formatNumber } from '@/lib/utils';
import RoomPicker from './RoomPicker';
import SalaPreview from './SalaPreview';
import AjustePared from './AjustePared';
import { ROOMS, fitsInRoom, getRoom } from './rooms';

const MAX = 3;
const FOCUS = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white';
const ICON = `grid h-11 w-11 shrink-0 place-items-center rounded-sm text-white/85 transition-colors hover:text-neon-blue disabled:text-white/30 ${FOCUS}`;

const START = ['astronauta-nubes-rosas', 'city-reflection']
  .map((slug) => PIECES.find((p) => p.slug === slug)).filter(Boolean)
  .map((piece) => ({ slug: piece.slug, size: piece.sizes[0] }));

const withPiece = (wall) => wall.map((w) => ({ ...w, piece: PIECES.find((p) => p.slug === w.slug) }));

/** Quita las primeras que se colgaron hasta que las demás quepan en ese muro. */
function trim(wall, room) {
  let next = wall.slice(-MAX);
  while (next.length > 1 && !fitsInRoom(withPiece(next), room)) next = next.slice(1);
  return next;
}

/** ?obras=slug,slug:42x52cm&sala=oficina → pared. Lo que ya no se vende se ignora. */
function readUrl() {
  const query = new URLSearchParams(window.location.search);
  const wall = (query.get('obras') ?? '').split(',').flatMap((part) => {
    const [slug, size] = part.split(':');
    const piece = PIECES.find((p) => p.slug === slug);
    if (!piece) return [];
    return [{ slug, size: piece.sizes.includes(size) ? size : defaultSize(piece) }];
  }).filter((w, i, all) => all.findIndex((o) => o.slug === w.slug) === i);
  const room = query.get('sala');
  return { wall, room: Object.hasOwn(ROOMS, room) ? room : null };
}

export default function ArmaTuPared() {
  const t = useT();
  const cart = useCart();
  const [room, setRoom] = useState('sala'); // id de rooms.js, o 'mia' con la foto del cliente
  const [photo, setPhoto] = useState(null);
  const [mine, setMine] = useState(null);
  const [adjusting, setAdjusting] = useState(false);
  const [opening, setOpening] = useState(false);
  const file = useRef(null);
  const place = room === 'mia' ? mine : getRoom(room);
  const [wall, setWall] = useState(START);
  const [selected, setSelected] = useState(-1);
  const [notice, setNotice] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const saved = readUrl();
    const firstRoom = saved.room ?? 'sala';
    setRoom(firstRoom);
    if (saved.wall.length) setWall(trim(saved.wall, getRoom(firstRoom)));
    setLoaded(true);
  }, []);

  // La pared vive en la dirección: se puede compartir y sobrevive a "atrás".
  useEffect(() => {
    if (!loaded) return;
    const obras = wall.map((w) => `${w.slug}:${w.size}`).join(',');
    window.history.replaceState(window.history.state, '', obras ? `?obras=${obras}&sala=${room === 'mia' ? 'sala' : room}` : window.location.pathname);
  }, [wall, room, loaded]);

  const items = useMemo(() => withPiece(wall), [wall]);
  const total = items.reduce((sum, w) => sum + priceOf(w.piece, w.size), 0);
  const inCart = (w) => cart.lines.some((line) => lineKey(line) === lineKey(w));
  const missing = items.filter((w) => !inCart(w));
  const name = (slug) => PIECES.find((p) => p.slug === slug).name;

  const toggle = (piece) => {
    setSelected(-1);
    if (wall.some((w) => w.slug === piece.slug)) {
      setWall(wall.filter((w) => w.slug !== piece.slug));
      setNotice(t(`Quitaste ${piece.name}.`, `You took down ${piece.name}.`));
      return;
    }
    const next = trim([...wall, { slug: piece.slug, size: defaultSize(piece) }], place);
    const out = wall.filter((w) => !next.some((n) => n.slug === w.slug)).map((w) => w.slug);
    setWall(next);
    setNotice(out.length
      ? t(`Colgaste ${piece.name} en lugar de ${out.map(name).join(' y ')}.`, `You hung ${piece.name} in place of ${out.map(name).join(' and ')}.`)
      : t(`Colgaste ${piece.name}.`, `You hung ${piece.name}.`));
  };

  const move = (from, to) => {
    const next = [...wall];
    next.splice(to, 0, ...next.splice(from, 1));
    setWall(next);
    setSelected(-1);
  };

  const changeRoom = (id) => {
    const next = trim(wall, getRoom(id));
    setRoom(id);
    setAdjusting(false);
    setWall(next);
    setNotice(next.length < wall.length ? t('En este muro caben menos: quitamos la primera.', 'This wall fits fewer: we took down the first one.') : '');
  };

  // La foto del cliente se abre aquí mismo; nunca se sube.
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);
  const openMine = async (chosen) => {
    setOpening(true);
    try {
      const opened = await openPhoto(chosen);
      // De una foto vertical interesa la parte alta: abajo casi siempre salen muebles.
      const square = await cropToUrl(opened, cropOf(opened, { width: 1, height: 1 }, { x: 0.5, y: 0.35, zoom: 1 }));
      URL.revokeObjectURL(opened.url);
      if (!square) throw new Error('sin recorte');
      if (room === 'mia') setRoom('sala');
      setMine(null);
      setPhoto(square);
      setAdjusting(true);
      setNotice('');
    } catch {
      setNotice(t('No pudimos abrir esa foto. Prueba con otra en JPG o PNG.', 'We could not open that photo. Try another one in JPG or PNG.'));
    } finally {
      setOpening(false);
    }
  };
  const hangMine = (made) => {
    const next = trim(wall, made);
    setMine(made);
    setRoom('mia');
    setAdjusting(false);
    setWall(next);
    setNotice(next.length < wall.length ? t('En tu pared caben menos: quitamos la primera.', 'Your wall fits fewer: we took down the first one.') : '');
  };

  const changeSize = (index, size) => {
    const next = wall.map((w, i) => (i === index ? { ...w, size } : w));
    if (!fitsInRoom(withPiece(next), place)) {
      setNotice(t('Esa medida no cabe con las otras en este muro. Quita una para verla.', 'That size does not fit next to the others on this wall. Take one down to see it.'));
      return;
    }
    setNotice('');
    setWall(next);
  };

  const surprise = () => {
    // Baraja hasta que salga otra combinación; con pocas piezas puede repetirse la misma.
    const current = wall.map((w) => w.slug).join();
    let next = wall;
    for (let i = 0; i < 8; i += 1) {
      const pool = PIECES.map((piece) => ({ piece, order: Math.random() })).sort((a, b) => a.order - b.order);
      next = trim(pool.slice(0, MAX).map(({ piece }) => ({ slug: piece.slug, size: defaultSize(piece) })), place);
      if (next.map((w) => w.slug).join() !== current) break;
    }
    setSelected(-1);
    setWall(next);
    setNotice(t(`Nueva pared: ${next.map((w) => name(w.slug)).join(', ')}.`, `New wall: ${next.map((w) => name(w.slug)).join(', ')}.`));
  };

  const share = async () => {
    const data = { title: 'NovaFrame', text: t('Mira cómo quedaría esta pared', 'Look at how this wall would turn out'), url: window.location.href };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(data.url);
      setNotice(t('Enlace copiado.', 'Link copied.'));
    } catch (error) {
      // Cerrar el menú de compartir también llega aquí y no es una falla.
      if (error.name !== 'AbortError') setNotice(t('No se pudo compartir. Copia la dirección de tu navegador.', 'Could not share. Copy the address from your browser.'));
    }
  };

  const buy = () => {
    missing.forEach(({ slug, size }) => cart.add({ slug, size }));
    cart.open();
  };

  const n = wall.length;
  let buyLabel = n === 1 ? t('Agregar al carrito', 'Add to cart') : t(`Agregar las ${n} al carrito`, `Add all ${n} to cart`);
  if (n === 0) buyLabel = t('Elige una obra', 'Choose an artwork');
  else if (missing.length === 0) buyLabel = t('Ver en tu carrito', 'See it in your cart');
  else if (missing.length < n) buyLabel = missing.length === 1 ? t('Agregar la que falta', 'Add the missing one') : t(`Agregar las ${missing.length} que faltan`, `Add the ${missing.length} missing`);

  const buyButton = (className) => (
    <button
      type="button" onClick={buy} disabled={n === 0} aria-haspopup="dialog"
      className={cn('inline-flex min-h-[52px] items-center justify-center gap-3 rounded-2xl bg-white px-5 text-base font-bold leading-tight text-black transition-[background-color,transform] hover:bg-neon-blue active:scale-[0.98] disabled:bg-white/15 disabled:text-white/70', FOCUS, className)}
    >
      {n > 0 && missing.length === 0 ? <Check size={20} aria-hidden="true" className="shrink-0" /> : <ShoppingBag size={20} aria-hidden="true" className="shrink-0" />}
      {buyLabel}
    </button>
  );

  return (
    <div className="relative">
      <div className="mx-auto w-full max-w-[100rem] sm:px-8">
        <header className="flex flex-col gap-3 px-5 pb-4 pt-4 sm:px-0 lg:flex-row lg:items-end lg:justify-between lg:gap-12 lg:pb-6 lg:pt-6">
          <TituloNeon className="text-[clamp(2.1rem,10.6vw,5.75rem)] leading-[0.88]">{t('Arma tu pared', 'Build your wall')}</TituloNeon>
          <p className="max-w-[30rem] text-pretty text-base leading-relaxed text-white/85 lg:text-lg">
            {t('Toca una obra para colgarla. Arrástrala para cambiarla de lugar. Los cuadros salen a escala entre sí; el cuarto es una referencia.', 'Tap an artwork to hang it. Drag it to change its place. Pieces are to scale with each other; the room is a reference.')}
          </p>
        </header>

        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-start lg:gap-8">
          <div className="min-w-0">
            {adjusting ? <AjustePared photo={photo} onDone={hangMine} onCancel={() => setAdjusting(false)} /> : <SalaPreview
              items={items} room={place} selected={selected} priority measures={n > 0}
              onSelect={(_, i) => setSelected(i === selected ? -1 : i)}
              onReorder={move}
              className="aspect-auto h-[min(112vw,44svh)] min-h-[320px] sm:aspect-auto sm:h-[min(66vw,52svh)] lg:min-h-[420px]"
            >
              {n === 0 && (
                <p className="pointer-events-none absolute inset-x-6 top-[30%] text-balance text-center text-xl font-black text-white [text-shadow:0_2px_12px_#000]">
                  {t('Tu pared está libre. Toca una obra.', 'Your wall is empty. Tap an artwork.')}
                </p>
              )}
            </SalaPreview>}

            <div className="mt-4 flex flex-wrap gap-2 px-4 sm:px-0">
              <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => { const [chosen] = e.target.files; e.target.value = ''; if (chosen) openMine(chosen); }} />
              <button type="button" onClick={() => file.current.click()} disabled={opening} className={cn('inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-sm border-2 border-neon-blue px-4 text-base font-bold text-neon-blue transition-colors hover:bg-neon-blue hover:text-black sm:flex-none', FOCUS)}>
                <Camera size={20} aria-hidden="true" />
                {opening ? t('Abriendo tu foto…', 'Opening your photo…') : photo ? t('Cambiar la foto', 'Change the photo') : t('Verlas en una foto de mi pared', 'See them on a photo of my wall')}
              </button>
              {photo && !adjusting && (
                <button type="button" onClick={() => (room === 'mia' || !mine ? setAdjusting(true) : hangMine(mine))} className={cn('inline-flex min-h-[52px] flex-1 items-center justify-center rounded-sm border-2 border-white/30 px-4 text-base font-bold transition-colors hover:border-white sm:flex-none', FOCUS)}>
                  {room === 'mia' || !mine ? t('Ajustar la escala', 'Adjust the scale') : t('Volver a mi pared', 'Back to my wall')}
                </button>
              )}
            </div>

            <Rack wall={wall} onToggle={toggle} />

            <div className="mt-4 flex flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-0">
              <RoomPicker value={room} onChange={changeRoom} className="sm:w-[24rem]" />
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={surprise} className={cn('inline-flex min-h-[52px] items-center justify-center gap-2 rounded-sm border-2 border-neon-pink px-4 text-base font-bold text-[#ff8bff] transition-colors hover:bg-neon-pink hover:text-black', FOCUS)}>
                  <Shuffle size={18} aria-hidden="true" /> {t('Sorpréndeme', 'Surprise me')}
                </button>
                <button type="button" onClick={share} disabled={n === 0} className={cn('inline-flex min-h-[52px] items-center justify-center gap-2 rounded-sm border-2 border-white/30 px-4 text-base font-bold transition-colors hover:border-white disabled:text-white/40', FOCUS)}>
                  <Share2 size={18} aria-hidden="true" /> {t('Compartir', 'Share')}
                </button>
              </div>
            </div>
          </div>

          <section aria-labelledby="en-tu-pared" className="px-4 pb-10 pt-10 sm:px-0 lg:pt-0">
            <h2 id="en-tu-pared" className="text-2xl font-black tracking-tight">
              {n === 0 ? t('Nada colgado', 'Nothing hung yet') : t(`${n} en tu pared`, `${n} on your wall`)}
            </h2>
            <p role="status" className="mt-1 min-h-6 text-base text-white/80">{notice}</p>

            <ul className="mt-2 divide-y divide-white/15 border-y border-white/15">
              {items.map((w, i) => (
                <li key={w.slug} className={cn('py-3', i === selected && 'shadow-[inset_3px_0_0_#00ffff]')}>
                  <div className="flex items-center gap-3 pl-3">
                    <div className="min-w-0 flex-1">
                      <Link href={`/obra/${w.slug}/`} className={cn('flex min-h-11 items-center text-lg font-black leading-tight tracking-tight underline-offset-4 hover:underline', FOCUS)}>{w.piece.name}</Link>
                      <p className="text-base text-white/80">{sizeLabel(w.piece, w.size)}, ${formatNumber(priceOf(w.piece, w.size))}</p>
                    </div>
                    <div className="flex">
                      <button type="button" disabled={i === 0} onClick={() => move(i, i - 1)} className={ICON} aria-label={t(`Mover ${w.piece.name} a la izquierda`, `Move ${w.piece.name} left`)}><ArrowLeft size={20} aria-hidden="true" /></button>
                      <button type="button" disabled={i === n - 1} onClick={() => move(i, i + 1)} className={ICON} aria-label={t(`Mover ${w.piece.name} a la derecha`, `Move ${w.piece.name} right`)}><ArrowRight size={20} aria-hidden="true" /></button>
                      <button type="button" onClick={() => toggle(w.piece)} className={ICON} aria-label={t(`Quitar ${w.piece.name}`, `Take down ${w.piece.name}`)}><X size={20} aria-hidden="true" /></button>
                    </div>
                  </div>
                  {w.piece.sizes.length > 1 && (
                    <div className="mt-3 pl-3"><SizePicker compact piece={w.piece} value={w.size} onChange={(size) => changeSize(i, size)} /></div>
                  )}
                </li>
              ))}
            </ul>

            <div className="mt-6 hidden lg:block">
              <p className="flex items-baseline justify-between text-lg"><span>Total</span> <Total value={total} className="text-5xl" /></p>
              {buyButton('mt-5 min-h-[60px] w-full text-lg')}
            </div>
          </section>
        </div>
      </div>

      <div className="sticky bottom-0 z-30 flex items-center justify-between gap-3 border-t border-white/20 bg-black/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:hidden">
        <p className="leading-tight"><Total value={total} className="block whitespace-nowrap text-2xl" /><span className="text-sm text-white/80">Total</span></p>
        {buyButton()}
      </div>
    </div>
  );
}

function Total({ value, className }) {
  return <span className={cn('font-black tracking-tighter tabular-nums', className)}>${formatNumber(value)} <span className="text-sm font-bold tracking-normal text-white/75">MXN</span></span>;
}

/** Repisa con las obras a la misma escala entre sí. La que está colgada deja su hueco. */
function Rack({ wall, onToggle }) {
  const t = useT();
  return (
    <div className="relative">
      <ul aria-label={t('Obras para colgar', 'Artworks to hang')} className="flex items-end gap-4 overflow-x-auto px-4 pb-0 pt-6 [--cm:1.4px] [scrollbar-width:none] sm:px-0 lg:justify-between lg:[--cm:1.7px]">
        {PIECES.map((piece) => {
          const on = wall.some((w) => w.slug === piece.slug);
          const { width, height } = dimensionsOf(piece, defaultSize(piece));
          return (
            <li key={piece.slug} className="shrink-0">
              <button
                type="button"
                aria-pressed={on}
                aria-label={`${piece.name}, ${sizeLabel(piece, defaultSize(piece))}, $${formatNumber(priceOf(piece, defaultSize(piece)))}`}
                onClick={() => onToggle(piece)}
                className={cn('group block outline-none focus-visible:ring-[3px] focus-visible:ring-white', on && 'outline-dashed outline-2 -outline-offset-2 outline-neon-blue')}
                style={{ width: `calc(${width} * var(--cm))`, height: `calc(${height} * var(--cm))` }}
              >
                <img
                  src={piece.thumb} alt="" width={width * 3} height={height * 3} draggable={false}
                  className={cn('h-full w-full object-cover transition-[transform,opacity] duration-200 motion-reduce:transition-none', on ? 'opacity-20' : 'group-hover:-translate-y-2 group-active:-translate-y-3')}
                />
              </button>
            </li>
          );
        })}
      </ul>
      <div aria-hidden="true" className="h-[3px] bg-gradient-to-r from-neon-blue via-white/70 to-neon-pink shadow-[0_6px_24px_2px_rgb(0_255_255/0.25)]" />
    </div>
  );
}
