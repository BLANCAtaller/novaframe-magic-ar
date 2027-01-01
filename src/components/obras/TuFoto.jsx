'use client';

import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Lock, RectangleHorizontal, RectangleVertical, RefreshCw, Trash2 } from 'lucide-react';
import AddToCartButton from '@/components/carrito/AddToCartButton';
import { DEPOSIT_SIZES } from '@/config/store';
import { finishPrice } from '@/config/acabados';
import { SPLIT, newPhotoId, styleOf } from '@/config/foto-arte';
import { CUSTOM_PIECE, priceOf, sizeLabel } from '@/data/catalog';
import Acabados from '@/components/obra/Acabados';
import EnvioPorCP from '@/components/obra/EnvioPorCP';
import AjustePared from '@/components/sala/AjustePared';
import { SalaControles, useSala } from '@/components/sala/MiPared';
import { useT } from '@/contexts/LanguageContext';
import { leavePhoto, peekPhoto } from '@/lib/foto-elegida';
import { keepPhoto } from '@/lib/mis-fotos';
import { cn, formatNumber } from '@/lib/utils';
import EditorFoto from './EditorFoto';
import TituloNeon from './TituloNeon';
import Estilos from './Estilos';
import { packPhoto, printFile } from './arte';
import { areaOf, bestSize, cropOf, qualityOf, repeatsOf } from './encuadre';
import { openPhoto } from './foto';
import { useArte, useCuadros } from './useFotoArte';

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
  const [style, setStyle] = useState('none');
  const [panels, setPanels] = useState(1);
  const [alive, setAlive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [frame, setFrame] = useState('none');
  const [light, setLight] = useState('none');
  const finish = useMemo(() => ({ frame, light }), [frame, light]);
  const sala = useSala();

  const piece = { ...CUSTOM_PIECE, landscape };
  const one = areaOf({ size, landscape }); // un cuadro
  const area = areaOf({ size, landscape, panels }); // todo lo impreso
  const framing = { landscape, panels: panels / repeatsOf(style, panels), position }; // lo que cubre la foto
  const crop = photo && cropOf(photo, areaOf({ ...framing, size }), position);
  const { ppi, goal, level } = photo ? qualityOf(photo, { ...framing, size }) : {};
  const best = photo && bestSize(photo, framing);
  const price = (priceOf(piece, size) + finishPrice({ size, ...finish })) * panels;
  const isSquare = one.width === one.height;
  const art = useArte(photo);
  const roomItems = useCuadros({ art, crop, style, panels, landscape, size, finish, name: t('Tu foto', 'Your photo'), active: view === 'sala' });
  const extras = {
    ...finish, style,
    ...(panels > 1 && { panels }),
    ...(photo && { photo: photo.id }),
    ...(alive && { gift: { video: true } }),
  };
  const fileName = photo && ['novaframe', 'foto', photo.id, panels > 1 && `${panels}-cuadros`, `${one.width}x${one.height}`, styleOf(style)?.id].filter(Boolean).join('-').concat('.jpg');

  // La medida elegida en el inicio llega en la dirección; se lee al montar porque el HTML es fijo.
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get('medida');
    if (CUSTOM_PIECE.sizes.includes(asked)) setSize(asked);
  }, []);

  // Libera la memoria de la foto anterior al cambiarla o salir.
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  // En tres, cada cuadro se ve mejor vertical; en uno manda la forma de la foto.
  const splitIn = (count) => {
    setPanels(count);
    setPosition(CENTER);
    setLandscape(count === 1 && Boolean(photo && photo.width > photo.height));
  };

  const pick = () => input.current?.click();

  const load = async (file, chosenPanels) => {
    // Si elige otra mientras se abre la primera, gana la última.
    const id = ++attempt.current;
    setBusy(true);
    setError(null);
    try {
      const next = await openPhoto(file);
      if (id !== attempt.current) return URL.revokeObjectURL(next.url);
      setPhoto({ ...next, id: newPhotoId() });
      setPosition(CENTER);
      setView('editor');
      setLandscape((chosenPanels ?? panels) === 1 && next.width > next.height);
    } catch (e) {
      if (id === attempt.current) setError(e.code ?? 'unreadable');
    } finally {
      if (id === attempt.current) setBusy(false);
    }
  };

  // La foto que ya eligió en el inicio llega puesta.
  useEffect(() => {
    const chosen = peekPhoto();
    if (!chosen) return;
    leavePhoto(null);
    setStyle(chosen.style);
    setPanels(chosen.panels);
    if (chosen.file) load(chosen.file, chosen.panels);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const removePhoto = () => {
    attempt.current += 1;
    setPhoto(null);
    setError(null);
    setView('editor');
  };

  const saveSample = async () => {
    setSaving(true);
    const file = await printFile(photo, crop, style, art.levels, panels).catch(() => null);
    setSaving(false);
    if (!file) return setError('unreadable');
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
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

  const quality = !photo ? null : level === 'good'
    ? { color: 'bg-neon-blue', title: t('Tu foto alcanza bien', 'Your photo is large enough'), text: t('Tiene detalle de sobra para verse nítida de cerca en esta medida.', 'It has enough detail to look sharp up close at this size.') }
    : level === 'fair'
      ? { color: 'bg-zenith-gold', title: t('Tu foto alcanza justo', 'Your photo is just large enough'), text: t('En la pared se ve bien; muy de cerca puede notarse un poco suave.', 'It looks fine on the wall; very close up it may look slightly soft.') }
      : { color: 'bg-neon-pink', title: t('Tu foto queda chica para esta medida', 'Your photo is too small for this size'), text: position.zoom > 1
        ? t('Puede verse borrosa o con cuadritos. Aléjala un poco, elige una medida menor o usa la foto original en vez de una captura.', 'It may look blurry or pixelated. Zoom out a little, choose a smaller size, or use the original photo instead of a screenshot.')
        : t('Puede verse borrosa o con cuadritos. Elige una medida menor o usa la foto original en vez de una captura.', 'It may look blurry or pixelated. Choose a smaller size, or use the original photo instead of a screenshot.') };

  return (
    <div className="mx-auto max-w-[1500px] px-4 pb-24 pt-10 sm:px-8 sm:pt-16">
      <header className="lg:flex lg:items-end lg:justify-between lg:gap-12">
        <TituloNeon className="text-[clamp(2.9rem,9.5vw,7rem)]">{t('Tu foto en un cuadro', 'Your photo as wall art')}</TituloNeon>
        <p className="mt-6 max-w-md shrink-0 text-base leading-relaxed text-white/80 sm:text-lg lg:mt-0 lg:w-96">
          {t('Tu mascota, tu familia o tu idea, impresa en lona. Elige la foto, dale un estilo y mírala en la medida que quieras.', 'Your pet, your family or your idea, printed on vinyl. Choose the photo, give it a style and see it at any size.')}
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
            <EditorFoto photo={photo} dimensions={area} position={position} onPosition={setPosition} onFile={(file) => load(file)} onPick={pick} busy={busy} finish={finish} art={art} style={style} panels={panels} />
          )}

          {photo && <Estilos art={art} photo={photo} value={style} onChange={setStyle} className="mt-5" />}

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
              <button type="button" onClick={saveSample} disabled={saving || !art} className={quiet}><Download aria-hidden="true" className="h-4 w-4" />{saving ? t('Preparando…', 'Preparing…') : t('Guardarla', 'Save it')}</button>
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
            <legend className="text-2xl font-black tracking-tight">{t('En la pared', 'On the wall')}</legend>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {[[1, t('Un cuadro', 'One print')], [SPLIT, t('Tres cuadros', 'Three prints')]].map(([count, label]) => (
                <button
                  key={count} type="button" aria-pressed={panels === count} onClick={() => splitIn(count)}
                  className={cn(`flex min-h-12 items-center justify-center gap-3 rounded-2xl border px-2 text-base ${focus}`, panels === count ? 'border-white bg-white font-bold text-black' : 'border-white/30 text-white hover:border-white')}
                >
                  <span aria-hidden="true" className="flex gap-0.5">{Array.from({ length: count }, (_, i) => <span key={i} className="h-5 w-3 rounded-[2px] bg-current" />)}</span>{label}
                </button>
              ))}
            </div>
            {panels > 1 && <p className="mt-2 text-base text-white/80">{style === 'pop' ? t('Tu foto completa en cada cuadro, con otros colores.', 'Your whole photo on each print, in different colours.') : t('Una sola foto repartida en tres cuadros de la misma medida.', 'One photo spread across three prints of the same size.')}</p>}
          </fieldset>

          <fieldset>
            <legend className="text-2xl font-black tracking-tight">{t('Medida en centímetros', 'Size in centimeters')}</legend>
            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {CUSTOM_PIECE.sizes.map((s) => {
                const low = photo && qualityOf(photo, { ...framing, size: s }).level === 'low';
                return (
                  <label key={s} className="relative cursor-pointer">
                    <input type="radio" name="medida" value={s} checked={size === s} onChange={() => setSize(s)} className="peer sr-only" />
                    <span className="flex h-full min-h-16 flex-col justify-center rounded-2xl border border-white/30 px-2.5 py-2 transition-colors hover:border-white peer-checked:border-white peer-checked:bg-white peer-checked:text-black peer-focus-visible:ring-2 peer-focus-visible:ring-neon-blue peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-black">
                      <span className="whitespace-nowrap text-base font-bold tracking-tight">{sizeLabel(piece, s).replace(' cm', '')}</span>
                      <span className="text-base opacity-80">${formatNumber(priceOf(piece, s))}</span>
                      {s === best && <span className="text-sm font-bold leading-tight">{t('Recomendada', 'Recommended')}</span>}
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
            <label className="mt-7 flex cursor-pointer items-start gap-4 rounded-2xl border-2 border-white/20 p-4 transition-colors hover:border-white/60 has-[:checked]:border-neon-blue has-[:checked]:bg-neon-blue/10 has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-white">
              <input type="checkbox" checked={alive} onChange={(e) => setAlive(e.target.checked)} className="mt-1 h-6 w-6 shrink-0 accent-neon-blue outline-none" />
              <span>
                <span className="block text-xl font-black tracking-tight">{t('Que cobre vida con el celular', 'Make it come to life on a phone')} <span className="text-base font-normal tracking-normal text-white/85">{t('por cotizar', 'to be quoted')}</span></span>
                <span className="mt-1 block text-base leading-relaxed text-white/85">{t('Apuntan el celular al cuadro y aparece un video tuyo. Lo preparamos para cada foto: nos lo mandas por WhatsApp y te decimos si se puede y cuánto cuesta antes de cobrarte.', 'Point a phone at the picture and your video appears. We prepare it for each photo: send it over WhatsApp and we tell you whether it can be done and the price before charging you.')}</span>
              </span>
            </label>
          </section>

          <section className="border-t border-white/30 pt-8">
            <p className="text-base text-white/80">{panels > 1 ? t('Tu foto en tres cuadros de', 'Your photo in three prints of') : t('Tu foto en un cuadro de', 'Your photo in a print of')} {sizeLabel(piece, size)}</p>
            <p className="mt-1 text-5xl font-black tracking-tighter">${formatNumber(price)} <span className="text-lg font-normal tracking-normal text-white/80">MXN</span></p>
            {DEPOSIT_SIZES.includes(size) && (
              <p className="mt-3 text-base text-white">
                {t(`En esta medida se pide 50% de anticipo: $${formatNumber(price / 2)} MXN.`, `This size requires a 50% deposit: $${formatNumber(price / 2)} MXN.`)}
              </p>
            )}
            <div className="mt-6"><AddToCartButton slug={CUSTOM_PIECE.slug} size={size} landscape={landscape && !isSquare} extras={extras} onAdd={() => { if (photo && art) keepPhoto(photo.id, packPhoto({ photo, art, crop, style, panels, name: fileName })); }} className="w-full" /></div>

            <h2 className="mb-2 mt-8 text-xl font-black tracking-tight">{t('Entrega', 'Delivery')}</h2>
            <EnvioPorCP line={{ slug: CUSTOM_PIECE.slug, size, quantity: 1, ...extras }} ready={false} />

            <h2 className="mt-8 text-xl font-black tracking-tight">{t('Cómo nos mandas la foto', 'How to send us the photo')}</h2>
            <p className="mt-2 text-base leading-relaxed text-white/80">
              {t(
                'Al hacer el pedido se abre WhatsApp. Después te damos un botón para compartir ahí tu foto, ya con el recorte y el estilo que elegiste aquí.',
                'When you place the order WhatsApp opens. Then we give you a button to share your photo there, with the crop and style you chose here.',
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
