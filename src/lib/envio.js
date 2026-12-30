/** Qué entrega toca según el código postal. Todo se resuelve en el teléfono: no se consulta a nadie. */

const digits = (cp) => String(cp ?? '').trim();

/** Los códigos de México van del 01000 al 99999. */
export const isPostalCode = (cp) => /^\d{5}$/.test(digits(cp)) && Number(digits(cp)) >= 1000;

/**
 * 'city' = ciudad de Chihuahua, entrega gratis. 'nearby' = otra localidad del mismo municipio
 * (316xx: ejidos y rancherías), donde hay que preguntar. 'mexico' = el resto.
 * Los rangos salen del listado de códigos del municipio: los urbanos van del 31000 al 31470
 * y los rurales del 31620 al 31633 (consultado el 29-dic-2026).
 */
export function zoneOf(cp) {
  if (!isPostalCode(cp)) return null;
  const n = Number(digits(cp));
  if (n >= 31000 && n <= 31499) return 'city';
  if (n >= 31600 && n <= 31699) return 'nearby';
  return 'mexico';
}

export const deliveryFor = (zone) => (zone === 'city' ? 'home' : 'shipping');
