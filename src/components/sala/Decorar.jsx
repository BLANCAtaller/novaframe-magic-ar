'use client';

import { useEffect, useRef } from 'react';
import { Check, Loader2, Palette } from 'lucide-react';
import { useT } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';
import RoomPicker from './RoomPicker';
import { FABRICS, FINISHES, LIGHTS, NATURAL, NEONS, THEMES, WALLS, chosen, themed } from './cuarto';

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neon-blue';
const ROW = '-mx-4 flex gap-2 overflow-x-auto overscroll-x-contain px-4 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-1';
const CHIP = `min-h-11 shrink-0 rounded-full border px-4 text-sm font-bold transition-colors ${FOCUS}`;
const chip = (on) => cn(CHIP, on ? 'border-neon-blue bg-neon-blue text-black' : 'border-white/30 hover:border-white');

/** Lo que en cada cuarto se tapiza: el sillón de la sala, la ropa de cama o la piel de la oficina. */
const SEAT = { sala: { es: 'Sillón', en: 'Sofa' }, recamara: { es: 'Cama', en: 'Bed' }, oficina: { es: 'Sillón y sillas', en: 'Sofa and chairs' }, comedor: { es: 'Sillas', en: 'Chairs' }, cafe: { es: 'Banca', en: 'Bench' } };

