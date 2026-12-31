'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Lock, RectangleHorizontal, RectangleVertical, RefreshCw, Trash2 } from 'lucide-react';
import AddToCartButton from '@/components/carrito/AddToCartButton';
import { DEPOSIT_SIZES } from '@/config/store';
import { finishPrice } from '@/config/acabados';
import { CUSTOM_PIECE, dimensionsOf, priceOf, sizeLabel } from '@/data/catalog';
import Acabados from '@/components/obra/Acabados';
import EnvioPorCP from '@/components/obra/EnvioPorCP';
import AjustePared from '@/components/sala/AjustePared';
import { SalaControles, useSala } from '@/components/sala/MiPared';
import { useT } from '@/contexts/LanguageContext';
import { leaveFile, peekFile } from '@/lib/foto-elegida';
import { cn, formatNumber } from '@/lib/utils';
import EditorFoto from './EditorFoto';
import TituloNeon from './TituloNeon';
import { cropOf, cropToUrl, openPhoto, ppiGoal, ppiOf } from './foto';

const SalaPreview = dynamic(() => import('@/components/sala/SalaPreview'), { ssr: false });

const CENTER = { x: 0.5, y: 0.5, zoom: 1 };
const focus = 'outline-none focus-visible:ring-2 focus-visible:ring-neon-blue focus-visible:ring-offset-2 focus-visible:ring-offset-black';
const quiet = `inline-flex min-h-11 items-center gap-2 rounded-2xl border border-white/30 px-4 text-base text-white transition-colors hover:border-white ${focus}`;

