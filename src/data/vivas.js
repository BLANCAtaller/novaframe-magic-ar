import { CAMERA } from '../config/store.js';

/** Cuánto más grande que la obra es su video, por lado: ahí cae lo que se sale del cuadro. */
export const MARGIN = 1.36;

// Grabaciones de las animaciones aprobadas del taller (scripts/grabar-animaciones.cjs).
// `aspect` es ancho entre alto, igual para la obra y para su video.
const CLIPS = {
  'la-noche-estrellada': { src: '/video/obras/la-noche-estrellada.mp4', aspect: 1500 / 1200 },
  'la-gran-ola': { src: '/video/obras/la-gran-ola.mp4', aspect: 1600 / 1088 },
  'noche-sobre-el-rodano': { src: '/video/obras/noche-sobre-el-rodano.mp4', aspect: 1500 / 1163 },
  'terraza-de-cafe': { src: '/video/obras/terraza-de-cafe.mp4', aspect: 1196 / 1500 },
};

/** El video de una obra, solo si la cámara publicada la reconoce: enseñar movimiento en otra sería prometerlo. */
export const clipOf = (slug) => (CAMERA.live && CAMERA.pieces.some((piece) => piece.slug === slug) ? CLIPS[slug] ?? null : null);
