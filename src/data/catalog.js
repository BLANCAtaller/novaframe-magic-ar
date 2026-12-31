import { PAUSED_PIECES, PHOTO_PRICE_LIST, PRICE_LIST, VISIBLE_STOCK, worksWithCamera } from '../config/store.js';
import { CLASSICS } from './clasicos.js';
import { AVAILABLE_STOCK } from './stockPieces.js';

/**
 * Catálogo único de la tienda. Toda página, el carrito y el pedido leen de aquí,
 * para que el mismo cuadro nunca salga con dos precios.
 *
 * type: 'stock'  = ya impresa, pieza única, medida y precio cerrados
 *       'order'  = se imprime en la medida que elija el cliente
 *       'custom' = foto o idea del cliente
 *
 * own: diseño propio. Además de sus medidas se puede pedir en las de la lista con su misma forma, por
 *      confirmar: su archivo puede no alcanzar (Jesus, 31-dic-2026). Los clásicos ya traen todas las que aguantan.
 */

// Obras con imagen limpia: su foto vieja, con el plástico puesto, ya no se enseña (Jesus, 31-dic-2026).
const CLEAN_ART = new Set(['astronauta-nubes-rosas', 'astronauta-wormhole', 'astronauta-espacial', 'geisha-pop-art', 'estatua-bubblegum',
  'alicia-lego', 'matias-banera', 'mickey-money', 'pato-millonario', 'mickey-grafiti', 'cyberpunk-rojo']);

// Medidas que no se ofrecen porque su forma cortaría la firma que trae el diseño, y esa no se toca.
const NEVER_SIZES = {
  'matias-banera': ['34x56cm', '42x82cm', '50x80cm'],
  'matias-rosa': ['30x40cm', '60x80cm', '70x90cm', '90x120cm'],
};

// Color dominante de cada obra: tiñe la luz de su ficha y su tarjeta.
const ACCENTS = {
  'alicia-lego': '#3f9bff',
  'matias-banera': '#2fd6a8',
  'astronauta-wormhole': '#8b7cff',
  'geisha-pop-art': '#ff3b4e',
  'astronauta-espacial': '#ff9a5c',
  'astronauta-nubes-rosas': '#ff5c9d',
  'city-reflection': '#ffb02e',
  'estatua-bubblegum': '#ff4fa3',
  'marilyn-pop-art': '#ff2d3f',
  'mario-vitral': '#4a7dff',
  'pato-millonario': '#3fa79a',
  'mickey-grafiti': '#d9e021',
  'jack-daniels-vintage': '#d8d2c4',
  'cyberpunk-rojo': '#ff1f3d',
  'mickey-money': '#d9b23a',
  joker: '#4d8fb0',
};

const EN = {
  'alicia-lego': 'Alice built from colorful bricks, among mushrooms, gears and the grinning cat.',
  'matias-banera': 'A pug with a cigar, bubbles up to the chest and zero worries.',
  'astronauta-wormhole': 'An astronaut crossing a wormhole of blue and violet light.',
  'geisha-pop-art': 'A tattooed geisha in sunglasses, in black, cream and red.',
  'astronauta-espacial': 'An astronaut facing the sunlight. Almost square format.',
  'astronauta-nubes-rosas': 'An astronaut floating among pink clouds and a turquoise sky.',
  'city-reflection': 'A city reflected in the glasses of a face lit in pink.',
  'estatua-bubblegum': 'A classical sculpture with pink glasses, headphones and bubble gum.',
  'marilyn-pop-art': 'A pop portrait in intense reds with paint strokes.',
  'mario-vitral': 'Mario mid-jump, in a colorful stained-glass style.',
  'pato-millonario': 'A tycoon duck in a top hat over finance clippings.',
  'mickey-grafiti': 'A character covering its eyes with a rude gesture, over a graffiti background.',
  'jack-daniels-vintage': 'A classic whiskey label in black and white.',
  'cyberpunk-rojo': 'A futuristic urban figure on a red background.',
  'mickey-money': 'A crowned character with dollar-sign eyes, over bills.',
  joker: 'A dark portrait of the villain in blues and blacks.',
};

