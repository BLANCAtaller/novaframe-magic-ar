/**
 * Lo que el cliente decide sobre su propia foto: el estilo y en cuántos cuadros se parte.
 * Aquí solo están los nombres y las reglas; el dibujo vive en components/obras/arte.js.
 */
export const STYLES = [
  { id: 'none', es: 'Tal cual', en: 'As is' },
  { id: 'oleo', es: 'Pintura', en: 'Painting' },
  { id: 'comic', es: 'Cómic', en: 'Comic' },
  { id: 'neon', es: 'Neón', en: 'Neon' },
  { id: 'pop', es: 'Pop de cuatro', en: 'Pop in four' },
  { id: 'bn', es: 'Blanco y negro', en: 'Black and white' },
];

export const styleOf = (id) => (id === 'none' ? null : STYLES.find((s) => s.id === id) ?? null);

/** Una foto partida ocupa tres cuadros de la misma medida y cuesta lo que cuestan tres. */
export const SPLIT = 3;

/** Cuadros que hay que imprimir, enmarcar y mandar por cada unidad del renglón. */
export const piecesIn = (line) => (line?.panels === SPLIT ? SPLIT : 1);

/** Nombre corto que une el renglón con su foto: sale en el pedido y en el archivo que manda el cliente. */
export const newPhotoId = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');

/** Deja solo lo que se puede pedir. */
export function cleanPhoto(line) {
  const clean = {};
  if (styleOf(line?.style)) clean.style = line.style;
  if (line?.panels === SPLIT) clean.panels = SPLIT;
  if (/^[A-Z2-9]{4}$/.test(line?.photo)) clean.photo = line.photo;
  return clean;
}
