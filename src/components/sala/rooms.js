import { dimensionsOf } from '../../data/catalog.js';
import { PHOTO } from './escala.js';

/**
 * Las fotos de sala y su escala. Todo se mide en "puntos de foto": las tres son de
 * 1024 × 1024, así que un punto es un pixel del archivo original.
 *
 * Cómo se calibró cada una (medidas estimadas sobre la foto, no son un plano):
 *  - `pxPerCm` es la escala EN LA PARED, no en el mueble: lo que está adelante se ve
 *    más grande y, si se midiera ahí, los cuadros saldrían más grandes de lo que son.
 *  - Se comprueba con la altura del techo: tiene que dar una casa creíble (2.4 a 2.9 m).
 *  - `center` es el punto donde se cuelga el centro de la fila: a unos 150 cm del piso,
 *    centrado con el mueble.
 *  - `usableCm` es el ancho de pared libre a los lados de ese centro.
 */
export { PHOTO };

// Distancia focal en puntos. Sale de los dos puntos de fuga de la oficina (x = -659 por las
// juntas del muro, x = 1575 por los costados del escritorio): √(1171 × 1063) ≈ 1116.
export const FOCAL = 1116;

export const ROOMS = {
  sala: {
    id: 'sala',
    name: { es: 'Sala', en: 'Living room' },
    alt: { es: 'Sala con sofá gris y muro oscuro', en: 'Living room with a grey sofa and a dark wall' },
    photo: '/images/environments/sala_minimalista.webp',
    // Sofá de 2 cuerpos grande ≈ 220 cm: mide 646 px al frente (2.94 px/cm). El muro está
    // atrás; por la línea del piso (patas en y=868, muro en y=822) queda al 88% → 2.6 px/cm.
    // Comprobación: muro de 740 px de alto ÷ 2.6 = 285 cm.
    pxPerCm: 2.6,
    center: { x: 515, y: 420 },
    turn: 0,
    usableCm: 225,
    horizon: 480,
    focus: { x: 0.5, y: 0.42 },
    light: 0.94,
    shadow: { x: 5, y: 7 }, // la luz entra por el ventanal, a la izquierda
  },
  recamara: {
    id: 'recamara',
    name: { es: 'Recámara', en: 'Bedroom' },
    alt: { es: 'Recámara oscura con cama y lámpara encendida', en: 'Dark bedroom with a bed and a lit lamp' },
    photo: '/images/environments/recamara_oscura.webp',
    // Cabecera king ≈ 190 cm, pegada al muro: mide 450 px → 2.4 px/cm.
    // Comprobación: del cajillo al piso hay unos 655 px ÷ 2.4 = 273 cm.
    pxPerCm: 2.4,
    center: { x: 523, y: 372 },
    turn: 0,
    usableCm: 215, // a la izquierda estorba la lámpara de pared (x = 250)
    horizon: 480,
    focus: { x: 0.52, y: 0.3 },
    light: 0.84,
    shadow: { x: 2, y: 8 }, // la luz baja del cajillo del techo
  },
  oficina: {
    id: 'oficina',
    name: { es: 'Oficina', en: 'Office' },
    alt: { es: 'Oficina con muro de concreto y escritorio de madera', en: 'Office with a concrete wall and a wooden desk' },
    photo: '/images/environments/oficina_industrial.webp',
    // Muro en perspectiva. Escritorio ≈ 75 cm de alto: en su orilla de atrás mide 180 px
    // (2.4 px/cm), y con eso cada panel de concreto da 97 cm entre juntas. En x = 600 el
    // panel mide 292 px → 3.0 px/cm. El giro sale de los mismos puntos de fuga: 43.6°.
    // Comprobación: el escritorio completo da ≈ 217 cm de largo.
    pxPerCm: 3.0,
    center: { x: 610, y: 385 },
    turn: -43.6,
    usableCm: 230,
    horizon: 540,
    focus: { x: 0.92, y: 0.3 },
    light: 0.9,
    shadow: { x: 4, y: 7 },
  },
  // Estas dos no son fotos: se retratan desde el propio cuarto en 3D con la cámara a 4.29 m del muro
  // y 135 cm del piso, así que su escala es exacta (1116 ÷ 429 = 2.6 px/cm). Ver scripts/salas3d/retrato.md.
  comedor: {
    id: 'comedor',
    name: { es: 'Comedor', en: 'Dining room' },
    alt: { es: 'Comedor con aparador de madera y mesa puesta', en: 'Dining room with a wooden sideboard and a set table' },
    photo: '/images/environments/comedor.webp',
    pxPerCm: 2.6,
    center: { x: 512, y: 441 },
    turn: 0,
    usableCm: 230,
    horizon: 480,
    focus: { x: 0.5, y: 0.42 },
    light: 0.94,
    shadow: { x: 5, y: 7 },
  },
  cafe: {
    id: 'cafe',
    name: { es: 'Cafetería', en: 'Café' },
    alt: { es: 'Cafetería con banca corrida y mesas redondas', en: 'Café with a long bench and round tables' },
    photo: '/images/environments/cafeteria.webp',
    pxPerCm: 2.6,
    center: { x: 512, y: 441 },
    turn: 0,
    usableCm: 230,
    horizon: 480,
    focus: { x: 0.5, y: 0.42 },
    light: 0.94,
    shadow: { x: 4, y: 7 },
  },
};

export const ROOM_LIST = Object.values(ROOMS);
/** Las salas de muestra también existen modeladas en 3D; la pared del cliente es solo su foto. */
export const isModeled = (room) => Object.hasOwn(ROOMS, room.id);
export const getRoom = (id) => ROOMS[id] ?? ROOMS.sala;

/** Separación entre cuadros. Fija, para que la fila siempre se lea a escala. */
export const GAP_CM = 12;
/** Grosor con el que se dibuja el bastidor. Solo es visual: no se promete como medida. */
export const DEPTH_CM = 3;

/** Acomoda las piezas en una fila centrada. Las `x` son el centro de cada una, en cm. */
export function layoutRow(items) {
  const sized = items.map((item) => ({ ...item, ...dimensionsOf(item.piece, item.size) }));
  const total = sized.reduce((sum, i) => sum + i.width, 0) + GAP_CM * Math.max(0, sized.length - 1);
  let cursor = -total / 2;
  const placed = sized.map((item) => {
    const x = cursor + item.width / 2;
    cursor += item.width + GAP_CM;
    return { ...item, x };
  });
  return { placed, width: total, height: Math.max(0, ...sized.map((i) => i.height)) };
}

export const fitsInRoom = (items, room) => layoutRow(items).width <= room.usableCm;

/** Punto de la pared (cm desde el centro, y hacia arriba) → punto de la foto (0 a 1). */
export function wallToPhoto(room, xCm, yCm) {
  const a = (Math.abs(room.turn) * Math.PI) / 180;
  const t = xCm * room.pxPerCm;
  const scale = FOCAL / (FOCAL - t * Math.sin(a));
  const cx = PHOTO / 2;
  const x = cx + (room.center.x - cx + t * Math.cos(a)) * scale;
  const y = room.horizon + (room.center.y - room.horizon - yCm * room.pxPerCm) * scale;
  return { x: x / PHOTO, y: y / PHOTO };
}
