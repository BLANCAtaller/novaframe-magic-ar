'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { Maximize2, ScanLine } from 'lucide-react';
import AjustePared from '@/components/sala/AjustePared';
import { MiParedBotones, showResult, useMiPared } from '@/components/sala/MiPared';
import RoomPicker from '@/components/sala/RoomPicker';
import SalaPreview from '@/components/sala/SalaPreview';
import { fitsInRoom, getRoom } from '@/components/sala/rooms';
import { useLang, useT } from '@/contexts/LanguageContext';
import { dimensionsOf } from '@/data/catalog';
import { cn } from '@/lib/utils';
import SizePicker from './SizePicker';
import ZoomDialog from './ZoomDialog';

const STAGE = 'h-[min(118vw,64svh)] min-h-[340px] w-full lg:h-[calc(100svh-17.5rem)] lg:min-h-[460px] lg:max-h-[860px]';

/** Las vistas de una obra. `view` vive en la ficha: elegir medida lleva a la sala. */
export default function Visor({ piece, size, view, onView, onSize }) {
  const t = useT();
  const { lang } = useLang();
  const pared = useMiPared();
  // Quien ya midió su pared en otra obra ve esta ahí mismo.
  const [room, setRoom] = useState(pared.wall ? 'mia' : 'sala');
  const [failed, setFailed] = useState(false);
  const mine = room === 'mia' && pared.wall;
  const items = [{ piece, size }];
  const [zoom, setZoom] = useState(null);
  const tabs = useRef({});
  const panel = useRef(null);
  const { width, height } = dimensionsOf(piece, size);
  const scale = 1400 / Math.max(width, height);
  const alt = piece.description[lang === 'EN' ? 'en' : 'es'];

  const views = [
    { id: 'obra', label: t('La obra', 'Artwork') },
    { id: 'espacio', label: t('En tu espacio', 'In your room') },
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

  const openMine = async (file) => {
    const opened = await pared.open(file);
    setFailed(!opened);
    if (opened) setRoom('sala');
  };
  const hangMine = (wall) => { pared.save(wall); setRoom('mia'); showResult(panel); };
  const pickRoom = (id) => { pared.setAdjusting(false); setRoom(id); };

  const picture = view === 'foto'
    ? { src: piece.photo, alt: t(`Foto sin retocar de ${piece.name}`, `Unedited photo of ${piece.name}`) }
    : { src: piece.image, alt };

  return (
    <div className="lg:sticky lg:top-24">
      <div ref={panel} tabIndex={-1} className="scroll-mt-20 outline-none" role="tabpanel" id="visor-panel" aria-labelledby={`visor-${view}`}>
        {view === 'espacio' && pared.adjusting ? (
          <AjustePared stacked photo={pared.photo} onDone={hangMine} onCancel={() => pared.setAdjusting(false)} />
        ) : view === 'espacio' ? (
          <SalaPreview
            items={items} room={mine || getRoom(room === 'mia' ? 'sala' : room)} measures priority
            className={cn(STAGE, 'aspect-auto sm:aspect-auto')}
          />
        ) : (
          <button
            type="button"
            onClick={() => setZoom(picture)}
            className={cn(STAGE, 'group relative flex cursor-zoom-in items-center justify-center overflow-hidden px-4 py-5 outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-white')}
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
              fetchPriority="high" draggable={false}
              className="relative h-auto max-h-full w-auto max-w-full object-contain shadow-[0_1.5rem_3.5rem_rgb(0_0_0/0.75)] transition-transform duration-300 group-hover:scale-[1.015] motion-reduce:transition-none"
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
        {piece.ar && (
          <Link href="/realidad-aumentada/" className="flex min-h-12 items-center gap-2 whitespace-nowrap px-2.5 text-base font-bold text-[#ff7bff] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-2 focus-visible:outline-white sm:px-4">
            <ScanLine size={18} aria-hidden="true" /> {t('Realidad aumentada', 'Augmented reality')}
          </Link>
        )}
      </div>

      {view === 'espacio' && (
        <div className="mt-4 space-y-4 px-4 sm:px-0">
          <MiParedBotones
            pared={pared} active={room === 'mia'} onFile={openMine} onBack={() => setRoom('mia')}
            label={t('Verla en una foto de mi pared', 'See it on a photo of my wall')}
          />
          <p role="status" className="text-base text-white/85 empty:hidden">
            {failed && t('No pudimos abrir esa foto. Prueba con otra en JPG o PNG.', 'We could not open that photo. Try another one in JPG or PNG.')}
            {!failed && mine && !fitsInRoom(items, mine) && t('Esta medida es más ancha que el espacio que marcaste.', 'This size is wider than the space you marked.')}
          </p>
          <RoomPicker value={room} onChange={pickRoom} />
          {/* En teléfono el selector principal queda lejos de la sala: aquí se ve el cambio */}
          {piece.type === 'order' && <div className="lg:hidden"><SizePicker compact piece={piece} value={size} onChange={onSize} /></div>}
        </div>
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
