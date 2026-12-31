import { findPiece } from './catalog.js';

// Qué obra sale en cada sección del inicio. Ninguna se repite: Jesus pidió ver más obras y
// distintas (31-dic-2026). Una pieza única que se vende desaparece sola de su lista.
const works = (...slugs) => slugs.map(findPiece).filter(Boolean);

/** Se giran con su animación: todas deben estar en vivo/escena.js. */
export const HERO = works('la-noche-estrellada', 'astronauta-nubes-rosas', 'geisha-pop-art', 'astronauta-wormhole', 'estatua-bubblegum', 'astronauta-espacial');
/** Debajo del teléfono que se arrastra: necesitan video en vivas.js. */
export const PHONE = works('la-gran-ola', 'noche-sobre-el-rodano', 'terraza-de-cafe');
export const FEATURED = works(
  'el-beso', 'puerta-purpura', 'los-girasoles', 'la-joven-de-la-perla', 'kronos-en-el-universo', 'nenufares',
  'caminante-sobre-el-mar-de-nubes', 'llamada-al-cielo', 'fuji-rojo', 'caballo-azul-i', 'la-gioconda',
);
export const ROOM = works('mujer-con-sombrilla', 'almendro-en-flor', 'lirios', 'chubasco-sobre-el-puente-shin-ohashi', 'impresion-sol-naciente', 'calle-de-paris-dia-lluvioso', 'el-temerario');
export const GIFT = works('la-dama-de-shalott', 'la-lechera', 'tarde-de-domingo-grande-jatte');
