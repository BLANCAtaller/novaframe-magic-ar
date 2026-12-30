'use client';

import dynamic from 'next/dynamic';
import { useRef } from 'react';
import { Play } from 'lucide-react';
import { frameShadow } from '@/components/obra/marco';
import { useInView } from '@/components/home/hooks';
import { cn } from '@/lib/utils';
import { songLink, waveOf } from './onda';
import s from './Capas.module.css';

// Solo se descarga cuando alguien pega un enlace.
const QRCodeSVG = dynamic(() => import('qrcode.react').then((m) => m.QRCodeSVG), { ssr: false });

// Acomodo de 2, 3 y 4 fotos en la lona: [izquierda, arriba, ancho, alto] en % y cuánto se levanta.
const LAYOUTS = {
  2: [[7, 5, 86, 34, 38], [7, 41, 86, 32, 78]],
  3: [[7, 5, 86, 36, 34], [7, 43, 42, 30, 74], [51, 43, 42, 30, 104]],
  4: [[7, 5, 50, 36, 34], [59, 5, 34, 26, 92], [7, 43, 34, 30, 112], [43, 33, 50, 40, 60]],
};

/** Tamaño de las letras para que un nombre largo no se salga de la lona. */
const nameSize = (text) => `${Math.max(3.4, Math.min(11, 78 / Math.max(5, text.length))).toFixed(1)}cqw`;

/**
 * El regalo en capas. `focus` es la que se está armando: photos | song | video | light.
 * `apart` las separa. Se gira arrastrando de lado; el gesto vertical sigue bajando la página.
 */
export default function Capas({ photos, names, date, song, video, frame, light, focus, apart, label, className }) {
  const stage = useRef(null);
  const world = useRef(null);
  const drag = useRef(null);
  const inView = useInView(stage);
  const layout = LAYOUTS[Math.min(4, Math.max(2, photos.length))];
  const link = songLink(song);
  const lit = light && light !== 'none';
  const dim = (id) => (focus && focus !== id ? s.dim : '');

  const turn = (e) => {
    if (drag.current?.id !== e.pointerId) return;
    const y = Math.max(-42, Math.min(62, drag.current.ry + (e.clientX - drag.current.x) * 0.3));
    drag.current.last = y;
    world.current.style.setProperty('--ry', `${y}deg`);
  };

  return (
    <div
      ref={stage} role="img" aria-label={label}
      className={cn(s.stage, 'cursor-grab select-none py-[13cqw] active:cursor-grabbing', !inView && s.paused, className)}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse') e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { id: e.pointerId, x: e.clientX, ry: drag.current?.last ?? 0, last: drag.current?.last ?? 0 };
      }}
      onPointerMove={(e) => { if (e.buttons || e.pointerType !== 'mouse') turn(e); }}
    >
      <div ref={world} className={s.world} style={{ '--e': apart ? 1 : 0 }}>
        {lit && <div className={cn(s.layer, dim('light'))} style={{ '--z': -90, '--rest': -2 }}><div className={cn(s.halo, 'led', `led-${light}`)} /></div>}
        <div className={s.layer} style={{ '--z': -20 }}>
          <div className={s.canvas} style={{ boxShadow: [frameShadow(frame), '0 26px 60px rgb(0 0 0 / 0.75)'].filter(Boolean).join(', ') }} />
        </div>
        <div className={cn(s.layer, dim('photos'))} style={{ '--z': 0, '--rest': 1 }}>
          {layout.map(([left, top, width, height, lift], i) => (
            <div key={i} className={s.photo} style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%`, '--lift': lift }}>
              {photos[i] && <img src={photos[i]} alt="" draggable={false} loading="lazy" />}
            </div>
          ))}
        </div>
        <div className={cn(s.layer, dim('photos'))} style={{ '--z': 150, '--rest': 2 }}>
          <div className={s.names} style={{ color: apart ? '#fff' : '#111', transition: 'color .5s' }}>
            <span style={{ fontSize: nameSize(names) }}>{names}</span>
            {date && <span className="mt-[1cqw] block text-[2.3cqw] font-bold leading-none tracking-normal">{date}</span>}
          </div>
        </div>
        {song != null && (
          <div className={cn(s.layer, dim('song'))} style={{ '--z': focus === 'song' ? 190 : 110, '--rest': 2 }}>
            <div className={cn(s.song, s.playing)} style={{ color: apart ? '#00ffff' : '#111', transition: 'color .5s' }}>
              <div className={s.wave}>{waveOf(song).map((h, i) => <span key={i} style={{ height: `${h * 100}%`, '--i': i }} />)}</div>
              <div className="flex aspect-square h-full items-center justify-center bg-white p-[3%]">
                {link
                  ? <QRCodeSVG value={link} level="L" style={{ width: '100%', height: '100%' }} />
                  : <Play className="h-3/5 w-3/5 fill-black text-black" />}
              </div>
            </div>
          </div>
        )}
        {video && (
          <div className={cn(s.layer, dim('video'))} style={{ '--z': 230, '--rest': 46 }}>
            <div className={s.phone}>
              {photos[0] && <img src={photos[0]} alt="" draggable={false} />}
              <span className={s.play}><Play className="h-1/2 w-1/2 fill-current" /></span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
