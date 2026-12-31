'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import AddToCartButton from '@/components/carrito/AddToCartButton';
import JuegoAlCarrito from '@/components/carrito/JuegoAlCarrito';
import AjustePared from '@/components/sala/AjustePared';
import SizePicker from '@/components/obra/SizePicker';
import ObraMedidas, { useEstado } from '@/components/sala/ObraMedidas';
import { SalaControles, useSala } from '@/components/sala/MiPared';
import { useLang, useT } from '@/contexts/LanguageContext';
import { defaultSize, sizeLabel, sizesToTry } from '@/data/catalog';
import { GAMES, gamePrice } from '@/data/colecciones';
import { ROOM } from '@/data/portada';
import { cn, formatNumber } from '@/lib/utils';
import { useInView } from './hooks';
import { bodyText, container, focusRing, primaryButton, sectionTitle } from './ui';

const Loading = () => <div className="h-full w-full animate-pulse bg-white/5 motion-reduce:animate-none" />;
const SalaPreview = dynamic(() => import('@/components/sala/SalaPreview'), { ssr: false, loading: Loading });

const SETS = GAMES.filter((game) => game.joint);
const tile = (on) => cn('rounded-xl border-2 p-1 transition-colors', on ? 'border-[#00ffff]' : 'border-white/20 hover:border-white/70', focusRing);

/** Un cuadro del juego con su medida. Cerrado: tres listas abiertas enterrarían el botón de compra. */
function PieceSize({ piece, size, onSize }) {
  const t = useT();
  const status = useEstado()(piece, size);
  const sizes = sizesToTry(piece).map((s) => s.size);
  const text = (
    <span className="min-w-0 flex-1">
      <span className="block text-base font-bold leading-tight">{piece.name}</span>
      <span className="block text-base text-white/85">{sizeLabel(piece, size)}, {status}</span>
    </span>
  );
  if (sizes.length < 2) return <p className="border-b border-white/15 py-2.5 last:border-b-0">{text}</p>;
  return (
    <details className="group border-b border-white/15 last:border-b-0">
      <summary className={cn('flex min-h-14 cursor-pointer list-none items-center gap-3 py-2.5 [&::-webkit-details-marker]:hidden', focusRing)}>
        {text}
        <span className="shrink-0 text-base font-bold text-[#00ffff] underline underline-offset-4 group-open:hidden">{t('Cambiar medida', 'Change size')}</span>
        <span className="hidden shrink-0 text-base font-bold text-[#00ffff] underline underline-offset-4 group-open:inline">{t('Cerrar', 'Close')}</span>
      </summary>
      <div className="pb-4"><SizePicker compact piece={piece} sizes={sizes} value={size} onChange={onSize} /></div>
    </details>
  );
}

