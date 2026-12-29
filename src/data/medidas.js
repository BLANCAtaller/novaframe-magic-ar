import { PRICE_LIST } from '../config/store.js';
import { dimensionsOf } from './catalog.js';

/** Cuánto puede cambiar la proporción: hasta una cuarta parte de la imagen queda fuera. Más
 *  que eso ya corta caras o cascos. `crop` avisa desde que el recorte se nota. */
const MAX_CROP = 0.28;
const NOTICED = 0.06;
const area = (size) => size.match(/\d+/g).map(Number).reduce((a, b) => a * b);

/**
 * Medidas de la lista de precios en las que se puede probar una obra en la pared.
 * `ready` es la que se compra ya; las demás se imprimen sobre pedido, y aquí solo se
 * muestran con su precio de lista: el carrito sigue aceptando únicamente `piece.sizes`.
 */
export function sizesToTry(piece) {
  if (piece.type === 'custom') return piece.sizes.map((size) => ({ size, price: PRICE_LIST[size], ready: true, crop: false }));
  const own = dimensionsOf(piece, piece.sizes[0]);
  const shape = Math.log(own.width / own.height);
  return Object.keys(PRICE_LIST)
    .map((size) => {
      const { width, height } = dimensionsOf(piece, size);
      const change = Math.abs(Math.log(width / height) - shape);
      return { size, price: PRICE_LIST[size], ready: piece.sizes.includes(size), change };
    })
    .filter((s) => s.ready || s.change < MAX_CROP)
    .sort((a, b) => area(a.size) - area(b.size))
    .map(({ change, ...s }) => ({ ...s, crop: !s.ready && change > NOTICED }));
}
