'use client';

import { ImagePlus } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { openPhoto } from '@/components/obras/foto';
import { useT } from '@/contexts/LanguageContext';
import { CUSTOM_PIECE, dimensionsOf, priceOf } from '@/data/catalog';
import { leaveFile } from '@/lib/foto-elegida';
import { cn, formatNumber } from '@/lib/utils';
import { container, sectionTitle } from './ui';

// Muestra de tamaños bien distintos entre sí; la lista completa está en /tu-foto/.
const SHOWN = ['30x40cm', '50x70cm', '60x90cm', '80x100cm', '100x140cm'].filter((size) => priceOf(CUSTOM_PIECE, size));

// La pared dibujada, en centímetros: el cuadro y el sillón están a la misma escala.
const WALL = { width: 260, height: 250 };
const SOFA = { width: 200, height: 78 };
const pct = (cm, of) => `${(cm / of) * 100}%`;

const focus = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-black';
const button = `inline-flex min-h-[52px] items-center justify-center rounded-2xl px-6 text-center text-base font-black leading-tight transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none ${focus}`;

function Sofa() {
  return (
    <svg
      aria-hidden="true" viewBox="0 0 200 78" className="absolute bottom-0 left-1/2 -translate-x-1/2"
      style={{ width: pct(SOFA.width, WALL.width), height: pct(SOFA.height, WALL.height) }}
    >
      <ellipse cx="100" cy="76" rx="98" ry="3" fill="#000" opacity="0.28" />
      <rect x="16" y="4" width="168" height="52" rx="10" fill="#2b2d33" />
      <path d="M100 8v36" stroke="#1d1f24" strokeWidth="1.5" />
      <rect x="20" y="36" width="80" height="22" rx="6" fill="#3a3d45" />
      <rect x="100" y="36" width="80" height="22" rx="6" fill="#3a3d45" />
      <rect x="2" y="24" width="22" height="46" rx="9" fill="#33363d" />
      <rect x="176" y="24" width="22" height="46" rx="9" fill="#33363d" />
      <rect x="18" y="56" width="164" height="14" rx="3" fill="#26282d" />
      <path d="M14 70v6M186 70v6" stroke="#111" strokeWidth="4" />
    </svg>
  );
}

