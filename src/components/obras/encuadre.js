import { CUSTOM_PIECE, dimensionsOf } from '../../data/catalog.js';

/** Cuentas de la foto del cliente, sin pantalla (tests/foto-arte.test.mjs). */

/** Pedazo de la foto que entra en el cuadro, en píxeles originales. */
export function cropOf(photo, { width, height }, { x, y, zoom }) {
  const ratio = width / height;
  const w = Math.min(photo.width, photo.height * ratio) / zoom;
  const h = w / ratio;
  return { x: x * (photo.width - w), y: y * (photo.height - h), width: w, height: h };
}

/** Píxeles de la foto por cada pulgada impresa. */
export const ppiOf = (crop, { width }) => Math.round(crop.width / (width / 2.54));

/** Cuántos bastan. Un cuadro grande se mira de más lejos, por eso pide menos. */
export const ppiGoal = ({ width, height }) => (
  Math.max(width, height) > 90 ? { good: 100, min: 70 } : { good: 150, min: 100 }
);

/** Lo que cubre la foto: un cuadro, o tres en fila. El hueco entre ellos no se descuenta de la imagen. */
export function areaOf({ size, landscape, panels = 1 }) {
  const { width, height } = dimensionsOf({ ...CUSTOM_PIECE, landscape }, size);
  return { width: width * panels, height };
}

/**
 * El pop en tres cuadros no parte la foto: la repite entera, cada vez en otros colores.
 * Partirla cortaría las caras a la mitad. Devuelve cuántas veces se repite a lo ancho.
 */
export const repeatsOf = (style, panels) => (style === 'pop' ? panels : 1);

/** 'good' se ve nítida de cerca, 'fair' a distancia normal, 'low' se notan los cuadritos. */
export function qualityOf(photo, { size, landscape, panels, position }) {
  const area = areaOf({ size, landscape, panels });
  const ppi = ppiOf(cropOf(photo, area, position), area);
  // La distancia a la que se mira depende de cada cuadro, no de los tres juntos.
  const goal = ppiGoal(areaOf({ size, landscape }));
  return { ppi, goal, level: ppi >= goal.good ? 'good' : ppi >= goal.min ? 'fair' : 'low' };
}

const cm2 = (size) => { const { width, height } = areaOf({ size }); return width * height; };

/** La medida más grande en la que la foto se ve nítida; si ninguna llega, la más grande aceptable. */
export function bestSize(photo, options) {
  const sizes = [...CUSTOM_PIECE.sizes].sort((a, b) => cm2(b) - cm2(a));
  const level = (size) => qualityOf(photo, { ...options, size }).level;
  return sizes.find((s) => level(s) === 'good') ?? sizes.find((s) => level(s) === 'fair') ?? null;
}

/** El recorte repartido en cuadros iguales, de izquierda a derecha. */
export const splitCrop = (crop, panels) => Array.from({ length: panels }, (_, i) => ({
  ...crop, width: crop.width / panels, x: crop.x + (crop.width / panels) * i,
}));
