'use client';

import { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTexture } from '@react-three/drei';
import { Check, Loader2, Minus, Plus, RotateCcw, ShoppingBag, X } from 'lucide-react';
import { useT } from '@/contexts/LanguageContext';
import { dimensionsOf, sizeLabel } from '@/data/catalog';
import { sizesToTry } from '@/data/medidas';
import { NOVAFRAME_WHATSAPP } from '@/lib/phone';
import { cn, formatNumber } from '@/lib/utils';
import SalaFoto from './SalaFoto';
import SalaRecorrible from './SalaRecorrible';
import { hangAt } from './recorrido';
import { layoutRow } from './rooms';
import { isModeled } from './salaHorneada';

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-blue';
const ROUND = `grid h-12 w-12 place-items-center rounded-full border border-white/25 bg-black/75 text-white transition-colors hover:border-neon-blue hover:text-neon-blue ${FOCUS}`;

/**
 * La sala en 3D, a pantalla completa: con dos dedos se camina, y dentro de la página ese
 * gesto pelearía con el de bajar.
 *
 * arrangement: ref donde queda el acomodo del cliente, para que siga ahí si sale y vuelve a entrar.
 * onAdd(piece, size): si viene, la medida que ya se vende se puede agregar desde aquí.
 * onResize(piece, size): avisa afuera, para que la página muestre la misma medida.
 */