/** Única sección con la luz encendida: aquí el cliente cuelga su foto en una pared a escala. */
export default function YourPhoto() {
  const t = useT();
  const input = useRef(null);
  const attempt = useRef(0);
  const [size, setSize] = useState('60x90cm');
  const [photo, setPhoto] = useState(null);
  const [failed, setFailed] = useState(false);
  const { width, height } = dimensionsOf({ ...CUSTOM_PIECE, landscape: Boolean(photo && photo.width > photo.height) }, size);

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  const load = async (file) => {
    const id = ++attempt.current; // Si elige otra mientras se abre la primera, gana la última.
    setFailed(false);
    try {
      const next = await openPhoto(file);
      if (id !== attempt.current) { URL.revokeObjectURL(next.url); return; }
      setPhoto(next);
      leaveFile(file);
    } catch {
      if (id === attempt.current) setFailed(true);
    }
  };

  return (
    <section
      aria-labelledby="titulo-foto"
      className="overflow-hidden text-black"
      style={{ background: 'radial-gradient(70% 90% at 72% 18%, #fff, #e9e7e4 45%, #c9c6c2)' }}
    >
      <div className={cn(container, 'grid gap-x-16 gap-y-8 pt-16 sm:pt-24 lg:grid-cols-2 lg:gap-y-0')}>
        <div className="lg:self-end">
          <h2 id="titulo-foto" className={sectionTitle}>{t('Tu foto también es arte', 'Your photo is art too')}</h2>
          <p className="mt-5 max-w-[34rem] text-base leading-relaxed text-black/80 sm:text-lg">
            {t('Tu mascota, tu familia o tu idea, impresa en lona. Ponla en la pared y escoge el tamaño.', 'Your pet, your family or your idea, printed on vinyl. Put it on the wall and choose the size.')}
          </p>
        </div>

        {/* En teléfono la pared va antes que las medidas: así se ve crecer el cuadro al tocarlas. */}
        <div className="relative mx-auto w-full max-w-[40rem] self-end lg:col-start-2 lg:row-span-2 lg:row-start-1" style={{ aspectRatio: `${WALL.width} / ${WALL.height}` }}>
          <div className="absolute inset-x-0 top-0 flex items-center justify-center" style={{ height: pct(WALL.height - SOFA.height, WALL.height) }}>
            <button
              type="button"
              onClick={() => input.current.click()}
              aria-label={photo ? t('Cambiar foto', 'Change photo') : t('Poner mi foto', 'Add my photo')}
              className={cn('grid place-items-center overflow-hidden bg-[#111] text-white shadow-[0_18px_30px_-6px_rgb(0_0_0/0.55),0_3px_5px_rgb(0_0_0/0.35)] transition-[width,height] duration-500 ease-out motion-reduce:transition-none', focus)}
              style={{ width: pct(width, WALL.width), height: pct(height, WALL.height - SOFA.height) }}
            >
              {photo
                ? <img src={photo.url} alt={t('Tu foto en la pared', 'Your photo on the wall')} className="h-full w-full object-cover" />
                : <span className="grid h-full w-full place-items-center bg-gradient-to-br from-[#00ffff] via-[#5a4bff] to-[#ff00ff]"><ImagePlus aria-hidden="true" className="h-1/4 max-h-14 min-h-5 w-auto drop-shadow" /></span>}
            </button>
          </div>
          <Sofa />
        </div>

        <div className="pb-12 lg:pb-24">
          <div role="group" aria-label={t('Elige la medida', 'Choose the size')} className="flex flex-wrap gap-2 lg:mt-7">
            {SHOWN.map((option) => {
              const d = dimensionsOf(CUSTOM_PIECE, option);
              return (
                <button
                  key={option} type="button" aria-pressed={option === size} onClick={() => setSize(option)}
                  className={cn('min-h-12 whitespace-nowrap rounded-2xl border-2 px-3.5 text-base font-bold tabular-nums transition-colors', option === size ? 'border-black bg-black text-white' : 'border-black/40 hover:border-black', focus)}
                >{d.width} × {d.height}</button>
              );
            })}
          </div>
          <p className="mt-6 text-5xl font-black tabular-nums tracking-tighter" aria-live="polite">
            ${formatNumber(priceOf(CUSTOM_PIECE, size))} <span className="text-lg font-bold tracking-normal">MXN</span>
          </p>

          <input
            ref={input} type="file" accept="image/*,.heic,.heif" className="hidden" aria-label={t('Elige tu foto', 'Choose your photo')}
            onChange={(e) => {
              const file = e.target.files[0];
              e.target.value = ''; // Para poder elegir otra vez la misma foto.
              if (file) load(file);
            }}
          />
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            {photo && <Link href={`/tu-foto/?medida=${size}`} className={`${button} bg-black text-white`}>{t('Pedir este cuadro', 'Order this picture')}</Link>}
            <button type="button" onClick={() => input.current.click()} className={cn(button, photo ? 'border-2 border-black' : 'bg-black text-white')}>
              {photo ? t('Cambiar foto', 'Change photo') : t('Poner mi foto', 'Add my photo')}
            </button>
            {!photo && <Link href={`/tu-foto/?medida=${size}`} className={`${button} border-2 border-black`}>{t(`Ver las ${CUSTOM_PIECE.sizes.length} medidas`, `See all ${CUSTOM_PIECE.sizes.length} sizes`)}</Link>}
          </div>
          {failed
            ? <p role="alert" className="mt-4 text-base font-bold">{t('No pudimos abrir esa foto. Prueba con una JPG o PNG.', 'We could not open that photo. Try a JPG or PNG.')}</p>
            : <p className="mt-4 text-base text-black/75">{t('Tu foto no se sube: se queda en tu teléfono.', 'Your photo is not uploaded: it stays on your phone.')}</p>}
        </div>
      </div>
      <div aria-hidden="true" className="hidden h-6 bg-gradient-to-b from-[#8d8882] to-[#5e5a55] lg:block" />
    </section>
  );
}
