'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Loader2 } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { sizeLabel } from '@/data/catalog';
import { useLang, useT } from '@/contexts/LanguageContext';
import { frameShadow } from '@/components/obra/marco';
import { lightOf } from '@/config/acabados';
import { lineKey } from '@/lib/cart';
import { cn } from '@/lib/utils';
import { DEPTH_CM, FOCAL, PHOTO, getRoom, isModeled, layoutRow } from './rooms';

/** ¿Se publicó otra versión desde que se abrió esta página? Entonces sus archivos ya no están y nada más va a cargar. */
async function isOutdated() {
  const files = [...document.querySelectorAll('script[src*="/_next/static/"]')].map((s) => s.src);
  const found = await Promise.all(files.map((src) => fetch(src, { method: 'HEAD', cache: 'no-store' }).then((r) => r.status, () => 0)));
  return found.includes(404);
}

/** Se pregunta antes de bajar three: sin WebGL, el lienzo se queda en negro y no avisa. */
function hasWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

// De puntos de foto a CSS. `--s` es el lado de la foto ya en pantalla, así toda la sala
// crece junta y la escala no depende de JavaScript: se ve bien desde el primer cuadro.
const u = (points) => `calc(var(--s) * ${(points / PHOTO).toFixed(5)})`;

/** Cuadro con volumen: cara, cuatro cantos con la imagen en espejo y sombra en la pared. */
function Frame({ item, room, highlighted, onSelect, label, eager, dragged, hang, grabKey, canGrab }) {
  const el = useRef(null);

  // Al colgar una pieza nueva llega desde el frente y se asienta en la pared.
  useEffect(() => {
    if (!hang || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rest = el.current.style.transform;
    el.current.animate(
      [
        { transform: `${rest} translate3d(0, 14%, 0) translateZ(180px)`, opacity: 0 },
        { transform: `${rest} translate3d(0, -1.5%, 0) translateZ(16px)`, opacity: 1, offset: 0.7 },
        { transform: rest, opacity: 1 },
      ],
      { duration: 520, easing: 'cubic-bezier(.2,.7,.2,1)' },
    );
    // Solo al aparecer: cambiar de medida o de lugar ya tiene su propia transición.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const k = room.pxPerCm;
  const w = item.width * k;
  const h = item.height * k;
  const d = DEPTH_CM * k;
  const art = item.piece.thumb;
  // El marco mide unos 3 cm reales, a la misma escala que la obra.
  const frame = frameShadow(item.frame, (n) => u((n * 3 * k) / 11));
  const edge = { backgroundImage: `url(${art})`, backgroundSize: `${u(w)} ${u(h)}` };

  return (
    <div
      ref={el}
      className={cn('absolute [transform-style:preserve-3d]', !dragged && 'transition-transform duration-500 motion-reduce:transition-none')}
      style={{
        width: u(w), height: u(h), left: u(-w / 2), top: u(-h / 2),
        transform: `translateX(${u(item.x * k)}) translateZ(${dragged ? 14 : 0}px)`,
      }}
    >
      {/* La luz de la obra tiñe la pared */}
      <div
        className="pointer-events-none absolute"
        style={{
          inset: u(-70),
          background: `radial-gradient(closest-side, ${item.piece.accent}59, ${item.piece.accent}1f 55%, transparent)`,
          transform: 'translateZ(0.3px)',
        }}
      />
      {/* La tira LED alumbra el muro. Aquí y en el marco, la sombra va en un hijo: los cantos parten
          el plano en 3D y recortan lo que se sale de su caja. */}
      {lightOf(item.light) && (
        <div className="pointer-events-none absolute" style={{ inset: u(-190), transform: 'translateZ(0.4px)' }}>
          <div className={`led led-${item.light} absolute`} style={{ inset: u(190), boxShadow: `0 0 ${u(26)} ${u(9)} var(--led), 0 0 ${u(110)} ${u(34)} color-mix(in srgb, var(--led) 65%, transparent)` }} />
        </div>
      )}
      {/* Dos sombras: la pegada dice que toca la pared; la suelta, de dónde viene la luz */}
      <div
        className="pointer-events-none absolute inset-0 bg-black/70"
        style={{ filter: `blur(${u(9)})`, transform: `translate3d(${u(room.shadow.x * 1.8)}, ${u(room.shadow.y * 1.8)}, 0.6px)` }}
      />
      <div
        className="pointer-events-none absolute inset-0 bg-black/80"
        style={{ filter: `blur(${u(2.5)})`, transform: `translate3d(${u(room.shadow.x * 0.5)}, ${u(room.shadow.y * 0.5)}, 0.9px)` }}
      />

      {/* Cantos */}
      <div className="absolute left-0 top-0 h-full origin-left overflow-hidden" style={{ width: u(d), transform: 'rotateY(-90deg)', filter: `brightness(${room.light * 0.72})` }}>
        <div className="h-full w-full -scale-x-100" style={{ ...edge, backgroundPosition: '0 0' }} />
      </div>
      <div className="absolute left-full top-0 h-full origin-left" style={{ width: u(d), transform: 'rotateY(-90deg)', filter: `brightness(${room.light * 0.5})`, ...edge, backgroundPosition: '100% 0' }} />
      <div className="absolute left-0 top-0 w-full origin-top overflow-hidden" style={{ height: u(d), transform: 'rotateX(90deg)', filter: `brightness(${room.light * 0.85})` }}>
        <div className="h-full w-full -scale-y-100" style={{ ...edge, backgroundPosition: '0 0' }} />
      </div>
      <div className="absolute left-0 top-full w-full origin-top" style={{ height: u(d), transform: 'rotateX(90deg)', filter: `brightness(${room.light * 0.4})`, ...edge, backgroundPosition: '0 100%' }} />

      {/* Cara */}
      {frame && (
        <div className="pointer-events-none absolute" style={{ inset: u(-4 * k), transform: `translateZ(${u(d)})`, filter: `brightness(${room.light})` }}>
          <div className="absolute" style={{ inset: u(4 * k), boxShadow: frame }} />
        </div>
      )}
      <div className="absolute inset-0" style={{ transform: `translateZ(${u(d)})` }}>
        <img
          src={art} alt={label} width={600} height={Math.round((600 * item.height) / item.width)}
          loading={eager ? 'eager' : 'lazy'} draggable={false}
          className="h-full w-full select-none object-cover"
          style={{ filter: `brightness(${room.light})` }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-black/25" />
        {onSelect && (
          <button
            type="button"
            aria-label={label}
            aria-pressed={highlighted}
            data-grab={grabKey}
            onClick={onSelect}
            className={cn(
              'absolute -inset-2 min-h-11 min-w-11 outline-none ring-neon-blue transition-shadow focus-visible:ring-4',
              canGrab ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
              highlighted && 'ring-2',
            )}
          />
        )}
      </div>
    </div>
  );
}

/** Cotas de la fila completa, como en un plano: responden "¿qué tan grande es?". */
function Measures({ row, room }) {
  const k = room.pxPerCm;
  const w = row.width * k;
  const h = row.height * k;
  const line = 'absolute border-neon-blue/80';
  const text = 'absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-black/85 px-1.5 text-sm font-bold leading-5 tabular-nums text-neon-blue';
  return (
    <div aria-hidden="true" className="absolute" style={{ width: u(w), height: u(h), left: u(-w / 2), top: u(-h / 2) }}>
      <div className={cn(line, 'left-0 w-full border-x')} style={{ top: u(-30), height: u(14) }}>
        <div className="absolute top-1/2 h-px w-full bg-neon-blue/80" />
        <span className={cn(text, 'bottom-full')}>{Math.round(row.width)} cm</span>
      </div>
      <div className={cn(line, 'top-0 h-full border-y')} style={{ left: 'calc(100% + 24px)', width: u(14) }}>
        <div className="absolute left-1/2 h-full w-px bg-neon-blue/80" />
        <span className={cn(text, 'top-1/2 -translate-y-1/2')}>{row.height} cm</span>
      </div>
    </div>
  );
}

/**
 * Sala con los cuadros a escala real. La vista inicial es CSS 3D (instantánea, sin WebGL).
 *
 * items: [{ piece, size, frame, light }] (los dos últimos, opcionales) · room: 'sala' | 'recamara' | 'oficina', o una sala hecha con la foto del cliente (escala.js)
 * onSelect(item, index): si viene, cada cuadro se puede tocar.
 * onReorder(from, to): si viene, arrastrar un cuadro de lado lo cambia de lugar.
 * onRoom(id): si viene, dentro del 3D se puede cambiar de cuarto.
 * onResize(piece, size): si viene, avisa la medida que se eligió dentro del 3D.
 * Extras: selected (índice marcado), measures (cotas), allow3d, priority, children (encima).
 */
export default function SalaPreview({
  items = [], room: roomId = 'sala', className = '', onSelect, onReorder, onResize, onRoom,
  selected = -1, measures = false, allow3d = true, priority = false, children,
}) {
  const t = useT();
  const { lang } = useLang();
  const cart = useCart();
  const arrangement = useRef({}); // acomodo hecho en 3D
  const room = typeof roomId === 'object' ? roomId : getRoom(roomId);
  const row = useMemo(() => {
    const seen = {};
    const result = layoutRow(items);
    result.placed.forEach((item, index) => {
      const { slug } = item.piece;
      seen[slug] = (seen[slug] ?? 0) + 1;
      Object.assign(item, { index, key: `${slug}-${seen[slug]}` });
    });
    return result;
  }, [items]);
  // Una fila más ancha que el muro taparía ventanas y puertas: se avisa en vez de dibujarla así.
  const tooWide = items.length > 1 && row.width > room.usableCm;
  // Orden fijo en el DOM: si React moviera los nodos, el cambio de lugar no se animaría.
  const drawn = useMemo(() => [...row.placed].sort((a, b) => a.key.localeCompare(b.key)), [row]);
  const [mode, setMode] = useState('photo'); // photo | opening | 3d | failed (sin WebGL) | retry (no cargó) | old (hay otra versión)
  const [Sala3D, setSala3D] = useState(null);
  const lost = () => {
    setMode('retry');
    isOutdated().then((old) => old && setMode((now) => (now === 'retry' ? 'old' : now)));
  };
  // three pesa cientos de KB: se baja solo cuando alguien toca "Ver en 3D".
  const enter = async () => {
    if (!hasWebGL()) { setMode('failed'); return; }
    setMode('opening');
    try {
      const { default: loaded } = await import('./Sala3D');
      setSala3D(() => loaded);
      setMode('3d');
    } catch { lost(); }
  };
  const frame = useRef(null);
  const world = useRef(null);
  const drag = useRef(null);
  const moved = useRef(false);
  const [held, setHeld] = useState(null); // { key, x }: cuadro que va siguiendo al dedo
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; }, []);

  // La foto no gira con el dedo: es plana, y al inclinarla el sofá y el muro se torcían como una
  // tarjeta. Los ángulos se ven en el 3D; aquí solo se arrastran los cuadros que cambian de lugar.
  const canReorder = Boolean(onReorder) && items.length > 1;
  const onPointerDown = (e) => {
    moved.current = false;
    if (!canReorder || mode === '3d' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const key = e.target.closest('[data-grab]')?.dataset.grab;
    if (!key) return;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, key, from: row.placed.find((p) => p.key === key).x };
  };
  const onPointerMove = (e) => {
    const start = drag.current;
    if (!start || start.id !== e.pointerId) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!moved.current) {
      if (Math.hypot(dx, dy) < 6) return;
      moved.current = true;
      // Se captura hasta que hay arrastre: antes, el toque todavía es de la pieza.
      frame.current.setPointerCapture?.(e.pointerId);
    }
    // Pixeles de pantalla → cm de pared, con el tamaño que la foto tiene en este momento.
    const side = world.current.offsetWidth;
    const x = start.from + (dx * PHOTO) / side / (room.pxPerCm * Math.cos((room.turn * Math.PI) / 180));
    setHeld({ key: start.key, x });
    const { index } = row.placed.find((p) => p.key === start.key);
    const left = row.placed[index - 1];
    const right = row.placed[index + 1];
    if (left && x < left.x) onReorder(index, index - 1);
    else if (right && x > right.x) onReorder(index, index + 1);
  };
  const endDrag = () => {
    if (!drag.current) return;
    drag.current = null;
    setHeld(null);
  };

  const label = (item) => `${item.piece.name}, ${sizeLabel(item.piece, item.size)}`;
  const flat = room.turn !== 0;
  const origin = `${(room.center.x / PHOTO) * 100}% ${(room.center.y / PHOTO) * 100}%`;
  const camera = { perspective: u(FOCAL), perspectiveOrigin: `50% ${(room.horizon / PHOTO) * 100}%` };
  const wallAt = { left: u(room.center.x), top: u(room.center.y), transform: `rotateY(${room.turn}deg)` };
  const in3d = mode === '3d' && Sala3D && items.length > 0;

  return (
    <div
      ref={frame}
      role="group"
      aria-label={t('Vista de la sala con las obras a escala', 'Room view with the art to scale')}
      className={cn(
        'relative aspect-[4/5] w-full select-none overflow-hidden bg-black [container-type:size] sm:aspect-[3/2]',
        className,
      )}
      // pan-y: el dedo hacia arriba o abajo sigue moviendo la página; de lado, acomoda los cuadros.
      style={{ touchAction: 'pan-y' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClickCapture={(e) => { if (moved.current) { e.stopPropagation(); e.preventDefault(); moved.current = false; } }}
    >
      <div
        className="absolute"
        style={{
          // Cubre el marco; en vertical se acerca más para que la obra no quede diminuta.
          '--s': 'max(100cqw, 100cqh, min(150cqw, 125cqh))',
          width: 'var(--s)', height: 'var(--s)',
          left: `calc((100cqw - var(--s)) * ${room.focus.x})`,
          top: `calc((100cqh - var(--s)) * ${room.focus.y})`,
          ...camera,
        }}
      >
        <div
          ref={world}
          className="absolute inset-0"
          style={{
            transformOrigin: origin,
            // Pared de frente: foto y cuadros comparten espacio y asoma el canto.
            // Pared en ángulo: la foto partiría los cuadros, así que se aplana y lleva su propia cámara.
            ...(flat
              ? camera
              : { transformStyle: 'preserve-3d' }),
          }}
        >
          <img
            src={room.photo} alt={room.alt[lang === 'EN' ? 'en' : 'es']} width={PHOTO} height={PHOTO}
            loading={priority ? 'eager' : 'lazy'} draggable={false}
            className="absolute inset-0 h-full w-full max-w-none"
          />
          <div
            className="absolute h-0 w-0 [transform-style:preserve-3d]"
            style={wallAt}
          >
            {!tooWide && drawn.map((item) => {
              const dragged = held?.key === item.key;
              return (
                <Frame
                  key={item.key} item={dragged ? { ...item, x: held.x } : item} room={room} label={label(item)}
                  eager={priority} dragged={dragged} hang={mounted.current} grabKey={item.key} canGrab={canReorder}
                  highlighted={item.index === selected}
                  onSelect={onSelect ? () => onSelect(items[item.index], item.index) : undefined}
                />
              );
            })}
          </div>
        </div>
        {/* Las cotas van en su propia capa: dentro de la sala, Chrome las corta al cruzarlas
            con los planos de los cantos */}
        {measures && items.length > 0 && !tooWide && (
          <div className="pointer-events-none absolute inset-0" style={{ transformOrigin: origin, ...camera }}>
            <div className="absolute h-0 w-0" style={wallAt}><Measures row={row} room={room} /></div>
          </div>
        )}
      </div>

      {tooWide && !in3d && (
        <div role="status" className="absolute inset-0 z-[5] grid place-items-center bg-black/60 px-6 pb-16">
          <p className="max-w-sm text-balance text-center text-lg font-bold leading-snug">
            {t(`Juntos miden ${Math.round(row.width)} cm de ancho y aquí hay ${Math.round(room.usableCm)} cm libres.`, `Together they are ${Math.round(row.width)} cm wide and there are ${Math.round(room.usableCm)} cm free here.`)}{' '}
            {isModeled(room) ? t('Míralos en 3D, donde el muro es más ancho, o elige una medida menor.', 'See them in 3D, where the wall is wider, or choose a smaller size.') : t('Elige una medida menor para verlos.', 'Choose a smaller size to see them.')}
          </p>
        </div>
      )}

      {mode === 'opening' && (
        <div role="status" aria-label={t('Abriendo el 3D', 'Opening 3D')} className="absolute inset-0 z-20 grid place-items-center bg-black/60">
          <Loader2 className="h-8 w-8 animate-spin text-neon-blue motion-reduce:animate-none" aria-hidden="true" />
        </div>
      )}
      {in3d && (
        <Sala3D
          items={items} room={room} arrangement={arrangement} onResize={onResize} onRoom={isModeled(room) ? onRoom : undefined}
          onAdd={(piece, size) => {
            const { frame: marco, light } = items.find((i) => i.piece.slug === piece.slug) ?? {};
            const line = { slug: piece.slug, size, frame: marco, light };
            if (!cart.lines.some((l) => lineKey(l) === lineKey(line))) cart.add(line);
            setMode('photo');
            cart.open();
          }}
          onClose={() => setMode('photo')}
          onError={lost}
        />
      )}

      {allow3d && items.length > 0 && !(tooWide && !isModeled(room)) && (mode === 'photo' || mode === 'retry') && (
        <button
          type="button"
          onClick={enter}
          className="absolute bottom-3 right-3 z-10 flex min-h-11 items-center gap-2 rounded-full border border-white/25 bg-black/75 px-4 text-base font-bold text-white transition-colors hover:border-neon-blue hover:text-neon-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-blue"
        >
          <Box size={18} aria-hidden="true" />
          {t('Ver en 3D', 'View in 3D')}
        </button>
      )}
      {mode === 'retry' && (
        <p role="status" className="absolute bottom-16 right-3 z-10 max-w-[80%] rounded-2xl bg-black/80 px-3 py-2 text-sm text-white">
          {t('El 3D no cargó. Inténtalo otra vez.', '3D did not load. Try again.')}
        </p>
      )}
      {mode === 'old' && (
        <div role="status" className="absolute inset-x-3 bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-black/85 px-4 py-3 text-base text-white">
          <p>{t('Hay una versión nueva de la tienda.', 'There is a new version of the store.')}</p>
          <button type="button" onClick={() => window.location.reload()} className="min-h-11 rounded-full bg-white px-5 font-bold text-black transition-colors hover:bg-neon-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-blue">{t('Actualizar', 'Update')}</button>
        </div>
      )}
      {mode === 'failed' && (
        <p role="status" className="absolute bottom-3 left-3 right-3 z-10 rounded-2xl bg-black/80 px-3 py-2 text-sm text-white">
          {t('Este equipo no pudo abrir el 3D. La vista de la foto está a la misma escala.', 'This device could not open 3D. The photo view uses the same scale.')}
        </p>
      )}
      {children}
    </div>
  );
}
