'use client';

import { useRef, useState } from 'react';
import { Maximize, MessageCircle, Minus, Plus, Sparkles, Volume2, VolumeX } from 'lucide-react';
import TituloNeon from '@/components/obras/TituloNeon';
import { PAPER, PAPER_GROUPS, PAPER_LIMITS, paperMessage } from '@/config/papel';
import { useT } from '@/contexts/LanguageContext';
import { whatsappUrl } from '@/lib/pedido';
import { NOVAFRAME_WHATSAPP } from '@/lib/phone';
import { cn } from '@/lib/utils';
import { useMotor } from './useMotor';
import s from './Papel.module.css';

const RING = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2';
const ROUND = `grid h-12 w-12 place-items-center rounded-full bg-[#fffaf0]/90 text-[#1d2140] transition-colors hover:bg-white focus-visible:outline-white ${RING}`;
const FIELD = `mt-1 block min-h-[52px] w-full rounded-xl border-2 border-[#cdbfae] bg-white px-4 text-lg font-normal text-[#1d2140] placeholder:text-[#1d2140]/60 focus:border-[#1d2140] focus:outline-none`;

const STEPS = [
  ['papel', ['Recibe su papel', 'They get the paper'], ['Impreso con sus nombres, listo para regalar o repartir.', 'Printed with their names, ready to give or hand out.']],
  ['codigo', ['Escanea el código', 'They scan the code'], ['Cada pedido lleva el suyo por detrás. Abre la cámara sin instalar nada.', 'Each order has its own on the back. It opens the camera with nothing to install.']],
  ['celular', ['El papel cobra vida', 'The paper comes alive'], ['Apunta el celular a la portada y salen sus recuerdos.', 'Point the phone at the cover and the memories come out.']],
];

