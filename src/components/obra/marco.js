import { frameOf } from '@/config/acabados';

/** Perfil de la moldura, de la orilla del cuadro hacia afuera: labio, bisel, lomo y canto. */
const PROFILE = [-0.6, -0.25, 0.1, 0.38, 0.5, 0.3, 0.12, 0, -0.12, -0.32, -0.6];

/** Aclara (n > 0) u oscurece (n < 0) un color. */
function shade(hex, n) {
  const target = n > 0 ? 255 : 0;
  const k = Math.abs(n);
  const parts = [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + target * k));
  return `rgb(${parts.join(',')})`;
}

/**
 * Marco dibujado con sombras: sirve sobre cualquier cuadro sin cambiar su tamaño ni taparlo.
 * `unit(n)` convierte el paso n (de 1 a 11) a una medida de CSS.
 */
export function frameShadow(id, unit = (n) => `${n * 1.4}px`) {
  const frame = frameOf(id);
  if (!frame) return '';
  return PROFILE.map((n, i) => `0 0 0 ${unit(i + 1)} ${shade(frame.color, n)}`).join(', ');
}

/** Estilo y clase de un cuadro con su marco y su luz. `rest` es la sombra que ya tenía. */
export function finishOf({ frame, light }, rest, unit) {
  const lit = light && light !== 'none';
  const glow = '0 0 34px 16px var(--led), 0 0 120px 46px color-mix(in srgb, var(--led) 60%, transparent)';
  return {
    className: lit ? `led led-${light}` : '',
    style: { boxShadow: [frameShadow(frame, unit), lit && glow, rest].filter(Boolean).join(', ') },
  };
}
