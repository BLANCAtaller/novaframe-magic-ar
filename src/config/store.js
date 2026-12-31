import { PUBLIC_CATALOG } from '../data/catalogo-publico.js';

/**
 * Decisiones de venta en un solo lugar.
 *
 * Todo lo marcado PROVISIONAL lo eligió Claude para la vista previa y falta que
 * Jesus lo confirme. Se cambia aquí y se refleja en toda la página.
 */
export const SITE_URL = 'https://novaframe-one.vercel.app';

/** Piezas ya impresas que se venden en línea. Alicia, Matías (el verde y el rosa), los dos Mickey, Pato, Cyberpunk Rojo y Ambition entraron por
 *  decisión de Jesus (31-dic-2026), ya avisado de que podrían reclamar por ellas: si pasa, basta
 *  agregar su slug a PAUSED_PIECES y volver a publicar. Sus textos no deben decir ni dar a entender
 *  que son oficiales, con licencia o exclusivas. Las demás con personajes o marcas (Mario, Joker,
 *  Marilyn, Jack Daniel's) siguen solo en el bazar. */
export const VISIBLE_STOCK = [
  'alicia-lego',
  'matias-banera',
  'mickey-money',
  'pato-millonario',
  'mickey-grafiti',
  'astronauta-wormhole',
  'geisha-pop-art',
  'cyberpunk-rojo',
  'astronauta-espacial',
  'astronauta-nubes-rosas',
  'city-reflection',
  'estatua-bubblegum',
];

/** Piezas en pausa: siguen en el repositorio, pero no salen en la tienda, en la experiencia de
 *  cámara ni en los archivos que se publican. Para reactivar una, se quita de esta lista.
 *  City Reflection: solo hay foto del cuadro con el plástico puesto; vuelve cuando haya imagen limpia.
 *  Wormhole, Geisha, Espacial y Bubblegum volvieron a la venta (Jesus, 31-dic-2026). */
export const PAUSED_PIECES = [
  'city-reflection',
];

export const INSTAGRAM_URL = 'https://www.instagram.com/novaframe.art/';

/** Envío fuera de la ciudad de Chihuahua (Jesus, 29-dic-2026): se cobra por pieza y es gratis
 *  cuando las obras suman MÁS de `freeOver`; con esa cantidad exacta todavía se cobra. */
export const SHIPPING = { perPiece: 180, freeOver: 3000 };
const freeOver = SHIPPING.freeOver.toLocaleString('en-US');

/** Plazo en la ciudad de Chihuahua para las obras ya impresas (Jesus, 29-dic-2026) y para las que
 *  van sobre pedido: imprimir, armar y comprobar la realidad aumentada (Jesus, 31-dic-2026). El viaje a otra
 *  ciudad se suma aparte, y «Tu foto» y los regalos no tienen plazo confirmado: no escribir uno. */
export const DELIVERY_DAYS = { es: '1 a 3 días', en: '1 to 3 days' };
export const ORDER_DAYS = { es: '3 a 5 días', en: '3 to 5 days' };

/** Formas de pago (Jesus, 29-dic-2026). En la página no se cobra nada. */
export const PAYMENT = {
  es: 'Transferencia, o efectivo al recibirlo en la ciudad de Chihuahua',
  en: 'Bank transfer, or cash on delivery in Chihuahua city',
};

/** El taller. La página anterior solo tenía colonia y código postal; falta calle y número. */
export const WORKSHOP = { name: 'Galería 611', area: 'Infonavit Nacional', postalCode: '31120', city: 'Chihuahua, Chih.' };

/** La entrega gratis en Chihuahua está en la Lista de Precios. */
export const DELIVERY = {
  pickupCity: 'Chihuahua',
  home: {
    id: 'home',
    es: { title: 'A domicilio en Chihuahua', note: `Gratis dentro de la ciudad. Las obras ya impresas llegan en ${DELIVERY_DAYS.es}; las que van sobre pedido, en ${ORDER_DAYS.es}. Si falta confirmar la medida, la fecha va por WhatsApp` },
    en: { title: 'Home delivery in Chihuahua', note: `Free within the city. Printed pieces arrive in ${DELIVERY_DAYS.en}; made-to-order pieces, in ${ORDER_DAYS.en}. If the size needs confirming, we give you the date over WhatsApp` },
  },
  shipping: {
    id: 'shipping',
    es: { title: 'Envío a otra ciudad', note: `$${SHIPPING.perPiece} por pieza. Gratis si tus obras suman más de $${freeOver}` },
    en: { title: 'Shipping to another city', note: `$${SHIPPING.perPiece} MXN per piece. Free when your pieces add up to more than $${freeOver} MXN` },
  },
};

/** Lista de Precios vigente de las obras (Jesus, 30-dic-2026). No cambiar sin su sí. */
export const PRICE_LIST = PUBLIC_CATALOG.prices;

/** «Tu foto» y los regalos conservan la lista del 29-dic-2026: la subida del 30 es por la
 *  animación con la cámara, y estos cuadros no la traen. No cambiar sin el sí de Jesus. */
export const PHOTO_PRICE_LIST = {
  '30x36cm': 549,
  '30x40cm': 569,
  '34x56cm': 579,
  '42x52cm': 599,
  '40x60cm': 599,
  '50x50cm': 619,
  '53x56cm': 649,
  '42x82cm': 679,
  '50x70cm': 679,
  '50x80cm': 699,
  '60x80cm': 799,
  '60x90cm': 849,
  '70x90cm': 949,
  '80x100cm': 1190,
  '90x120cm': 1790,
  '100x140cm': 2190,
};

