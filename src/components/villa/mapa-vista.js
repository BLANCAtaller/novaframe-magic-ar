/**
 * El mapa ilustrado del diario y el fondo del minimapa.
 *
 * La base es un retrato del mundo 3D de verdad, tomado desde arriba y guardado
 * como imagen (scripts/hornear-mapas.mjs). Encima se pintan aquí la orilla de
 * pergamino, la neblina de los lugares sin visitar, la rosa de los vientos y
 * el título.
 */

import { TAU } from './datos.js';

const fotosMapa = {};
/** La imagen de un mundo; avisa cuando ya se puede dibujar. */
export function fotoMapa(clave, alCargar) {
  let f = fotosMapa[clave];
  if (!f) {
    f = fotosMapa[clave] = new Image();
    f.src = globalThis.VILLA_ARTE?.[`mapa-${clave}`] || `/villa/mapas/${clave}.webp`;
  }
  if (f.complete && f.naturalWidth) { alCargar?.(f); return f; }
  if (alCargar) f.addEventListener('load', () => alCargar(f), { once: true });
  return null;
}

const TINTA_MAPA = {
  aldea: { neblina: ['#fff6e2', '#e9d3b4'], cinta: '#c8443f', sub: 'donde empieza el cuento' },
  hondo: { neblina: ['#dcefdc', '#9dbfae'], cinta: '#2f7d55', sub: 'los caminos se acuestan a dormir' },
  costa: { neblina: ['#ffffff', '#bfe3ea'], cinta: '#1f7fa8', sub: 'sigan la luz del faro' },
  medianoche: { neblina: ['#8f9fd0', '#3f4a80'], cinta: '#b8480f', sub: 'no suelten la luz' },
};
const dadoMapa = (n) => () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; };

/** Nube de cuento: bolas con sombra abajo y rizos de tinta. */
function nubeMapa(c, x, y, r, [clara, sombra], az) {
  const bolas = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * TAU + az() * 0.4, d = i < 9 ? 0.62 + az() * 0.2 : 0.15; return [x + Math.cos(a) * r * d * 1.15, y + Math.sin(a) * r * d * 0.8, r * (0.34 + az() * 0.16)]; });
  bolas.push([x, y, r * 0.62]);
  const capa = (dx, dy, k, color) => { c.fillStyle = color; for (const [a, b, q] of bolas) { c.beginPath(); c.arc(a + dx, b + dy, q * k, 0, TAU); c.fill(); } };
  c.save();
  c.globalAlpha = 0.28; capa(r * 0.06, r * 0.16, 1.02, '#2a1b2e');
  c.globalAlpha = 0.95; capa(0, 0, 1.05, sombra); capa(-r * 0.03, -r * 0.07, 0.94, clara);
  c.globalAlpha = 0.5; c.strokeStyle = sombra; c.lineWidth = r * 0.045; c.lineCap = 'round';
  for (const [a, b, q] of bolas.slice(0, 9)) { const g = az() * TAU; c.beginPath(); c.arc(a, b, q * 0.55, g, g + 2.6); c.stroke(); }
  c.restore();
}

function rosaVientos(c, x, y, r) {
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(42,27,46,0.3)'; c.beginPath(); c.arc(0, r * 0.08, r * 1.08, 0, TAU); c.fill();
  c.fillStyle = '#fdf3da'; c.strokeStyle = '#33191c'; c.lineWidth = r * 0.07; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = '#2f5fb3'; c.lineWidth = r * 0.06; c.setLineDash([r * 0.1, r * 0.13]); c.beginPath(); c.arc(0, 0, r * 0.84, 0, TAU); c.stroke(); c.setLineDash([]);
  for (const [n, l, a] of [[4, 0.45, Math.PI / 4], [4, 0.74, 0]]) for (let i = 0; i < n; i++) {
    c.save(); c.rotate(a + (i / n) * TAU);
    c.beginPath(); c.moveTo(0, -r * l); c.lineTo(r * 0.15, 0); c.lineTo(0, 0); c.closePath(); c.fillStyle = i || n * l < 2 ? '#33191c' : '#a82d2a'; c.fill();
    c.beginPath(); c.moveTo(0, -r * l); c.lineTo(-r * 0.15, 0); c.lineTo(0, 0); c.closePath(); c.fillStyle = i || n * l < 2 ? '#e0b15a' : '#f0605a'; c.fill();
    c.restore();
  }
  // En lugar de la N, una huellita.
  c.fillStyle = '#33191c'; c.beginPath(); c.ellipse(0, r * 0.03, r * 0.13, r * 0.1, 0, 0, TAU); c.fill();
  for (const [a, b] of [[-0.14, -0.08], [-0.05, -0.15], [0.05, -0.15], [0.14, -0.08]]) { c.beginPath(); c.arc(a * r, b * r, r * 0.045, 0, TAU); c.fill(); }
  c.restore();
}

