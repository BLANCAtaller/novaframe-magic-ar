'use client';

import { ImagePlus, RefreshCw } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import Estilos from '@/components/obras/Estilos';
import { areaOf, bestSize, cropOf, repeatsOf } from '@/components/obras/encuadre';
import { openPhoto } from '@/components/obras/foto';
import { useArte, useCuadros } from '@/components/obras/useFotoArte';
import { SPLIT } from '@/config/foto-arte';
import { useT } from '@/contexts/LanguageContext';
import { CUSTOM_PIECE, priceOf, sizeLabel } from '@/data/catalog';
import { leavePhoto } from '@/lib/foto-elegida';
import { cn, formatNumber } from '@/lib/utils';
import { useInView } from './hooks';
import { container, sectionTitle } from './ui';

const Loading = () => <div className="h-full w-full animate-pulse bg-black/10 motion-reduce:animate-none" />;
const SalaPreview = dynamic(() => import('@/components/sala/SalaPreview'), { ssr: false, loading: Loading });

// Muestra de tamaños bien distintos entre sí; la lista completa está en /tu-foto/.
const SHOWN = ['30x40cm', '50x70cm', '60x90cm', '80x100cm', '100x140cm'].filter((size) => priceOf(CUSTOM_PIECE, size));
const NONE = [];
const CENTER = { x: 0.5, y: 0.4, zoom: 1 };
// Mientras no hay foto del cliente se enseña con una pintura de dominio público, y se dice.
const EXAMPLE = { url: '/images/obras/la-joven-de-la-perla.webp', name: 'La joven de la perla' };

const focus = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-black';
const button = `inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-2xl px-6 text-center text-base font-black leading-tight transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none ${focus}`;
const choice = (on) => cn('min-h-12 rounded-2xl border-2 px-3.5 text-base font-bold tabular-nums transition-colors', on ? 'border-black bg-black text-white' : 'border-black/40 hover:border-black', focus);

