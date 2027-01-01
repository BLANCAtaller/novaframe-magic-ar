// Las animaciones del taller y cómo se arman. Las usan el visor (escena.js) y las salas en 3D.
// Se carga aparte, con import(): el motor pesa demasiado para la primera carga.
import { ESPACIAL, ESTATUA, GEISHA, GRAN_OLA, LLAMADA, NOCHE_ESTRELLADA, NUBES_ROSAS, RODANO, TERRAZA, WORMHOLE } from '@/lib/magic/taller/aprobadas';
import { AMBITION, CYBERPUNK, JUEGO_MONEY, MATIAS, MICKEY, MONEY, PATO, ROJO_JAPON } from '@/lib/magic/taller/aprobadas-bazar';
import { crearEfecto } from '@/lib/magic/taller/motor';
import { QUIETA, limpiarAnimacion } from '@/lib/magic/taller/tipos';
import { GAMES, layoutOf } from '@/data/colecciones';
import { dimensionsOf, defaultSize } from '@/data/catalog';
import { MATIAS_VERDE, NOCHES } from './animaciones-taller';
import { assemble, breathe } from './porPartes';

// Animaciones aprobadas en el taller, sin cambios. Las piezas impresas usan la imagen completa con la que se
// animaron: la de la tienda está recortada a la medida impresa y movería las zonas.
// `yaw`: hasta dónde se gira. En estas la figura se levanta mucho y vista muy de lado se deforma.
const ANIMATIONS = {
  'la-noche-estrellada': { animation: NOCHE_ESTRELLADA },
  'la-gran-ola': { animation: GRAN_OLA },
  'noche-sobre-el-rodano': { animation: RODANO },
  'terraza-de-cafe': { animation: TERRAZA },
  'astronauta-nubes-rosas': { animation: NUBES_ROSAS, image: '/images/animadas/astronauta-nubes-rosas.webp' },
  'astronauta-wormhole': { animation: WORMHOLE, image: '/images/animadas/astronauta-wormhole.webp', yaw: 0.85 },
  'astronauta-espacial': { animation: ESPACIAL, image: '/images/animadas/astronauta-espacial.webp', yaw: 0.62 },
  'geisha-pop-art': { animation: GEISHA, image: '/images/animadas/geisha-pop-art.webp', yaw: 0.85 },
  'estatua-bubblegum': { animation: ESTATUA, image: '/images/animadas/estatua-bubblegum.webp', yaw: 0.62 },
  'cyberpunk-rojo': { animation: CYBERPUNK, image: '/images/animadas/cyberpunk-rojo.webp', yaw: 0.85 },
  'mickey-money': { animation: MONEY, image: '/images/animadas/mickey-money.webp', yaw: 0.7 },
  'pato-millonario': { animation: PATO, image: '/images/animadas/pato-millonario.webp', yaw: 0.7 },
  ambition: { animation: AMBITION, image: '/images/animadas/ambition.webp', yaw: 0.7 },
  'mickey-grafiti': { animation: MICKEY, image: '/images/animadas/mickey-grafiti.webp', yaw: 0.7 },
  'llamada-al-cielo': { animation: LLAMADA, image: '/images/animadas/llamada-al-cielo.webp', yaw: 0.85 },
  'matias-rosa': { animation: MATIAS, image: '/images/animadas/matias-rosa.webp', yaw: 0.7 },
  'matias-banera': { animation: MATIAS_VERDE, image: '/images/animadas/matias-banera.webp', yaw: 0.85 },
  // Alicia se mueve con su video, igual que en la cámara: 4 px corrido a la derecha y con barras negras arriba y abajo.
  'alicia-lego': {
    animation: { superficie: 'bloques', relieve: 35, movimiento: 20, sonido: 'mecanico', volumen: 90, capas: [{ id: 'sueltas', tipo: 'bloques', nombre: 'Piezas sueltas', params: { cantidad: 60, alcance: 50 } }] },
    image: '/images/animadas/alicia-lego.webp', // de aquí salen los colores de las piezas sueltas
    video: { src: '/video/obras/alicia-lego.mp4', aspect: 2730 / 1536, videoFrame: { x: 4 / 720, y: 0, width: 1, height: 1 }, videoVisibleRange: [0.01, 0.99] },
    yaw: 0.85,
  },
};

// Lo que pasa cuando un juego se ve completo. Va encima de la animación de cada obra.
const JOINT = { 'rojo-japon': ROJO_JAPON, money: JUEGO_MONEY, 'van-gogh': NOCHES };

export const canAnimate = (slug) => Object.hasOwn(ANIMATIONS, slug);

const cleanOf = (slug) => limpiarAnimacion({ duracion: 12, ...ANIMATIONS[slug].animation });

