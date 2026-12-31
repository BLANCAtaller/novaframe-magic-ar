import { findPiece } from './catalog.js';

// Qué obra sale en cada sección del inicio. Jesus pidió ver más obras y distintas (31-dic-2026), así que
// solo las de la portada vuelven a salir más abajo: el teléfono necesita animadas y solo hay nueve, y en
// la probada del catálogo él pidió ver las principales.
// Una pieza única que se vende desaparece sola de su lista.
const works = (...slugs) => slugs.map(findPiece).filter(Boolean);

/** Se giran con su animación: todas deben estar en vivo/escena.js. */
export const HERO = works('la-noche-estrellada', 'astronauta-nubes-rosas', 'geisha-pop-art', 'astronauta-wormhole', 'estatua-bubblegum', 'astronauta-espacial');
/** Debajo del teléfono que se arrastra: necesitan video en vivas.js. */
export const PHONE = works('la-gran-ola', 'astronauta-wormhole', 'terraza-de-cafe', 'estatua-bubblegum', 'noche-sobre-el-rodano', 'astronauta-nubes-rosas');
/** Una probada del catálogo: estas cuatro las escogió Jesus (31-dic-2026), con un solo Mickey. */
export const FEATURED = works('alicia-lego', 'matias-banera', 'mickey-money', 'pato-millonario');
export const ROOM = works('mujer-con-sombrilla', 'almendro-en-flor', 'lirios', 'chubasco-sobre-el-puente-shin-ohashi', 'impresion-sol-naciente', 'calle-de-paris-dia-lluvioso', 'el-temerario');
export const GIFT = works('la-dama-de-shalott', 'la-lechera', 'tarde-de-domingo-grande-jatte');