export default function TuFoto() {
  const t = useT();
  const input = useRef(null);
  const attempt = useRef(0);
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [position, setPosition] = useState(CENTER);
  const [landscape, setLandscape] = useState(false);
  const [size, setSize] = useState('50x70cm');
  const [view, setView] = useState('editor');
  const [cropUrl, setCropUrl] = useState(null);
  const [frame, setFrame] = useState('none');
  const [light, setLight] = useState('none');
  const finish = useMemo(() => ({ frame, light }), [frame, light]);
  const sala = useSala();

  const piece = { ...CUSTOM_PIECE, landscape };
  const dimensions = dimensionsOf(piece, size);
  const crop = photo && cropOf(photo, dimensions, position);
  const ppi = crop && ppiOf(crop, dimensions);
  const goal = ppiGoal(dimensions);
  const isTooSmall = (s) => {
    const d = dimensionsOf(piece, s);
    return ppiOf(cropOf(photo, d, position), d) < ppiGoal(d).min;
  };
  const price = priceOf(piece, size) + finishPrice({ size, ...finish });
  const isSquare = dimensions.width === dimensions.height;

  // La medida elegida en el inicio llega en la dirección; se lee al montar porque el HTML es fijo.
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get('medida');
    if (CUSTOM_PIECE.sizes.includes(asked)) setSize(asked);
  }, []);

  // Libera la memoria de la foto anterior al cambiarla o salir.
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);
  useEffect(() => () => { if (cropUrl) URL.revokeObjectURL(cropUrl); }, [cropUrl]);

  // La sala recibe la foto ya recortada; solo se recorta cuando se va a ver.
  useEffect(() => {
    if (view !== 'sala' || !photo) return undefined;
    let current = true;
    cropToUrl(photo, cropOf(photo, dimensionsOf({ landscape }, size), position))
      .then((url) => { if (current) setCropUrl(url); else if (url) URL.revokeObjectURL(url); })
      .catch(() => { if (current) setView('editor'); });
    return () => { current = false; };
  }, [view, photo, landscape, size, position]);

  // Estable entre renders para que la sala no vuelva a cargar la imagen.
  const roomItems = useMemo(
    () => cropUrl && [{ piece: { ...CUSTOM_PIECE, name: t('Tu foto', 'Your photo'), landscape, image: cropUrl, thumb: cropUrl }, size, ...finish }],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cropUrl, landscape, size, finish],
  );

  const pick = () => input.current?.click();

  const load = async (file) => {
    // Si elige otra mientras se abre la primera, gana la última.
    const id = ++attempt.current;
    setBusy(true);
    setError(null);
    try {
      const next = await openPhoto(file);
      if (id !== attempt.current) return URL.revokeObjectURL(next.url);
      setPhoto(next);
      setPosition(CENTER);
      setCropUrl(null);
      setView('editor');
      setLandscape(next.width > next.height);
    } catch (e) {
      if (id === attempt.current) setError(e.code ?? 'unreadable');
    } finally {
      if (id === attempt.current) setBusy(false);
    }
  };

  // La foto que ya eligió en el inicio llega puesta.
  useEffect(() => {
    const file = peekFile();
    if (!file) return;
    leaveFile(null);
    load(file);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const removePhoto = () => {
    attempt.current += 1;
    setPhoto(null);
    setCropUrl(null);
    setError(null);
    setView('editor');
  };

  const saveSample = async () => {
    const url = await cropToUrl(photo, crop).catch(() => null);
    if (!url) return setError('unreadable');
    const link = document.createElement('a');
    link.href = url;
    link.download = `novaframe-muestra-${dimensions.width}x${dimensions.height}.jpg`;
    link.click();
    // Se da tiempo a que el navegador termine de guardarla.
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const errors = {
    'not-image': t('Ese archivo no es una imagen. Elige una foto JPG o PNG.', 'That file is not an image. Choose a JPG or PNG photo.'),
    heic: t(
      'Tu navegador no abre fotos HEIC de iPhone. Elige una JPG o una captura de pantalla para verla aquí; al pedir puedes mandarnos la original.',
      'Your browser cannot open iPhone HEIC photos. Choose a JPG or a screenshot to see it here; you can send us the original when you order.',
    ),
    unreadable: t('No pudimos abrir esa foto. Puede estar dañada: prueba con otra.', 'We could not open that photo. It may be damaged: try another one.'),
  };

  const quality = !photo ? null : ppi >= goal.good
    ? { color: 'bg-neon-blue', title: t('Tu foto alcanza bien', 'Your photo is large enough'), text: t('Tiene detalle de sobra para verse nítida de cerca en esta medida.', 'It has enough detail to look sharp up close at this size.') }
    : ppi >= goal.min
      ? { color: 'bg-zenith-gold', title: t('Tu foto alcanza justo', 'Your photo is just large enough'), text: t('En la pared se ve bien; muy de cerca puede notarse un poco suave.', 'It looks fine on the wall; very close up it may look slightly soft.') }
      : { color: 'bg-neon-pink', title: t('Tu foto queda chica para esta medida', 'Your photo is too small for this size'), text: position.zoom > 1
        ? t('Puede verse borrosa o con cuadritos. Aléjala un poco, elige una medida menor o usa la foto original en vez de una captura.', 'It may look blurry or pixelated. Zoom out a little, choose a smaller size, or use the original photo instead of a screenshot.')
        : t('Puede verse borrosa o con cuadritos. Elige una medida menor o usa la foto original en vez de una captura.', 'It may look blurry or pixelated. Choose a smaller size, or use the original photo instead of a screenshot.') };

  return (
    <div className="mx-auto max-w-[1500px] px-4 pb-24 pt-10 sm:px-8 sm:pt-16">
      <header className="lg:flex lg:items-end lg:justify-between lg:gap-12">
        <TituloNeon className="text-[clamp(2.9rem,9.5vw,7rem)]">{t('Tu foto en un cuadro', 'Your photo as wall art')}</TituloNeon>
        <p className="mt-6 max-w-md shrink-0 text-base leading-relaxed text-white/80 sm:text-lg lg:mt-0 lg:w-96">
          {t('Tu mascota, tu familia o tu idea, impresa en lona. Elige la foto y mírala en la medida que quieras.', 'Your pet, your family or your idea, printed on vinyl. Choose the photo and see it at any size.')}
        </p>
      </header>

      <input
        ref={input}
        type="file"
        accept="image/*,.heic,.heif"
        className="hidden"
        aria-label={t('Elige tu foto', 'Choose your photo')}
        onChange={(e) => {
          const file = e.target.files[0];
          // Se limpia para poder elegir otra vez la misma foto.
          e.target.value = '';
          if (file) load(file);
        }}
      />

      <div className="mt-8 grid gap-10 lg:mt-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14">
        <section aria-label={t('Tu cuadro', 'Your picture')} className="lg:sticky lg:top-24 lg:self-start">
          {photo && (
            <div role="group" aria-label={t('Vista', 'View')} className="mb-4 grid grid-cols-2 rounded-2xl border border-white/30 p-1">
              {[['editor', t('Acomodar foto', 'Position photo')], ['sala', t('Ver en una sala', 'See in a room')]].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={view === id}
                  onClick={() => setView(id)}
                  className={cn(`min-h-11 rounded-xl px-2 text-base ${focus}`, view === id ? 'bg-white font-bold text-black' : 'text-white')}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {view === 'sala' && photo ? (
            <div ref={sala.stage} tabIndex={-1} className="scroll-mt-20 space-y-4 outline-none">
              {sala.pared.adjusting
                ? <AjustePared stacked photo={sala.pared.photo} onDone={sala.hang} onCancel={() => sala.pared.setAdjusting(false)} />
                : roomItems && <SalaPreview items={roomItems} room={sala.place} onRoom={sala.pick} measures onResize={(_, next) => setSize(next)} className="w-full" />}
              {roomItems && <SalaControles sala={sala} items={roomItems} />}
            </div>
          ) : (
            <EditorFoto photo={photo} dimensions={dimensions} position={position} onPosition={setPosition} onFile={load} onPick={pick} busy={busy} finish={finish} />
          )}

          {photo && view === 'editor' && (
            <div className="mt-3">
              <p className="text-center text-base text-white/80">{t('Arrastra la foto para acomodarla.', 'Drag the photo to position it.')}</p>
              <label className="mx-auto mt-1 flex min-h-11 max-w-md items-center gap-4 text-base">
                {t('Acercar', 'Zoom')}
                <input
                  type="range"
                  min="1"
                  max="3"
                  step="0.05"
                  value={position.zoom}
                  onChange={(e) => setPosition((p) => ({ ...p, zoom: Number(e.target.value) }))}
                  className={`h-11 w-full cursor-pointer accent-neon-blue ${focus}`}
                />
              </label>
            </div>
          )}

          {error && <p role="alert" className="mt-4 border-l-4 border-neon-pink bg-neon-pink/10 p-4 text-base text-white">{errors[error]}</p>}

          {photo && (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={pick} disabled={busy} className={quiet}><RefreshCw aria-hidden="true" className="h-4 w-4" />{busy ? t('Abriendo…', 'Opening…') : t('Cambiar foto', 'Change photo')}</button>
              <button type="button" onClick={removePhoto} className={quiet}><Trash2 aria-hidden="true" className="h-4 w-4" />{t('Quitar', 'Remove')}</button>
              <button type="button" onClick={saveSample} className={quiet}><Download aria-hidden="true" className="h-4 w-4" />{t('Guardar muestra', 'Save sample')}</button>
            </div>
          )}

          <p className="mt-4 flex items-start justify-center gap-2 text-base text-white/80">
            <Lock aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-neon-blue" />
            {t('Tu foto no se sube: se queda en tu teléfono o computadora.', 'Your photo is not uploaded: it stays on your phone or computer.')}
          </p>
        </section>

        <div className="space-y-10">
          <fieldset disabled={isSquare}>
            <legend className="text-2xl font-black tracking-tight">{t('Posición', 'Orientation')}</legend>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {[[false, t('Vertical', 'Portrait'), RectangleVertical], [true, t('Horizontal', 'Landscape'), RectangleHorizontal]].map(([value, label, Icon]) => {
                const on = !isSquare && landscape === value;
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={on}
                    onClick={() => { setLandscape(value); setPosition(CENTER); }}
                    className={cn(`flex min-h-12 items-center justify-center gap-2 rounded-2xl border text-base disabled:opacity-60 ${focus}`, on ? 'border-white bg-white font-bold text-black' : 'border-white/30 text-white enabled:hover:border-white')}
                  >
                    <Icon aria-hidden="true" className="h-5 w-5" />{label}
                  </button>
                );
              })}
            </div>
            {isSquare && <p className="mt-2 text-base text-white/80">{t('Esta medida es cuadrada: da igual la posición.', 'This size is square, so orientation does not matter.')}</p>}
          </fieldset>

          <fieldset>
            <legend className="text-2xl font-black tracking-tight">{t('Medida en centímetros', 'Size in centimeters')}</legend>
            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {CUSTOM_PIECE.sizes.map((s) => {
                const low = photo && isTooSmall(s);
                return (
                  <label key={s} className="relative cursor-pointer">
                    <input type="radio" name="medida" value={s} checked={size === s} onChange={() => setSize(s)} className="peer sr-only" />
                    <span className="flex h-full min-h-16 flex-col justify-center rounded-2xl border border-white/30 px-2.5 py-2 transition-colors hover:border-white peer-checked:border-white peer-checked:bg-white peer-checked:text-black peer-focus-visible:ring-2 peer-focus-visible:ring-neon-blue peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-black">
                      <span className="whitespace-nowrap text-base font-bold tracking-tight">{sizeLabel(piece, s).replace(' cm', '')}</span>
                      <span className="text-base opacity-80">${formatNumber(priceOf(piece, s))}</span>
                      {low && <span className="text-sm leading-tight opacity-80">{t('Foto chica', 'Low detail')}</span>}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {quality && (
            <section aria-live="polite">
              <h2 className="flex items-start gap-3 text-xl font-black tracking-tight">
                <span aria-hidden="true" className={cn('mt-2 h-3 w-3 shrink-0 rounded-full', quality.color)} />{quality.title}
              </h2>
              <p className="mt-2 text-base leading-relaxed text-white/80">{quality.text}</p>
              <details className="mt-1 text-base text-white/80">
                <summary className={`flex min-h-11 w-fit cursor-pointer items-center underline underline-offset-4 ${focus}`}>{t('¿Cómo lo calculamos?', 'How do we work this out?')}</summary>
                <p className="leading-relaxed">
                  {t(
                    `Tu foto está hecha de puntitos. En ${sizeLabel(piece, size)} tocan ${ppi} por cada pulgada impresa. Con ${goal.good} o más se ve nítida de cerca, entre ${goal.min} y ${goal.good - 1} se ve bien a distancia normal, y con menos de ${goal.min} se empiezan a notar. Los cuadros grandes se miran de más lejos, por eso piden menos. Esto no mide si la foto está movida o fuera de foco.`,
                    `Your photo is made of tiny dots. At ${sizeLabel(piece, size)} you get ${ppi} per printed inch. With ${goal.good} or more it looks sharp up close, between ${goal.min} and ${goal.good - 1} it looks good at normal distance, and below ${goal.min} the dots begin to show. Large canvases are viewed from farther away, so they need fewer. This does not measure motion blur or focus.`,
                  )}
                </p>
              </details>
            </section>
          )}

          <section className="border-t border-white/30 pt-8">
            <Acabados size={size} frame={frame} light={light} onFrame={setFrame} onLight={setLight} />
          </section>

          <section className="border-t border-white/30 pt-8">
            <p className="text-base text-white/80">{t('Tu foto en un cuadro de', 'Your photo in a print of')} {sizeLabel(piece, size)}</p>
            <p className="mt-1 text-5xl font-black tracking-tighter">${formatNumber(price)} <span className="text-lg font-normal tracking-normal text-white/80">MXN</span></p>
            {DEPOSIT_SIZES.includes(size) && (
              <p className="mt-3 text-base text-white">
                {t(`En esta medida se pide 50% de anticipo: $${formatNumber(price / 2)} MXN.`, `This size requires a 50% deposit: $${formatNumber(price / 2)} MXN.`)}
              </p>
            )}
            <div className="mt-6"><AddToCartButton slug={CUSTOM_PIECE.slug} size={size} landscape={landscape && !isSquare} extras={finish} className="w-full" /></div>

            <h2 className="mb-2 mt-8 text-xl font-black tracking-tight">{t('Entrega', 'Delivery')}</h2>
            <EnvioPorCP line={{ slug: CUSTOM_PIECE.slug, size, quantity: 1, ...finish }} ready={false} />

            <h2 className="mt-8 text-xl font-black tracking-tight">{t('Cómo nos mandas la foto', 'How to send us the photo')}</h2>
            <p className="mt-2 text-base leading-relaxed text-white/80">
              {t(
                'Al hacer el pedido se abre WhatsApp: ahí nos mandas tu foto. Envíala como documento para que no pierda calidad. Si guardaste la muestra, mándala también: así sabemos cómo la acomodaste.',
                'When you place the order WhatsApp opens: send us your photo there. Send it as a document so it keeps its quality. If you saved the sample, send it too, so we know how you positioned it.',
              )}
            </p>
            {!photo && (
              <p className="mt-3 text-base leading-relaxed text-white/80">
                {t('¿Todavía no tienes la foto a la mano? Puedes pedir la medida y mandarla después.', 'Don’t have the photo at hand yet? You can order the size and send it later.')}
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
