'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { preload } from 'react-dom';
import { Pause, Play, Rotate3d } from 'lucide-react';
import { useT } from '@/contexts/LanguageContext';
import { PIECES, defaultSize, dimensionsOf, lowestPrice, sizeLabel } from '@/data/catalog';
import { HERO } from '@/data/portada';
import Obra3D from '@/components/vivo/Obra3D';
import { cn, formatNumber } from '@/lib/utils';
import { useInView } from './hooks';
import { focusRing, primaryButton, secondaryButton } from './ui';
import s from './hero.module.css';

const WORKS = HERO;
const FROM_PRICE = Math.min(...PIECES.map(lowestPrice));

const HOLD_MS = 13000; // Casi un ciclo de la animación, para que se vea lo que sale del cuadro.
const MUTATION_MS = 760;

// Franjas en que se rompe la obra: [inicio %, fin %, salto en % del ancho, retraso ms].
const SLICES = [
  [0, 9, -26, 60], [9, 15, 44, 0], [15, 28, -14, 130], [28, 34, 62, 40], [34, 47, 20, 180],
  [47, 53, -55, 20], [53, 66, 16, 150], [66, 72, -40, 80], [72, 88, 30, 200], [88, 100, -18, 110],
];

const aspectOf = (piece) => {
  const { width, height } = dimensionsOf(piece, defaultSize(piece));
  return width / height;
};

// Forma de la obra para el CSS.
const shapeOf = (piece) => ({ '--aspect': aspectOf(piece), '--wide': aspectOf(piece) > 0.8 ? 1 : 0 });

const SIZES = '(min-width: 1024px) 340px, 50vw';
// Las imágenes miden 600 y 1400 px en su lado más largo; el ancho sale de la proporción.
const srcSetOf = (piece) => {
  const ratio = Math.min(1, aspectOf(piece));
  return `${piece.thumb} ${Math.round(600 * ratio)}w, ${piece.image} ${Math.round(1400 * ratio)}w`;
};

function Art({ piece, className, ...props }) {
  return (
    <img src={piece.thumb} srcSet={srcSetOf(piece)} sizes={SIZES} draggable={false} className={className} {...props} />
  );
}

function Slices({ piece, mode }) {
  return (
    <div aria-hidden="true" className={cn(s.slices, mode === 'in' ? s.slicesIn : s.slicesOut)} style={shapeOf(piece)}>
      {SLICES.map(([from, to, jump, delay]) => (
        <div
          key={from}
          className={s.slice}
          style={{ clipPath: `inset(${from}% 0 ${100 - to}% 0)`, '--jump': `${mode === 'in' ? -jump : jump}%`, '--delay': `${delay}ms` }}
        >
          <Art piece={piece} alt="" />
        </div>
      ))}
    </div>
  );
}

