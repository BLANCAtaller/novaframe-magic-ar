'use client';

import { useEffect, useRef } from 'react';
import { splitCrop } from './encuadre';

/** La foto pintada, en uno o tres cuadros. Mientras se arrastra pinta en chico para seguir al dedo. */
export default function Lienzo({ art, crop, style, panels, moving, dressed }) {
  const box = useRef(null);
  const key = [crop.x, crop.y, crop.width, crop.height].join();

  useEffect(() => {
    if (!art) return undefined;
    const frame = requestAnimationFrame(() => {
      const made = art.paint(crop, style, moving ? 480 : 1200, panels);
      if (!made || !box.current) return;
      splitCrop({ x: 0, y: 0, width: made.width, height: made.height }, panels).forEach((part, i) => {
        const canvas = box.current.children[i]?.firstChild;
        if (!canvas) return;
        canvas.width = Math.round(part.width);
        canvas.height = made.height;
        canvas.getContext('2d').drawImage(made, part.x, 0, part.width, made.height, 0, 0, canvas.width, canvas.height);
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [art, key, style, panels, moving]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={box} className="absolute inset-0 flex" style={{ gap: panels > 1 ? '3.5%' : 0 }}>
      {Array.from({ length: panels }, (_, i) => (
        <div key={i} className={`min-w-0 flex-1 ${dressed.className}`} style={dressed.style}><canvas aria-hidden="true" className="block h-full w-full" /></div>
      ))}
    </div>
  );
}