/** Muestras de color con uno libre al final. `extra`: el acabado natural, cuando lo hay. */
function Colors({ options, value, onPick, extra, label, say, free }) {
  const known = value === NATURAL || options.some((o) => o.hex === value);
  return (
    <div role="group" aria-label={label} className={ROW}>
      {[...(extra ? [extra] : []), ...options].map((o) => (
        <button
          key={o.id ?? o.hex} type="button" aria-pressed={value === (o.id ?? o.hex)} aria-label={say(o.name)} title={say(o.name)}
          onClick={() => onPick(o.id ?? o.hex)}
          className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full border-2', value === (o.id ?? o.hex) ? 'border-neon-blue ring-2 ring-neon-blue/50' : 'border-white/35 hover:border-white', FOCUS)}
          style={{ backgroundColor: o.hex }}
        >
          {value === (o.id ?? o.hex) && <Check size={18} aria-hidden="true" className="text-white drop-shadow-[0_0_2px_#000]" />}
        </button>
      ))}
      <label className={cn('relative grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full border-2 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-neon-blue', known ? 'border-white/35 hover:border-white' : 'border-neon-blue ring-2 ring-neon-blue/50')} style={known ? { background: 'conic-gradient(#d33,#db3,#3b5,#3bd,#53d,#d3a,#d33)' } : { backgroundColor: value }} title={free}>
        <Palette size={18} aria-hidden="true" className="text-white drop-shadow-[0_0_2px_#000]" />
        <input type="color" aria-label={free} value={known && value !== NATURAL ? value : known ? '#8f4f38' : value} onChange={(e) => onPick(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
      </label>
    </div>
  );
}

/** El cuarto al gusto del cliente: cuál (si viene `onRoom`), un tema completo, o la pared, el sillón y la luz por separado. */
export default function Decorar({ room, choice, onChange, onRoom, tab, onTab, busy, onDone }) {
  const t = useT();
  const say = ({ es, en }) => t(es, en);
  const first = useRef(null);
  useEffect(() => first.current?.focus({ preventScroll: true }), []);
  const now = chosen(choice);
  const set = (part) => onChange({ ...choice, ...part });
  const { natural } = FINISHES[now.acabado];
  const tabs = [...(onRoom ? [['cuarto', t('Cuarto', 'Room')]] : []), ['temas', t('Temas', 'Themes')], ['pared', t('Pared', 'Wall')], ['sillon', say(SEAT[room])], ['luz', t('Luz', 'Light')]];
  const free = t('Elegir otro color', 'Pick another colour');

  return (
    <section aria-label={t('Decorar el cuarto', 'Decorate the room')} className="absolute inset-x-0 bottom-0 max-h-[60dvh] overflow-y-auto border-t border-white/15 bg-black/85 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-sm sm:inset-x-auto sm:bottom-4 sm:left-4 sm:w-[29rem] sm:rounded-2xl sm:border sm:pb-4">
      <div className="flex items-center gap-1">
        <div role="group" aria-label={t('Qué cambiar', 'What to change')} className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tabs.map(([id, name]) => (
            <button key={id} ref={id === tab ? first : null} type="button" aria-pressed={tab === id} onClick={() => onTab(id)} className={cn('min-h-11 shrink-0 rounded-full px-3.5 text-base font-bold transition-colors', tab === id ? 'bg-white text-black' : 'text-white/85 hover:text-white', FOCUS)}>{name}</button>
          ))}
        </div>
        <button type="button" onClick={onDone} aria-label={t('Listo, cerrar', 'Done, close')} className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/35 hover:border-white', FOCUS)}>
          {busy ? <Loader2 size={20} aria-hidden="true" className="animate-spin text-neon-blue motion-reduce:animate-none" /> : <Check size={20} aria-hidden="true" />}
        </button>
      </div>

      <div className="mt-3 space-y-2">
        {tab === 'cuarto' && <RoomPicker value={room} onChange={onRoom} />}

        {tab === 'temas' && (
          <div role="group" aria-label={t('Temas', 'Themes')} className={cn(ROW, 'sm:grid sm:grid-cols-3')}>
            {Object.entries(THEMES).map(([id, theme]) => {
              const wall = theme.muro ?? FINISHES[theme.acabado].natural.swatch;
              const on = choice.tema === id;
              return (
                <button key={id} type="button" aria-pressed={on} onClick={() => onChange(themed(id))} className={cn('w-32 shrink-0 overflow-hidden rounded-2xl border-2 text-left transition-colors sm:w-auto', on ? 'border-neon-blue' : 'border-white/25 hover:border-white', FOCUS)}>
                  {/* Un cuarto en miniatura: muro, sillón, cojín y piso */}
                  <span aria-hidden="true" className="relative block h-14" style={{ backgroundColor: wall, backgroundImage: theme.neon ? `linear-gradient(180deg, ${NEONS[theme.neon].colors[0]}, transparent 60%), linear-gradient(0deg, ${NEONS[theme.neon].colors[1]}, transparent 70%)` : undefined }}>
                    <span className="absolute inset-x-0 bottom-0 h-3" style={{ backgroundColor: theme.piso.color }} />
                    <span className="absolute bottom-1.5 left-1/2 h-6 w-16 -translate-x-1/2 rounded-md" style={{ backgroundColor: theme.tela }} />
                    <span className="absolute bottom-4 left-1/2 h-3.5 w-3.5 translate-x-2 rotate-12 rounded-sm" style={{ backgroundColor: theme.acento }} />
                  </span>
                  <span className="block px-2.5 py-2 text-sm font-bold leading-tight">{say(theme.name)}</span>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'pared' && (
          <>
            <div role="group" aria-label={t('Acabado', 'Finish')} className={ROW}>
              {Object.entries(FINISHES).map(([id, f]) => (
                // Cambiar de acabado conserva el color pintado; el natural solo existe en tabique y madera.
                <button key={id} type="button" aria-pressed={now.acabado === id} onClick={() => set({ acabado: id, pared: f.natural ? NATURAL : now.pared === NATURAL ? null : now.pared })} className={chip(now.acabado === id)}>{say(f.name)}</button>
              ))}
            </div>
            <Colors
              options={WALLS} value={now.pared} onPick={(pared) => set({ pared })} say={say} free={free} label={t('Color de la pared', 'Wall colour')}
              extra={natural && { id: NATURAL, hex: natural.swatch, name: { es: `${FINISHES[now.acabado].name.es} natural`, en: `Natural ${FINISHES[now.acabado].name.en.toLowerCase()}` } }}
            />
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base">
              <input type="checkbox" checked={choice.todas} onChange={(e) => set({ todas: e.target.checked })} className={cn('h-5 w-5 accent-[#00ffff]', FOCUS)} />
              {t('Pintar todas las paredes', 'Paint every wall')}
            </label>
          </>
        )}

        {tab === 'sillon' && <Colors options={FABRICS} value={now.sillon} onPick={(sillon) => set({ sillon })} say={say} free={free} label={say(SEAT[room])} />}

        {tab === 'luz' && (
          <>
            <div role="group" aria-label={t('Luz del cuarto', 'Room light')} className={ROW}>
              {Object.entries(LIGHTS).map(([id, l]) => <button key={id} type="button" aria-pressed={now.luz === id} onClick={() => set({ luz: id })} className={chip(now.luz === id)}>{say(l.name)}</button>)}
            </div>
            {now.luz === 'neon' && (
              <>
                <div role="group" aria-label={t('Color del neón', 'Neon colour')} className={ROW}>
                  {Object.entries(NEONS).map(([id, n]) => (
                    <button key={id} type="button" aria-pressed={now.neon === id} aria-label={say(n.name)} title={say(n.name)} onClick={() => set({ neon: id })} className={cn('h-11 w-16 shrink-0 rounded-full border-2', now.neon === id ? 'border-white ring-2 ring-white/50' : 'border-white/25 hover:border-white', FOCUS)} style={{ backgroundImage: `linear-gradient(90deg, ${n.colors.join()})` }} />
                  ))}
                </div>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base">
                  <input type="checkbox" checked={now.cambia} onChange={(e) => set({ cambia: e.target.checked })} className={cn('h-5 w-5 accent-[#00ffff]', FOCUS)} />
                  {t('Que los colores cambien solos', 'Let the colours shift on their own')}
                </label>
              </>
            )}
            <p className="text-sm leading-relaxed text-white/80">{t('El cuadro casi no cambia de tono con la luz, para que veas sus colores reales.', 'The piece barely changes tone with the light, so you see its real colours.')}</p>
          </>
        )}
      </div>
    </section>
  );
}
