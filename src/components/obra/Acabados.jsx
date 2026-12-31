'use client';

import { FRAMES, FRAME_PRICE, LIGHTS, LIGHT_PRICE, QUOTED_FINISH_SIZES, finishPrice } from '@/config/acabados';
import { useT } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';
import { frameShadow } from './marco';

const RING = 'peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-white';

/** Marco y luz del cuadro. Lo que se elige se ve de inmediato en la obra y se suma al precio, menos en las medidas grandes, que se cotizan. */
export default function Acabados({ size, frame, light, onFrame, onLight, name = 'acabado' }) {
  const t = useT();
  const quoted = QUOTED_FINISH_SIZES.includes(size);
  const cost = (price) => (
    <span className="text-base font-normal tracking-normal text-white/85">{quoted ? t('por cotizar', 'to be quoted') : `+$${price} MXN`}</span>
  );
  return (
    <div className="space-y-7">
      <fieldset>
        <legend className="text-xl font-black tracking-tight">{t('Marco', 'Frame')} {cost(FRAME_PRICE)}</legend>
        <div className="mt-3 grid grid-cols-3 gap-x-2 gap-y-3 sm:grid-cols-6 lg:grid-cols-3 xl:grid-cols-6">
          {FRAMES.map((option) => (
            <label key={option.id} className="cursor-pointer text-center">
              <input type="radio" name={`${name}-marco`} value={option.id} checked={frame === option.id} onChange={() => onFrame(option.id)} className="peer sr-only" />
              <span className={cn('grid h-[4.5rem] place-items-center rounded-2xl border-2 transition-colors', RING, frame === option.id ? 'border-neon-blue bg-neon-blue/10' : 'border-white/20 hover:border-white/60')}>
                <span
                  aria-hidden="true"
                  className={cn('h-8 w-6', option.id === 'none' ? 'border-2 border-dashed border-white/60' : 'bg-black')}
                  style={{ boxShadow: frameShadow(option.id, (n) => `${n * 0.85}px`) }}
                />
              </span>
              <span className="mt-1.5 block text-base leading-tight">{t(option.es, option.en)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-xl font-black tracking-tight">{t('Luz LED', 'LED light')} {cost(LIGHT_PRICE)}</legend>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {LIGHTS.map((option) => (
            <label key={option.id} className="cursor-pointer">
              <input type="radio" name={`${name}-luz`} value={option.id} checked={light === option.id} onChange={() => onLight(option.id)} className="peer sr-only" />
              <span className={cn('flex h-full min-h-[5.5rem] flex-col justify-center rounded-2xl border-2 px-3 py-2.5 transition-colors', RING, light === option.id ? 'border-neon-blue bg-neon-blue/10' : 'border-white/20 hover:border-white/60')}>
                <span aria-hidden="true" className={cn('mb-2 block h-1.5 w-10 rounded-full', option.id === 'none' ? 'bg-white/25' : `led led-${option.id} bg-[var(--led)] shadow-[0_0_14px_3px_var(--led)]`)} />
                <span className="text-base font-bold leading-tight">{t(option.es, option.en)}</span>
                <span className="mt-0.5 text-base leading-tight text-white/75">{t(option.note.es, option.note.en)}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {(frame !== 'none' || light !== 'none') && (
        <p role="status" className="border-l-4 border-neon-pink pl-4 text-base text-white/85">
          {quoted
            ? t('En esta medida el acabado se cotiza aparte: te damos el precio por WhatsApp antes de cobrarte.', 'In this size the finish is quoted separately: we give you the price over WhatsApp before charging you.')
            : t(`Suma $${finishPrice({ size, frame, light })} MXN a cada cuadro. Ya está en el precio.`, `Adds $${finishPrice({ size, frame, light })} MXN to each piece. Already in the price.`)}
        </p>
      )}
    </div>
  );
}
