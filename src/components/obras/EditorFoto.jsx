'use client';

import { useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { useT } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';
import { finishOf } from '@/components/obra/marco';
import { cropOf } from './foto';

const clamp = (n) => Math.min(1, Math.max(0, n));

/** El cuadro en grande: vacío invita a elegir foto; con foto, se arrastra para encuadrarla. */
export default function EditorFoto({ photo, dimensions, position, onPosition, onFile, onPick, busy, finish = {} }) {
  const t = useT();
  const frame = useRef(null);
  const drag = useRef(null);
  const [over, setOver] = useState(false);
  const { width, height } = dimensions;
  const crop = photo && cropOf(photo, dimensions, position);

  // Mueve la foto en fracciones del cuadro; si ya llegó a la orilla, no pasa de ahí.
  const move = (dx, dy) => {
    const spareX = photo.width / crop.width - 1;
    const spareY = photo.height / crop.height - 1;
    onPosition((p) => ({
      ...p,
      x: spareX > 0.001 ? clamp(p.x - dx / spareX) : p.x,
      y: spareY > 0.001 ? clamp(p.y - dy / spareY) : p.y,
    }));
  };

  const onPointerMove = (e) => {
    if (drag.current?.id !== e.pointerId) return;
    const box = frame.current.getBoundingClientRect();
    move((e.clientX - drag.current.x) / box.width, (e.clientY - drag.current.y) / box.height);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onKeyDown = (e) => {
    const step = { ArrowLeft: [-0.04, 0], ArrowRight: [0.04, 0], ArrowUp: [0, -0.04], ArrowDown: [0, 0.04] }[e.key];
    if (!step) return;
    e.preventDefault();
    move(...step);
  };

  // Capas de sombra que dibujan el canto de la lona; con marco, el canto ya no se ve.
  const edge = finish.frame && finish.frame !== 'none' ? '' : '1px 1px 0 #4a4a4a, 2px 2px 0 #444, 3px 3px 0 #3d3d3d, 4px 4px 0 #363636, 5px 5px 0 #2f2f2f, 6px 6px 0 #292929, ';
  const dressed = finishOf(finish, `${edge}0 24px 60px rgba(0,255,255,.22)`);

  const shape = {
    aspectRatio: `${width} / ${height}`,
    width: `min(86%, calc(min(58svh, 620px) * ${width / height}))`,
  };
  const focus = 'outline-none focus-visible:ring-4 focus-visible:ring-neon-blue focus-visible:ring-offset-4 focus-visible:ring-offset-black';

  return (
    <div
      className={cn(
        'flex items-center justify-center lg:h-[calc(min(58svh,620px)+2rem)]',
        // Alto fijo por posición: cambiar de medida no mueve la página.
        width > height ? 'h-[calc(min(58svh,82vw)+2rem)]' : 'h-[calc(min(58svh,620px)+2rem)]',
      )}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]); }}
    >
      {photo ? (
        <div
          ref={frame}
          tabIndex={0}
          role="group"
          aria-label={t('Tu foto en el cuadro. Muévela con las flechas del teclado.', 'Your photo in the picture. Move it with the arrow keys.')}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          }}
          onPointerMove={onPointerMove}
          onPointerUp={() => { drag.current = null; }}
          onPointerCancel={() => { drag.current = null; }}
          onKeyDown={onKeyDown}
          className={cn('relative touch-none cursor-grab select-none active:cursor-grabbing', focus, dressed.className)}
          style={{
            ...shape,
            ...dressed.style,
          }}
        >
          <div className="absolute inset-0 overflow-hidden">
            <img
              src={photo.url}
              alt={t('Tu foto', 'Your photo')}
              draggable={false}
              className="absolute left-0 top-0 max-w-none"
              style={{
                width: `${(photo.width / crop.width) * 100}%`,
                height: `${(photo.height / crop.height) * 100}%`,
                transform: `translate(${(-crop.x / photo.width) * 100}%, ${(-crop.y / photo.height) * 100}%)`,
              }}
            />
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={onPick}
          disabled={busy}
          style={shape}
          className={cn(
            'flex flex-col items-center justify-center gap-4 border-2 border-dashed border-neon-blue p-3 text-center text-neon-blue transition-colors hover:bg-neon-blue/10',
            over ? 'bg-neon-blue/20' : 'bg-black/60',
            focus,
          )}
        >
          <ImagePlus aria-hidden="true" className="h-14 w-14" strokeWidth={1.25} />
          <span className="text-xl font-black tracking-tight text-white">
            {busy ? t('Abriendo tu foto…', 'Opening your photo…') : t('Elige tu foto', 'Choose your photo')}
          </span>
        </button>
      )}
    </div>
  );
}