/** Baja lo que lleva una obra, para que al pasar a ella no se espere. */
export const warm = (slug) => { if (ANIMATIONS[slug]?.image) loadImage(ANIMATIONS[slug].image).catch(() => {}); };

/** El elemento de video ya con su primer cuadro. Sin sonido: así el navegador lo deja arrancar solo. */
function loadVideo(src) {
  const video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto', src });
  return new Promise((resolve, reject) => {
    video.onloadeddata = () => resolve(video);
    video.onerror = () => reject(new Error('video'));
    // En iPhone, load() no baja imagen hasta que se reproduce. tick() la detiene si está en pausa.
    video.play().catch(() => {});
  });
}

// Igual que al imprimir: la imagen llena su cuadro y se recorta lo que sobra.
export function cropOf(image, { width, height }) {
  const own = image.naturalHeight / image.naturalWidth;
  const print = height / width;
  const w = Math.min(1, own / print);
  const h = Math.min(1, print / own);
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}

/** Arma un juego con el mismo código del taller: cada obra con su animación y encima lo que las une.
 *  `wall`: dónde y de qué medida está cada obra, si no es el acomodo de siempre. Va en el orden del juego.
 *  `works`: las obras ya armadas (`effect.works`) de este mismo juego, para no volver a hacerlas. */
export async function buildGame(id, wall, works) {
  const game = GAMES.find((g) => g.id === id);
  const { aspect, places, sizes = game.pieces.map((piece) => dimensionsOf(piece, defaultSize(piece))) } = wall ?? layoutOf(game);
  const images = await Promise.all(game.pieces.map((piece) => loadImage(ANIMATIONS[piece.slug].image ?? piece.image)));
  const crops = images.map((image, i) => cropOf(image, sizes[i]));
  // Lo que cruza de un cuadro a otro necesita verlos en una sola imagen; no se dibuja, así que basta chica.
  const sheet = Object.assign(document.createElement('canvas'), { width: 1024, height: Math.round(1024 * aspect) });
  const paint = sheet.getContext('2d');
  for (const [i, image] of images.entries()) {
    await breathe();
    const { naturalWidth: w, naturalHeight: h } = image;
    const c = crops[i];
    const p = places[i];
    paint.drawImage(image, c.x * w, c.y * h, c.w * w, c.h * h, p.x * sheet.width, (1 - p.y - p.h) * sheet.height, p.w * sheet.width, p.h * sheet.height);
  }
  const joint = JOINT[id];
  // La entrada del juego manda sobre la de cada obra, para que empiecen a la vez.
  const lead = joint.entrada === QUIETA.entrada ? {} : { entrada: joint.entrada };
  return {
    aspect,
    places,
    animation: joint,
    effect: await assemble({
      works,
      aspect,
      imagen: sheet,
      animacion: limpiarAnimacion({ ...QUIETA, duracion: joint.duracion, capas: joint.capas }),
      partes: images.map((image, i) => ({ imagen: image, animacion: limpiarAnimacion({ ...cleanOf(game.pieces[i].slug), ...lead }), lugar: places[i], recorte: crops[i] })),
    }),
  };
}

const WHOLE = [{ x: 0, y: 0, w: 1, h: 1 }];

export async function buildWork(slug, fallbackImage) {
  const { image: own, video: clip } = ANIMATIONS[slug];
  const animation = cleanOf(slug);
  const [image, video] = await Promise.all([loadImage(own ?? fallbackImage), clip && loadVideo(clip.src)]);
  if (video) return { aspect: clip.aspect, places: WHOLE, animation, image, video, effect: crearEfecto({ piece: clip, image, video, animacion: animation }) };
  const aspect = image.naturalHeight / image.naturalWidth;
  return { aspect, places: WHOLE, animation, image, effect: crearEfecto({ piece: { aspect }, image, animacion: animation }) };
}

async function loadImage(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

/** Deja la obra animada como si llevara un rato colgada: la entrada ya pasó y sigue donde está la imagen quieta. */
export function settle(effect, animation) {
  effect.play();
  const entrance = animation.entrada === 'pintar' ? 6.2 : 2;
  for (let t = 0; t < entrance; t += 0.1) effect.update(0.1);
  effect.tiempo = 0.01;
}

/** Hasta dónde se ve bien de lado, en radianes. */
export const yawOf = (slug) => ANIMATIONS[slug].yaw ?? 1.2;

/** El video sigue a la animación. Al terminar, el motor lo regresa al principio. */
export function syncVideo(video, playing) {
  if (!video || video.paused !== playing || (playing && video.ended)) return;
  if (playing) video.play().catch(() => {}); else video.pause();
}