/** Única sección con la luz encendida: la foto del cliente se vuelve arte y se cuelga en un cuarto a escala. */
export default function YourPhoto() {
  const t = useT();
  const input = useRef(null);
  const attempt = useRef(0);
  const stage = useRef(null);
  const near = useInView(stage, { margin: '600px', once: true });
  const [photo, setPhoto] = useState(null);
  const [mine, setMine] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [style, setStyle] = useState('pop');
  const [size, setSize] = useState('60x90cm');
  const [panels, setPanels] = useState(1);
  const [room, setRoom] = useState('sala');
  const [saveData, setSaveData] = useState(false);

  useEffect(() => setSaveData(Boolean(navigator.connection?.saveData)), []);
  useEffect(() => {
    if (!near) return;
    const image = new Image();
    image.onload = () => setPhoto((now) => now ?? { url: EXAMPLE.url, width: image.naturalWidth, height: image.naturalHeight });
    image.src = EXAMPLE.url;
  }, [near]);
  useEffect(() => () => { if (photo?.file) URL.revokeObjectURL(photo.url); }, [photo]);

  // En tres, la fila es ancha aunque cada cuadro sea vertical.
  const landscape = panels === 1 && Boolean(mine && photo.width > photo.height);
  const spread = panels / repeatsOf(style, panels); // cuadros que cubre una foto
  const crop = useMemo(() => photo && cropOf(photo, areaOf({ size, landscape, panels: spread }), CENTER), [photo, size, landscape, spread]);
  const art = useArte(photo);
  const items = useCuadros({ art, crop, style, panels, landscape, size, name: mine ? t('Tu foto', 'Your photo') : EXAMPLE.name });
  const best = mine ? bestSize(photo, { landscape, panels: spread, position: CENTER }) : null;

  const load = async (file) => {
    const id = ++attempt.current; // Si elige otra mientras se abre la primera, gana la última.
    setFailed(false);
    setBusy(true);
    try {
      const next = await openPhoto(file);
      if (id !== attempt.current) { URL.revokeObjectURL(next.url); return; }
      setPhoto(next);
      setMine(true);
      // Ya con su foto, lo primero que quiere ver es la foto: en teléfono el botón queda más abajo.
      if (stage.current.getBoundingClientRect().top < 0) stage.current.scrollIntoView({ block: 'start' });
    } catch {
      if (id === attempt.current) setFailed(true);
    } finally {
      if (id === attempt.current) setBusy(false);
    }
  };
  const pick = () => input.current.click();
  const goOn = () => leavePhoto({ file: mine ? photo.file : null, style, panels });
  const inCm = (s) => sizeLabel({ ...CUSTOM_PIECE, landscape }, s);

  return (
    <section
      aria-labelledby="titulo-foto"
      className="overflow-hidden py-16 text-black sm:py-24"
      style={{ background: 'radial-gradient(70% 90% at 72% 18%, #fff, #e9e7e4 45%, #c9c6c2)' }}
    >
      <input
        ref={input} type="file" accept="image/*,.heic,.heif" className="hidden" aria-label={t('Elige tu foto', 'Choose your photo')}
        onChange={(e) => {
          const file = e.target.files[0];
          e.target.value = ''; // Para poder elegir otra vez la misma foto.
          if (file) load(file);
        }}
      />
      <div className={cn(container, 'grid gap-5 lg:grid-cols-2 lg:items-end lg:gap-12')}>
        <h2 id="titulo-foto" className={sectionTitle}>{t('Tu foto también es arte', 'Your photo is art too')}</h2>
        <p className="max-w-[34rem] text-base leading-relaxed text-black/80 sm:text-lg">
          {t('Tu mascota, tu familia o tu idea. Elige la foto, dale un estilo y mírala en la pared a su medida real antes de pedirla impresa en lona.', 'Your pet, your family or your idea. Choose the photo, give it a style and see it on the wall at its real size before ordering it printed on vinyl.')}
        </p>
      </div>

      <div className="mx-auto mt-10 max-w-[100rem] lg:grid lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-start lg:gap-10 lg:px-8">
        <div>
          <div ref={stage} className="h-[min(112vw,64svh)] scroll-mt-20 overflow-hidden bg-black/10 sm:h-[min(60vw,620px)] lg:rounded-3xl lg:shadow-[0_40px_60px_-30px_rgb(0_0_0/0.6)]">
            {near && !saveData && (
              <SalaPreview items={items ?? NONE} room={room} onRoom={setRoom} measures onResize={(_, next) => setSize(next)} className="aspect-auto h-full w-full text-white sm:aspect-auto">
                {!mine && photo && (
                  <>
                    <p className="pointer-events-none absolute left-3 top-3 z-[6] rounded-full bg-black/75 px-4 py-2 text-sm text-white">{t('Ejemplo con', 'Example with')} {EXAMPLE.name}</p>
                    <button type="button" onClick={pick} disabled={busy} className="absolute bottom-3 left-3 z-[6] flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-base font-black text-black transition-colors hover:bg-neon-blue focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white">
                      <ImagePlus aria-hidden="true" className="h-5 w-5" />{t('Poner mi foto', 'Add my photo')}
                    </button>
                  </>
                )}
              </SalaPreview>
            )}
            {saveData && (
              <div className="grid h-full place-items-center">
                <button type="button" onClick={() => setSaveData(false)} className={`${button} bg-black text-white`}>{t('Mostrar el cuarto', 'Show the room')}</button>
              </div>
            )}
          </div>
          <div className="px-5 pt-6 sm:px-8 lg:px-0"><Estilos art={art} photo={photo} value={style} onChange={setStyle} light /></div>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-7 px-5 pt-9 sm:px-8 lg:px-0 lg:pt-0">
          <div>
            <button type="button" onClick={pick} disabled={busy} className={cn(button, 'w-full', mine ? 'border-2 border-black' : 'min-h-[64px] bg-black text-lg text-white')}>
              {mine ? <RefreshCw aria-hidden="true" className="h-5 w-5" /> : <ImagePlus aria-hidden="true" className="h-6 w-6" />}
              {busy ? t('Abriendo tu foto…', 'Opening your photo…') : mine ? t('Cambiar foto', 'Change photo') : t('Poner mi foto', 'Add my photo')}
            </button>
            {failed
              ? <p role="alert" className="mt-3 text-base font-bold">{t('No pudimos abrir esa foto. Prueba con una JPG o PNG.', 'We could not open that photo. Try a JPG or PNG.')}</p>
              : <p className="mt-3 text-base text-black/75">{t('Tu foto no se sube: se queda en tu teléfono.', 'Your photo is not uploaded: it stays on your phone.')}</p>}
          </div>

          <div>
            <h3 className="text-lg font-black tracking-tight">{t('Medida en centímetros', 'Size in centimeters')}</h3>
            <div role="group" aria-label={t('Elige la medida', 'Choose the size')} className="mt-3 flex flex-wrap gap-2">
              {SHOWN.map((option) => (
                <button key={option} type="button" aria-pressed={option === size} onClick={() => setSize(option)} className={cn('whitespace-nowrap', choice(option === size))}>{inCm(option).replace(' cm', '')}</button>
              ))}
            </div>
            <p role="status" className="mt-3 text-base text-black/80 empty:hidden">
              {mine && (best
                ? t(`Tu foto se ve bien hasta en ${inCm(best)}.`, `Your photo looks good up to ${inCm(best)}.`)
                : spread > 1
                  ? t('Para repartirla en tres, tu foto queda chica. Se ve mejor en un solo cuadro.', 'Your photo is too small to spread across three. It looks better as a single print.')
                  : t('Tu foto es chica para imprimirse: si tienes la original, usa esa.', 'Your photo is small for printing: if you have the original, use that one.'))}
            </p>
          </div>

          <div>
            <h3 className="text-lg font-black tracking-tight">{t('En la pared', 'On the wall')}</h3>
            <div role="group" aria-label={t('En la pared', 'On the wall')} className="mt-3 grid grid-cols-2 gap-2">
              {[[1, t('Un cuadro', 'One print')], [SPLIT, t('Tres cuadros', 'Three prints')]].map(([count, label]) => (
                <button key={count} type="button" aria-pressed={panels === count} onClick={() => setPanels(count)} className={cn('flex items-center justify-center gap-3', choice(panels === count))}>
                  <span aria-hidden="true" className="flex gap-0.5">{Array.from({ length: count }, (_, i) => <span key={i} className="h-5 w-3 rounded-[2px] bg-current" />)}</span>{label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t-2 border-black/20 pt-6">
            <p className="text-5xl font-black tabular-nums tracking-tighter" aria-live="polite">
              ${formatNumber(priceOf(CUSTOM_PIECE, size) * panels)} <span className="text-lg font-bold tracking-normal">MXN</span>
            </p>
            <p className="mt-1 text-base text-black/75">{panels > 1 ? t(`Tres cuadros de ${inCm(size)}`, `Three ${inCm(size)} prints`) : t(`Un cuadro de ${inCm(size)}`, `One ${inCm(size)} print`)}</p>
            <Link href={`/tu-foto/?medida=${size}`} onClick={goOn} className={cn(button, 'mt-5 w-full', mine ? 'min-h-[64px] bg-black text-lg text-white' : 'border-2 border-black')}>
              {mine ? t('Acomodarla y pedirla', 'Position it and order') : t(`Ver las ${CUSTOM_PIECE.sizes.length} medidas`, `See all ${CUSTOM_PIECE.sizes.length} sizes`)}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
