'use client';

import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useInView } from '@/components/home/hooks';
import { useT } from '@/contexts/LanguageContext';
import { MARGIN } from '@/data/vivas';
import { cn } from '@/lib/utils';
import ObraViva from './ObraViva';
import s from './telefono.module.css';

const START = { x: 62, y: 50 };
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

/** El cuadro quieto en la pared y un teléfono que lo muestra moviéndose. Se arrastra con el dedo. */
export default function Telefono({ piece, clip }) {
  const t = useT();
  const box = useRef(null);
  const phone = useRef(null);
  const at = useRef({ ...START });
  const touched = useRef(false);
  const drag = useRef(null);
  const goal = useRef(null);
  const gliding = useRef(0);
  const inView = useInView(box);
  const reduced = useReducedMotion();
  const inset = `${((1 - 1 / MARGIN) / 2) * 100}%`;

  const place = (x, y) => {
    at.current = { x: clamp(x, 14, 86), y: clamp(y, 34, 66) };
    box.current.style.setProperty('--x', at.current.x.toFixed(2));
    box.current.style.setProperty('--y', at.current.y.toFixed(2));
    phone.current.setAttribute('aria-valuenow', Math.round(at.current.x));
  };

  // Mientras nadie lo toque, el teléfono recorre el cuadro solo.
  useEffect(() => {
    if (!inView || reduced || touched.current) return undefined;
    let frame = 0;
    let begin = 0;
    const from = at.current.x;
    const walk = (now) => {
      if (touched.current) return;
      begin ||= now;
      const time = (now - begin) / 1000;
      const goal = 50 + 25 * Math.sin(time * 0.55 + 0.5);
      // Arranca donde estaba, sin brinco.
      place(from + (goal - from) * Math.min(1, time / 1.5), 50 + 3 * Math.sin(time * 0.9));
      frame = requestAnimationFrame(walk);
    };
    frame = requestAnimationFrame(walk);
    return () => cancelAnimationFrame(frame);
  }, [inView, reduced]);

  // El teléfono va hacia el dedo en vez de aparecer debajo: así nunca brinca.
  const glideTo = (x, y) => {
    goal.current = { x: clamp(x, 14, 86), y: clamp(y, 34, 66) };
    if (gliding.current) return;
    const step = () => {
      const { x: gx, y: gy } = goal.current;
      const dx = gx - at.current.x;
      const dy = gy - at.current.y;
      const near = Math.hypot(dx, dy) < 0.1;
      place(near ? gx : at.current.x + dx * 0.4, near ? gy : at.current.y + dy * 0.4);
      gliding.current = near ? 0 : requestAnimationFrame(step);
    };
    gliding.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(gliding.current), []);

  const pointAt = (e) => {
    const rect = box.current.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * 100, y: ((e.clientY - rect.top) / rect.height) * 100 };
  };
  const onPointerDown = (e) => {
    if (drag.current || e.button !== 0) return;
    const point = pointAt(e);
    const held = phone.current.contains(e.target);
    // Tomado del teléfono, conserva el punto de donde se agarró. Desde fuera, espera a saber si es
    // un arrastre de lado o si la persona solo quiere bajar por la página.
    drag.current = { id: e.pointerId, held, startX: e.clientX, dx: held ? at.current.x - point.x : 0, dy: held ? at.current.y - point.y : 0 };
    if (held) touched.current = true;
    box.current.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    const from = drag.current;
    if (from?.id !== e.pointerId) return;
    if (!from.held) {
      if (Math.abs(e.clientX - from.startX) < 7) return;
      from.held = true;
      touched.current = true;
    }
    const point = pointAt(e);
    glideTo(point.x + from.dx, point.y + from.dy);
  };
  const onPointerUp = (e) => {
    const from = drag.current;
    if (from?.id !== e.pointerId) return;
    drag.current = null;
    if (from.held) return;
    touched.current = true; // un toque fuera del teléfono lo llama
    const point = pointAt(e);
    glideTo(point.x, point.y);
  };
  const onPointerLost = (e) => { if (drag.current?.id === e.pointerId) drag.current = null; };

  const onKeyDown = (e) => {
    const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key];
    if (!step) return;
    e.preventDefault();
    touched.current = true;
    place(at.current.x + step, at.current.y);
  };

  return (
    <div
      ref={box}
      className={cn(s.box, clip.aspect > 1 && s.wide)}
      style={{ '--aspect': clip.aspect }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerLost}
      onLostPointerCapture={onPointerLost}
    >
      <div className={s.art} style={{ inset }}>
        <img src={piece.image} alt={piece.name} loading="lazy" draggable={false} className={s.still} />
      </div>
      <div className={s.screen}>
        <div className={s.art} style={{ inset }}>
          <img src={piece.image} alt="" loading="lazy" draggable={false} className={s.lit} />
          <ObraViva key={clip.src} clip={clip} active={inView} />
        </div>
      </div>
      <div
        ref={phone}
        role="slider"
        tabIndex={0}
        aria-label={t('Mover el teléfono sobre el cuadro', 'Move the phone over the picture')}
        aria-valuemin={14}
        aria-valuemax={86}
        aria-valuenow={START.x}
        onKeyDown={onKeyDown}
        className={s.phone}
      />
    </div>
  );
}