export default function Sala3D({ items, room, arrangement, onAdd, onResize, onClose, onError }) {
  const t = useT();
  const box = useRef(null);
  const api = useRef(null);
  const [ready, setReady] = useState(false);
  const [hint, setHint] = useState(true);
  const [selected, setSelected] = useState(null);
  const modeled = isModeled(room);

  const placed = useMemo(() => {
    const seen = {};
    return layoutRow(items).placed.map(({ piece, size, x }) => {
      seen[piece.slug] = (seen[piece.slug] ?? 0) + 1;
      return { id: `${piece.slug}|${seen[piece.slug]}`, piece, size, x: x / 100, y: 0 };
    });
  }, [items]);
  // id → { x, y, size, from }. `from` es la medida que tenía afuera: si allá elige otra, esa manda.
  const [changes, setChanges] = useState(() => arrangement?.current ?? {});
  useEffect(() => { if (arrangement) arrangement.current = changes; }, [arrangement, changes]);
  const frames = useMemo(() => placed.map((p) => {
    const { size, from, ...moved } = changes[p.id] ?? {};
    const f = { ...p, ...moved, size: from === p.size ? size : p.size };
    const { width, height } = dimensionsOf(p.piece, f.size);
    return { ...f, own: p.size, art: p.piece.image, width: width / 100, height: height / 100, selected: p.id === selected };
  }), [placed, changes, selected]);
  const current = frames.find((f) => f.selected);

  const change = useCallback((id, patch) => setChanges((all) => ({ ...all, [id]: { ...all[id], ...patch } })), []);
  const resize = (size) => {
    const { width, height } = dimensionsOf(current.piece, size);
    change(current.id, { size, from: current.own, ...hangAt({ x: current.x, y: current.y, width: width / 100, height: height / 100 }) });
    onResize?.(current.piece, size);
  };

  // La página de atrás no se mueve mientras se recorre la sala, y al salir el foco regresa a su lugar.
  useEffect(() => {
    const before = document.activeElement;
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = 'hidden';
    box.current.focus({ preventScroll: true });
    return () => { document.documentElement.style.overflow = overflow; before?.focus?.({ preventScroll: true }); };
  }, []);

  // Sin limpiar, la imagen que falló por mala señal queda en memoria como error y reintentar no sirve.
  const fail = useCallback(() => {
    useTexture.clear([room.photo, ...items.map((i) => i.piece.image)]);
    onError();
  }, [room.photo, items, onError]);
  const onReady = useCallback(() => setReady(true), []);
  const onTouch = useCallback(() => setHint(false), []);

  const nudge = (dx, dy) => {
    if (current) change(current.id, hangAt({ ...current, x: current.x + dx * 0.05, y: current.y + dy * 0.05 }));
    else if (dx) api.current?.turn(dx * 0.14, 0);
    else api.current?.turn(0, dy * 0.1);
  };
  const onKeyDown = (e) => {
    if (e.key === 'Tab') {
      const stops = [...box.current.querySelectorAll('button:not(:disabled), a[href], input')];
      const edge = e.shiftKey ? stops[0] : stops.at(-1);
      if (document.activeElement === edge || (e.shiftKey && document.activeElement === box.current)) {
        e.preventDefault();
        (e.shiftKey ? stops.at(-1) : stops[0]).focus();
      }
      return;
    }
    const walk = (a, s) => () => api.current?.walk?.(a, s);
    const action = {
      ArrowLeft: () => nudge(-1, 0), ArrowRight: () => nudge(1, 0), ArrowUp: () => nudge(0, 1), ArrowDown: () => nudge(0, -1),
      w: walk(0.3, 0), s: walk(-0.3, 0), a: walk(0, -0.3), d: walk(0, 0.3),
      '+': () => api.current?.zoom(0.85), '-': () => api.current?.zoom(1.18),
      Escape: () => (current ? setSelected(null) : onClose()),
    }[e.key];
    if (!action || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    e.stopPropagation();
    setHint(false);
    action();
  };

  return createPortal(
    <div
      ref={box}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      role="dialog"
      aria-modal="true"
      aria-label={t('Sala en 3D', '3D room')}
      className="fixed inset-0 z-[210] h-[100dvh] select-none overflow-hidden overscroll-none bg-black text-white outline-none [-webkit-touch-callout:none]"
    >
      <div className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing">
        <Boundary onError={fail}>
          {modeled
            ? <SalaRecorrible room={room} frames={frames} api={api} onSelect={(id) => { setSelected(id); setHint(false); }} onMove={change} onTouch={onTouch} onReady={onReady} onError={fail} />
            : <SalaFoto items={items} room={room} api={api} onReady={onReady} />}
        </Boundary>
      </div>

      {/* Mientras llega el 3D se ve la foto de esa sala, no un cuadro negro */}
      <div aria-hidden={ready} className={cn('pointer-events-none absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none', ready && 'opacity-0')}>
        <img src={room.photo} alt="" className="h-full w-full object-cover opacity-50 blur-md" />
        {!ready && (
          <p role="status" className="absolute inset-0 grid place-items-center">
            <span className="flex items-center gap-3 rounded-full bg-black/70 px-5 py-3 text-base">
              <Loader2 className="h-6 w-6 animate-spin text-neon-blue motion-reduce:animate-none" aria-hidden="true" />
              {t('Abriendo la sala', 'Opening the room')}
            </span>
          </p>
        )}
      </div>

      <button type="button" onClick={onClose} className={cn(ROUND, 'absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))]')} aria-label={t('Salir del 3D', 'Exit 3D')}><X size={22} aria-hidden="true" /></button>

      {ready && hint && modeled && (
        <div className="pointer-events-none absolute inset-x-3 bottom-[max(5.5rem,calc(env(safe-area-inset-bottom)+5rem))] mx-auto w-fit max-w-md rounded-2xl bg-black/80 px-5 py-4 text-base leading-relaxed">
          <p className="[@media(pointer:fine)]:hidden">{t('Un dedo gira. Dos dedos te mueven por el cuarto y pellizcar acerca.', 'One finger turns. Two fingers move you around the room and pinching zooms in.')}</p>
          <p className="hidden [@media(pointer:fine)]:block">{t('Arrastra para girar, con el botón derecho para caminar, y usa la rueda para acercarte.', 'Drag to turn, use the right button to walk, and the wheel to zoom in.')}</p>
          <p>{t('Toca un cuadro para moverlo o cambiar su medida.', 'Tap a piece to move it or change its size.')}</p>
        </div>
      )}

      {current ? (
        <Panel
          key={current.id} frame={current} t={t}
          onSize={resize} onDone={() => setSelected(null)}
          onAdd={onAdd && current.piece.type !== 'custom' ? () => onAdd(current.piece, current.size) : null}
        />
      ) : (
        <div className="absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 right-3 flex justify-between gap-2">
          <div>
            {modeled && Object.keys(changes).length > 0 && (
              <button type="button" onClick={() => setChanges({})} className={cn('min-h-12 rounded-full border border-white/25 bg-black/75 px-5 text-base font-bold hover:border-neon-blue hover:text-neon-blue', FOCUS)}>
                {t('Deshacer acomodo', 'Undo layout')}
              </button>
            )}
          </div>
          <div className="flex gap-2">
            {modeled && <button type="button" className={ROUND} onClick={() => api.current?.reset()} aria-label={t('Volver al inicio', 'Back to start')}><RotateCcw size={20} aria-hidden="true" /></button>}
            <button type="button" className={ROUND} onClick={() => api.current?.zoom(1.3)} aria-label={t('Alejar', 'Zoom out')}><Minus size={22} aria-hidden="true" /></button>
            <button type="button" className={ROUND} onClick={() => api.current?.zoom(0.75)} aria-label={t('Acercar', 'Zoom in')}><Plus size={22} aria-hidden="true" /></button>
          </div>
        </div>
      )}

      {/* Los cuadros se tocan en el lienzo; con teclado o lector de pantalla se eligen aquí */}
      {modeled && (
        <ul className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:left-3 focus-within:top-3 focus-within:rounded-xl focus-within:bg-black/85 focus-within:p-3">
          {frames.map((f) => (
            <li key={f.id}>
              <button type="button" aria-pressed={f.selected} onClick={() => setSelected(f.selected ? null : f.id)} className={cn('min-h-11 px-3 text-base', FOCUS)}>
                {t(`Mover o cambiar ${f.piece.name}, ${sizeLabel(f.piece, f.size)}`, `Move or change ${f.piece.name}, ${sizeLabel(f.piece, f.size)}`)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>,
    document.body,
  );
}

/** Medidas y precio del cuadro tocado. El precio siempre es el de la lista. */
function Panel({ frame, t, onSize, onAdd, onDone }) {
  const { piece, size } = frame;
  const sizes = useMemo(() => sizesToTry(piece), [piece]);
  const option = sizes.find((s) => s.size === size);
  const list = useRef(null);
  useEffect(() => { list.current?.querySelector('[aria-checked=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, []);
  const ask = t(
    `Hola, vi ${piece.name} en la sala 3D y me interesa en ${sizeLabel(piece, size)} ($${formatNumber(option.price)}). ¿Me la pueden imprimir en esa medida?`,
    `Hi, I saw ${piece.name} in the 3D room and I am interested in ${sizeLabel(piece, size)} ($${formatNumber(option.price)} MXN). Can you print it in that size?`,
  );
  const main = `inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-4 text-center text-base font-bold leading-tight text-black transition-colors hover:bg-neon-blue ${FOCUS}`;

  return (
    <section aria-label={piece.name} className="absolute inset-x-0 bottom-0 border-t border-white/15 bg-black/90 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:inset-x-auto sm:bottom-4 sm:left-4 sm:w-[26rem] sm:rounded-2xl sm:border">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-black leading-tight tracking-tight">{piece.name}</h2>
          <p aria-live="polite" className="mt-1 text-base text-white/85">
            {sizeLabel(piece, size)}{piece.type !== 'custom' && (option.ready ? t(', lista para entregar', ', ready to deliver') : t(', la confirmamos por WhatsApp', ', we confirm it over WhatsApp'))}
            {option.crop && t('. La imagen se recorta un poco.', '. The image is cropped a little.')}
          </p>
        </div>
        <p className="whitespace-nowrap text-2xl font-black tracking-tight tabular-nums">${formatNumber(option.price)}</p>
      </div>
      <div ref={list} role="radiogroup" aria-label={t('Medida', 'Size')} className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {sizes.map((s) => (
          <button
            key={s.size} type="button" role="radio" aria-checked={s.size === size} onClick={() => onSize(s.size)}
            className={cn('min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 text-base font-bold tabular-nums transition-colors', s.size === size ? 'border-neon-blue bg-neon-blue text-black' : 'border-white/35 hover:border-white', FOCUS)}
          >
            {sizeLabel(piece, s.size)}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-white/80">{t('Arrastra el cuadro para cambiarlo de lugar.', 'Drag the piece to change its place.')}</p>
      <div className="mt-3 flex gap-2">
        {option.ready && onAdd && <button type="button" onClick={onAdd} className={main}><ShoppingBag size={20} aria-hidden="true" /> {t('Agregar al carrito', 'Add to cart')}</button>}
        {!option.ready && <a href={`https://wa.me/${NOVAFRAME_WHATSAPP}?text=${encodeURIComponent(ask)}`} target="_blank" rel="noopener noreferrer" className={main}>{t('Pedirla en esta medida', 'Order it in this size')}</a>}
        <button type="button" onClick={onDone} className={cn('inline-flex min-h-[52px] items-center gap-2 rounded-2xl border-2 border-white/35 px-5 text-base font-bold hover:border-white', FOCUS)}><Check size={20} aria-hidden="true" /> {t('Listo', 'Done')}</button>
      </div>
    </section>
  );
}
