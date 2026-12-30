'use client';

import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useInView } from './hooks';
import { pointsOf } from './figuras';

const COUNT = 1500;

/** Nube de puntos que toma la figura `shape` y se abre donde pasa el dedo o el cursor. */
export default function Particulas({ shape, className }) {
  const ref = useRef(null);
  const state = useRef(null);
  const inView = useInView(ref);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!inView) return undefined;
    const canvas = ref.current;
    const c = canvas.getContext('2d');
    const goal = pointsOf(shape, COUNT);
    state.current ??= { pos: Float32Array.from({ length: COUNT * 2 }, () => Math.random() - 0.5), vel: new Float32Array(COUNT * 2) };
    const { pos, vel } = state.current;
    const pointer = { x: 9, y: 9 };
    let frame = 0;
    let width = 0;
    let height = 0;

    const draw = (time) => {
      c.clearRect(0, 0, width, height);
      const scale = Math.min(width, height * 1.33) * 0.88;
      const dot = Math.max(1.6, scale / 230);
      for (let i = 0; i < COUNT; i += 1) {
        const x = i * 2;
        const y = x + 1;
        if (reduced) { pos[x] = goal[x]; pos[y] = goal[y]; } else {
          const wobble = Math.sin(time / 900 + i) * 0.0022;
          vel[x] = (vel[x] + (goal[x] + wobble - pos[x]) * 0.035) * 0.83;
          vel[y] = (vel[y] + (goal[y] + wobble - pos[y]) * 0.035) * 0.83;
          const dx = pos[x] - pointer.x;
          const dy = pos[y] - pointer.y;
          const near = dx * dx + dy * dy;
          if (near < 0.012) { const push = (0.012 - near) * 0.9 / (Math.sqrt(near) + 0.02); vel[x] += dx * push * 6; vel[y] += dy * push * 6; }
          pos[x] += vel[x];
          pos[y] += vel[y];
        }
        c.fillStyle = i % 5 === 0 ? '#ff00ff' : i % 7 === 0 ? '#fff' : '#00ffff';
        c.fillRect(width / 2 + pos[x] * scale, height / 2 + pos[y] * scale, dot, dot);
      }
      if (!reduced) frame = requestAnimationFrame(draw);
    };
    const resize = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (reduced) draw(0);
    };
    const move = (e) => {
      const box = canvas.getBoundingClientRect();
      const scale = Math.min(width, height * 1.33) * 0.88;
      pointer.x = (e.clientX - box.left - width / 2) / scale;
      pointer.y = (e.clientY - box.top - height / 2) / scale;
    };
    const leave = () => { pointer.x = 9; };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    if (!reduced) frame = requestAnimationFrame(draw);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerleave', leave);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerleave', leave); };
  }, [inView, shape, reduced]);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