/** Descuento al llevarse completo un juego de src/data/colecciones.js (Jesus, 31-dic-2026): 10% de lo que
 *  suman sus obras, en la medida que sea. Suelta o con el juego incompleto, ninguna obra lleva descuento;
 *  marco, luz y envío quedan fuera. No cambiar sin su sí. */
export const GAME_DISCOUNT = 0.1;

/** Desde esta medida se pide 50% de anticipo, según la misma lista. */
export const DEPOSIT_SIZES = ['90x120cm', '100x140cm'];

/**
 * Cámara de realidad aumentada en su dirección fija (Jesus, 29-dic-2026).
 * `live` está encendido desde el 29-dic-2026, cuando esa dirección quedó en línea; con `false` la
 * tienda vuelve a decir que todavía no está disponible. La dirección es de otro proyecto a propósito: aquí `/magic/`
 * regresa a la página que la explica. `slug` va en las piezas del catálogo; las que están en pausa no se
 * enseñan, aunque la cámara las reconozca.
 */
export const CAMERA = {
  live: true,
  url: 'https://novaframe-magic-ar.vercel.app/magic/',
  pieces: [
    { slug: 'la-noche-estrellada', name: { es: 'La noche estrellada', en: 'The Starry Night' }, author: 'Van Gogh', image: '/images/camara/la-noche-estrellada.webp', width: 900, height: 720 },
    { slug: 'noche-sobre-el-rodano', name: { es: 'Noche estrellada sobre el Ródano', en: 'Starry Night Over the Rhône' }, author: 'Van Gogh', image: '/images/camara/noche-sobre-el-rodano.webp', width: 900, height: 698 },
    { slug: 'terraza-de-cafe', name: { es: 'Terraza de café por la noche', en: 'Café Terrace at Night' }, author: 'Van Gogh', image: '/images/camara/terraza-de-cafe.webp', width: 718, height: 900 },
    { slug: 'la-gran-ola', name: { es: 'La gran ola', en: 'The Great Wave' }, author: 'Hokusai', image: '/images/camara/la-gran-ola.webp', width: 900, height: 612 },
    { slug: 'astronauta-wormhole', name: { es: 'Astronauta Wormhole', en: 'Wormhole Astronaut' }, image: '/images/obras/astronauta-wormhole-600.webp', width: 364, height: 600 },
    { slug: 'astronauta-nubes-rosas', name: { es: 'Astronauta Nubes Rosas', en: 'Pink Clouds Astronaut' }, image: '/images/obras/astronauta-nubes-rosas-600.webp', width: 307, height: 600 },
    { slug: 'geisha-pop-art', name: { es: 'Geisha Pop Art', en: 'Pop Art Geisha' }, image: '/images/obras/geisha-pop-art-600.webp', width: 307, height: 600 },
    { slug: 'cyberpunk-rojo', name: { es: 'Cyberpunk Rojo', en: 'Cyberpunk Rojo' }, image: '/images/obras/cyberpunk-rojo-600.webp', width: 307, height: 600 },
    { slug: 'estatua-bubblegum', name: { es: 'Estatua Bubblegum', en: 'Bubblegum Statue' }, image: '/images/obras/estatua-bubblegum-600.webp', width: 307, height: 600 },
    { slug: 'astronauta-espacial', name: { es: 'Astronauta Espacial', en: 'Space Astronaut' }, image: '/images/obras/astronauta-espacial-600.webp', width: 568, height: 600 },
    { slug: 'alicia-lego', name: { es: 'Alicia Lego', en: 'Alicia Lego' }, image: '/images/obras/alicia-lego-600.webp', width: 400, height: 600 },
    { slug: 'matias-banera', name: { es: 'Matías en la bañera', en: 'Matías in the bathtub' }, image: '/images/obras/matias-banera-600.webp', width: 600, height: 400 },
    { slug: 'matias-rosa', name: { es: 'Matías Rosa', en: 'Matías Rosa' }, image: '/images/obras/matias-rosa-600.webp', width: 600, height: 600 },
    { slug: 'llamada-al-cielo', name: { es: 'Llamada al Cielo', en: 'Llamada al Cielo' }, image: '/images/obras/llamada-al-cielo-600.webp', width: 364, height: 600 },
    { slug: 'mickey-money', name: { es: 'Mickey Money', en: 'Mickey Money' }, image: '/images/obras/mickey-money-600.webp', width: 364, height: 600 },
    { slug: 'pato-millonario', name: { es: 'Pato Millonario', en: 'Pato Millonario' }, image: '/images/obras/pato-millonario-600.webp', width: 485, height: 600 },
    { slug: 'ambition', name: { es: 'Ambition', en: 'Ambition' }, image: '/images/obras/ambition-600.webp', width: 500, height: 600 },
    { slug: 'mickey-grafiti', name: { es: 'Mickey Grafiti', en: 'Mickey Grafiti' }, image: '/images/obras/mickey-grafiti-600.webp', width: 500, height: 600 },
  ].filter((piece) => !PAUSED_PIECES.includes(piece.slug)),
};

/** Si la cámara ya reconoce esta obra de la tienda. */
export const worksWithCamera = (slug) => CAMERA.live && CAMERA.pieces.some((piece) => piece.slug === slug);

/** Experiencia de cámara que ya se probó en teléfono con los cuadros reales.
 *  Abre solo Matías. */
export const AR_PATH = '/magic/matias-bubble-bath/';
