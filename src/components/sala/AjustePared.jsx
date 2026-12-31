'use client';

import { useRef, useState } from 'react';
import { useT } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';
import { MIN_GAP, parseCm, roomFromPhoto } from './escala';

const FOCUS = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white';
const clamp = (v, min = 0.02, max = 0.98) => Math.min(max, Math.max(min, v));

/** Dos líneas sobre algo que el cliente puede medir, y el punto donde quiere colgar.
 *  `stacked`: todo en una columna, para lugares angostos como la ficha. */
export default function AjustePared({ photo, onDone, onCancel, stacked = false }) {
  const t = useT();
  const box = useRef(null);
  const [marks, setMarks] = useState({ a: 0.35, b: 0.65, x: 0.5, y: 0.38 });
  const [text, setText] = useState('');
  const [tried, setTried] = useState(false);
  const cm = parseCm(text);

  const moveTo = (id, px, py) => setMarks((m) => {
    if (id === 'a') return { ...m, a: clamp(px, 0.02, m.b - MIN_GAP) };
    if (id === 'b') return { ...m, b: clamp(px, m.a + MIN_GAP, 0.98) };
    return { ...m, x: clamp(px, 0.1, 0.9), y: clamp(py, 0.1, 0.9) };
  });

  const handle = (id) => ({
    onPointerDown: (e) => { e.preventDefault(); e.currentTarget.focus(); e.currentTarget.setPointerCapture(e.pointerId); },
    onPointerMove: (e) => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
      const r = box.current.getBoundingClientRect();
      moveTo(id, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    },
    onKeyDown: (e) => {
      const step = e.shiftKey ? 0.05 : 0.005;
      const [dx, dy] = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key] ?? [0, 0];
      if (!dx && !dy) return;
      e.preventDefault();
      if (id === 'center') moveTo(id, marks.x + dx, marks.y + dy);
      else moveTo(id, marks[id] + dx - dy);
    },
  });

  const submit = (e) => {
    e.preventDefault();
    setTried(true);
    if (cm) onDone(roomFromPhoto(photo, { ...marks, cm }));
    else document.getElementById('ancho-cm').focus();
  };

  const line = (id, label) => (
    <div
      {...handle(id)}
      role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(marks[id] * 100)}
      className={cn('absolute inset-y-0 w-11 -translate-x-1/2 cursor-ew-resize touch-none', FOCUS)}
      style={{ left: `${marks[id] * 100}%` }}
    >
      <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-neon-blue shadow-[0_0_0_1px_#000]" />
      <span className="absolute bottom-[12%] left-1/2 h-11 w-6 -translate-x-1/2 rounded-full border-2 border-black bg-neon-blue" />
    </div>
  );

  return (
    <form onSubmit={submit} className={cn('grid gap-5 px-4 sm:px-0', !stacked && 'md:grid-cols-2 md:items-start')}>
      <div ref={box} className="relative mx-auto aspect-square w-full max-w-[min(34rem,58svh)] select-none overflow-hidden bg-black">
        <img src={photo} alt={t('Foto de tu pared', 'Photo of your wall')} width={1024} height={1024} draggable={false} className="h-full w-full object-cover" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 bg-neon-blue/15" style={{ left: `${marks.a * 100}%`, width: `${(marks.b - marks.a) * 100}%` }} />
        {line('a', t('Orilla izquierda', 'Left edge'))}
        {line('b', t('Orilla derecha', 'Right edge'))}
        <button
          type="button" {...handle('center')}
          aria-label={t('Lugar donde se cuelga. Muévelo con las flechas.', 'Hanging spot. Move it with the arrow keys.')}
          className={cn('absolute grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 cursor-move touch-none place-items-center rounded-full border-[3px] border-neon-pink bg-black/60', FOCUS)}
          style={{ left: `${marks.x * 100}%`, top: `${marks.y * 100}%` }}
        >
          <span className="h-2 w-2 rounded-full bg-white" />
        </button>
      </div>

      <div>
        <h2 className="text-2xl font-black tracking-tight">{t('Ponla a escala', 'Set the scale')}</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-base leading-relaxed text-white/85 marker:font-bold marker:text-neon-blue">
          <li>{t('Pon las líneas azules en las orillas de algo que puedas medir y que esté pegado a la pared.', 'Place the blue lines on the edges of something you can measure that sits against the wall.')}</li>
          <li>{t('Escribe cuánto mide de ancho.', 'Write how wide it is.')}</li>
          <li>{t('Lleva el círculo rosa a donde quieres colgar.', 'Drag the pink circle to where you want to hang.')}</li>
        </ol>
        <label htmlFor="ancho-cm" className="mt-5 block text-base font-bold">{t('Ancho entre las líneas, en cm', 'Width between the lines, in cm')}</label>
        <input
          id="ancho-cm" value={text} onChange={(e) => setText(e.target.value)} inputMode="decimal" autoComplete="off" maxLength={8}
          aria-invalid={tried && !cm} aria-describedby="ancho-ayuda"
          className={cn('mt-2 min-h-[52px] w-full max-w-[14rem] rounded-2xl border-2 bg-black px-4 text-lg tabular-nums', tried && !cm ? 'border-[#ff9aa5]' : 'border-white/40', FOCUS)}
        />
        <p id="ancho-ayuda" role={tried && !cm ? 'alert' : undefined} className={cn('mt-2 text-base', tried && !cm ? 'text-[#ff9aa5]' : 'text-white/80')}>
          {tried && !cm
            ? t('Escribe un número entre 5 y 500.', 'Write a number between 5 and 500.')
            : t('¿Sin nada que medir? Pega una hoja carta acostada: mide 28 cm. Toma la foto de frente.', 'Nothing to measure? Tape up a letter-size sheet sideways: it is 28 cm wide. Take the photo straight on.')}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="submit" className={cn('min-h-[52px] rounded-2xl bg-white px-6 text-base font-bold text-black transition-colors hover:bg-neon-blue', FOCUS)}>{t('Ver en mi pared', 'See it on my wall')}</button>
          <button type="button" onClick={onCancel} className={cn('min-h-[52px] rounded-2xl border border-white/40 px-6 text-base font-bold transition-colors hover:border-white', FOCUS)}>{t('Cancelar', 'Cancel')}</button>
        </div>
        <p className="mt-4 text-sm text-white/75">{t('Tu foto no se sube: se queda en este dispositivo.', 'Your photo is not uploaded: it stays on this device.')}</p>
      </div>
    </form>
  );
}
