'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { PIECES, dimensionsOf, lowestPrice } from '@/data/catalog';
import { GAMES, SECTIONS } from '@/data/colecciones';
import { useT } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';
import InvitacionCard from './InvitacionCard';
import JuegoCard from './JuegoCard';
import ObraCard from './ObraCard';
import TituloNeon from './TituloNeon';

// Solo se baja si alguien abre un juego.
const EnGrande = dynamic(() => import('@/components/vivo/EnGrande'), { ssr: false });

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

const title = 'text-4xl font-black leading-none tracking-tighter sm:text-5xl';
// Igual que en EnGrande.jsx; se repite para no bajar el visor con la página.
const gameItem = (game) => ({ id: `juego-${game.id}`, game });

/** Botón de color de una colección, con cuántas obras tiene. */
function Tile({ on, onClick, color, count, children }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      style={color ? { background: color } : undefined}
      className={cn(
        `flex min-h-[4.5rem] flex-col justify-between rounded-2xl p-3 text-left transition-shadow sm:p-4 ${focus}`,
        color ? 'text-white' : 'bg-white text-black',
        on ? 'shadow-[0_0_0_3px_#000,0_0_0_6px_#fff]' : 'hover:shadow-[0_0_0_2px_#000,0_0_0_4px_rgb(255_255_255/0.6)]',
      )}
    >
      <span className="text-base font-black leading-tight sm:text-lg">{children}</span>
      <span className="text-sm font-bold tabular-nums">{count}</span>
    </button>
  );
}

const PREVIEW = 8; // en «Todas», una colección larga enseña una probada y un botón para abrirla
const grid = 'grid grid-cols-2 gap-y-14 md:grid-cols-3 lg:grid-cols-4';

