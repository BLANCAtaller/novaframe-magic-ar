export const PHOTO = 1024; // lado de toda foto de sala, en puntos (ver rooms.js)

/**
 * Convierte la foto del cliente en una sala como las de rooms.js.
 * `ajuste` va de 0 a 1 sobre la foto cuadrada: `a` y `b` son las orillas de algo que el
 * cliente midió (`cm`), y `x`, `y` el punto donde se cuelga el centro de la fila.
 */
export function roomFromPhoto(photo, { a, b, cm, x, y }) {
  const pxPerCm = (Math.abs(b - a) * PHOTO) / cm;
  // Se cuelga centrado en el punto: lo libre es el doble del lado más corto.
  const usableCm = (2 * Math.min(x, 1 - x) * PHOTO) / pxPerCm;
  return {
    id: 'mia',
    name: { es: 'Tu pared', en: 'Your wall' },
    alt: { es: 'Foto de tu pared', en: 'Photo of your wall' },
    photo,
    pxPerCm,
    center: { x: x * PHOTO, y: y * PHOTO },
    turn: 0,
    usableCm: usableCm * 0.98,
    horizon: PHOTO / 2,
    focus: { x, y },
    light: 0.95,
    shadow: { x: 3, y: 7 },
  };
}

export const MIN_GAP = 0.04; // con las líneas casi juntas, un dedo de error cambia toda la escala
export const LIMITS_CM = { min: 5, max: 500 };

/** Los centímetros como los escribe la gente ("80", "27,9 cm"), o null si no sirven. */
export function parseCm(text) {
  const match = String(text).trim().replace(',', '.').match(/^(\d+(?:\.\d+)?)\s*(?:cm)?$/i);
  const cm = match ? Number(match[1]) : NaN;
  return cm >= LIMITS_CM.min && cm <= LIMITS_CM.max ? cm : null;
}
