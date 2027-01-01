'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { ImagePlus, Images, Layers, Lightbulb, Lock, Music, Video, X } from 'lucide-react';
import AddToCartButton from '@/components/carrito/AddToCartButton';
import Acabados from '@/components/obra/Acabados';
import { sectionTitle } from '@/components/home/ui';
import { openPhoto } from '@/components/obras/foto';
import { GIFT_LIMITS, GIFT_PHOTOS, finishPrice, isFinishQuoted } from '@/config/acabados';
import { CAMERA } from '@/config/store';
import { useT } from '@/contexts/LanguageContext';
import { CUSTOM_PIECE, PIECES, priceOf, sizeLabel } from '@/data/catalog';
import { cn, formatNumber } from '@/lib/utils';
import Capas from './Capas';
import { songLink } from './onda';

const QRCodeSVG = dynamic(() => import('qrcode.react').then((m) => m.QRCodeSVG), { ssr: false });

const FOCUS = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-white';
const INPUT = 'mt-2 block min-h-[52px] w-full rounded-2xl border-2 border-white/30 bg-black px-4 text-lg outline-none placeholder:text-white/45 focus:border-neon-blue';

// Obras de la tienda como relleno mientras el cliente pone sus fotos: nunca personas inventadas.
export const SAMPLES = [...PIECES.map((piece) => piece.thumb), ...CAMERA.pieces.filter(({ slug }) => !slug).map(({ image }) => image)].slice(0, GIFT_PHOTOS);