function cintaTitulo(c, w, nombre, sub, color) {
  const k = w / 1000, cx = w / 2, y = 64 * k;
  c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `${46 * k}px Caprasimo, Georgia, serif`;
  const m = Math.max(c.measureText(nombre).width / 2 + 42 * k, 210 * k), h = 40 * k;
  const forma = (dx, dy, relleno, borde) => {
    c.fillStyle = relleno; c.beginPath();
    c.moveTo(cx - m + dx, y - h + dy); c.quadraticCurveTo(cx + dx, y - h - 14 * k + dy, cx + m + dx, y - h + dy);
    c.lineTo(cx + m + dx, y + h + dy); c.quadraticCurveTo(cx + dx, y + h - 14 * k + dy, cx - m + dx, y + h + dy); c.closePath(); c.fill();
    if (borde) { c.strokeStyle = '#33191c'; c.lineWidth = 5 * k; c.lineJoin = 'round'; c.stroke(); }
  };
  for (const l of [-1, 1]) {
    c.fillStyle = color; c.strokeStyle = '#33191c'; c.lineWidth = 5 * k; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(cx + l * (m - 26 * k), y - h + 20 * k); c.lineTo(cx + l * (m + 62 * k), y - h + 24 * k); c.lineTo(cx + l * (m + 36 * k), y + 16 * k); c.lineTo(cx + l * (m + 62 * k), y + h + 18 * k); c.lineTo(cx + l * (m - 26 * k), y + h + 14 * k); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgba(30,10,20,0.32)'; c.fill();
  }
  forma(0, 7 * k, 'rgba(42,27,46,0.35)'); forma(0, 0, color, true);
  c.fillStyle = '#fff6e2'; c.fillText(nombre, cx, y - 12 * k);
  c.font = `600 ${20 * k}px Fredoka, system-ui, sans-serif`; c.fillStyle = '#ffe9bd'; c.fillText(sub, cx, y + 21 * k);
  c.restore();
}

/** Orilla de pergamino rasgado con su marco de puntada. */
function orillaMapa(c, w) {
  const az = dadoMapa(41), k = w / 1000, n = 46, orilla = [];
  for (let l = 0; l < 4; l++) for (let i = 0; i < n; i++) { const v = i / n, d = (15 + az() * 11) * k, p = v * w; orilla.push(l === 0 ? [p, d] : l === 1 ? [w - d, p] : l === 2 ? [w - p, w - d] : [d, w - p]); }
  const g = c.createRadialGradient(w / 2, w / 2, w * 0.42, w / 2, w / 2, w * 0.74);
  g.addColorStop(0, 'rgba(120,70,30,0)'); g.addColorStop(1, 'rgba(96,52,24,0.62)');
  c.fillStyle = g; c.fillRect(0, 0, w, w);
  c.beginPath(); c.rect(0, 0, w, w); orilla.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
  c.fillStyle = '#f4e2bb'; c.fill('evenodd');
  c.strokeStyle = '#8a5a34'; c.lineWidth = 3.5 * k; c.beginPath(); orilla.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke();
}

/** `zonas`: [{ x, z, r, visitada }]; `lado`, metros que abarca el mapa. */
export function pintarMapaIlustrado(c, w, { clave, nombre, zonas, lado, foto }) {
  const T = TINTA_MAPA[clave] || TINTA_MAPA.aldea, px = (v) => ((v + lado / 2) / lado) * w, az = dadoMapa(23);
  if (foto) { c.imageSmoothingQuality = 'high'; c.drawImage(foto, 0, 0, w, w); }
  for (const z of zonas) if (!z.visitada) nubeMapa(c, px(z.x), px(z.z), ((z.r || 9) / lado) * w * 1.02, T.neblina, az);
  orillaMapa(c, w);
  rosaVientos(c, w * 0.905, w * 0.905, w * 0.062);
  cintaTitulo(c, w, nombre, T.sub, T.cinta);
}