/** Una obra a su medida real, o un juego completo, en una sala de muestra o en la pared del cliente. */
export default function YourSpace() {
  const t = useT();
  const { lang } = useLang();
  const roomRef = useRef(null);
  const near = useInView(roomRef, { margin: '500px', once: true });
  const [saveData, setSaveData] = useState(false);
  const [shown, setShown] = useState({ piece: ROOM[0], size: defaultSize(ROOM[0]) }); // o { game, sizes: slug → medida }
  const sala = useSala();
  const { piece, size, game, sizes } = shown;

  // Con ahorro de datos activado, la sala se carga solo si la persona la pide.
  useEffect(() => setSaveData(Boolean(navigator.connection?.saveData)), []);

  const items = useMemo(
    () => (game ? game.pieces.map((p) => ({ piece: p, size: sizes[p.slug] })) : [{ piece, size }]),
    [piece, size, game, sizes],
  );
  const setSize = (next, p) => setShown((now) => (now.game ? { ...now, sizes: { ...now.sizes, [p.slug]: next } } : { ...now, size: next }));
  const price = game && gamePrice(game, sizes);

  return (
    <section aria-labelledby="titulo-espacio" className="bg-black py-16 sm:py-24">
      <div className={container}>
        <div className="grid gap-5 lg:grid-cols-2 lg:items-end lg:gap-12">
          <h2 id="titulo-espacio" className={sectionTitle}>{t('Mídela antes de colgarla', 'Size it up before you hang it')}</h2>
          <p className={bodyText}>
            {t('Elige una obra y mírala a su medida real en la pared. Al entrar en 3D cobra vida, como con la cámara.', 'Choose an artwork and see it at its real size on the wall. Step into 3D and it comes to life, just like with the camera.')}
          </p>
        </div>
      </div>

      <div className="mx-auto mt-10 max-w-[100rem] lg:grid lg:grid-cols-[minmax(0,1fr)_25rem] lg:items-start lg:gap-10 lg:px-8">
        <div ref={sala.stage} tabIndex={-1} className="scroll-mt-20 outline-none">
          <div ref={roomRef} className={cn('overflow-hidden lg:rounded-3xl', sala.pared.adjusting ? 'py-4' : 'h-[min(112vw,64svh)] bg-[#0a0a0a] sm:h-[min(60vw,620px)]')}>
            {sala.pared.adjusting && <AjustePared photo={sala.pared.photo} onDone={sala.hang} onCancel={() => sala.pared.setAdjusting(false)} />}
            {!sala.pared.adjusting && near && !saveData && (
              <SalaPreview items={items} room={sala.place} onRoom={sala.pick} measures onResize={(p, next) => setSize(next, p)} className="aspect-auto h-full w-full sm:aspect-auto" />
            )}
            {!sala.pared.adjusting && saveData && (
              <div className="grid h-full place-items-center">
                <button type="button" onClick={() => setSaveData(false)} className={primaryButton}>{t('Mostrar la sala', 'Show the room')}</button>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 px-5 pt-6 sm:px-8 lg:px-0 lg:pt-0">
          <div role="group" aria-label={t('Obra en la pared', 'Artwork on the wall')} className="grid grid-cols-6 gap-2">
            {ROOM.map((p) => (
              <button
                key={p.slug} type="button" aria-pressed={p === piece}
                aria-label={`${p.name}, ${sizeLabel(p, defaultSize(p))}`}
                onClick={() => setShown({ piece: p, size: defaultSize(p) })}
                className={cn('h-[76px] min-w-0', tile(p === piece))}
              >
                <img src={p.thumb} alt="" width="60" height="68" loading="lazy" className="h-full w-full rounded-lg object-cover" />
              </button>
            ))}
          </div>

          {/* Mismo alto con una obra o con un juego: al cambiar no debe brincar lo de abajo */}
          <div className="grid min-h-[13.5rem] grid-cols-[minmax(0,1fr)] content-between gap-4">
            {game ? (
              <div>
                <div className="flex items-start justify-between gap-4">
                  <h3 className="text-lg font-black leading-tight tracking-tight">{game.name}</h3>
                  <p className="whitespace-nowrap text-2xl font-black tracking-tight tabular-nums">
                    <s className="mr-2 text-base font-bold text-white/70"><span className="sr-only">{t('Por separado', 'Separately')} </span>${formatNumber(price.apart)}</s>${formatNumber(price.together)}
                  </p>
                </div>
                <p aria-live="polite" className="mt-1 text-base leading-relaxed text-white/85">{game.text[lang === 'EN' ? 'en' : 'es']}</p>
                <div className="mt-3 border-y border-white/15">
                  {game.pieces.map((p) => <PieceSize key={p.slug} piece={p} size={sizes[p.slug]} onSize={(next) => setSize(next, p)} />)}
                </div>
              </div>
            ) : (
              <div><ObraMedidas as="h3" piece={piece} size={size} onSize={setSize} /></div>
            )}
            {game
              ? <JuegoAlCarrito game={game} sizes={sizes} className="w-full" />
              : <AddToCartButton slug={piece.slug} size={size} className="w-full" />}
          </div>

          <div>
            <h3 className="text-base font-bold">{t('O mira un juego completo', 'Or see a full set')}</h3>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {SETS.map((set) => (
                <button key={set.id} type="button" aria-pressed={set === game} onClick={() => setShown({ game: set, sizes: Object.fromEntries(set.pieces.map((p) => [p.slug, defaultSize(p)])) })} className={cn('min-w-0', tile(set === game))}>
                  <span className="flex h-12 gap-0.5 overflow-hidden rounded-lg">
                    {set.pieces.map((p) => <img key={p.slug} src={p.thumb} alt="" width="40" height="48" loading="lazy" className="h-full min-w-0 flex-1 object-cover" />)}
                  </span>
                  <span className="block px-1 py-1.5 text-sm font-bold leading-tight">{set.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3">
            <SalaControles sala={sala} items={items} />
            <p className="text-sm text-white/75">{t('La foto de tu pared no se sube: se queda en tu teléfono.', 'The photo of your wall is not uploaded: it stays on your phone.')}</p>
          </div>

          <Link href={`/arma-tu-pared/?obras=${items.map((i) => `${i.piece.slug}:${i.size}`).join(',')}`} className={cn('inline-flex min-h-11 w-fit items-center text-base font-bold underline underline-offset-4 hover:text-[#00ffff]', focusRing)}>
            {t('Combinar varias en Arma tu pared', 'Combine several in Build your wall')}
          </Link>
        </div>
      </div>
    </section>
  );
}