export default function PapelVivo() {
  const t = useT();
  const say = ({ es, en }) => t(es, en);
  const canvas = useRef(null);
  const stage = useRef(null);
  const [id, setId] = useState(PAPER[0].id);
  const [texts, setTexts] = useState({}); // { [pieza]: [renglón 1, renglón 2] }
  const [counts, setCounts] = useState({});
  const [sound, setSound] = useState(false);

  const piece = PAPER.find((one) => one.id === id);
  const [first, second] = texts[id] ?? ['', ''];
  const count = counts[id] ?? (piece.many ? 50 : 1);
  const { motor, state, open } = useMotor(canvas, { id, first, second });

  const choose = (next) => {
    if (next === id) return motor.current?.abrir(true);
    setId(next);
    motor.current?.elegir(next, ...(texts[next] ?? ['', '']));
    // En teléfono la lista queda abajo del dibujo: sin esto se escoge sin ver qué cambió.
    if (stage.current.getBoundingClientRect().top < -80) stage.current.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  const write = (index, value) => setTexts({ ...texts, [id]: index ? [first, value] : [value, second] });
  const setCount = (value) => setCounts({ ...counts, [id]: Math.min(PAPER_LIMITS.count, Math.max(1, Math.round(value) || 1)) });
  const step = piece.many ? 10 : 1;

  return (
    <>
      <header className="mx-auto max-w-[1500px] px-4 pt-10 sm:px-8 sm:pt-16 lg:flex lg:items-end lg:justify-between lg:gap-12">
        <TituloNeon className="text-[clamp(2.9rem,9.5vw,7rem)]">{t('Papel que cobra vida', 'Paper that comes alive')}</TituloNeon>
        <p className="mt-6 max-w-md shrink-0 text-base leading-relaxed text-white/80 sm:text-lg lg:mt-0 lg:w-96">
          {t('Un cuadro, una tarjeta o una invitación. En el papel van sus nombres; al verlo con el celular salen sus recuerdos en video.', 'A picture, a card or an invitation. Their names go on the paper; seen through a phone, their video memories come out.')}
        </p>
      </header>

      <section
        ref={stage} aria-label={t('Elige y personaliza tu pieza', 'Choose and personalise your piece')}
        className={cn(s.stage, 'mt-8 scroll-mt-16 lg:mt-12')} style={{ backgroundColor: piece.back }}
      >
        <div className="mx-auto grid max-w-[1700px] lg:grid-cols-[minmax(0,1fr)_480px]">
          <div className="relative h-[min(112vw,72svh)] min-h-[25rem] lg:h-auto lg:min-h-[46rem]">
            <div className="absolute inset-0 lg:sticky lg:top-20 lg:h-[min(calc(100svh-5rem),54rem)] lg:min-h-[40rem]">
              {/* Mientras carga el 3D, o si el equipo no puede, se ve la misma pieza en imagen. */}
              {state !== 'ready' && <img src={`/images/papel/${id}.webp`} alt="" className="absolute inset-x-0 top-0 mx-auto h-[calc(100%-5rem)] w-full object-contain" />}
              <canvas
                ref={canvas} tabIndex={0} role="img" className={cn(s.canvas, state === 'off' && 'hidden')}
                aria-label={t(`${piece.title.es}. Gira con las flechas y acerca con más y menos.`, `${piece.title.en}. Turn with the arrow keys, zoom with plus and minus.`)}
              />
              {state !== 'off' && (
                <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-2 px-3">
                  <button type="button" disabled={state !== 'ready'} onClick={() => motor.current.abrir()} className={cn('flex min-h-12 items-center gap-2 whitespace-nowrap rounded-full bg-[#1d2140] px-5 text-base font-black text-[#fffaf0] transition-transform active:scale-95 focus-visible:outline-white', RING)}>
                    <Sparkles aria-hidden="true" className="h-5 w-5" />{open ? t('Volver a papel', 'Back to paper') : t('Darle vida', 'Bring it alive')}
                  </button>
                  <button type="button" aria-pressed={sound} aria-label={t('Música', 'Music')} onClick={() => { motor.current?.sonar(!sound); setSound(!sound); }} className={ROUND}>{sound ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}</button>
                  <button type="button" aria-label={t('Acercar', 'Zoom in')} onClick={() => motor.current?.acercar(1.5)} className={ROUND}><Plus aria-hidden="true" /></button>
                  <button type="button" aria-label={t('Alejar', 'Zoom out')} onClick={() => motor.current?.acercar(1 / 1.5)} className={cn(ROUND, 'max-sm:hidden')}><Minus aria-hidden="true" /></button>
                  <button type="button" aria-label={t('Ver completo', 'See it whole')} onClick={() => motor.current?.completo()} className={ROUND}><Maximize aria-hidden="true" /></button>
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#fffaf0] px-4 py-7 text-[#1d2140] sm:px-8 lg:py-9">
            {PAPER_GROUPS.map((group) => (
              <div key={group.id} role="group" aria-labelledby={`papel-${group.id}`} className="mb-5">
                <h2 id={`papel-${group.id}`} className="text-lg font-black">{say(group.name)}</h2>
                <div className="mt-2 grid grid-cols-5 gap-2">
                  {group.pieces.map((one) => (
                    <button key={one.id} type="button" aria-pressed={one.id === id} onClick={() => choose(one.id)} className={cn('group min-w-0 rounded-xl focus-visible:outline-[#1d2140]', RING)}>
                      <img
                        src={`/images/papel/${one.id}.webp`} alt="" width="200" height="200" loading="lazy" style={{ backgroundColor: one.back }}
                        className={cn('aspect-square w-full rounded-xl object-cover ring-offset-2 ring-offset-[#fffaf0]', one.id === id ? 'ring-[3px] ring-[#1d2140]' : 'group-hover:ring-2 group-hover:ring-[#1d2140]/50')}
                      />
                      <span className={cn('mt-1.5 block text-[0.9rem] leading-tight tracking-tight', one.id === id ? 'font-black' : 'font-medium')}>{say(one.name)}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div className="mt-7 border-t-2 border-[#1d2140]/15 pt-6">
              <h3 className={cn(s.letter, 'text-[2rem] leading-[1.05]')}>{say(piece.title)}</h3>
              <p className="mt-2 text-base leading-relaxed">{say(piece.what)} {say(piece.alive)}{state !== 'off' && ` ${t('Toca uno para verlo en grande.', 'Tap one to see it larger.')}`}</p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                {[piece.first, piece.second].map(([label, example], index) => (
                  <label key={`${id}-${index}`} className="text-base font-bold">{say(label)}
                    <input type="text" autoComplete="off" value={index ? second : first} maxLength={index ? PAPER_LIMITS.second : PAPER_LIMITS.first} placeholder={example} onChange={(e) => write(index, e.target.value)} className={FIELD} />
                  </label>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between gap-4">
                <label htmlFor="papel-cantidad" className="text-base font-bold">{t('Cantidad', 'Quantity')}</label>
                <div className="flex items-center gap-2">
                  <button type="button" aria-label={t('Menos', 'Fewer')} disabled={count <= 1} onClick={() => setCount(count - step)} className={cn('grid h-12 w-12 place-items-center rounded-xl border-2 border-[#1d2140] disabled:opacity-40 focus-visible:outline-[#1d2140]', RING)}><Minus aria-hidden="true" /></button>
                  <input id="papel-cantidad" type="text" inputMode="numeric" value={count} onChange={(e) => setCount(Number(e.target.value.replace(/\D/g, '')))} className={cn(FIELD, 'mt-0 !w-20 px-1 text-center font-black tabular-nums')} />
                  <button type="button" aria-label={t('Más', 'More')} onClick={() => setCount(piece.many && count < 10 ? 10 : count + step)} className={cn('grid h-12 w-12 place-items-center rounded-xl border-2 border-[#1d2140] focus-visible:outline-[#1d2140]', RING)}><Plus aria-hidden="true" /></button>
                </div>
              </div>
              <a
                href={whatsappUrl(NOVAFRAME_WHATSAPP, paperMessage(piece, { first, second, count }))} target="_blank" rel="noopener noreferrer"
                className={cn('mt-6 flex min-h-[60px] items-center justify-center gap-3 rounded-2xl bg-[#1d2140] px-5 text-center text-lg font-black text-white transition-transform active:scale-[0.98] focus-visible:outline-[#1d2140]', RING)}
              >
                <MessageCircle aria-hidden="true" className="h-6 w-6 shrink-0" />{t('Pedir precio por WhatsApp', 'Ask for a price on WhatsApp')}
              </a>
              <p className="mt-4 text-base leading-relaxed">{t('Las caricaturas son de muestra: en la tuya van sus fotos y videos. La preparamos para cada pedido, así que antes de cobrarte te decimos medidas, precio y fecha, y te enseñamos cómo queda.', 'The cartoons are samples: yours carries your photos and videos. We prepare each order, so before charging you we confirm sizes, price and date, and show you how it looks.')}</p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="papel-pasos" className="mx-auto max-w-[1500px] px-4 pt-16 sm:px-8 sm:pt-24">
        <h2 id="papel-pasos" className="text-balance text-4xl font-black leading-none tracking-tighter sm:text-6xl">{t('Así lo vive quien lo recibe', 'What it is like to receive one')}</h2>
        <ol className="mt-8 grid gap-10 md:grid-cols-3 md:gap-6">
          {STEPS.map(([image, title, text], i) => (
            <li key={image}>
              <img src={`/images/papel/paso-${image}.webp`} alt="" width="540" height="360" loading="lazy" className="aspect-[3/2] w-full rounded-3xl object-cover" />
              <h3 className="mt-4 text-2xl font-black tracking-tight">{i + 1}. {t(...title)}</h3>
              <p className="mt-1 text-pretty text-base leading-relaxed text-white/80 sm:text-lg">{t(...text)}</p>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-base text-white/75">{t('Imágenes de muestra, dibujadas.', 'Sample images, drawn.')}</p>
      </section>
    </>
  );
}
