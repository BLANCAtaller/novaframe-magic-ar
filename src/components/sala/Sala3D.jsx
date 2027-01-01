'use client';

import { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTexture } from '@react-three/drei';
import { Check, Loader2, Minus, PaintRoller, Sofa, Plus, RotateCcw, Ruler, ShoppingBag, Volume2, VolumeX, X } from 'lucide-react';
import { useLang, useT } from '@/contexts/LanguageContext';
import { dimensionsOf, priceOf, sizeLabel } from '@/data/catalog';
import { useSonido } from '@/components/vivo/useSonido';
import { cn, formatNumber } from '@/lib/utils';
import Decorar from './Decorar';
import ObraMedidas from './ObraMedidas';
import SalaFoto from './SalaFoto';
import SalaRecorrible from './SalaRecorrible';
import { anyTouch, hangFree, pushApart, rowHeight } from './recorrido';
import { lookOf, readRoom, saveRoom } from './cuarto';
import { isModeled, layoutRow } from './rooms';
import { EXTRAS } from './salaHorneada';

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const PATIENCE_MS = 2500; // lo más que se espera a que la obra cobre vida antes de mostrar la sala
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-blue';
const ROUND = `grid h-12 w-12 place-items-center rounded-full border border-white/25 bg-black/75 text-white transition-colors hover:border-neon-blue hover:text-neon-blue ${FOCUS}`;

/**
 * La sala en 3D, a pantalla completa: con dos dedos se camina, y dentro de la página ese
 * gesto pelearía con el de bajar.
 *
 * arrangement: ref donde queda el acomodo del cliente, para que siga ahí si sale y vuelve a entrar.
 * onAdd(piece, size): si viene, la medida que ya se vende se puede agregar desde aquí.
 * onRoom(id): si viene, se puede cambiar de cuarto sin salir. Obra, medida, tema y animación se conservan.
 * onResize(piece, size): avisa afuera, para que la página muestre la misma medida.
 */