export default function HomeHero() {
  const t = useT();
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef);
  const [{ index, previous, run }, setScene] = useState({ index: 0, previous: null, run: 0 });
  const [playing, setPlaying] = useState(true);
  const [moving, setMoving] = useState(true);
  const [hovering, setHovering] = useState(false);
  const request = useRef(0);
  const drag = useRef(null);
  const art = useRef(null);
  const alive = useRef(null);
  const [live, setLive] = useState(false);
  const [turned, setTurned] = useState(false);

  const piece = WORKS[index];
  const behind = [1, 2, 3, 4].map((step) => WORKS[(index + step) % WORKS.length]).slice(0, WORKS.length - 1);

  const mutateTo = useCallback((next) => {
    const id = ++request.current;
    const image = new Image();
    image.sizes = SIZES;
    image.srcset = srcSetOf(WORKS[next]);
    // Se espera a tener la obra lista: con red lenta, la mutación mostraría franjas vacías.
    image.decode().catch(() => {}).then(() => {
      if (id !== request.current) return;
      setScene((scene) => (scene.index === next ? scene : { index: next, previous: scene.index, run: scene.run + 1 }));
    });
  }, []);

  const choose = (next) => {
    setPlaying(false); // Quien elige una obra quiere verla, no que se le vaya.
    mutateTo((next + WORKS.length) % WORKS.length);
  };

  useEffect(() => {
    // Con «menos movimiento» no se cambian las obras solas ni hay destellos, pero la animación de la obra sí
    // se ve: es lo que se vende, no un adorno, y se pausa aquí mismo. Muchos Windows traen ese ajuste puesto.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(false);
    return () => { request.current += 1; };
  }, []);

  useEffect(() => {
    if (previous === null) return undefined;
    const timer = setTimeout(() => setScene((scene) => ({ ...scene, previous: null })), MUTATION_MS);
    return () => clearTimeout(timer);
  }, [run, previous]);

  useEffect(() => {
    if (!playing || !inView || hovering || WORKS.length < 2) return undefined;
    const timer = setInterval(() => {
      if (!document.hidden) mutateTo((index + 1) % WORKS.length);
    }, HOLD_MS);
    return () => clearInterval(timer);
  }, [playing, inView, hovering, index, mutateTo]);

  // Profundidad: cursor y desplazamiento mueven variables CSS, sin volver a dibujar React.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !inView || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const target = { x: 0, y: 0, scroll: 0 };
    const now = { x: 0, y: 0, scroll: 0 };
    let frame = 0;
    const step = () => {
      let moving = false;
      for (const key of ['x', 'y', 'scroll']) {
        const gap = target[key] - now[key];
        now[key] += gap * 0.12;
        if (Math.abs(gap) > 0.002) moving = true;
        el.style.setProperty(`--${key}`, now[key].toFixed(4));
      }
      frame = moving ? requestAnimationFrame(step) : 0;
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(step); };
    const onPointer = (e) => {
      if (e.pointerType !== 'mouse') return;
      target.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.y = (e.clientY / window.innerHeight) * 2 - 1;
      wake();
    };
    const onScroll = () => {
      target.scroll = Math.min(1, window.scrollY / el.offsetHeight);
      wake();
    };
    onScroll();
    el.addEventListener('pointermove', onPointer);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', onPointer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [inView]);

  const turn = (dx, dy) => {
    alive.current?.turn(dx, dy);
    setTurned(true);
    setPlaying(false); // Quien gira una obra la está viendo: no se le cambia.
  };
  const onPointerDown = (e) => {
    if (e.isPrimary && e.button === 0) drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  };
  // De lado gira la obra; hacia abajo el navegador se queda el gesto (touch-action) y la página baja.
  const onPointerMove = (e) => {
    const from = drag.current;
    if (!from || from.done || from.id !== e.pointerId) return;
    if (!from.moved) {
      if (Math.abs(e.clientX - from.x) < 7) return;
      from.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    turn(e.clientX - from.x, e.clientY - from.y);
    from.x = e.clientX;
    from.y = e.clientY;
  };
  const onPointerEnd = () => { if (drag.current) drag.current.done = true; };
  const onKeyDown = (e) => {
    const step = { ArrowLeft: -40, ArrowRight: 40 }[e.key];
    if (!step) return;
    e.preventDefault();
    turn(step, 0);
  };

  // Va en el HTML: el navegador pide la miniatura antes de leer los estilos.
  preload(WORKS[0].thumb, { as: 'image', fetchPriority: 'high' });
  const mutating = previous !== null;
  const detail = piece.sizes.length > 1 ? t(`${piece.sizes.length} medidas, desde`, `${piece.sizes.length} sizes, from`) : sizeLabel(piece);

  return (
    <section ref={sectionRef} className={s.hero} aria-labelledby="titulo-inicio">
      <div className={s.lights} aria-hidden="true">
        {WORKS.map((work, i) => (
          <div key={work.slug} className={s.light} style={{ '--accent': work.accent, opacity: i === index ? 1 : 0 }} />
        ))}
      </div>

      <div className={s.layout}>
        <h1 id="titulo-inicio" className={s.title}>
          <span className={s.line}>{t('EL ARTE ES', 'ART IS')} </span>
          <span
            key={run}
            data-text={t('MUTACIÓN', 'MUTATION')}
            className={cn(s.line, s.mutant, mutating && s.glitch)}
          >
            {t('MUTACIÓN', 'MUTATION')}
          </span>
        </h1>

        <div
          className={s.stage}
          onPointerEnter={(e) => e.pointerType === 'mouse' && setHovering(true)}
          onPointerLeave={() => setHovering(false)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        >
          {behind.map((work, i) => (
            <div key={i} aria-hidden="true" className={cn(s.slot, s[`slot${i}`])}>
              <div key={work.slug} className={cn(s.back, run > 0 && s.backSwap)} style={{ '--aspect': aspectOf(work) }}>
                <img src={work.thumb} alt="" draggable={false} loading="lazy" fetchPriority="low" />
              </div>
            </div>
          ))}

          <Link
            href={`/obra/${piece.slug}/`}
            draggable={false}
            onClick={(e) => { if (e.detail && drag.current?.moved) e.preventDefault(); drag.current = null; }}
            onKeyDown={onKeyDown}
            className={cn(s.slot, s.main)}
            aria-label={`${piece.name}, ${detail}, $${formatNumber(lowestPrice(piece))} MXN`}
          >
            <span className={cn(s.float, live && !mutating && s.still)}>
              <span ref={art} className={s.canvas} style={{ ...shapeOf(piece), '--accent': piece.accent }}>
                <Art
                  key={piece.slug}
                  piece={piece}
                  alt=""
                  // La miniatura cubre el hueco mientras llega la imagen completa en redes lentas.
                  style={{ background: `url("${piece.thumb}") center / cover` }}
                  className={cn(s.face, mutating && s.faceMutating)}
                />
                <span aria-hidden="true" className={s.edge} style={{ backgroundImage: `url(${piece.thumb})` }} />
              </span>
              {mutating && (
                <span key={run} className={s.mutation}>
                  <Slices piece={WORKS[previous]} mode="out" />
                  <Slices piece={piece} mode="in" />
                </span>
              )}
            </span>
          </Link>

          <Obra3D ref={alive} piece={piece} art={art} playing={moving} visible={inView} onLive={setLive} className={cn(s.alive, mutating && s.hidden)} />
          {live && !turned && (
            <p className={s.hint}><Rotate3d size={18} aria-hidden="true" /> {t('Arrastra para girarlo', 'Drag to turn it')}</p>
          )}
        </div>

        <div className={s.caption}>
          <Link href={`/obra/${piece.slug}/`} className={cn('flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-3 rounded-2xl', focusRing)}>
            <span className="min-w-0">
              <span className="block truncate text-base font-bold leading-tight">{piece.name}</span>
              <span className="block text-sm leading-tight text-white/75">{detail}</span>
            </span>
            <span className="shrink-0 text-xl font-black tabular-nums">${formatNumber(lowestPrice(piece))}</span>
          </Link>
          <button
            type="button"
            // Un solo botón detiene todo: el cambio de obras y la obra que se mueve.
            onClick={() => { setPlaying(!moving); setMoving(!moving); }}
            aria-label={moving ? t('Pausar el movimiento', 'Pause the motion') : t('Reanudar el movimiento', 'Resume the motion')}
            className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/30 bg-black/40 hover:border-white', focusRing)}
          >
            {moving ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
          </button>
        </div>

        <p className={s.lead}>
          {t('Cuadros impresos en lona para tu pared', 'Vinyl prints for your wall')}{' '}
          <strong className="whitespace-nowrap font-black text-white">{t('desde', 'from')} ${formatNumber(FROM_PRICE)} MXN</strong>
        </p>

        <div className={s.actions}>
          <Link href="/obras/" className={cn(primaryButton, 'px-3 sm:px-8')}>{t('Ver las obras', 'See the art')}</Link>
          <Link href="/arma-tu-pared/" className={cn(secondaryButton, 'px-3 sm:px-8')}>{t('Arma tu pared', 'Build your wall')}</Link>
        </div>

        {WORKS.length > 1 && (
          <div className={s.picker} role="group" aria-label={t('Elige una obra', 'Choose an artwork')}>
            {WORKS.map((work, i) => (
              <button
                key={work.slug}
                type="button"
                aria-label={work.name}
                aria-pressed={i === index}
                onClick={() => choose(i)}
                className={cn(s.pick, focusRing)}
                style={{ '--accent': work.accent }}
              >
                <img src={work.thumb} alt="" width="26" height="40" loading="lazy" fetchPriority="low" draggable={false} />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
