/** Barras de una onda de sonido que siempre sale igual para la misma canción. Es un dibujo: no lee el audio. */
export function waveOf(text, count = 44) {
  let seed = 2166136261;
  for (const char of text || 'novaframe') seed = Math.imul(seed ^ char.codePointAt(0), 16777619) >>> 0;
  return Array.from({ length: count }, (_, i) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const envelope = Math.sin((Math.PI * (i + 0.5)) / count);
    return Math.round((0.16 + envelope * (0.3 + 0.54 * (seed / 2 ** 32))) * 100) / 100;
  });
}

/** El enlace de la canción, solo si es una dirección web de verdad. Cualquier otro texto es su nombre. */
export function songLink(text) {
  try {
    const url = new URL(String(text).trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}