export default function Catalogo() {
  const t = useT();
  const [type, setType] = useState('all');
  const [group, setGroup] = useState('todas'); // 'todas', 'juegos' o el id de una sección
  const [sort, setSort] = useState('tienda');
  const [open, setOpen] = useState(null);

  // El filtro va en la dirección: así se puede mandar por WhatsApp y al volver de una obra sigue puesto.
  useEffect(() => {
    const read = () => {
      const id = window.location.hash.slice(1);
      if (id === 'juegos' || SECTIONS.some((s) => s.id === id)) setGroup(id); else if (!id) setGroup('todas');
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const choose = (id) => {
    setGroup(id);
    window.history.replaceState(window.history.state, '', id === 'todas' ? window.location.pathname : `#${id}`);
  };

  const types = [
    ['all', t('Todas', 'All')],
    ['stock', t('Listas para entregar', 'Ready to deliver')],
    ['order', t('Sobre pedido', 'Made to order')],
  ].filter(([id]) => id === 'all' || PIECES.some((p) => p.type === id));
  const inGroup = SECTIONS.filter((s) => group === 'todas' || s.id === group);
  const ofType = (pieces, id = type) => pieces.filter((p) => id === 'all' || p.type === id);
  const showGames = group === 'juegos' || (group === 'todas' && type === 'all' && sort === 'tienda');
  // Al ordenar por precio o tamaño importa el orden entre todas, no la sección.
  const flat = SORTS[sort] !== null;
  const blocks = (flat
    ? [{ id: 'orden', name: null, pieces: ofType(inGroup.flatMap((s) => s.pieces)).sort(SORTS[sort]) }]
    : inGroup.map((s) => ({ ...s, pieces: ofType(s.pieces) }))
  ).filter((b) => b.pieces.length && group !== 'juegos');
  const total = blocks.reduce((sum, b) => sum + b.pieces.length, 0);
  const reset = () => { setType('all'); choose('todas'); };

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

      <div role="group" aria-label={t('Colecciones', 'Collections')} className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
        <Tile on={group === 'todas'} onClick={() => choose('todas')} count={t(`${PIECES.length} obras`, `${PIECES.length} works`)}>{t('Todas', 'All')}</Tile>
        {GAMES.length > 0 && (
          <Tile on={group === 'juegos'} onClick={() => choose('juegos')} count={t(`${GAMES.length} juegos`, `${GAMES.length} sets`)}>{t('Van juntos', 'Go together')}</Tile>
        )}
        {SECTIONS.map((s) => (
          <Tile key={s.id} color={s.color} on={group === s.id} onClick={() => choose(s.id)} count={s.pieces.length === 1 ? t('1 obra', '1 work') : t(`${s.pieces.length} obras`, `${s.pieces.length} works`)}>
            {t(s.name.es, s.name.en)}
          </Tile>
        ))}
      </div>

      {group !== 'juegos' && (
        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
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
                <span className={type === id ? 'text-black/70' : 'text-white/70'}>{ofType(inGroup.flatMap((s) => s.pieces), id).length}</span>
              </button>
            ))}
          </div>
          <div className="lg:w-56">
            <Selector label={t('Orden', 'Sort by')} value={sort} onChange={setSort}>
              <option value="tienda">{t('Por colección', 'By collection')}</option>
              <option value="menor">{t('Menor precio', 'Lowest price')}</option>
              <option value="mayor">{t('Mayor precio', 'Highest price')}</option>
              <option value="grandes">{t('Más grandes', 'Largest')}</option>
            </Selector>
          </div>
        </div>
      )}

      <p role="status" className="sr-only">
        {group === 'juegos' ? t(`${GAMES.length} juegos`, `${GAMES.length} sets`) : total === 1 ? t('1 obra', '1 work') : t(`${total} obras`, `${total} works`)}
      </p>

      {group !== 'juegos' && total === 0 && (
        <div className="py-12">
          <p className="text-xl font-bold">{t('No hay obras con esos filtros.', 'No works match those filters.')}</p>
          <button type="button" onClick={reset} className={`mt-4 min-h-12 rounded-full bg-white px-6 text-base font-bold text-black ${focus}`}>
            {t('Ver todas', 'See all')}
          </button>
        </div>
      )}

      {showGames && GAMES.length > 0 && (
        <section aria-labelledby="van-juntos" className="mt-14">
          <h2 id="van-juntos" className={title}>{t('Van juntos', 'Go together')}</h2>
          <p className="mt-3 max-w-2xl text-base text-white/80 sm:text-lg">
            {t('Cuadros hechos para la misma pared. Algunos se animan entre ellos cuando la cámara los ve completos.', 'Pictures made for the same wall. Some of them animate each other when the camera sees the full set.')}
          </p>
          <ul className="mt-8 grid gap-5 md:grid-cols-2">
            {GAMES.map((game) => <li key={game.id}><JuegoCard game={game} onOpen={(g) => setOpen(gameItem(g).id)} /></li>)}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-2 gap-x-5 lg:grid-cols-4">
        {blocks.map(({ id, name, color, pieces }) => {
          const preview = group === 'todas' && !flat && pieces.length > PREVIEW + 2;
          const shown = preview ? pieces.slice(0, PREVIEW) : pieces;
          // Una colección de una sola obra no necesita un renglón entero: comparte el suyo con la que sigue.
          const alone = group === 'todas' && pieces.length === 1 && !flat;
          return (
            <section key={id} aria-label={name ? t(name.es, name.en) : t('Lista de obras', 'List of works')} className={cn('mt-16', alone ? 'lg:col-span-2' : 'col-span-2 lg:col-span-4')}>
              {name && (
                <h2 className={cn(title, 'flex items-center gap-4', alone && 'max-sm:gap-2.5 max-sm:text-2xl')}>
                  <span aria-hidden="true" className="h-[0.8em] w-3 shrink-0 rounded-full" style={{ background: color, boxShadow: `0 0 28px ${color}` }} />
                  {t(name.es, name.en)}
                </h2>
              )}
              <ul className={cn('mt-8', alone ? 'grid sm:grid-cols-2' : grid)}>
                {shown.map((piece, i) => (
                  <li key={piece.slug}><ObraCard piece={piece} priority={!showGames && i < 4 && id === blocks[0].id} /></li>
                ))}
              </ul>
              {preview && (
                <button type="button" onClick={() => { choose(id); window.scrollTo({ top: 0 }); }} className={`mt-8 min-h-[52px] rounded-2xl border-2 border-white/50 px-6 text-base font-black hover:border-white ${focus}`}>
                  {t(`Ver las ${pieces.length} de ${name.es}`, `See all ${pieces.length} in ${name.en}`)}
                </button>
              )}
            </section>
          );
        })}
      </div>

      <div className={cn('mt-20', grid)}><InvitacionCard /></div>

      {open && <EnGrande items={GAMES.filter((g) => g.joint).map(gameItem)} start={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