const stock = VISIBLE_STOCK.filter((slug) => !PAUSED_PIECES.includes(slug)).flatMap((slug) => {
  const p = AVAILABLE_STOCK.find((piece) => piece.slug === `stock-${slug}`);
  // Vendida (unitsInStock = 0): desaparece sola de la tienda.
  if (!p) return [];
  return [{
    slug,
    type: 'stock',
    name: p.name,
    description: { es: p.description, en: EN[slug] },
    category: p.category,
    sizes: [p.size],
    own: true,
    never: NEVER_SIZES[slug],
    landscape: slug === 'matias-banera',
    image: `/images/obras/${slug}.webp`,
    thumb: `/images/obras/${slug}-600.webp`,
    photo: CLEAN_ART.has(slug) ? undefined : p.imageUrl, // foto real de la pieza, sin enderezar
    accent: ACCENTS[slug],
    ar: worksWithCamera(slug),
  }];
});

// `ratio` es la proporción real de la imagen: con ella se sabe qué medida la recorta.
// Los clásicos son de dominio público (Jesus, 28-dic-2026). Solo llevan medidas en las que su
// archivo de impresión da 100 puntos por pulgada o más y casi no se recorta.
const onOrder = [
  {
    slug: 'la-noche-estrellada',
    type: 'order',
    name: 'La noche estrellada',
    description: {
      es: 'El cielo en remolinos que Van Gogh pintó en 1889, impreso en lona.',
      en: 'The swirling sky Van Gogh painted in 1889, printed on vinyl.',
    },
    category: 'Van Gogh',
    landscape: true,
    ratio: 1.25,
    sizes: ['30x36cm', '42x52cm', '60x80cm'],
    image: '/images/obras/la-noche-estrellada.webp',
    thumb: '/images/obras/la-noche-estrellada-600.webp',
    accent: '#3f7dff',
    ar: worksWithCamera('la-noche-estrellada'),
  },
  {
    slug: 'la-gran-ola',
    type: 'order',
    name: 'La gran ola',
    description: {
      es: 'La ola de Hokusai a punto de romper, con el monte Fuji al fondo.',
      en: 'Hokusai’s wave about to break, with Mount Fuji in the distance.',
    },
    category: 'Japón',
    landscape: true,
    ratio: 1.47,
    sizes: ['40x60cm', '50x70cm', '60x90cm', '100x140cm'],
    image: '/images/obras/la-gran-ola.webp',
    thumb: '/images/obras/la-gran-ola-600.webp',
    accent: '#4fa3c7',
    ar: worksWithCamera('la-gran-ola'),
  },
  {
    slug: 'noche-sobre-el-rodano',
    type: 'order',
    name: 'Noche sobre el Ródano',
    description: {
      es: 'Las luces de Arlés sobre el río, pintadas por Van Gogh en 1888.',
      en: 'The lights of Arles on the river, painted by Van Gogh in 1888.',
    },
    category: 'Van Gogh',
    landscape: true,
    ratio: 1.29,
    sizes: ['30x36cm', '42x52cm', '60x80cm', '80x100cm', '90x120cm'],
    image: '/images/obras/noche-sobre-el-rodano.webp',
    thumb: '/images/obras/noche-sobre-el-rodano-600.webp',
    accent: '#3a86c8',
    ar: worksWithCamera('noche-sobre-el-rodano'),
  },
  {
    slug: 'terraza-de-cafe',
    type: 'order',
    name: 'Terraza de café por la noche',
    description: {
      es: 'El café iluminado de Arlés que Van Gogh pintó en 1888, bajo un cielo con estrellas.',
      en: 'The glowing café in Arles Van Gogh painted in 1888, under a starry sky.',
    },
    category: 'Van Gogh',
    ratio: 0.797,
    // Su archivo no da para más: en 60x80 baja de 100 puntos por pulgada.
    sizes: ['30x36cm', '42x52cm'],
    image: '/images/obras/terraza-de-cafe.webp',
    thumb: '/images/obras/terraza-de-cafe-600.webp',
    accent: '#f2b632',
    ar: worksWithCamera('terraza-de-cafe'),
  },
  {
    slug: 'mona-lisa-gangster',
    type: 'order',
    own: true,
    name: 'Mona Lisa Gangster',
    description: {
      es: 'La Mona Lisa con lentes oscuros y puro, sobre un muro de grafiti.',
      en: 'The Mona Lisa in dark glasses with a cigar, over a graffiti wall.',
    },
    category: 'Fantasía',
    ratio: 0.833,
    // Archivo chico (588 px de ancho): solo la medida menor, y con prueba de impresión antes de entregar.
    // Va recortada: abajo a la derecha el diseño trae el nombre de una empresa.
    sizes: ['30x36cm'],
    image: '/images/obras/mona-lisa-gangster.webp',
    thumb: '/images/obras/mona-lisa-gangster-600.webp',
    accent: '#ff6a2b',
    ar: false,
  },
  // Diseños propios. Su archivo mide unos 768 x 1289 px, lo mismo que el de Wormhole, que Jesus ya
  // imprimió en 34 x 56: no ofrecerlos más grandes sin un archivo mejor.
  ...[
    ['puerta-purpura', 'Puerta púrpura', '#ff4fd0', 'Una escalera hacia una puerta de luz rosa entre nubes.', 'A stairway to a doorway of pink light among the clouds.'],
    ['kronos-en-el-universo', 'Kronos en el universo', '#7a8cff', 'Una escultura pensativa hecha de estrellas y cristal.', 'A pensive sculpture made of stars and crystal.'],
    ['llamada-al-cielo', 'Llamada al Cielo', '#ffb347', 'El cielo se abre en un anillo de luz sobre la montaña.', 'The sky opens in a ring of light above the mountain.'],
  ].map(([slug, name, accent, es, en]) => ({
    slug,
    type: 'order',
    own: true,
    name,
    description: { es, en },
    category: 'Fantasía',
    ratio: 34 / 56,
    sizes: ['34x56cm'],
    image: `/images/obras/${slug}.webp`,
    thumb: `/images/obras/${slug}-600.webp`,
    accent,
    ar: worksWithCamera(slug),
  })),
  ...CLASSICS,
  // Completa el juego Money. No está impreso (31-dic-2026). Su archivo mide 1443 x 1600 px: en 30 x 36 da 113 puntos
  // por pulgada y en 42 x 52 ya baja de 80.
  {
    slug: 'ambition',
    type: 'order',
    own: true,
    name: 'Ambition',
    description: {
      es: 'Un conejo de bata roja, con puro y moneda, sobre una montaña de oro.',
      en: 'A rabbit in a red robe, with a cigar and a coin, on a mountain of gold.',
    },
    category: 'Personajes',
    ratio: 0.902,
    sizes: ['30x36cm'],
    image: '/images/obras/ambition.webp',
    thumb: '/images/obras/ambition-600.webp',
    accent: '#e0a32e',
    ar: worksWithCamera('ambition'),
  },
  // Va sobre pedido: Jesus ya imprimió uno y le gustó (31-dic-2026), pero falta saber en qué medida y si lo vende. Su archivo da 100 puntos por pulgada hasta 52 cm por lado y es casi
  // cuadrado: en las demás medidas se cortaría la firma o la espuma.
  {
    slug: 'matias-rosa',
    type: 'order',
    own: true,
    name: 'Matías Rosa',
    description: {
      es: 'El mismo pug, ahora sonriendo con su puro en una bañera rosa.',
      en: 'The same pug, now smiling with his cigar in a pink bathtub.',
    },
    category: 'Mascotas',
    ratio: 1,
    sizes: ['50x50cm'],
    image: '/images/obras/matias-rosa.webp',
    thumb: '/images/obras/matias-rosa-600.webp',
    accent: '#ff9aa8',
    ar: worksWithCamera('matias-rosa'),
  },
].filter((piece) => !PAUSED_PIECES.includes(piece.slug));

