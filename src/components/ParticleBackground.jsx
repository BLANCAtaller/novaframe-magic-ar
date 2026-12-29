'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const LINK_DISTANCE = 130;
const FRAME_MS = 1000 / 30;

/** Polvo de neón detrás de las páginas. Es adorno: no corre con "reducir movimiento", con la
 *  pestaña oculta ni sobre la cámara, y empieza cuando la página ya está dibujada. */
export default function ParticleBackground() {
  const canvasRef = useRef(null);
  const isCamera = usePathname()?.startsWith('/magic') ?? false;

  useEffect(() => {
    if (isCamera) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!ctx) return;

    let particles = [];
    let frame = 0;
    let last = 0;
    let isStarted = false;

    const resize = () => {
      // En teléfono la barra del navegador cambia el alto al deslizar: solo cuenta el ancho.
      if (canvas.width === window.innerWidth && particles.length) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      particles = Array.from({ length: canvas.width < 768 ? 18 : 40 }, (_, i) => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        size: 0.6 + Math.random() * 1.3,
        color: i % 4 ? '0,255,255' : '255,0,255',
      }));
    };

    const draw = (now) => {
      frame = requestAnimationFrame(draw);
      if (now - last < FRAME_MS) return;
      last = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p, i) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
        ctx.fillStyle = `rgba(${p.color},.5)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const distance = Math.hypot(p.x - q.x, p.y - q.y);
          if (distance > LINK_DISTANCE) continue;
          ctx.strokeStyle = `rgba(${p.color},${0.14 * (1 - distance / LINK_DISTANCE)})`;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      });
    };

    const update = () => {
      cancelAnimationFrame(frame);
      if (!isStarted) return;
      if (reduced.matches) ctx.clearRect(0, 0, canvas.width, canvas.height);
      else if (!document.hidden) frame = requestAnimationFrame(draw);
    };

    const timer = setTimeout(() => { isStarted = true; resize(); update(); }, 1500);
    const onResize = () => { if (isStarted) resize(); };
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', update);
    reduced.addEventListener('change', update);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', update);
      reduced.removeEventListener('change', update);
    };
  }, [isCamera]);

  if (isCamera) return null;
  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 opacity-50" />;
}
