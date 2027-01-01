export { cropOf } from './encuadre';

/** Todo lo de la foto del cliente ocurre en su dispositivo: aquí no hay red. */

// Con esto alcanza para verla nítida en pantalla sin llenar la memoria del teléfono.
const MAX_SIDE = 1800;
const HEIC = /hei[cf]/i;

export function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => (img.naturalWidth ? resolve(img) : reject(new Error('sin medidas')));
    img.onerror = reject;
    img.src = url;
  });
}

export const toBlob = (canvas, quality = 0.9) => new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', quality); });
export const toUrl = async (canvas) => { const blob = await toBlob(canvas); return blob && URL.createObjectURL(blob); };

export function draw(source, crop, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d');
  // Un PNG transparente saldría con fondo negro al pasarlo a JPG.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/**
 * Abre la foto y la deja ligera para la pantalla. `width` y `height` son los
 * píxeles originales, que son los que cuentan para la impresión; `file` es la original intacta,
 * para preparar el archivo que se imprime.
 * Lanza un error con `code`: 'not-image', 'heic' o 'unreadable'.
 */
export async function openPhoto(file) {
  const isHeic = HEIC.test(file.type) || /\.hei[cf]$/i.test(file.name);
  if (!isHeic && !file.type.startsWith('image/')) throw Object.assign(new Error('no es imagen'), { code: 'not-image' });

  const original = URL.createObjectURL(file);
  let img;
  try {
    img = await loadImage(original);
  } catch {
    URL.revokeObjectURL(original);
    throw Object.assign(new Error('no se pudo abrir'), { code: isHeic ? 'heic' : 'unreadable' });
  }

  const { naturalWidth: width, naturalHeight: height } = img;
  const scale = MAX_SIDE / Math.max(width, height);
  if (scale >= 1) return { url: original, width, height, file };

  const small = await toUrl(draw(img, { x: 0, y: 0, width, height }, width * scale, height * scale));
  // Si el teléfono no pudo reducirla, se usa la original.
  if (!small) return { url: original, width, height, file };
  URL.revokeObjectURL(original);
  return { url: small, width, height, file };
}

/** Recorte ya hecho, para la sala y para guardarlo como muestra. */
export async function cropToUrl(photo, crop) {
  const img = await loadImage(photo.url);
  const k = img.naturalWidth / photo.width;
  const area = { x: crop.x * k, y: crop.y * k, width: crop.width * k, height: crop.height * k };
  const fit = Math.min(1, 1400 / Math.max(area.width, area.height));
  return toUrl(draw(img, area, area.width * fit, area.height * fit));
}