export default function Sala3D({ items, room, arrangement, onAdd, onResize, onRoom, onClose, onError }) {
  const t = useT();
  const box = useRef(null);
  const api = useRef(null);
  const { lang } = useLang();
  const [loaded, setLoaded] = useState(null); // último cuarto que sí se vio
  const [lost, setLost] = useState(false); // el que pidió no cargó y volvimos al anterior
  const ready = loaded === room.id;
  const open = loaded !== null;
  const [hint, setHint] = useState(true);
  const [selected, setSelected] = useState(null);
  const modeled = isModeled(room);

  // Lo que se decora es del cuarto, no del cuadro: se queda al cambiar de obra, de medida, de juego o de espacio.
  const [decor, setDecor] = useState(readRoom);
  const [decorating, setDecorating] = useState(null); // pestaña abierta: 'cuarto', 'temas'…
  const [busy, setBusy] = useState(false);
  const look = useMemo(() => lookOf(decor, room.id), [decor, room.id]);
  useEffect(() => saveRoom(decor), [decor]);

  const placed = useMemo(() => {
    const seen = {};
    return items.map(({ piece, size, frame, light }) => {
      seen[piece.slug] = (seen[piece.slug] ?? 0) + 1;
      return { id: `${piece.slug}|${seen[piece.slug]}`, piece, size, frame, led: light };
    });
  }, [items]);
  // id → { x, y, size, from }. `from` es la medida que tenía afuera: si allá elige otra, esa manda.
  // `x` y `y` solo existen cuando el cliente movió un cuadro; mientras no, la fila se acomoda sola.
  const [changes, setChanges] = useState(() => arrangement?.current ?? {});
  useEffect(() => { if (arrangement) arrangement.current = changes; }, [arrangement, changes]);
  const { list, moved } = useMemo(() => {
    const sized = placed.map((p) => {
      const { size, from } = changes[p.id] ?? {};
      const now = from === p.size ? size : p.size;
      const { width, height } = dimensionsOf(p.piece, now);
      return { ...p, size: now, own: p.size, art: p.piece.image, width: width / 100, height: height / 100 };
    });
    const own = sized.map((f) => ({ ...f, x: changes[f.id]?.x, y: changes[f.id]?.y }));
    if (own.every((f) => f.x !== undefined) && !anyTouch(own)) return { list: own, moved: true };
    const y = modeled ? rowHeight(sized, EXTRAS[room.id].solid[0][4]) : 0;
    return { list: layoutRow(sized).placed.map((p, i) => ({ ...sized[i], x: p.x / 100, y })), moved: false };
  }, [placed, changes, modeled, room]);
  const frames = useMemo(() => list.map((f) => ({ ...f, selected: f.id === selected })), [list, selected]);
  const current = frames.find((f) => f.selected);
  const only = frames.length === 1 && frames[0].piece.type !== 'custom' ? frames[0] : null;

  // Las obras con realidad aumentada arrancan solas al entrar (Jesus, 31-dic-2026), también si el equipo pide
  // menos movimiento: el botón para apagarlas está a la vista. Esperan a que la sala ya se vea, para no retrasarla.
  const canLive = frames.some((f) => f.piece.ar);
  const [playing, setPlaying] = useState(true);
  const [source, setSource] = useState(null);
  const [sound, toggleSound] = useSonido({ source, playing });
  const vida = { started: canLive && open, playing, onSource: setSource };
  // Armar un juego ocupa al equipo casi un segundo. La primera vez se espera detrás de la foto, para que la
  // sala no aparezca a tirones; si tarda de más, se muestra con los cuadros quietos.
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    if (!open || waited) return undefined;
    const timer = setTimeout(() => setWaited(true), canLive && !source ? PATIENCE_MS : 0);
    return () => clearTimeout(timer);
  }, [open, waited, canLive, source]);
  const shown = ready && waited;

  /** Guarda dónde quedó cada cuadro: el que se movió y los que estaban en la fila. */
  const keep = (all, at) => Object.fromEntries(at.map(({ id, x, y }) => [id, { ...all[id], x, y }]));
  const move = (id, pos) => setChanges((all) => keep(all, frames.map((f) => (f.id === id ? { ...f, ...pos } : f))));
  const resize = (size) => {
    const { width, height } = dimensionsOf(current.piece, size);
    const grown = frames.map((f) => (f === current ? { ...f, width: width / 100, height: height / 100 } : f));
    // Si el cliente ya los acomodó, los demás le hacen lugar; si así no caben, vuelven a la fila.
    const at = moved ? pushApart(grown, current.id) : null;
    setChanges((all) => {
      const sizes = Object.fromEntries(frames.map(({ id }) => [id, { size: all[id]?.size, from: all[id]?.from }]));
      const next = { ...sizes, [current.id]: { size, from: current.own } };
      return at ? keep(next, at) : next;
    });
    onResize?.(current.piece, size);
  };
  // Cuando la fila crece, la cámara se hace para atrás.
  const span = frames.map((f) => `${f.id}${f.size}`).join();
  useEffect(() => { if (ready) api.current?.widen?.(); }, [span]); // eslint-disable-line react-hooks/exhaustive-deps

  // La página de atrás no se mueve mientras se recorre la sala, y al salir el foco regresa a su lugar.
  useEffect(() => {
    const before = document.activeElement;
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = 'hidden';
    box.current.focus({ preventScroll: true });
    return () => { document.documentElement.style.overflow = overflow; before?.focus?.({ preventScroll: true }); };
  }, []);

  // Al cerrar el panel se va el botón que tenía el foco: sin esto, Escape y las flechas dejan de responder.
  useEffect(() => {
    if (!selected && !decorating && !box.current.contains(document.activeElement)) box.current.focus({ preventScroll: true });
  }, [selected, decorating]);

  const changeRoom = (id) => {
    if (id === room.id) return;
    // Se conservan las medidas; el lugar en la pared no, porque ahí puede haber otro mueble.
    setChanges((all) => Object.fromEntries(Object.entries(all).map(([key, { size, from }]) => [key, { size, from }])));
    setLost(false);
    onRoom(id);
  };
  // Sin limpiar, la imagen que falló por mala señal queda en memoria como error y reintentar no sirve.
  const fail = () => {
    useTexture.clear([room.photo, ...items.map((i) => i.piece.image)]);
    onError();
  };
  /** Un cuarto que no carga nunca deja el cuadro en el vacío: se regresa al anterior o se sale a la foto. */
  const roomFailed = (_, fatal) => {
    if (fatal || !onRoom || !open || ready) { fail(); return; }
    setLost(true);
    setLoaded(null);
    onRoom(loaded);
  };
  const onReady = useCallback((id) => setLoaded(id), []);
  const onPhotoReady = useCallback(() => setLoaded(room.id), [room.id]);
  useEffect(() => {
    if (!lost || !ready) return undefined;
    const timer = setTimeout(() => setLost(false), 6000);
    return () => clearTimeout(timer);
  }, [lost, ready]);
  // Se quita sola: tapa el cuarto justo cuando la obra cobra vida.
  useEffect(() => {
    if (!shown) return undefined;
    const timer = setTimeout(() => setHint(false), 7000);
    return () => clearTimeout(timer);
  }, [shown]);
  const onTouch = useCallback(() => setHint(false), []);

  const nudge = (dx, dy) => {
    if (current) {
      const at = hangFree({ ...current, x: current.x + dx * 0.05, y: current.y + dy * 0.05 }, frames.filter((f) => f !== current));
      if (at) move(current.id, at);
    }
    else if (dx) api.current?.turn(dx * 0.14, 0);
    else api.current?.turn(0, dy * 0.1);
  };
  const onKeyDown = (e) => {
    if (e.target.type === 'color' && e.key !== 'Tab') return;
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
      Escape: () => { if (decorating) setDecorating(null); else if (current) setSelected(null); else onClose(); },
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
            ? <SalaRecorrible room={room} frames={frames} api={api} onSelect={(id) => { setSelected(id); setDecorating(null); setHint(false); }} onMove={move} onTouch={onTouch} onReady={onReady} onError={roomFailed} onBusy={setBusy} look={look} vida={vida} />
            : <SalaFoto items={items} frames={frames} room={room} api={api} onReady={onPhotoReady} vida={vida} />}
        </Boundary>
      </div>

      {/* Mientras llega el 3D se ve la foto de esa sala, no un cuadro negro */}
      <div aria-hidden={shown} className={cn('pointer-events-none absolute inset-0 bg-black transition-opacity duration-500 motion-reduce:transition-none', shown && 'opacity-0')}>
        <img src={room.photo} alt="" className="h-full w-full object-cover opacity-50 blur-md" />
        {!shown && (
          <p role="status" className="absolute inset-0 grid place-items-center">
            <span className="flex items-center gap-3 rounded-full bg-black/70 px-5 py-3 text-base">
              <Loader2 className="h-6 w-6 animate-spin text-neon-blue motion-reduce:animate-none" aria-hidden="true" />
              {t('Abriendo el cuarto', 'Opening the room')}
            </span>
          </p>
        )}
      </div>

      <button type="button" onClick={onClose} className={cn(ROUND, 'absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))]')} aria-label={t('Salir del 3D', 'Exit 3D')}><X size={22} aria-hidden="true" /></button>

      {lost && ready && (
        <p role="status" className="absolute inset-x-3 top-[max(5rem,calc(env(safe-area-inset-top)+4.5rem))] z-10 mx-auto w-fit max-w-md rounded-2xl bg-black/85 px-5 py-3 text-base">
          {t('Ese cuarto no cargó. Revisa tu conexión e inténtalo otra vez.', 'That room did not load. Check your connection and try again.')}
        </p>
      )}

      {open && canLive && (
        <div className="absolute left-3 top-[max(0.75rem,env(safe-area-inset-top))] flex items-center gap-2">
          {/* Un solo botón para las dos vistas: el cuadro como se cuelga, y lo que se ve con la cámara */}
          <button
            type="button" role="switch" aria-checked={playing}
            onClick={() => setPlaying(!playing)}
            className={cn('flex min-h-12 items-center gap-3 rounded-full border bg-black/75 py-1.5 pl-4 pr-3 text-left text-sm font-bold leading-tight transition-colors max-[374px]:w-min', playing ? 'border-neon-blue' : 'border-white/25 hover:border-white', FOCUS)}
          >
            {t('Realidad aumentada', 'Augmented reality')}
            <span aria-hidden="true" className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', playing ? 'bg-neon-blue' : 'bg-white/30')}>
              <span className={cn('absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform motion-reduce:transition-none', playing && 'translate-x-5 bg-black')} />
            </span>
          </button>
          {source && playing && (
            <button type="button" onClick={toggleSound} aria-pressed={sound} className={ROUND} aria-label={t('Sonido', 'Sound')}>
              {sound ? <Volume2 size={20} aria-hidden="true" /> : <VolumeX size={20} aria-hidden="true" />}
            </button>
          )}
        </div>
      )}

      {shown && hint && modeled && (
        <div className="pointer-events-none absolute inset-x-3 bottom-[max(9.5rem,calc(env(safe-area-inset-bottom)+9rem))] sm:bottom-[max(5.5rem,calc(env(safe-area-inset-bottom)+5rem))] mx-auto w-fit max-w-md rounded-2xl bg-black/80 px-5 py-4 max-sm:mr-[4rem] text-base leading-relaxed">
          <p className="[@media(pointer:fine)]:hidden">{t('Un dedo gira. Dos dedos te mueven por el cuarto y pellizcar acerca.', 'One finger turns. Two fingers move you around the room and pinching zooms in.')}</p>
          <p className="hidden [@media(pointer:fine)]:block">{t('Arrastra para girar, con el botón derecho para caminar, y usa la rueda para acercarte.', 'Drag to turn, use the right button to walk, and the wheel to zoom in.')}</p>
          <p>{t('Toca un cuadro para moverlo o cambiar su medida.', 'Tap a piece to move it or change its size.')}</p>
        </div>
      )}

      {decorating && <Decorar room={room.id} tab={decorating} onTab={setDecorating} onRoom={onRoom && changeRoom} choice={decor} onChange={setDecor} busy={busy || !ready} onDone={() => setDecorating(null)} />}
      {decorating ? null : current ? (
        <Panel
          key={current.id} frame={current} frames={frames} onPick={setSelected} t={t}
          onSize={resize} onDone={() => setSelected(null)}
          onAdd={onAdd && current.piece.type !== 'custom' ? () => onAdd(current.piece, current.size) : null}
        />
      ) : (
        <div className="absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 right-3 flex flex-wrap items-end justify-between gap-2">
          {/* Con una sola obra, comprarla no debe depender de adivinar que se toca */}
          {open && modeled && only && (
            <button type="button" onClick={() => { setSelected(only.id); setHint(false); }} className={cn('flex min-h-[52px] w-full items-center justify-between gap-4 rounded-2xl bg-white px-5 text-left text-base font-bold leading-tight text-black transition-colors hover:bg-neon-blue sm:order-1 sm:mx-auto sm:w-auto', FOCUS)}>
              <span>{t('Medida y compra', 'Size and buy')}</span>
              <span className="whitespace-nowrap tabular-nums">{sizeLabel(only.piece, only.size)}, ${formatNumber(priceOf(only.piece, only.size))}</span>
            </button>
          )}
          {open && modeled && !only && frames.length > 1 && (
            <button type="button" onClick={() => { setSelected(frames[0].id); setHint(false); }} className={cn('flex min-h-[52px] w-full items-center justify-center gap-3 rounded-2xl bg-white px-5 text-base font-bold leading-tight text-black transition-colors hover:bg-neon-blue sm:order-1 sm:mx-auto sm:w-auto', FOCUS)}>
              <Ruler size={20} aria-hidden="true" /> {t('Cambiar medidas', 'Change sizes')}
            </button>
          )}
          <div className="flex flex-wrap-reverse gap-2">
            {open && modeled && onRoom && (
              <button type="button" onClick={() => { setDecorating('cuarto'); setHint(false); }} aria-label={t(`Cambiar de cuarto. Ahora: ${room.name.es}`, `Change room. Now: ${room.name.en}`)} className={cn('flex min-h-12 items-center gap-2 rounded-full border border-white/25 bg-black/75 px-5 text-base font-bold transition-colors hover:border-neon-blue hover:text-neon-blue', FOCUS)}>
                <Sofa size={20} aria-hidden="true" /> {room.name[lang === 'EN' ? 'en' : 'es']}
              </button>
            )}
            {open && modeled && (
              <button type="button" onClick={() => { setDecorating('temas'); setHint(false); }} className={cn('flex min-h-12 items-center gap-2 rounded-full border border-white/25 bg-black/75 px-5 text-base font-bold transition-colors hover:border-neon-blue hover:text-neon-blue', FOCUS)}>
                <PaintRoller size={20} aria-hidden="true" /> {t('Decorar', 'Decorate')}
              </button>
            )}
            {modeled && (moved || frames.some((f) => f.size !== f.own)) && (
              <button type="button" onClick={() => setChanges({})} className={cn('min-h-12 rounded-full border border-white/25 bg-black/75 px-5 text-base font-bold hover:border-neon-blue hover:text-neon-blue', FOCUS)}>
                {t('Deshacer acomodo', 'Undo layout')}
              </button>
            )}
          </div>
          {/* En teléfono van en columna: en la fila ya están el cuarto y la decoración */}
          <div className="flex gap-2 max-sm:absolute max-sm:bottom-full max-sm:right-0 max-sm:mb-3 max-sm:flex-col sm:order-2">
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

/** El cuadro tocado: medida, precio y compra. */
function Panel({ frame, frames, t, onPick, onSize, onAdd, onDone }) {
  const { piece, size } = frame;
  const main = `inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-4 text-center text-base font-bold leading-tight text-black transition-colors hover:bg-neon-blue ${FOCUS}`;

  return (
    <section aria-label={piece.name} className="absolute inset-x-0 bottom-0 border-t border-white/15 bg-black/90 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:inset-x-auto sm:bottom-4 sm:left-4 sm:w-[26rem] sm:rounded-2xl sm:border">
      {frames.length > 1 && (
        <div role="group" aria-label={t('Cuadro', 'Picture')} className={cn('mb-3 grid gap-2', frames.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
          {frames.map((f) => (
            <button key={f.id} type="button" aria-pressed={f.selected} aria-label={`${f.piece.name}, ${sizeLabel(f.piece, f.size)}`} onClick={() => onPick(f.id)} className={cn('flex h-14 min-w-0 items-center gap-2 rounded-2xl border-2 p-1 text-left transition-colors', f.selected ? 'border-neon-blue bg-neon-blue/10' : 'border-white/25 hover:border-white', FOCUS)}>
              <img src={f.piece.thumb} alt="" className="h-full w-10 shrink-0 rounded-xl object-cover" />
              <span className="whitespace-nowrap text-sm font-bold tabular-nums">{sizeLabel(f.piece, f.size).replace(' cm', '')}</span>
            </button>
          ))}
        </div>
      )}
      <ObraMedidas piece={piece} size={size} onSize={onSize} />
      <p className="mt-3 text-sm text-white/80 max-sm:hidden">{t('Arrastra el cuadro para cambiarlo de lugar.', 'Drag the piece to change its place.')}</p>
      <div className="mt-3 flex gap-2">
        {onAdd && <button type="button" onClick={onAdd} className={main}><ShoppingBag size={20} aria-hidden="true" /> {t('Agregar al carrito', 'Add to cart')}</button>}
        <button type="button" onClick={onDone} className={cn('inline-flex min-h-[52px] items-center gap-2 rounded-2xl border-2 border-white/35 px-5 text-base font-bold hover:border-white', FOCUS)}><Check size={20} aria-hidden="true" /> {t('Listo', 'Done')}</button>
      </div>
    </section>
  );
}
