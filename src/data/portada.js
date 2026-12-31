import { findPiece } from './catalog.js';

// Qué obra sale en cada sección del inicio. Jesus pidió ver más obras y distintas (31-dic-2026), así que
// solo las de la portada vuelven a salir más abajo: el teléfono necesita animadas y solo hay nueve, y en
// la probada del catálogo él pidió ver las principales.
// Una pieza única que se vende desaparece sola de su lista.
const works = (...slugs) => slugs.map(findPiece).filter(Boolean);

/** Se giran con su animación: todas deben estar en vivo/animadas.js. */
export const HERO = works('la-noche-estrellada', 'astronauta-nubes-rosas', 'geisha-pop-art', 'astronauta-wormhole', 'estatua-bubblegum', 'astronauta-espacial');
/** Debajo del teléfono que se arrastra: necesitan video en vivas.js. */
export const PHONE = works('la-gran-ola', 'astronauta-wormhole', 'terraza-de-cafe', 'estatua-bubblegum', 'noche-sobre-el-rodano', 'astronauta-nubes-rosas');
/** Una probada del catálogo: estas cuatro las escogió Jesus (31-dic-2026), con un solo Mickey. */
export const FEATURED = works('alicia-lego', 'matias-rosa', 'mickey-money', 'pato-millonario');
/** «Mídela»: con animación, porque en el 3D arrancan solas, y que no salgan en otra parte del inicio (Jesus,
 *  31-dic-2026). Solo hay cinco así; la sexta también está en el teléfono. */
export const ROOM = works('cyberpunk-rojo', 'llamada-al-cielo', 'matias-banera', 'ambition', 'noche-sobre-el-rodano', 'mickey-grafiti');
export const GIFT = works('la-dama-de-shalott', 'la-lechera', 'tarde-de-domingo-grande-jatte');
