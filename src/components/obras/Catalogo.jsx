'use client';

import { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { PIECES, dimensionsOf, lowestPrice } from '@/data/catalog';
import { useT } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';
import InvitacionCard from './InvitacionCard';
import ObraCard from './ObraCard';
import TituloNeon from './TituloNeon';

const area = (piece) => {
  const { width, height } = dimensionsOf(piece);
  return width * height;
};

const SORTS = {
  tienda: null,
  menor: (a, b) => lowestPrice(a) - lowestPrice(b),
  mayor: (a, b) => lowestPrice(b) - lowestPrice(a),
  grandes: (a, b) => area(b) - area(a),
};

const CATEGORY_EN = {
  Espacio: 'Space', 'Pop Art': 'Pop art', Urbano: 'Urban', Mascotas: 'Pets', Personajes: 'Characters', Vintage: 'Vintage', 'Grandes maestros': 'Great masters', Impresionistas: 'Impressionists', Japón: 'Japan', Fantasía: 'Fantasy',
};

const focus = 'outline-none focus-visible:ring-2 focus-visible:ring-neon-blue focus-visible:ring-offset-2 focus-visible:ring-offset-black';

function Selector({ label, value, onChange, children }) {
  return (
    <label className="block min-w-0 text-sm text-white/70">
      {label}
      <span className="relative mt-1 block">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`h-12 w-full cursor-pointer appearance-none truncate rounded-2xl border border-white/30 bg-black pl-3 pr-9 text-base text-white hover:border-white/60 ${focus}`}
        >
          {children}
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2" />
      </span>
    </label>
  );
}

export default function Catalogo() {
  const t = useT();
  const [type, setType] = useState('all');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('tienda');

  const categories = useMemo(() => [...new Set(PIECES.map((p) => p.category))], []);
  const inCategory = PIECES.filter((p) => category === 'all' || p.category === category);
  const shown = inCategory.filter((p) => type === 'all' || p.type === type);
  // Copia antes de ordenar: sort() cambiaría el catálogo compartido.
  const pieces = SORTS[sort] ? [...shown].sort(SORTS[sort]) : shown;

  const types = [
    ['all', t('Todas', 'All')],
    ['stock', t('Listas para entregar', 'Ready to deliver')],
    ['order', t('Sobre pedido', 'Made to order')],
  ].filter(([id]) => id === 'all' || PIECES.some((p) => p.type === id));
  const reset = () => { setType('all'); setCategory('all'); };

  return (
    <div className="mx-auto max-w-[1500px] px-4 pb-24 pt-10 sm:px-8 sm:pt-16">
      <header className="lg:flex lg:items-end lg:justify-between lg:gap-12">
        <TituloNeon>{t('Las obras', 'The works')}</TituloNeon>
        <p className="mt-6 max-w-md text-base leading-relaxed text-white/80 sm:text-lg lg:mt-0">
          {t(
            'Cuadros impresos en lona, dibujados aquí a su tamaño real entre sí: el más alto de la repisa es el más alto en tu pared.',
            'Vinyl prints, drawn here at their true size next to each other: the tallest on the shelf is the tallest on your wall.',
          )}
        </p>
      </header>

      <div className="mt-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div role="group" aria-label={t('Disponibilidad', 'Availability')} className="flex flex-wrap gap-2">
          {/* Con un solo tipo de obra, el filtro no filtra nada. */}
          {types.length > 2 && types.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={type === id}
              onClick={() => setType(id)}
              className={cn(
                `min-h-12 rounded-full border px-4 text-base transition-colors ${focus}`,
                type === id ? 'border-white bg-white font-bold text-black' : 'border-white/30 text-white hover:border-white',
              )}
            >
              {label}{' '}
              <span className={type === id ? 'text-black/70' : 'text-white/70'}>
                {inCategory.filter((p) => id === 'all' || p.type === id).length}
              </span>
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 lg:w-[26rem]">
          <Selector label={t('Tema', 'Theme')} value={category} onChange={setCategory}>
            <option value="all">{t('Todos', 'All')}</option>
            {categories.map((c) => <option key={c} value={c}>{t(c, CATEGORY_EN[c] ?? c)}</option>)}
          </Selector>
          <Selector label={t('Orden', 'Sort by')} value={sort} onChange={setSort}>
            <option value="tienda">{t('De la tienda', 'Shop order')}</option>
            <option value="menor">{t('Menor precio', 'Lowest price')}</option>
            <option value="mayor">{t('Mayor precio', 'Highest price')}</option>
            <option value="grandes">{t('Más grandes', 'Largest')}</option>
          </Selector>
        </div>
      </div>

      <p role="status" className="sr-only">
        {pieces.length === 1 ? t('1 obra', '1 work') : t(`${pieces.length} obras`, `${pieces.length} works`)}
      </p>

      {pieces.length === 0 && (
        <div className="py-12">
          <p className="text-xl font-bold">{t('No hay obras con esos filtros.', 'No works match those filters.')}</p>
          <button type="button" onClick={reset} className={`mt-4 min-h-12 rounded-full bg-white px-6 text-base font-bold text-black ${focus}`}>
            {t('Ver todas', 'See all')}
          </button>
        </div>
      )}

      {/* Sin separación horizontal: las repisas se unen en una sola línea de luz. */}
      <h2 className="sr-only">{t('Lista de obras', 'List of works')}</h2>
      <ul className="mt-10 grid grid-cols-2 gap-y-14 md:grid-cols-3 lg:grid-cols-4">
        {pieces.map((piece, i) => (
          <li key={piece.slug}><ObraCard piece={piece} priority={i < 4} /></li>
        ))}
        <li><InvitacionCard /></li>
      </ul>
    </div>
  );
}
