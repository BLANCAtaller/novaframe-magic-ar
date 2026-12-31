'use client';

import { useRef, useState } from 'react';
import { preload } from 'react-dom';
import Link from 'next/link';
import { Maximize2, ScanLine } from 'lucide-react';
import AjustePared from '@/components/sala/AjustePared';
import { SalaControles, useSala } from '@/components/sala/MiPared';
import SalaPreview from '@/components/sala/SalaPreview';
import { useLang, useT } from '@/contexts/LanguageContext';
import { dimensionsOf, sizesToTry } from '@/data/catalog';
import Telefono from '@/components/vivo/Telefono';
import { CAMERA } from '@/config/store';
import { clipOf } from '@/data/vivas';
import { cn } from '@/lib/utils';
import { finishOf } from './marco';
import SizePicker from './SizePicker';
import ZoomDialog from './ZoomDialog';

const STAGE = 'h-[min(118vw,64svh)] min-h-[340px] w-full lg:h-[calc(100svh-17.5rem)] lg:min-h-[460px] lg:max-h-[860px]';

/** Las vistas de una obra. `view` vive en la ficha: elegir medida lleva a la sala. */
export default function Visor({ piece, size, view, onView, onSize, finish = {} }) {
  const t = useT();
  const { lang } = useLang();
  const sala = useSala();
  const items = [{ piece, size, ...finish }];
  // En la foto real no se dibuja nada encima: es la pieza como es.
  const dressed = finishOf(view === 'foto' ? {} : finish, '0 1.5rem 3.5rem rgb(0 0 0 / 0.75)');
  const [zoom, setZoom] = useState(null);
  const tabs = useRef({});
  const sizes = sizesToTry(piece).map((s) => s.size);
  const { width, height } = dimensionsOf(piece, size);
  const scale = 1400 / Math.max(width, height);
  const alt = piece.description[lang === 'EN' ? 'en' : 'es'];

  const clip = clipOf(piece.slug);
  const views = [
    { id: 'obra', label: t('La obra', 'Artwork') },
    { id: 'espacio', label: t('En tu espacio', 'In your room') },
    clip && { id: 'mueve', label: t('En movimiento', 'In motion') },
    piece.photo && { id: 'foto', label: t('Foto real', 'Real photo') },
  ].filter(Boolean);

  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = views[(views.findIndex((v) => v.id === view) + step + views.length) % views.length].id;
    onView(next);
    tabs.current[next].focus();
  };

  // Va en el HTML: el navegador pide la miniatura antes de leer los estilos.
  if (piece.thumb) preload(piece.thumb, { as: 'image', fetchPriority: 'high' });
  const picture = view === 'foto'
    ? { src: piece.photo, alt: t(`Foto sin retocar de ${piece.name}`, `Unedited photo of ${piece.name}`) }
    : { src: piece.image, alt };

  return (
    <div className="lg:sticky lg:top-24">
      <div ref={sala.stage} tabIndex={-1} className="scroll-mt-20 outline-none" role="tabpanel" id="visor-panel" aria-labelledby={`visor-${view}`}>
        {view === 'espacio' && sala.pared.adjusting ? (
          <AjustePared stacked photo={sala.pared.photo} onDone={sala.hang} onCancel={() => sala.pared.setAdjusting(false)} />
        ) : view === 'espacio' ? (
          <SalaPreview
            items={items} room={sala.place} onRoom={sala.pick} measures priority onResize={(_, next) => onSize(next)}
            className={cn(STAGE, 'aspect-auto sm:aspect-auto')}
          />
        ) : view === 'mueve' ? (
          <div className={cn(STAGE, 'flex items-center justify-center overflow-hidden')}><div className="w-full"><Telefono piece={piece} clip={clip} /></div></div>
        ) : (
          <button
            type="button"
            onClick={() => setZoom(picture)}
            className={cn(STAGE, 'group relative flex cursor-zoom-in items-center justify-center overflow-hidden px-6 py-7 outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-white')}
          >
            {/* La luz de la obra llena el muro donde está colgada */}
            <span
              aria-hidden="true"
              className="absolute inset-0"
              style={{ background: `radial-gradient(ellipse 50% 56% at 50% 48%, ${piece.accent}70, ${piece.accent}1c 58%, transparent)` }}
            />
            <img
              key={picture.src} data-obra-principal=""
              src={picture.src} alt={picture.alt}
              width={Math.round(width * scale)} height={Math.round(height * scale)}
              draggable={false}
              // La miniatura (casi siempre ya descargada en el catálogo) se ve mientras llega la imagen completa.
              style={{ ...dressed.style, ...(view !== 'foto' && piece.thumb && { background: `url("${piece.thumb}") center / cover` }) }}
              className={cn('relative h-auto max-h-full w-auto max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.015] motion-reduce:transition-none', dressed.className)}
            />
            <span className="absolute bottom-3 right-3 flex min-h-11 items-center gap-2 rounded-full border border-white/25 bg-black/75 px-4 text-base font-bold text-white transition-colors group-hover:border-neon-blue group-hover:text-neon-blue">
              <Maximize2 size={17} aria-hidden="true" /> {t('Ampliar', 'Enlarge')}
            </span>
          </button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-1 border-b border-white/20 px-3 sm:gap-x-3 sm:px-0">
        <div role="tablist" aria-label={t('Formas de ver la obra', 'Ways to view the artwork')} className="flex" onKeyDown={onKeyDown}>
          {views.map(({ id, label }) => (
            <button
              key={id}
              ref={(el) => { tabs.current[id] = el; }}
              type="button" role="tab" id={`visor-${id}`} aria-controls="visor-panel"
              aria-selected={view === id} tabIndex={view === id ? 0 : -1}
              onClick={() => onView(id)}
              className={cn(
                '-mb-px min-h-12 whitespace-nowrap border-b-[3px] px-2.5 text-base font-bold transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 focus-visible:outline-white sm:px-4',
                view === id ? 'border-neon-blue text-white' : 'border-transparent text-white/70 hover:text-white',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {piece.ar && !clip && (
          <Link href="/realidad-aumentada/" className="flex min-h-12 items-center gap-2 whitespace-nowrap px-2.5 text-base font-bold text-[#ff7bff] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 focus-visible:outline-white sm:px-4">
            <ScanLine size={18} aria-hidden="true" /> {t('Realidad aumentada', 'Augmented reality')}
          </Link>
        )}
      </div>

      {view === 'espacio' && (
        <div className="mt-4 space-y-4 px-4 sm:px-0">
          <SalaControles sala={sala} items={items} />
          {/* En teléfono el selector principal queda lejos de la sala: aquí se ve el cambio */}
          {sizes.length > 1 && <div className="lg:hidden"><SizePicker compact piece={piece} sizes={sizes} value={size} onChange={onSize} /></div>}
        </div>
      )}
      {view === 'mueve' && (
        <p className="mt-4 px-5 text-base text-white/80 sm:px-0">
          {t('Arrastra el teléfono sobre el cuadro. Es una grabación de la animación real.', 'Drag the phone over the picture. This is a recording of the real animation.')}{' '}
          <a href={CAMERA.url} className="font-bold text-[#ff7bff] underline underline-offset-4">{t('Abrir cámara', 'Open camera')}</a>
        </p>
      )}
      {view === 'foto' && (
        <p className="mt-4 px-5 text-base text-white/75 sm:px-0">
          {t('Así se ve la pieza que recibes, fotografiada y sin retoques.', 'This is the piece you get, photographed with no editing.')}
        </p>
      )}

      {zoom && <ZoomDialog {...zoom} width={Math.round(width * scale)} height={Math.round(height * scale)} onClose={() => setZoom(null)} />}
    </div>
  );
}
