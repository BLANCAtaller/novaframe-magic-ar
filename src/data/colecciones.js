import { GAME_DISCOUNT } from '../config/store.js';
import { PIECES, defaultSize, dimensionsOf, findPiece, priceOf } from './catalog.js';
import { CLASSICS } from './clasicos.js';

/**
 * Cómo se acomodan las obras, igual que en el inventario del taller. Los números salen de lo que hoy
 * vende la tienda: una obra vendida o en pausa sale sola, y con ella su sección o su juego si se queda corto.
 */
const SECTION_LIST = [
  { id: 'pop', name: { es: 'Pop y calle', en: 'Pop and street' }, color: '#a8142b', slugs: ['matias-rosa', 'geisha-pop-art', 'cyberpunk-rojo', 'mona-lisa-gangster', 'matias-banera', 'estatua-bubblegum', 'city-reflection'] },
  { id: 'dinero', name: { es: 'Dinero y poder', en: 'Money and power' }, color: '#17693c', slugs: ['mickey-money', 'pato-millonario', 'ambition'] },
  { id: 'espacio', name: { es: 'Espacio y sueños', en: 'Space and dreams' }, color: '#7d2796', slugs: ['astronauta-wormhole', 'astronauta-nubes-rosas', 'astronauta-espacial', 'llamada-al-cielo', 'puerta-purpura', 'kronos-en-el-universo'] },
  { id: 'alicia', name: { es: 'Alicia', en: 'Alice' }, color: '#3f3bb8', slugs: ['alicia-lego'] },
  { id: 'caricaturas', name: { es: 'Caricaturas', en: 'Cartoons' }, color: '#b3420c', slugs: ['mickey-grafiti'] },
  { id: 'clasico', name: { es: 'Arte clásico', en: 'Classic art' }, color: '#0d5a86', slugs: ['la-noche-estrellada', 'la-gran-ola', 'noche-sobre-el-rodano', 'terraza-de-cafe', ...CLASSICS.map((piece) => piece.slug)] },
];

const present = (slugs) => slugs.map(findPiece).filter(Boolean);
// Primero las que ya están impresas (Jesus, 31-dic-2026); entre ellas se respeta el orden de la lista.
const readyFirst = (pieces) => pieces.slice().sort((a, b) => (b.type === 'stock') - (a.type === 'stock'));

export const SECTIONS = SECTION_LIST.map(({ slugs, ...section }) => ({ ...section, pieces: readyFirst(present(slugs)) })).filter((s) => s.pieces.length);
export const sectionOf = (slug) => SECTIONS.find((s) => s.pieces.some((piece) => piece.slug === slug)) ?? null;

/** Juegos que armó Jesus (30-dic-2026). `joint`: ya tienen animación en conjunto y la cámara la reconoce;
 *  sin ella no se debe decir que interactúan. El orden es el de la pared, de izquierda a derecha. */
const GAME_LIST = [
  { id: 'rojo-japon', name: 'Rojo Japón', joint: true, color: '#a8142b', slugs: ['geisha-pop-art', 'cyberpunk-rojo'],
    text: { es: 'Entre los dos se levanta una puerta japonesa y los une un hilo rojo.', en: 'A Japanese gate rises between them and a red thread ties them together.' } },
  { id: 'money', name: 'Money', joint: true, color: '#17693c', slugs: ['mickey-money', 'pato-millonario', 'ambition'],
    text: { es: 'Los tres juntos arman una máquina tragamonedas.', en: 'Together the three of them build a slot machine.' } },
  { id: 'van-gogh', name: 'Noches de Van Gogh', joint: true, color: '#0d5a86', slugs: ['la-noche-estrellada', 'noche-sobre-el-rodano', 'terraza-de-cafe'],
    text: { es: 'Una estrella fugaz sale de un cuadro y cruza a los demás.', en: 'A shooting star leaves one picture and crosses the others.' } },
  { id: 'purpura', name: 'Púrpura', joint: false, color: '#8a1f8f', slugs: ['puerta-purpura', 'astronauta-nubes-rosas'],
    text: { es: 'Los mismos rosas y las mismas nubes, uno junto al otro.', en: 'The same pinks and the same clouds, side by side.' } },
];

/** Solo los juegos que hoy se pueden comprar completos. */
export const GAMES = GAME_LIST.flatMap(({ slugs, ...game }) => {
  const pieces = present(slugs);
  return pieces.length === slugs.length ? [{ ...game, pieces }] : [];
});
export const gameOf = (slug) => GAMES.find((game) => game.pieces.some((piece) => piece.slug === slug)) ?? null;

export const discountOf = (price) => Math.round(price * GAME_DISCOUNT);

/** Lo que cuesta un juego por separado y junto. `sizes` (slug → medida): las que cambió el cliente. */
export function gamePrice(game, sizes = {}) {
  const prices = game.pieces.map((piece) => priceOf(piece, sizes[piece.slug] ?? defaultSize(piece)));
  const apart = prices.reduce((sum, n) => sum + n, 0);
  return { apart, together: apart - prices.reduce((sum, n) => sum + discountOf(n), 0) };
}

const GAP = 14; // cm entre cuadros, como en el taller

/** Lugar de cada obra del juego en la pared, de 0 a 1 desde abajo a la izquierda. `aspect` es alto entre ancho. */
export function layoutOf(game) {
  const sizes = game.pieces.map((piece) => dimensionsOf(piece, defaultSize(piece)));
  const width = sizes.reduce((sum, s) => sum + s.width, 0) + GAP * (sizes.length - 1);
  const height = Math.max(...sizes.map((s) => s.height));
  let x = 0;
  const places = sizes.map((s) => {
    const place = { x: x / width, y: (1 - s.height / height) / 2, w: s.width / width, h: s.height / height };
    x += s.width + GAP;
    return place;
  });
  return { aspect: height / width, places };
}

/** Obras con animación aprobada que la tienda puede enseñar en movimiento, por sección. */
export const ANIMATED = SECTIONS.flatMap((s) => s.pieces).filter((piece) => piece.ar);
export const UNPLACED = PIECES.filter((piece) => !sectionOf(piece.slug)); // debe estar vacío: lo cuida una prueba