export const CUSTOM_PIECE = {
  slug: 'tu-foto',
  type: 'custom',
  name: 'Tu foto en un cuadro',
  description: {
    es: 'Tu mascota, tu familia o tu idea, impresa en lona. Nos mandas la imagen por WhatsApp.',
    en: 'Your pet, your family or your idea, printed on vinyl. Send us the image over WhatsApp.',
  },
  category: 'Personalizado',
  sizes: Object.keys(PHOTO_PRICE_LIST),
  image: null,
  thumb: null,
  accent: '#00ffff',
};

export const PIECES = [...stock, ...onOrder];
export const STOCK = stock;
export const ON_ORDER = onOrder;

export function findPiece(slug) {
  if (!slug) return null;
  const clean = String(slug).replace(/^stock-/, '');
  if (clean === CUSTOM_PIECE.slug) return CUSTOM_PIECE;
  return PIECES.find((p) => p.slug === clean) ?? null;
}

const pricesOf = (piece) => (piece.type === 'custom' ? PHOTO_PRICE_LIST : PRICE_LIST);

/** Precio de lista de una pieza en una medida; null si esa medida no se vende. */
export function priceOf(piece, size = piece?.sizes[0]) {
  if (!piece) return null;
  const sold = piece.sizes.includes(size) || (piece.own && sizesToTry(piece).some((s) => s.size === size));
  return sold ? pricesOf(piece)[size] ?? null : null;
}