export default function ArmaRegalo() {
  const t = useT();
  const input = useRef(null);
  const [tab, setTab] = useState('photos');
  const [apart, setApart] = useState(true);
  const [count, setCount] = useState(3);
  const [photos, setPhotos] = useState([]); // [{ id, url }]
  const [error, setError] = useState(false);
  const [names, setNames] = useState('');
  const [date, setDate] = useState('');
  const [withSong, setWithSong] = useState(true);
  const [song, setSong] = useState('');
  const [video, setVideo] = useState(false);
  const [frame, setFrame] = useState('none');
  const [light, setLight] = useState('none');
  const [size, setSize] = useState('60x80cm');

  // Las fotos viven solo en esta página; al salir se libera la memoria.
  const kept = useRef(photos);
  useEffect(() => { kept.current = photos; }, [photos]);
  useEffect(() => () => kept.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  const shown = Array.from({ length: count }, (_, i) => photos[i]?.url ?? SAMPLES[i % SAMPLES.length]);

  const load = async (files) => {
    setError(false);
    const results = await Promise.allSettled([...files].filter(Boolean).slice(0, GIFT_PHOTOS).map(openPhoto));
    const opened = results.filter((r) => r.status === 'fulfilled').map((r) => ({ id: r.value.url, url: r.value.url }));
    if (opened.length < results.length) setError(true);
    if (!opened.length) return;
    setPhotos((prev) => {
      const all = [...prev, ...opened];
      all.slice(GIFT_PHOTOS).forEach((p) => URL.revokeObjectURL(p.url));
      const next = all.slice(0, GIFT_PHOTOS);
      setCount((c) => Math.max(c, next.length));
      return next;
    });
  };
  const removePhoto = (photo) => { URL.revokeObjectURL(photo.url); setPhotos((prev) => prev.filter((p) => p.id !== photo.id)); };

  const extras = useMemo(() => ({
    frame, light, gift: { photos: count, names, date, song: withSong ? song || t('por definir', 'to be decided') : '', video },
  }), [frame, light, count, names, date, withSong, song, video, t]);

  const tabs = [
    ['photos', Images, t('Collage', 'Collage')],
    ['song', Music, t('Música', 'Music')],
    ['video', Video, t('Video', 'Video')],
    ['light', Lightbulb, t('Marco y luz', 'Frame and light')],
  ];
  const open = (id) => {
    setTab(id);
    // Entrar a una pestaña enseña esa capa puesta: se ve qué agrega antes de decidir.
    if (id === 'light' && light === 'none') setLight('rgb');
    if (id === 'video') setVideo(true);
  };
  const onTabKey = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (tabs.findIndex(([id]) => id === tab) + step + tabs.length) % tabs.length;
    open(tabs[next][0]);
    e.currentTarget.children[next].focus();
  };
  const toggle = (on, set, label) => (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 text-lg font-bold">
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="h-6 w-6 accent-neon-blue" /> {label}
    </label>
  );

  return (
    <section id="collage" aria-labelledby="titulo-collage" className="mx-auto max-w-[1500px] scroll-mt-20 px-4 pb-24 pt-16 sm:px-8 sm:pt-24">
      <header className="lg:flex lg:items-end lg:justify-between lg:gap-12">
        <h2 id="titulo-collage" className={sectionTitle}>{t('Un collage con sus fotos', 'A collage with their photos')}</h2>
        <p className="mt-6 max-w-md shrink-0 text-base leading-relaxed text-white/80 sm:text-lg lg:mt-0 lg:w-96">
          {t('También puedes juntar sus fotos, sus nombres y su canción en un solo cuadro. Ármalo aquí y mira cada capa.', 'You can also bring their photos, names and song together in one print. Build it here and see every layer.')}
        </p>
      </header>

      <div className="mt-6 grid gap-8 lg:mt-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14">
        <section aria-label={t('Tu regalo', 'Your gift')} className="lg:sticky lg:top-24 lg:self-start">
          <Capas
            photos={shown} names={names || 'A + M'} date={date} song={withSong ? song : null} video={video}
            frame={frame} light={light} focus={tab} apart={apart} className="mx-auto max-w-[760px] lg:max-w-none"
            label={t(`Muestra del regalo: collage de ${count} fotos${apart ? ' con sus capas separadas' : ''}`, `Gift preview: collage of ${count} photos${apart ? ' with its layers apart' : ''}`)}
          />
          <div className="flex flex-col items-center gap-2 text-center">
            <button type="button" aria-pressed={apart} onClick={() => setApart(!apart)} className={cn('inline-flex min-h-[52px] items-center gap-3 rounded-2xl border-2 border-neon-blue px-6 text-base font-bold text-neon-blue transition-colors hover:bg-neon-blue hover:text-black', FOCUS)}>
              <Layers size={20} aria-hidden="true" /> {apart ? t('Ver terminado', 'See it finished') : t('Separar capas', 'Pull the layers apart')}
            </button>
            <p className="text-base text-white/75">{t('Arrastra de lado para girarlo.', 'Drag sideways to turn it.')}</p>
          </div>
        </section>

        <div>
          <div role="tablist" aria-label={t('Qué lleva el regalo', 'What the gift includes')} onKeyDown={onTabKey} className="grid grid-cols-4 border-b border-white/20">
            {tabs.map(([id, Icon, label]) => (
              <button
                key={id} type="button" role="tab" id={`regalo-${id}`} aria-controls="regalo-panel" aria-selected={tab === id} tabIndex={tab === id ? 0 : -1} onClick={() => open(id)}
                className={cn('-mb-px flex min-h-[4.5rem] flex-col items-center justify-center gap-1.5 border-b-[3px] px-1 text-base font-bold leading-tight transition-colors', FOCUS, tab === id ? 'border-neon-blue text-white' : 'border-transparent text-white/70 hover:text-white')}
              >
                <Icon size={22} aria-hidden="true" className={tab === id ? 'text-neon-blue' : ''} /> {label}
              </button>
            ))}
          </div>

          <div role="tabpanel" id="regalo-panel" aria-labelledby={`regalo-${tab}`} className="space-y-6 py-8 lg:min-h-[27rem]">
            {tab === 'photos' && (
              <>
                <fieldset>
                  <legend className="text-xl font-black tracking-tight">{t('¿Cuántas fotos lleva?', 'How many photos?')}</legend>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {[2, 3, 4].map((n) => (
                      <label key={n} className="cursor-pointer">
                        <input type="radio" name="fotos" checked={count === n} onChange={() => setCount(n)} disabled={n < photos.length} className="peer sr-only" />
                        <span className="grid min-h-14 place-items-center rounded-2xl border-2 border-white/20 text-xl font-black peer-checked:border-neon-blue peer-checked:bg-neon-blue/10 peer-disabled:text-white/40 peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-white">{n}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div>
                  <input ref={input} type="file" accept="image/*,.heic,.heif" multiple className="hidden" aria-label={t('Elige tus fotos', 'Choose your photos')} onChange={(e) => { const files = [...e.target.files]; e.target.value = ''; load(files); }} />
                  <div className="flex flex-wrap gap-2">
                    {photos.map((photo, i) => (
                      <div key={photo.id} className="relative h-20 w-20">
                        <img src={photo.url} alt={t(`Foto ${i + 1}`, `Photo ${i + 1}`)} className="h-full w-full object-cover" />
                        <button type="button" onClick={() => removePhoto(photo)} aria-label={t(`Quitar foto ${i + 1}`, `Remove photo ${i + 1}`)} className={cn('absolute right-0 top-0 grid h-11 w-11 place-items-center bg-black/75', FOCUS)}><X size={20} aria-hidden="true" /></button>
                      </div>
                    ))}
                    {photos.length < GIFT_PHOTOS && (
                      <button type="button" onClick={() => input.current.click()} className={cn('flex min-h-20 flex-1 items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-neon-blue px-4 text-lg font-bold text-neon-blue hover:bg-neon-blue/10', FOCUS)}>
                        <ImagePlus size={24} aria-hidden="true" /> {photos.length ? t('Agregar otra', 'Add another') : t('Poner mis fotos', 'Add my photos')}
                      </button>
                    )}
                  </div>
                  {error && <p role="alert" className="mt-3 border-l-4 border-neon-pink pl-4 text-base">{t('Alguna foto no se pudo abrir. Prueba con una JPG o PNG.', 'A photo could not be opened. Try a JPG or PNG.')}</p>}
                  <p className="mt-3 flex items-start gap-2 text-base text-white/80">
                    <Lock aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-neon-blue" />
                    {t('Tus fotos no se suben: se quedan en tu teléfono. Las que ves de muestra son obras de la tienda.', 'Your photos are not uploaded: they stay on your phone. The sample ones are artworks from the store.')}
                  </p>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="text-lg font-bold">{t('Nombres o iniciales', 'Names or initials')}
                    <input value={names} maxLength={GIFT_LIMITS.names} onChange={(e) => setNames(e.target.value)} placeholder="Ana + Mario" className={cn(INPUT, 'font-normal')} />
                  </label>
                  <label className="text-lg font-bold">{t('Fecha especial', 'Special date')}
                    <input value={date} maxLength={GIFT_LIMITS.date} onChange={(e) => setDate(e.target.value)} placeholder={t('14 de febrero de 2027', 'February 14, 2027')} className={cn(INPUT, 'font-normal')} />
                  </label>
                </div>
              </>
            )}
            {tab === 'song' && (
              <>
                <h3 className="text-3xl font-black tracking-tight">{t('Su canción, impresa', 'Their song, printed')}</h3>
                <p className="text-lg leading-relaxed text-white/85">{t('El cuadro lleva una onda de sonido y un código. Al escanearlo con el celular se abre la canción.', 'The print carries a sound wave and a code. Scan it with a phone and the song opens.')}</p>
                {toggle(withSong, setWithSong, t('Ponerle canción', 'Add a song'))}
                {withSong && (
                  <label className="block text-lg font-bold">{t('Enlace o nombre de la canción', 'Song link or name')}
                    <input value={song} maxLength={GIFT_LIMITS.song} onChange={(e) => setSong(e.target.value)} placeholder="https://open.spotify.com/…" className={cn(INPUT, 'font-normal')} />
                    <span role="status" className="mt-2 block text-base font-normal text-white/80">
                      {songLink(song)
                        ? t('Este código ya abre tu enlace. Pruébalo con otro celular.', 'This code already opens your link. Try it with another phone.')
                        : t('Pega el enlace de Spotify o YouTube y aquí mismo se crea el código.', 'Paste the Spotify or YouTube link and the code is created right here.')}
                    </span>
                    {songLink(song) && <span className="mt-4 inline-block bg-white p-3"><QRCodeSVG value={songLink(song)} size={168} title={t('Código de la canción', 'Song code')} /></span>}
                  </label>
                )}
              </>
            )}
            {tab === 'video' && (
              <>
                <h3 className="text-3xl font-black tracking-tight">{t('Un video que se ve con el celular', 'A video you watch through your phone')}</h3>
                <p className="text-lg leading-relaxed text-white/85">{t('Apuntan el celular al cuadro y aparece su video. Lo preparamos para cada regalo, así que primero nos mandas el video por WhatsApp y te decimos si funciona, cuánto cuesta y cuánto tarda.', 'Point a phone at the print and their video appears. We prepare it for each gift, so first you send us the video over WhatsApp and we tell you whether it works, what it costs and how long it takes.')}</p>
                {toggle(video, setVideo, t('Quiero preguntar por el video', 'I want to ask about the video'))}
              </>
            )}
            {tab === 'light' && <Acabados size={size} name="regalo" frame={frame} light={light} onFrame={setFrame} onLight={setLight} />}
          </div>

          <section className="border-t border-white/30 pt-8">
            <label className="block text-xl font-black tracking-tight">{t('Medida', 'Size')}
              <select value={size} onChange={(e) => setSize(e.target.value)} className={cn(INPUT, 'font-normal tracking-normal')}>
                {CUSTOM_PIECE.sizes.map((option) => <option key={option} value={option}>{sizeLabel(CUSTOM_PIECE, option)}, ${formatNumber(priceOf(CUSTOM_PIECE, option))}</option>)}
              </select>
            </label>
            <p className="mt-6 text-5xl font-black tracking-tighter tabular-nums" aria-live="polite">${formatNumber(priceOf(CUSTOM_PIECE, size) + finishPrice({ size, frame, light }))} <span className="text-lg font-normal tracking-normal text-white/80">MXN</span></p>
            <p className="mt-2 text-base leading-relaxed text-white/85">{isFinishQuoted({ size, frame, light })
              ? t('Es el precio del cuadro impreso. En esta medida, el marco y la luz también te los cotizamos por WhatsApp.', 'This is the price of the printed piece. In this size, the frame and light are also quoted over WhatsApp.')
              : t('Es el precio del cuadro impreso, con el marco y la luz que elijas.', 'This is the price of the printed piece, with the frame and light you choose.')}{' '}
              {t('El diseño, la canción y el video te los cotizamos por WhatsApp antes de cobrarte, y te enseñamos cómo queda antes de imprimir.', 'Design, song and video are quoted over WhatsApp before charging you, and we show you how it looks before printing.')}</p>
            <AddToCartButton slug={CUSTOM_PIECE.slug} size={size} extras={extras} className="mt-6 min-h-[60px] w-full text-lg">{t('Agregar regalo al carrito', 'Add gift to cart')}</AddToCartButton>
          </section>
        </div>
      </div>
    </section>
  );
}