/** Ya impresa y única. La misma obra en otra medida se imprime sobre pedido. */
export const isReady = (piece, size) => piece.type === 'stock' && piece.sizes.includes(size);

/** Se vende, pero falta ver que la imagen aguante esa medida: se confirma por WhatsApp y no tiene plazo. */
export const needsCheck = (piece, size) => piece.type !== 'custom' && !piece.sizes.includes(size);

export const lowestPrice = (piece) => Math.min(...piece.sizes.map((size) => priceOf(piece, size)));

/** Medida con la que se muestra una pieza: la única que tiene, o la segunda si se elige,
 *  porque la más chica engaña al verla en una sala. */
export const defaultSize = (piece) => piece.sizes[Math.min(1, piece.sizes.length - 1)];

/** Medida real para dibujar la pieza a escala, en cm y ya girada si es horizontal. */
export function dimensionsOf(piece, size = piece?.sizes[0]) {
  const [a, b] = size.match(/\d+/g).map(Number);
  return piece?.landscape ? { width: b, height: a } : { width: a, height: b };
}

export function sizeLabel(piece, size = piece?.sizes[0]) {
  const { width, height } = dimensionsOf(piece, size);
  return `${width} × ${height} cm`;
}

/** Cuánto puede cambiar la proporción: hasta una cuarta parte de la imagen queda fuera. Más
 *  que eso ya corta caras o cascos. `crop` avisa desde que el recorte se nota. */
const MAX_CROP = 0.28;
const NOTICED = 0.06;
const area = (size) => size.match(/\d+/g).map(Number).reduce((a, b) => a * b);

/**
 * Medidas de la lista de precios en las que se vende una obra. `ready` son las suyas; las demás se
 * piden con su precio de lista y se confirman por WhatsApp antes de cobrar (Jesus, 29-dic-2026).
 */
export function sizesToTry(piece) {
  if (piece.type === 'custom') return piece.sizes.map((size) => ({ size, price: priceOf(piece, size), ready: true, crop: false }));
  const own = dimensionsOf(piece, piece.sizes[0]);
  const shape = Math.log(piece.ratio ?? own.width / own.height);
  return (piece.own ? Object.keys(PRICE_LIST).filter((size) => !piece.never?.includes(size)) : piece.sizes)
    .map((size) => {
      const { width, height } = dimensionsOf(piece, size);
      const change = Math.abs(Math.log(width / height) - shape);
      return { size, price: PRICE_LIST[size], ready: piece.sizes.includes(size), change };
    })
    .filter((s) => s.ready || s.change < MAX_CROP)
    .sort((a, b) => area(a.size) - area(b.size))
    .map(({ change, ...s }) => ({ ...s, crop: (piece.type === 'order' || !s.ready) && change > NOTICED }));
}
