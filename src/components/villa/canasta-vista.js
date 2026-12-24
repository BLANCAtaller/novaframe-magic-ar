/**
 * Vista de "La Canasta de la Abuelita": tablero en un canvas y marcadores en DOM.
 *
 * Las reglas viven en canasta.js. Aquí cada jugada llega como lista de pasos y
 * se anima uno tras otro con un reloj propio, sin promesas, para que las pruebas
 * puedan adelantarlo. Con «Movimiento reducido» no hay sacudidas, rebotes ni
 * piezas voladoras; lo que se entiende por el dibujo se conserva.
 */

import {
  COLS_CANASTA, FILAS_CANASTA, PIEZAS_CANASTA, ESP_CANASTA, nivelCanasta, crearCanasta, jugarCanasta, valeJugada, vecinasCanasta, mejorJugada,
} from './canasta.js';

// ───────────────────────── Calcomanías ───────────────────────────
// Cada dibujo se hace en una casilla de 100 x 100 con el centro en 0,0.
const TINTA_CN = '#1d1526', TAU_CN = Math.PI * 2;

/** Cuadro con esquinas redondas, como trazo suelto. */
function cajaCn(x, y, w, h, r) {
  const p = new Path2D();
  p.moveTo(x + r, y);
  p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r);
  p.closePath();
  return p;
}
function redondoCn(x, y, rx, ry = rx, giro = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, giro, 0, TAU_CN); return p; }
function trazoCn(g, d, color, ancho) { g.strokeStyle = color; g.lineWidth = ancho; g.stroke(typeof d === 'string' ? new Path2D(d) : d); }
function degradadoCn(g, alto, bajo, r = 42) { const d = g.createRadialGradient(-14, -18, 4, 0, 0, r * 1.25); d.addColorStop(0, alto); d.addColorStop(1, bajo); return d; }

/** Silueta de calcomanía: sombra, orilla blanca, tinta y relleno. */
function siluetaCn(g, forma, relleno) {
  g.save(); g.translate(0, 4.5); trazoCn(g, forma, 'rgba(6,18,28,.38)', 13); g.restore();
  trazoCn(g, forma, '#fffaf0', 13);
  trazoCn(g, forma, TINTA_CN, 7);
  g.fillStyle = relleno; g.fill(forma);
}
function brilloCn(g, x, y, rx, ry, giro, a = 0.75) { g.fillStyle = `rgba(255,255,255,${a})`; g.fill(redondoCn(x, y, rx, ry, giro)); }
function dentroCn(g, forma, f) { g.save(); g.clip(forma); f(); g.restore(); }

function estrellaCn(r1, r2, suave) {
  // Cinco picos con puntas redondeadas.
  const L = Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? r2 : r1; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const p = new Path2D();
  p.moveTo((L[9][0] + L[0][0]) / 2, (L[9][1] + L[0][1]) / 2);
  L.forEach((q, k) => { const s = L[(k + 1) % 10]; p.arcTo(q[0], q[1], (q[0] + s[0]) / 2, (q[1] + s[1]) / 2, k % 2 ? suave * 0.5 : suave); p.lineTo((q[0] + s[0]) / 2, (q[1] + s[1]) / 2); });
  p.closePath();
  return p;
}

const PINTORES_CN = {
  madeja(g) {
    trazoCn(g, 'M20 30C34 44 44 34 38 26', '#fffaf0', 14); trazoCn(g, 'M20 30C34 44 44 34 38 26', TINTA_CN, 9);
    const f = redondoCn(-2, -2, 36);
    siluetaCn(g, f, degradadoCn(g, '#ffa3c6', '#f0528f'));
    dentroCn(g, f, () => {
      for (const d of ['M-40 -16C-18 -34 12 -34 32 -18', 'M-42 -4C-18 -24 16 -24 38 -6', 'M-42 9C-18 -12 16 -12 38 8']) trazoCn(g, d, '#c92f6e', 3.4);
      for (const d of ['M-22 34C-26 16 -8 4 6 -4', 'M-8 38C-12 20 4 10 20 2', 'M8 36C6 24 16 16 32 12']) { trazoCn(g, d, '#f0528f', 8); trazoCn(g, d, '#c92f6e', 3.4); }
      trazoCn(g, 'M-34 -11C-16 -27 12 -28 30 -13', '#ffd0e1', 2.6);
    });
    trazoCn(g, 'M20 30C34 44 44 34 38 26', '#ff7fae', 4.4);
    brilloCn(g, -17, -21, 8, 4.6, -0.6);
  },
  hueso(g) {
    g.save(); g.rotate(-0.72);
    const f = new Path2D();
    f.addPath(cajaCn(-26, -11, 52, 22, 6));
    for (const [x, y] of [[-29, -11], [-29, 11], [29, -11], [29, 11]]) f.addPath(redondoCn(x, y, 13.5));
    const d = g.createLinearGradient(0, -24, 0, 24); d.addColorStop(0, '#fffdf2'); d.addColorStop(0.55, '#ffeec6'); d.addColorStop(1, '#e8bf7c');
    siluetaCn(g, f, d);
    trazoCn(g, 'M-18 7H16', 'rgba(176,122,54,.55)', 3.4);
    trazoCn(g, 'M-38 14C-34 19 -28 20 -23 17M23 17C28 20 34 19 38 14', 'rgba(176,122,54,.55)', 3);
    brilloCn(g, -31, -15, 6, 3.6, -0.3, 0.95); trazoCn(g, 'M-14 -5.5H12', '#fff', 4);
    g.restore();
  },
  galleta(g) {
    const f = estrellaCn(47, 27, 9);
    g.save(); g.translate(0, 3);
    siluetaCn(g, f, degradadoCn(g, '#e8a65c', '#b0662b'));
    dentroCn(g, f, () => trazoCn(g, f, 'rgba(110,56,16,.5)', 9));
    for (const [x, y, r, a] of [[-10, -8, 5.6, 0.4], [11, -4, 5, 1.2], [-3, 12, 5.4, 2], [16, 15, 4, 0.2], [-19, 17, 4, 1], [1, -25, 4, 0.6]]) { g.fillStyle = '#4a220e'; g.fill(redondoCn(x, y, r, r * 0.78, a)); g.fillStyle = '#8a4a24'; g.fill(redondoCn(x - 1.4, y - 1.4, r * 0.35)); }
    brilloCn(g, -23, -12, 6.5, 3, 0.15, 0.6); brilloCn(g, -8, -27, 2.6, 5, 0.35, 0.6);
    g.restore();
  },
  boton(g) {
    const f = cajaCn(-35, -35, 70, 70, 19);
    siluetaCn(g, f, degradadoCn(g, '#76b8ff', '#2467d8', 50));
    const h = cajaCn(-25, -25, 50, 50, 14);
    trazoCn(g, h, '#1a4fb0', 4); g.save(); g.translate(0, 2.6); trazoCn(g, h, 'rgba(180,220,255,.65)', 2); g.restore();
    for (const [x, y] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) { g.fillStyle = '#0f2f73'; g.fill(redondoCn(x, y, 5.6)); }
    trazoCn(g, 'M-10 -10L10 10M10 -10L-10 10', '#ffc94d', 5); trazoCn(g, 'M-10 -10L10 10M10 -10L-10 10', '#fff0b8', 1.6);
    brilloCn(g, -22, -29, 9, 2.8, -0.1);
  },
  hongo(g) {
    const pie = new Path2D('M-14 4C-12 18 -17 28 -17 34C-17 41 17 41 17 34C17 28 12 18 14 4Z'), gorro = new Path2D('M-42 8C-44 -20 -24 -40 0 -40C24 -40 44 -20 42 8C41 15 -41 15 -42 8Z');
    siluetaCn(g, pie, '#ffe9c9');
    dentroCn(g, pie, () => { g.fillStyle = 'rgba(190,120,60,.4)'; g.fillRect(-20, 4, 40, 15); g.fillStyle = 'rgba(190,120,60,.28)'; g.fillRect(6, 4, 14, 40); });
    siluetaCn(g, gorro, degradadoCn(g, '#ff7a63', '#d9281f', 44));
    // El pie vuelve a taparse solo por abajo del gorro.
    dentroCn(g, gorro, () => {
      g.fillStyle = 'rgba(120,8,16,.35)'; g.fill(new Path2D('M-46 4C-20 12 20 12 46 4V20H-46Z'));
      g.fillStyle = '#fff6e4'; for (const [x, y, a, b, r] of [[-3, -23, 9.5, 8, 0], [-26, -8, 7.5, 8.5, 0.4], [21, -11, 9, 8.5, -0.3], [2, -1, 5, 4.4, 0], [37, 3, 5, 6, 0]]) g.fill(redondoCn(x, y, a, b, r));
    });
    g.fillStyle = TINTA_CN; g.fill(redondoCn(-6, 23, 2.6, 3.4)); g.fill(redondoCn(6, 23, 2.6, 3.4)); trazoCn(g, 'M-3 29.5Q0 32 3 29.5', TINTA_CN, 2);
    brilloCn(g, -20, -26, 7, 3.6, -0.75);
  },
  pescado(g) {
    const f = new Path2D('M-41 1C-32 -21 -6 -28 15 -8C22 -14 31 -23 40 -23C45 -23 38 -8 35 1C38 11 45 26 40 26C31 26 22 17 15 11C-6 31 -32 23 -41 1Z');
    const aleta = new Path2D('M-14 -17C-10 -33 6 -36 13 -31C11 -22 9 -16 5 -12Z');
    siluetaCn(g, aleta, '#3f9f45');
    siluetaCn(g, f, degradadoCn(g, '#a9ee86', '#3fae4c'));
    dentroCn(g, f, () => {
      g.fillStyle = 'rgba(240,255,200,.75)'; g.fill(new Path2D('M-44 5C-26 12 -4 14 14 8C2 34 -30 32 -44 5Z'));
      for (const d of ['M-9 -12Q-3 -5 -9 2', 'M1 -13Q7 -5 1 3', 'M-4 3Q2 9 -4 14', 'M7 -4Q12 1 8 7']) trazoCn(g, d, '#2c8a3d', 3);
      trazoCn(g, 'M24 -8L36 -15M23 1.5H34M24 11L36 18', '#2c8a3d', 3);
    });
    g.fillStyle = '#fff'; g.fill(redondoCn(-24, -4, 7)); trazoCn(g, redondoCn(-24, -4, 7), TINTA_CN, 2.4); g.fillStyle = TINTA_CN; g.fill(redondoCn(-25, -3.4, 3.8)); g.fillStyle = '#fff'; g.fill(redondoCn(-26.4, -5, 1.4));
    trazoCn(g, 'M-37 7Q-32 10 -28 8', TINTA_CN, 2.4);
    brilloCn(g, -12, -17, 8, 3, -0.15, 0.7);
  },
};

function agujaCn(g) {
  // Aguja acostada, con flechitas en las puntas para decir hacia dónde limpia.
  const f = new Path2D('M-49 0L-34 -5.5H38C48 -5.5 48 5.5 38 5.5H-34Z');
  trazoCn(g, f, '#fffaf0', 12); trazoCn(g, f, TINTA_CN, 6.5);
  const d = g.createLinearGradient(0, -6, 0, 6); d.addColorStop(0, '#fff'); d.addColorStop(0.5, '#ffdf7e'); d.addColorStop(1, '#d08a1c');
  g.fillStyle = d; g.fill(f);
  trazoCn(g, 'M33 0H40', TINTA_CN, 3.6);
}
function pintarFicha(g, tipo, esp) {
  g.lineCap = g.lineJoin = 'round';
  const pieza = tipo >= 0 ? PINTORES_CN[PIEZAS_CANASTA[tipo].clave] : null;
  if (!esp) { g.scale(0.96, 0.96); pieza(g); return; }
  if (esp === ESP_CANASTA.abuelita) {
    for (const s of [-1, 1]) { g.save(); g.rotate(s * 0.72); trazoCn(g, 'M0 -47V40', '#fffaf0', 14); trazoCn(g, 'M0 -47V40', TINTA_CN, 9); trazoCn(g, 'M0 -44V40', '#ffc94d', 4.4); g.fillStyle = s > 0 ? '#d9276f' : '#2446a6'; const b = redondoCn(0, -44, 6); trazoCn(g, b, TINTA_CN, 4); g.fill(b); g.restore(); }
    const f = redondoCn(0, 3, 35);
    siluetaCn(g, f, '#ff6fa3');
    dentroCn(g, f, () => {
      ['#ffb52e', '#fff0c2', '#2fb6a8', '#3c8df0', '#ee4338', '#ff8fb8', '#5fcb5a'].forEach((c, k) => trazoCn(g, `M-44 ${-28 + k * 10}C-16 ${-50 + k * 10} 16 ${-46 + k * 10} 44 ${-22 + k * 10}`, c, 9));
      for (let k = 0; k < 8; k++) trazoCn(g, `M-44 ${-33 + k * 10}C-16 ${-55 + k * 10} 16 ${-51 + k * 10} 44 ${-27 + k * 10}`, 'rgba(29,21,38,.45)', 1.8);
    });
    // Los lentes de la Abuelita.
    trazoCn(g, 'M-4.5 7Q0 3.5 4.5 7', TINTA_CN, 6);
    for (const s of [-1, 1]) { const l = redondoCn(s * 14, 8, 10.5); g.fillStyle = 'rgba(235,250,255,.95)'; g.fill(l); trazoCn(g, l, TINTA_CN, 6.4); trazoCn(g, l, '#ffc94d', 2.8); g.fillStyle = TINTA_CN; g.fill(redondoCn(s * 13, 9, 4)); g.fillStyle = '#fff'; g.fill(redondoCn(s * 13 - 1.5, 7.4, 1.4)); }
    trazoCn(g, 'M-4.5 7Q0 3.5 4.5 7', '#ffc94d', 2.4);
    trazoCn(g, 'M-5 24Q0 28 5 24', TINTA_CN, 2.6);
    brilloCn(g, -15, -20, 8, 4, -0.5, 0.7);
    return;
  }
  const color = PIEZAS_CANASTA[tipo].color;
  if (esp === ESP_CANASTA.bomba) {
    // Pompón de estambre con mecha encendida.
    trazoCn(g, 'M24 -28C30 -42 40 -40 42 -33', '#fffaf0', 12); trazoCn(g, 'M24 -28C30 -42 40 -40 42 -33', TINTA_CN, 7); trazoCn(g, 'M24 -28C30 -42 40 -40 42 -33', '#ffe9bd', 2.8);
    const f = new Path2D();
    for (let k = 0; k <= 14; k++) { const a = (k / 14) * TAU_CN, b = ((k - 0.5) / 14) * TAU_CN; if (!k) f.moveTo(37, 3); else f.quadraticCurveTo(Math.cos(b) * 48, 3 + Math.sin(b) * 48, Math.cos(a) * 37, 3 + Math.sin(a) * 37); }
    f.closePath();
    siluetaCn(g, f, color);
    dentroCn(g, f, () => { g.fillStyle = 'rgba(29,21,38,.34)'; g.fillRect(-50, -50, 100, 110); for (let k = 0; k < 28; k++) { const a = (k / 28) * TAU_CN; trazoCn(g, `M${Math.cos(a) * 28} ${3 + Math.sin(a) * 28}L${Math.cos(a + 0.08) * 43} ${3 + Math.sin(a + 0.08) * 43}`, k % 2 ? color : 'rgba(255,255,255,.55)', 3.4); } });
    g.fillStyle = 'rgba(255,250,240,.92)'; g.fill(redondoCn(0, 3, 27));
    g.save(); g.translate(0, 3); g.scale(0.58, 0.58); pieza(g); g.restore();
    const ch = estrellaCn(12, 5, 1); g.save(); g.translate(42, -34); trazoCn(g, ch, TINTA_CN, 4); g.fillStyle = '#ffc94d'; g.fill(ch); g.fillStyle = '#fff'; g.fill(redondoCn(0, 0, 3)); g.restore();
    return;
  }
  // Agujas: la pieza chica al centro, atravesada.
  g.save(); if (esp === ESP_CANASTA.columna) g.rotate(Math.PI / 2);
  const halo = cajaCn(-47, -25, 94, 50, 24); g.fillStyle = 'rgba(255,240,190,.38)'; g.fill(halo); trazoCn(g, halo, 'rgba(255,250,225,.95)', 3);
  agujaCn(g);
  g.restore();
  g.save(); g.scale(0.72, 0.72); pieza(g); g.restore();
}

function pintarEnredo(g, capas) {
  g.lineCap = g.lineJoin = 'round';
  const f = cajaCn(-44, -44, 88, 88, 24);
  if (capas > 1) { siluetaCn(g, f, '#3d1a66'); } else { g.fillStyle = 'rgba(52,20,88,.62)'; g.fill(f); }
  const hilos = ['M-40 -20C-10 -48 26 -34 38 -10S14 44 -14 32S-44 2 -18 -12S30 -4 24 16', 'M-34 30C-40 -6 -14 -42 14 -36S46 18 20 34S-26 24 -28 4', 'M-38 8C-14 28 24 34 40 6', 'M-20 -40C-28 -6 0 26 34 34'];
  const usar = capas > 1 ? hilos : hilos.slice(0, 3);
  usar.forEach((d, k) => { trazoCn(g, d, TINTA_CN, capas > 1 ? 13 : 11); trazoCn(g, d, ['#9b4be0', '#7a35c4', '#b46bf2', '#8f45d8'][k], capas > 1 ? 8 : 6.4); trazoCn(g, d, 'rgba(236,205,255,.75)', 1.8); });
  if (capas > 1) { // el nudo de encima
    const n = redondoCn(0, 0, 17, 14, -0.3); trazoCn(g, n, TINTA_CN, 7); g.fillStyle = '#b46bf2'; g.fill(n);
    dentroCn(g, n, () => { for (const d of ['M-18 -4Q0 -14 18 -6', 'M-18 4Q0 -6 18 2', 'M-18 12Q0 2 18 10']) trazoCn(g, d, '#6b2bb0', 3); });
    brilloCn(g, -6, -8, 5, 2.4, -0.3, 0.8);
  }
}
function pintarMigas(g, capas, semilla) {
  g.lineCap = g.lineJoin = 'round';
  g.fillStyle = capas > 1 ? 'rgba(255,205,120,.92)' : 'rgba(255,222,160,.62)'; g.fill(cajaCn(-46, -46, 92, 92, 15));
  const az = (k) => { const x = Math.sin(semilla * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  // Las migas van a las orillas para que se vean aunque haya pieza encima.
  const n = capas > 1 ? 13 : 8;
  for (let k = 0; k < n; k++) {
    const lado = k % 4, a = -40 + az(k) * 80, b = 33 + az(k + 40) * 9, x = lado === 0 ? a : lado === 1 ? b : lado === 2 ? a : -b, y = lado === 0 ? -b : lado === 1 ? a : lado === 2 ? b : a;
    const r = (capas > 1 ? 5.4 : 4.2) + az(k + 9) * 3.4, p = new Path2D();
    for (let q = 0; q < 6; q++) { const t = (q / 6) * TAU_CN + az(k), s = r * (0.75 + az(k * 7 + q) * 0.45); if (q) p.lineTo(x + Math.cos(t) * s, y + Math.sin(t) * s); else p.moveTo(x + Math.cos(t) * s, y + Math.sin(t) * s); }
    p.closePath(); trazoCn(g, p, '#5a2f14', 2.6); g.fillStyle = k % 3 ? '#e5a65e' : '#c27a3d'; g.fill(p);
  }
}

const iconosCn = {};
/** Dibujo suelto como imagen, para los marcadores. */
function iconoCanasta(clave) {
  if (iconosCn[clave]) return iconosCn[clave];
  const c = document.createElement('canvas'); c.width = c.height = 132;
  const g = c.getContext('2d'); g.translate(66, 66); g.scale(1.22, 1.22);
  const t = PIEZAS_CANASTA.findIndex((p) => p.clave === clave);
  if (t >= 0) pintarFicha(g, t, 0);
  else if (clave === 'enredo') { g.scale(0.92, 0.92); pintarEnredo(g, 2); } else if (clave === 'migas') { g.scale(0.94, 0.94); pintarMigas(g, 2, 3); g.scale(0.6, 0.6); PINTORES_CN.galleta(g); } else { g.lineJoin = 'round'; const f = estrellaCn(44, 24, 6); siluetaCn(g, f, degradadoCn(g, '#ffe58a', '#ffab1f')); brilloCn(g, -12, -13, 7, 4, -0.5); }
  return (iconosCn[clave] = c.toDataURL());
}

// ───────────────────────── Caras de respaldo ───────────────────────────
// Los retratos buenos los pone la interfaz por CSS (.vp-r3[data-r]); esto se ve mientras tanto.
const PELO_CN = { matias: '#e0b077', gio: '#f29a4a', abuelita: '#d9c3a0', chopper: '#e3b47c', topper: '#d9a873', darwin: '#dcae76', chuy: '#d8a96f', jesus: '#8a6040', maya: '#e9b877' };
const PRENDA_CN = {
  matias: '<path d="M9 21Q30 0 51 21Z" fill="#c69a62"/><path d="M7 21h46" stroke="#7c5530" stroke-width="4"/>', gio: '<path d="M9 53Q30 63 51 53V60H9Z" fill="#33c0b0"/>', abuelita: '<circle cx="30" cy="8" r="8" fill="#eee7dc"/><g fill="none" stroke="#c9a14a" stroke-width="2.4"><circle cx="21" cy="32" r="8"/><circle cx="39" cy="32" r="8"/></g>',
  chopper: '<path d="M12 52L30 60 48 52 30 49Z" fill="#e04b3c"/>', topper: '<path d="M12 52L30 60 48 52 30 49Z" fill="#3aa0e0"/>', darwin: '<path d="M16 17Q10 3 23 5 30-2 37 5 50 3 44 17Z" fill="#fff"/>',
  chuy: '<path d="M10 20Q30-1 50 20Z" fill="#f2c230"/>', jesus: '<path d="M13 21Q30 4 47 21Z" fill="#f2c230"/>', maya: '<path d="M44 13l-9-6v12zM44 13l9-6v12z" fill="#d9276f"/>',
};
function caraCanasta(k) {
  const gato = k === 'gio', o = k === 'jesus' ? '#8a6040' : '#3b2a24';
  const orejas = gato ? '<path d="M9 28L12 6 27 18ZM51 28L48 6 33 18Z" fill="#f29a4a"/>' : `<ellipse cx="11" cy="25" rx="7" ry="10" fill="${o}" transform="rotate(-28 11 25)"/><ellipse cx="49" cy="25" rx="7" ry="10" fill="${o}" transform="rotate(28 49 25)"/>`;
  return `<span class="vp-cara cn-cara"><span class="vp-r3" data-r="${k}"><svg viewBox="0 0 60 60" aria-hidden="true"><rect width="60" height="60" fill="#f6dcae"/>${orejas}<ellipse cx="30" cy="36" rx="22" ry="20" fill="${PELO_CN[k]}"/><circle cx="21" cy="32" r="5" fill="#fff"/><circle cx="39" cy="32" r="5" fill="#fff"/><circle cx="22" cy="33" r="3.2" fill="#1a1210"/><circle cx="38" cy="33" r="3.2" fill="#1a1210"/><ellipse cx="30" cy="44" rx="10" ry="7" fill="${gato ? '#fff3e2' : '#3b2a24'}"/><ellipse cx="30" cy="40" rx="3.6" ry="2.4" fill="${gato ? '#ff9db4' : '#0e0909'}"/>${PRENDA_CN[k] || ''}</svg></span></span>`;
}

// ───────────────────────── Textos ───────────────────────────
const GRITOS_CN = ['', '', '¡Qué tejido!', '¡Guau!', '¡Miau!', '¡Puntada maestra!', '¡Cobija completa!'];
const AYUDA_CN = {
  1: 'Salió una aguja. Júntala con dos iguales y limpia todo el renglón.', 2: 'Salió una aguja. Júntala con dos iguales y limpia toda la columna.',
  3: '¡Una bomba de estambre! Júntala con dos iguales y limpia todo a su alrededor.', 4: '¡El ovillo de la Abuelita! Cámbialo con cualquier pieza y se lleva todas las iguales.',
};
const nombreMetaCn = (m) => (m.tipo >= 0 ? PIEZAS_CANASTA[m.tipo].varios : { enredo: 'nudos', migas: 'migas', puntos: 'puntos' }[m.clase]);
const numeroCn = (n) => Math.round(n).toLocaleString('es-MX');
const ESTRELLA_CN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.9l3 6.4 7 .9-5.1 4.8 1.3 6.9L12 17.5l-6.2 3.4 1.3-6.9L2 9.2l7-.9z" stroke-width="2" stroke-linejoin="round"/></svg>';

// ───────────────────────── Curvas ───────────────────────────
const sueltaCn = (k) => 1 - (1 - k) ** 3;
const rebasaCn = (k) => 1 + 2.3 * (k - 1) ** 3 + 1.3 * (k - 1) ** 2;
// Caída con gravedad: del tiempo (s) a casillas recorridas, y al revés.
const caidaCn = (s) => 6 * s + 26 * s * s;
const tardaCn = (n) => (-6 + Math.sqrt(36 + 104 * n)) / 52;
const MS_ONDA = 34;

/**
 * Monta el minijuego dentro de `caja` y lo deja listo para jugar.
 * @returns {{ destruir: () => void, adelantar: (segundos: number) => void, mirar: () => object }}
 */
export function montarCanasta(caja, { nivel = 1, sonar = () => {}, calma = () => false, alTerminar = () => {}, alSalir = () => {}, semilla = null } = {}) {
  const raiz = document.createElement('div');
  raiz.className = 'cn';
  raiz.setAttribute('role', 'dialog');
  raiz.setAttribute('aria-modal', 'true');
  raiz.setAttribute('aria-label', 'La Canasta de la Abuelita');
  raiz.innerHTML = `<header class="cn-alto"><button class="cn-salir" data-cn="salir" aria-label="Salir de la canasta"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg></button>
      <div class="cn-nombre"><span data-cn-nivel></span><b data-cn-nombre></b></div></header>
    <section class="cn-tabla" aria-label="Metas"><div class="cn-movs"><b data-cn-movs></b><span>movimientos</span></div><ul class="cn-metas" data-cn-metas></ul>
      <div class="cn-puntos"><b data-cn-puntos>0</b><div class="cn-tubo"><i data-cn-lleno></i><em data-cn-e2>${ESTRELLA_CN}</em><em data-cn-e3>${ESTRELLA_CN}</em></div></div></section>
    <div class="cn-mesa"><svg class="cn-asa" aria-hidden="true"><path/><path/><path/><path/></svg><canvas tabindex="0" role="application" aria-label="Tablero. Flechas para moverte, Enter para tomar una pieza y otra flecha para cambiarla."></canvas></div>
    <div class="cn-dice"><span data-cn-cara></span><p data-cn-dice></p></div>
    <div class="cn-velo" data-cn-velo hidden></div><p class="cn-lee" aria-live="polite" data-cn-lee></p>`;
  caja.appendChild(raiz);
  const q = (s) => raiz.querySelector(s);
  const lienzo = q('canvas'), g = lienzo.getContext('2d'), mesa = q('.cn-mesa'), velo = q('[data-cn-velo]');

  let def, e, fase = 'panel'; // panel · lista · anima · fin
  let lado = 48, marco = 14, dpr = 1, sucio = true, quitado = false;
  let reloj = 0, ocio = 0, trauma = 0, viendoTeclas = false, cursor = 24, tomada = -1, dedo = null, pista = null, jugadas = 0, cola = [], puntosVistos = 0;
  let fichas = new Map(), enredos, migas, tweens = [], agenda = [], bichos = [], rayos = [], letreros = [];
  const cache = new Map(), contadas = new Set();
  let fondo = null, antes = 0, cuadroPedido = 0, focoPrevio = document.activeElement;
  const colDe = (i) => i % COLS_CANASTA, filDe = (i) => Math.floor(i / COLS_CANASTA);
  const en = (ms, f) => agenda.push({ en: reloj + ms, f });
  const mover = (dur, paso, espera = 0, fin = null) => tweens.push({ de: reloj + espera, dur, paso, fin });
  const fichaEn = (i) => (e.celdas[i] ? fichas.get(e.celdas[i].id) : null);
  const nuevaFicha = (p, x, y) => { const f = { id: p.id, tipo: p.tipo, esp: p.esp, x, y, sx: 1, sy: 1, giro: 0, dy: 0 }; fichas.set(p.id, f); return f; };

  // ───────────── Medidas y fondo ─────────────
  function acomodar() {
    const w = raiz.clientWidth, h = raiz.clientHeight;
    if (!w || !h) return;
    const acostado = w > h * 1.05;
    raiz.classList.toggle('acostado', acostado);
    raiz.classList.toggle('bajito', acostado && h < 480);
    // El personaje solo sale si no le quita tamaño al tablero.
    raiz.classList.toggle('justo', !acostado && h - 214 - Math.min(88, (w - 16) / 7.56) * 8.56 < 74);
    raiz.classList.toggle('alto', acostado ? h >= 600 : h > w * 1.95 && h > 740);
    const cw = mesa.clientWidth, ch = mesa.clientHeight;
    lado = Math.max(24, Math.floor(Math.min(88, cw / (COLS_CANASTA + 0.56), ch / (FILAS_CANASTA + 0.56))));
    marco = Math.floor(lado * 0.28);
    dpr = Math.min(3, window.devicePixelRatio || 1);
    const aw = lado * COLS_CANASTA + marco * 2, ah = lado * FILAS_CANASTA + marco * 2;
    lienzo.style.width = `${aw}px`; lienzo.style.height = `${ah}px`;
    lienzo.width = Math.round(aw * dpr); lienzo.height = Math.round(ah * dpr);
    // El asa de la canasta llena lo que sobre arriba del tablero.
    const sobra = (ch - ah) / 2, asa = q('.cn-asa'), z = aw * 0.36, alto = Math.min(sobra - marco, z);
    asa.style.display = !acostado && alto > 26 ? '' : 'none';
    if (alto > 26) {
      const base = sobra + marco, m = cw / 2, d = `M${m - z} ${base}C${m - z} ${base - alto * 1.62} ${m + z} ${base - alto * 1.62} ${m + z} ${base}`;
      asa.querySelectorAll('path').forEach((p, k) => { p.setAttribute('d', d); p.setAttribute('stroke', [TINTA_CN, '#a5642c', '#f0b868', TINTA_CN][k]); p.setAttribute('stroke-width', marco * [1.75, 1.35, 1.35, 1.35][k]); if (k > 1) p.setAttribute('stroke-dasharray', k === 2 ? `${marco * 0.42} ${marco * 0.38}` : `${marco * 0.09} ${marco * 0.71}`); });
    }
    cache.clear(); fondo = null; sucio = true;
    if (def) pintar();
  }
  function calco(clave, dibuja) {
    let c = cache.get(clave);
    if (!c) {
      c = document.createElement('canvas'); c.width = c.height = Math.ceil(lado * 1.3 * dpr);
      const k = c.getContext('2d'); k.translate(c.width / 2, c.height / 2); k.scale((lado * dpr) / 100, (lado * dpr) / 100); dibuja(k);
      cache.set(clave, c);
    }
    return c;
  }
  function hacerFondo() {
    fondo = document.createElement('canvas'); fondo.width = lienzo.width; fondo.height = lienzo.height;
    const f = fondo.getContext('2d'); f.scale(dpr, dpr);
    const W = lado * COLS_CANASTA, H = lado * FILAS_CANASTA, m = marco;
    f.lineCap = f.lineJoin = 'round';
    // Fondo de mimbre tejido: se asoma en los huecos.
    f.fillStyle = '#6b4226'; f.fill(cajaCn(m * 0.5, m * 0.5, W + m, H + m, m * 1.2));
    f.save(); f.clip(cajaCn(m * 0.5, m * 0.5, W + m, H + m, m * 1.2));
    const t = lado / 4;
    for (let y = 0; y < (H + 2 * m) / t; y++) for (let x = 0; x < (W + 2 * m) / t; x++) { f.fillStyle = (x + y) % 2 ? '#7d5030' : '#5a361f'; f.fill(cajaCn(x * t + 1, y * t + 1, t - 2, t - 2, t * 0.28)); }
    f.restore();
    f.translate(m, m);
    // La servilleta: un cuadro bordado por casilla.
    for (let i = 0; i < e.celdas.length; i++) {
      if (e.hueco[i]) continue;
      const x = colDe(i) * lado, y = filDe(i) * lado;
      f.fillStyle = '#0c4a4d'; f.fillRect(x - 0.5, y - 0.5, lado + 1, lado + 1);
    }
    for (let i = 0; i < e.celdas.length; i++) {
      if (e.hueco[i]) continue;
      const x = colDe(i) * lado, y = filDe(i) * lado, claro = (colDe(i) + filDe(i)) % 2;
      const d = f.createLinearGradient(0, y, 0, y + lado); d.addColorStop(0, claro ? '#1f8a83' : '#1a7772'); d.addColorStop(1, claro ? '#197670' : '#146460');
      f.fillStyle = d; f.fill(cajaCn(x + 1.2, y + 1.2, lado - 2.4, lado - 2.4, lado * 0.16));
      f.strokeStyle = 'rgba(190,255,240,.17)'; f.lineWidth = 1; f.stroke(cajaCn(x + 2.6, y + 2.6, lado - 5.2, lado - 5.2, lado * 0.13));
    }
    f.strokeStyle = 'rgba(255,236,190,.5)'; f.lineWidth = Math.max(1.2, lado * 0.026);
    const s = lado * 0.055;
    for (let r = 1; r < FILAS_CANASTA; r++) for (let c = 1; c < COLS_CANASTA; c++) {
      const i = r * COLS_CANASTA + c;
      if (e.hueco[i] || e.hueco[i - 1] || e.hueco[i - COLS_CANASTA] || e.hueco[i - COLS_CANASTA - 1]) continue;
      const x = c * lado, y = r * lado; f.beginPath(); f.moveTo(x - s, y - s); f.lineTo(x + s, y + s); f.moveTo(x + s, y - s); f.lineTo(x - s, y + s); f.stroke();
    }
    // Orilla trenzada de la canasta.
    f.translate(-m, -m);
    const a = m * 0.52, w = W + 2 * m - 2 * a, h = H + 2 * m - 2 * a, r = m * 0.9;
    const tramos = [[w - 2 * r, (k) => [a + r + k, a, 0]], [(r * Math.PI) / 2, (k) => { const z = k / r; return [a + w - r + Math.sin(z) * r, a + r - Math.cos(z) * r, z]; }], [h - 2 * r, (k) => [a + w, a + r + k, Math.PI / 2]], [(r * Math.PI) / 2, (k) => { const z = k / r; return [a + w - r + Math.cos(z) * r, a + h - r + Math.sin(z) * r, z + Math.PI / 2]; }],
      [w - 2 * r, (k) => [a + w - r - k, a + h, Math.PI]], [(r * Math.PI) / 2, (k) => { const z = k / r; return [a + r - Math.sin(z) * r, a + h - r + Math.cos(z) * r, z + Math.PI]; }], [h - 2 * r, (k) => [a, a + h - r - k, -Math.PI / 2]], [(r * Math.PI) / 2, (k) => { const z = k / r; return [a + r - Math.cos(z) * r, a + r - Math.sin(z) * r, z - Math.PI / 2]; }]];
    const largo = tramos.reduce((x, y) => x + y[0], 0), n = Math.round(largo / (m * 0.62)), paso = largo / n, orilla = cajaCn(a, a, w, h, r);
    trazoCn(f, orilla, TINTA_CN, m * 1.02); trazoCn(f, orilla, '#8a5426', m * 0.72);
    for (let k = 0; k < n; k++) {
      let z = k * paso, j = 0; while (z > tramos[j][0]) { z -= tramos[j][0]; j++; }
      const [x, y, giro] = tramos[j][1](z);
      f.save(); f.translate(x, y); f.rotate(giro + 0.62);
      const o = redondoCn(0, 0, m * 0.5, m * 0.23);
      trazoCn(f, o, TINTA_CN, m * 0.12);
      const d = f.createLinearGradient(0, -m * 0.24, 0, m * 0.24); d.addColorStop(0, '#ffd894'); d.addColorStop(0.5, '#dc9a4e'); d.addColorStop(1, '#a5642c');
      f.fillStyle = d; f.fill(o); f.restore();
    }
  }

  // ───────────── Dibujo de cada cuadro ─────────────
  function ponCalco(c, x, y, sx = 1, sy = 1, giro = 0, alfa = 1) {
    const t = c.width / dpr;
    g.save(); g.translate(x * lado, y * lado); if (giro) g.rotate(giro); if (sx !== 1 || sy !== 1) g.scale(sx, sy); g.globalAlpha = Math.max(0, alfa);
    g.drawImage(c, -t / 2, -t / 2, t, t); g.restore();
  }
  function marcaCn(i, color, ancho, raya, desfase = 0) {
    g.save(); const m = lado * 0.05, p = cajaCn(colDe(i) * lado + m, filDe(i) * lado + m, lado - 2 * m, lado - 2 * m, lado * 0.17);
    trazoCn(g, p, TINTA_CN, ancho + 3); if (raya) { g.setLineDash([lado * 0.13, lado * 0.1]); g.lineDashOffset = desfase; } trazoCn(g, p, color, ancho); g.restore();
  }
  function dibujar() {
    if (!fondo) hacerFondo();
    const quieto = calma();
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, lienzo.width, lienzo.height);
    const s = quieto ? 0 : trauma * trauma * lado * 0.13;
    g.setTransform(dpr, 0, 0, dpr, Math.sin(reloj * 0.051) * s * dpr, Math.sin(reloj * 0.069) * s * dpr);
    g.drawImage(fondo, 0, 0, fondo.width / dpr, fondo.height / dpr);
    g.translate(marco, marco); g.lineCap = g.lineJoin = 'round';
    for (let i = 0; i < migas.length; i++) if (migas[i]) ponCalco(calco(`m${migas[i]}-${i % 5}`, (k) => pintarMigas(k, migas[i], 1 + (i % 5))), colDe(i) + 0.5, filDe(i) + 0.5);
    if (pista && fase === 'lista') for (const i of pista) marcaCn(i, '#ffe27a', 2.6, false);
    if (tomada >= 0) { g.fillStyle = 'rgba(255,255,255,.32)'; g.fill(cajaCn(colDe(tomada) * lado + 2, filDe(tomada) * lado + 2, lado - 4, lado - 4, lado * 0.17)); }
    for (let i = 0; i < enredos.length; i++) if (enredos[i]) ponCalco(calco(`e${enredos[i]}`, (k) => { k.scale(0.96, 0.96); pintarEnredo(k, enredos[i]); }), colDe(i) + 0.5, filDe(i) + 0.5);
    const encima = tomada >= 0 && fase === 'lista' ? fichaEn(tomada) : null;
    for (const f of fichas.values()) if (f !== encima) dibujarFicha(f, quieto);
    if (encima) dibujarFicha(encima, quieto, 1.1);
    if (tomada >= 0) marcaCn(tomada, '#fff', 3, true, quieto ? 0 : -reloj * 0.02);
    if (viendoTeclas && document.activeElement === lienzo) marcaCn(cursor, '#ffc94d', 4.5, false);
    for (const r of rayos) dibujarRayo(r);
    for (const b of bichos) {
      const k = b.vida / b.max;
      g.save(); g.translate(b.x * lado, b.y * lado); g.rotate(b.giro); g.globalAlpha = Math.min(1, (1 - k) * 2.2);
      const t = b.tam * lado * (1 - k * 0.5);
      if (b.hebra) { const p = new Path2D(); p.moveTo(-t * 1.5, 0); p.quadraticCurveTo(-t * 0.4, -t * 1.3, 0, 0); p.quadraticCurveTo(t * 0.4, t * 1.3, t * 1.5, 0); trazoCn(g, p, TINTA_CN, t * 0.85); trazoCn(g, p, b.color, t * 0.5); } else { const p = redondoCn(0, 0, t, t * 0.8); trazoCn(g, p, TINTA_CN, t * 0.45); g.fillStyle = b.color; g.fill(p); }
      g.restore();
    }
    for (const l of letreros) {
      const k = (reloj - l.de) / l.dur;
      if (k < 0) continue;
      const entra = Math.min(1, k * 6), z = quieto ? 1 : 0.5 + 0.5 * rebasaCn(entra);
      g.save(); g.globalAlpha = k > 0.72 ? (1 - k) / 0.28 : 1;
      g.font = `400 ${l.tam}px Caprasimo, 'Cooper Black', Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const ancho = g.measureText(l.t).width, tope = COLS_CANASTA * lado - 10, cabe = Math.min(1, tope / ancho), medio = (ancho * cabe) / 2 + 4;
      const x = Math.max(medio, Math.min(COLS_CANASTA * lado - medio, l.x * lado));
      g.translate(x, l.y * lado - (quieto ? 0 : k * lado * l.sube)); if (l.giro && !quieto) g.rotate(l.giro); g.scale(z * cabe, z * cabe);
      g.lineJoin = 'round'; g.strokeStyle = TINTA_CN; g.lineWidth = l.tam * 0.26; g.strokeText(l.t, 0, l.tam * 0.05); g.fillStyle = l.color; g.fillText(l.t, 0, 0);
      g.restore();
    }
  }
  function dibujarFicha(f, quieto, z = 1) {
    let { sx, sy, giro, dy } = f;
    if (sx <= 0.01 || sy <= 0.01) return;
    if (f.esp && !quieto) { const p = 1 + 0.035 * Math.sin(reloj * 0.005 + f.id); sx *= p; sy *= p; if (f.esp === 4) giro += Math.sin(reloj * 0.003) * 0.09; }
    if (pista && fase === 'lista' && !quieto && (fichaEn(pista[0]) === f || fichaEn(pista[1]) === f)) { const t = (ocio - 5000) % 1500; if (t < 620) giro += Math.sin(t * 0.0304) * 0.17 * (1 - t / 620); }
    const c = calco(`f${f.tipo},${f.esp}`, (k) => pintarFicha(k, f.tipo, f.esp));
    if (f.boca !== undefined && f.y < f.boca + 0.5) { // aún está entrando por arriba
      g.save(); g.beginPath(); g.rect((f.x - 0.6) * lado, f.boca * lado, lado * 1.2, lado * 3); g.clip(); ponCalco(c, f.x, f.y, sx, sy, giro); g.restore();
    } else ponCalco(c, f.x, f.y + dy, sx * z, sy * z, giro);
  }
  function dibujarRayo(r) {
    const k = (reloj - r.de) / r.dur;
    if (k < 0 || k > 1) return;
    const x = (colDe(r.i) + 0.5) * lado, y = (filDe(r.i) + 0.5) * lado, va = sueltaCn(Math.min(1, k * 1.6)), a = k < 0.55 ? 1 : (1 - k) / 0.45;
    g.save(); g.globalAlpha = a;
    if (r.clase === 'fila' || r.clase === 'columna') {
      const fila = r.clase === 'fila', p0 = fila ? x : y, fin = (fila ? COLS_CANASTA : FILAS_CANASTA) * lado, q0 = p0 * (1 - va), q1 = p0 + (fin - p0) * va, t = new Path2D();
      if (fila) { t.moveTo(q0, y); t.lineTo(q1, y); } else { t.moveTo(x, q0); t.lineTo(x, q1); }
      trazoCn(g, t, 'rgba(255,238,170,.5)', lado * 0.62 * a); trazoCn(g, t, TINTA_CN, lado * 0.2); trazoCn(g, t, r.color, lado * 0.12); trazoCn(g, t, '#fff', lado * 0.04);
      for (const [p, s] of [[q0, -1], [q1, 1]]) { g.save(); g.translate(fila ? p : x, fila ? y : p); g.rotate((fila ? 0 : Math.PI / 2) + (s < 0 ? 0 : Math.PI)); g.scale(lado / 110, lado / 110); g.translate(38, 0); agujaCn(g); g.restore(); }
    } else if (r.clase === 'bomba' || r.clase === 'todo') {
      const R = (r.clase === 'todo' ? 8 : r.r + 0.6) * lado * va, p = redondoCn(x, y, Math.max(1, R));
      g.save(); g.beginPath(); g.rect(0, 0, COLS_CANASTA * lado, FILAS_CANASTA * lado); g.clip();
      g.globalAlpha = a * 0.28; g.fillStyle = '#fff3c4'; g.fill(p); g.globalAlpha = a; trazoCn(g, p, TINTA_CN, lado * 0.2 * a + 1); trazoCn(g, p, r.color, lado * 0.12 * a + 1);
      g.setLineDash([lado * 0.14, lado * 0.2]); trazoCn(g, p, '#fff', lado * 0.05); g.restore();
    } else {
      // Hebras que salen del ovillo hacia cada pieza.
      for (const j of r.blancos) {
        const bx = (colDe(j) + 0.5) * lado, by = (filDe(j) + 0.5) * lado, mx = (x + bx) / 2 + (by - y) * 0.22, my = (y + by) / 2 - (bx - x) * 0.22, p = new Path2D(); p.moveTo(x, y);
        for (let n = 1; n <= 8; n++) { const t = (n / 8) * va, u = 1 - t; p.lineTo(u * u * x + 2 * u * t * mx + t * t * bx, u * u * y + 2 * u * t * my + t * t * by); }
        trazoCn(g, p, TINTA_CN, lado * 0.11); trazoCn(g, p, r.color, lado * 0.06);
      }
    }
    g.restore();
  }

  // ───────────── Reloj ─────────────
  function avanzar(ms) {
    reloj += ms;
    if (agenda.length) { const ya = agenda.filter((a) => a.en <= reloj).sort((a, b) => a.en - b.en); if (ya.length) { agenda = agenda.filter((a) => a.en > reloj); for (const a of ya) a.f(); } }
    if (tweens.length) {
      const vivos = tweens; tweens = [];
      for (const t of vivos) { const k = (reloj - t.de) / t.dur; if (k < 0) { tweens.push(t); continue; } t.paso(Math.min(1, k)); if (k >= 1) t.fin?.(); else tweens.push(t); }
    }
    const s = ms / 1000;
    if (bichos.length) { for (const b of bichos) { b.vida += s; b.vy += 9 * s; b.x += b.vx * s; b.y += b.vy * s; b.giro += b.vg * s; } bichos = bichos.filter((b) => b.vida < b.max); }
    if (rayos.length) rayos = rayos.filter((r) => reloj < r.de + r.dur);
    if (letreros.length) letreros = letreros.filter((l) => reloj < l.de + l.dur);
    trauma = Math.max(0, trauma - s * 1.8);
    if (puntosVistos !== e.verPuntos) { puntosVistos += Math.max(1, Math.ceil((e.verPuntos - puntosVistos) * Math.min(1, s * 9))); if (puntosVistos > e.verPuntos) puntosVistos = e.verPuntos; pintarPuntos(); }
    if (fase === 'lista' && !dedo) { ocio += ms; if (ocio >= 5000 && !pista) { pista = mejorJugada(e); sucio = true; } }
  }
  function cuadro(t) {
    if (quitado) return;
    cuadroPedido = requestAnimationFrame(cuadro);
    const ms = Math.min(50, antes ? t - antes : 16); antes = t;
    if (!lienzo.width || !def) return;
    const vivo = () => tweens.length || agenda.length || bichos.length || rayos.length || letreros.length || trauma > 0;
    const seguia = vivo();
    avanzar(ms);
    const brilla = !calma() && (pista || tomada >= 0 || e.celdas.some((p) => p?.esp));
    if (sucio || seguia || vivo() || brilla) { sucio = false; dibujar(); }
  }
  const pintar = () => { sucio = false; dibujar(); };

  // ───────────── Efectos ─────────────
  function reventar(i, color, n, hebra = true) {
    if (calma()) n = Math.ceil(n / 3);
    for (let k = 0; k < n && bichos.length < 170; k++) {
      const a = Math.random() * TAU_CN, v = 1.4 + Math.random() * 3.2;
      bichos.push({ x: colDe(i) + 0.5, y: filDe(i) + 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.8, giro: a, vg: (Math.random() - 0.5) * 14, vida: 0, max: 0.4 + Math.random() * 0.35, tam: 0.05 + Math.random() * 0.055, color, hebra: hebra && k % 2 === 0 });
    }
  }
  function gritar(t, { x = COLS_CANASTA / 2, y = FILAS_CANASTA / 2, tam = 0.8, color = '#ffc94d', dur = 1000, sube = 0.7, giro = 0, espera = 0 } = {}) {
    letreros.push({ t, x, y, tam: Math.max(15, tam * lado), color, de: reloj + espera, dur, sube, giro });
  }
  /** Una copia de la pieza vuela del tablero a su meta. */
  function volar(i, k, n) {
    const icono = raiz.querySelectorAll('.cn-metas li')[k]?.querySelector('img');
    if (!icono || calma() || !icono.animate) return;
    const a = lienzo.getBoundingClientRect(), b = icono.getBoundingClientRect(), r = raiz.getBoundingClientRect();
    const im = document.createElement('img'); im.src = icono.src; im.className = 'cn-vuela'; im.alt = '';
    const x0 = a.left - r.left + marco + colDe(i) * lado, y0 = a.top - r.top + marco + filDe(i) * lado, z = b.width / lado, x1 = b.left - r.left, y1 = b.top - r.top;
    im.style.width = im.style.height = `${lado}px`; raiz.appendChild(im);
    const an = im.animate([{ transform: `translate(${x0}px,${y0}px) scale(1)` }, { transform: `translate(${x0 + (x1 - x0) * 0.25 + (n % 2 ? 26 : -26)}px,${y0 + (y1 - y0) * 0.3 + 18}px) scale(1.12)`, offset: 0.35 }, { transform: `translate(${x1}px,${y1}px) scale(${z})` }], { duration: 480 + n * 35, easing: 'cubic-bezier(.45,.05,.5,1)' });
    an.onfinish = an.oncancel = () => im.remove();
  }

  // ───────────── Marcadores ─────────────
  function pintarMetas(faltas) {
    raiz.querySelectorAll('.cn-metas li').forEach((li, k) => {
      const m = e.metas[k], n = faltas[k], viejo = li.dataset.n;
      if (viejo === String(n)) return;
      li.dataset.n = n; li.classList.toggle('ya', n <= 0);
      li.querySelector('b').textContent = n > 0 ? numeroCn(n) : '';
      li.setAttribute('aria-label', n > 0 ? `Faltan ${n} ${nombreMetaCn(m)}` : `${nombreMetaCn(m)}: listo`);
      if (viejo !== undefined && !calma()) { li.classList.remove('late'); void li.offsetWidth; li.classList.add('late'); }
    });
  }
  function pintarPuntos() {
    const [dos, tres] = def.estrellas, tope = tres * 1.08;
    q('[data-cn-puntos]').textContent = numeroCn(puntosVistos);
    q('[data-cn-lleno]').style.width = `${Math.min(100, (puntosVistos / tope) * 100)}%`;
    q('[data-cn-e2]').style.left = `${(dos / tope) * 100}%`; q('[data-cn-e3]').style.left = `${(tres / tope) * 100}%`;
    q('[data-cn-e2]').classList.toggle('ya', puntosVistos >= dos); q('[data-cn-e3]').classList.toggle('ya', puntosVistos >= tres);
  }
  function pintarMovs(n) { q('[data-cn-movs]').textContent = n; q('.cn-movs').classList.toggle('pocos', n <= 5 && fase !== 'fin'); }
  const decir = (t) => { q('[data-cn-dice]').textContent = t; };
  const leer = (t) => { q('[data-cn-lee]').textContent = t; };

  // ───────────── Pasos de una jugada ─────────────
  function siguiente() {
    const p = cola.shift();
    if (!p) { fase = 'lista'; ocio = 0; pista = null; sucio = true; leer(`Quedan ${e.movs} movimientos. Faltan ${e.metas.filter((m) => m.falta > 0).map((m) => `${m.falta} ${nombreMetaCn(m)}`).join(' y ')}.`); if (e.movs === 5) decir('Nos quedan cinco movimientos. Mira bien todo el tablero.'); return; }
    const dura = PASOS[p.tipo](p);
    if (dura !== null) en(dura, siguiente);
  }
  const PASOS = {
    no({ a, b }) {
      sonar('cn-no');
      const A = fichaEn(a), B = fichaEn(b), dx = colDe(b) - colDe(a), dy = filDe(b) - filDe(a);
      const ax = colDe(a) + 0.5, ay = filDe(a) + 0.5;
      mover(260, (k) => { const s = Math.sin(k * Math.PI) * 0.42; if (A) { A.x = ax + dx * s; A.y = ay + dy * s; } if (B) { B.x = ax + dx * (1 - s); B.y = ay + dy * (1 - s); } });
      return 270;
    },
    cambia({ a, b, movs }) {
      sonar('cn-cambia'); pintarMovs(movs);
      const B = fichas.get(idsJugada[1]), A = fichas.get(idsJugada[0]), a0 = [A.x, A.y], b0 = [B.x, B.y];
      const f = calma() ? sueltaCn : rebasaCn;
      mover(190, (k) => { const s = f(k); A.x = a0[0] + (colDe(b) + 0.5 - a0[0]) * s; A.y = a0[1] + (filDe(b) + 0.5 - a0[1]) * s; B.x = b0[0] + (colDe(a) + 0.5 - b0[0]) * s; B.y = b0[1] + (filDe(a) + 0.5 - b0[1]) * s; });
      return 200;
    },
    junta(p) {
      const quieto = calma(), nace = new Map();
      for (const c of p.creadas) for (const i of c.de) nace.set(i, c.i);
      if (p.quitadas.length) sonar('cn-junta', p.ola);
      let tope = 0, sx = 0, sy = 0;
      // Los hilos y ondas de las piezas especiales.
      const vistas = new Set();
      for (const r of p.rayos) {
        const pz = p.quitadas.find((x) => x.i === r.i), tipo = r.tipo ?? pz?.tipo ?? 0;
        rayos.push({ ...r, de: reloj + r.d * MS_ONDA, dur: r.clase === 'todo' ? 620 : r.clase === 'siembra' ? 380 : 430, color: tipo >= 0 ? PIEZAS_CANASTA[tipo].color : '#ff8fb8' });
        if (!vistas.has(r.d)) { vistas.add(r.d); en(r.d * MS_ONDA, () => { sonar('cn-especial', r.clase); if (!quieto) trauma = Math.min(1, trauma + (r.clase === 'todo' ? 0.9 : r.clase === 'bomba' ? 0.5 : 0.3)); }); }
        if (r.clase === 'siembra') r.blancos.forEach((j, n) => { const f = p.quitadas.find((x) => x.i === j); en(130 + n * 6, () => { const o = f && fichas.get(f.id); if (o) o.esp = r.vuelve[n]; }); });
      }
      const vuelan = e.metas.map(() => 0);
      for (const x of p.quitadas) {
        const f = fichas.get(x.id), espera = x.d * MS_ONDA, meta = nace.get(x.i);
        tope = Math.max(tope, espera); sx += colDe(x.i) + 0.5; sy += filDe(x.i) + 0.5;
        const k0 = e.metas.findIndex((m) => m.tipo === x.tipo && m.tipo >= 0);
        if (k0 >= 0 && metasVistas[k0] - vuelan[k0] > 0 && vuelan[k0] < 8) { const n = vuelan[k0]++; en(espera + 60, () => volar(x.i, k0, n)); }
        if (!f) continue;
        if (meta !== undefined) { const x0 = f.x, y0 = f.y; mover(150, (k) => { const s = k * k; f.x = x0 + (colDe(meta) + 0.5 - x0) * s; f.y = y0 + (filDe(meta) + 0.5 - y0) * s; f.sx = f.sy = 1 - 0.45 * k; }, espera, () => fichas.delete(x.id)); } else mover(170, (k) => { const s = k < 0.32 ? 1 + 0.24 * (k / 0.32) : 1.24 * (1 - ((k - 0.32) / 0.68) ** 2); f.sx = f.sy = quieto ? 1 - k : s; }, espera, () => fichas.delete(x.id));
        en(espera + 55, () => reventar(x.i, x.tipo >= 0 ? PIEZAS_CANASTA[x.tipo].color : '#ff8fb8', p.quitadas.length > 20 ? 4 : 7));
      }
      for (const m of p.migas) en(m.d * MS_ONDA + 40, () => { migas[m.i] = m.queda; reventar(m.i, '#e5a65e', 5, false); });
      if (p.enredos.length) en(70, () => { sonar('cn-rompe'); for (const x of p.enredos) { enredos[x.i] = x.queda; reventar(x.i, '#b46bf2', 9); } });
      for (const c of p.creadas) {
        en(130, () => { const f = nuevaFicha(c.pieza, colDe(c.i) + 0.5, filDe(c.i) + 0.5); f.sx = f.sy = 0.3; sonar('cn-especial', 'nace'); mover(230, (k) => { f.sx = f.sy = quieto ? 1 : 0.3 + 0.7 * rebasaCn(k); }); });
        tope = Math.max(tope, 150);
        if (!contadas.has(c.pieza.esp)) { contadas.add(c.pieza.esp); decir(AYUDA_CN[c.pieza.esp]); leer(AYUDA_CN[c.pieza.esp]); }
      }
      en(tope * 0.5 + 60, () => { metasVistas = p.metas; pintarMetas(p.metas); e.verPuntos = p.puntos; });
      if (p.quitadas.length) { sx /= p.quitadas.length; sy /= p.quitadas.length; gritar(`+${numeroCn(p.suma)}`, { x: sx, y: sy, tam: 0.42, color: '#fff', dur: 750, espera: 60 }); }
      const grito = GRITOS_CN[Math.min(p.ola, GRITOS_CN.length - 1)];
      if (grito) gritar(grito, { y: Math.max(1.2, Math.min(FILAS_CANASTA - 1, sy - 0.9)), tam: 0.72 + Math.min(p.ola, 6) * 0.05, color: ['#ffc94d', '#7fe0d3', '#ff9fc0', '#fff0c2'][p.ola % 4], giro: p.ola % 2 ? 0.05 : -0.05, dur: 950 });
      return tope + 215;
    },
    cae(p) {
      const quieto = calma();
      for (const c of p.piezas) {
        const [t0, x0, y0] = c.camino[0], f = fichas.get(c.id) || nuevaFicha(c.pieza, x0 + 0.5, y0 + 0.5);
        if (c.nueva) f.boca = y0 + 1;
        const cam = c.camino, fin = cam[cam.length - 1], llega = tardaCn(fin[0]) * 1000;
        let k0 = 0;
        // La posición sale del mismo reloj para todas: así nunca se enciman.
        const ini = reloj;
        mover(llega, () => {
          const n = Math.max(t0, Math.min(fin[0], caidaCn((reloj - ini) / 1000)));
          while (k0 < cam.length - 2 && n > cam[k0 + 1][0]) k0++;
          const u = cam[k0], v = cam[k0 + 1], s = v[0] > u[0] ? Math.max(0, Math.min(1, (n - u[0]) / (v[0] - u[0]))) : 1;
          f.x = u[1] + (v[1] - u[1]) * s + 0.5; f.y = u[2] + (v[2] - u[2]) * s + 0.5;
        }, 0, () => {
          f.x = fin[1] + 0.5; f.y = fin[2] + 0.5; delete f.boca;
          if (quieto) return;
          // Se aplasta contra el piso y se recupera.
          const fuerza = Math.min(0.26, 0.1 + (fin[2] - y0) * 0.035);
          mover(210, (k) => { const z = Math.sin(k * Math.PI * 1.5) * (1 - k) * fuerza; f.sy = 1 - z; f.sx = 1 + z * 0.8; f.dy = z * 0.42; if (k >= 1) { f.sx = f.sy = 1; f.dy = 0; } });
        });
      }
      return tardaCn(p.ticks) * 1000 + 85;
    },
    revuelve(p) {
      gritar('¡A revolver!', { color: '#7fe0d3', dur: 1000 }); decir('No había jugadas, así que revolví la canasta.'); sonar('cn-cambia');
      if (p.enredos) enredos = p.enredos.slice();
      const quedan = new Set(p.piezas.map((x) => x.pieza.id));
      for (const id of [...fichas.keys()]) if (!quedan.has(id)) fichas.delete(id);
      for (const x of p.piezas) {
        const f = fichas.get(x.pieza.id) || nuevaFicha(x.pieza, COLS_CANASTA / 2, FILAS_CANASTA / 2); f.tipo = x.pieza.tipo; f.esp = x.pieza.esp;
        const a = f.x, b = f.y, c = colDe(x.i) + 0.5, d = filDe(x.i) + 0.5;
        mover(520, (k) => { const s = k * k * (3 - 2 * k), z = Math.sin(k * Math.PI) * 0.4; f.x = a + (c - a) * s + (COLS_CANASTA / 2 - (a + c) / 2) * z; f.y = b + (d - b) * s + (FILAS_CANASTA / 2 - (b + d) / 2) * z; });
      }
      pintarMetas(p.metas);
      return 620;
    },
    fiesta(p) {
      sonar('cn-especial', 'fiesta'); gritar('¡Lo lograste!', { tam: 0.95, dur: 1300, sube: 0.3 });
      p.piezas.forEach((x, n) => en(350 + n * 85, () => { const f = fichas.get(x.pieza.id); if (!f) return; f.esp = x.pieza.esp; sonar('cn-toma'); reventar(x.i, '#ffc94d', 5); if (!calma()) mover(200, (k) => { f.sx = f.sy = 0.6 + 0.4 * rebasaCn(k); }); }));
      en(400, () => { e.verPuntos = p.puntos; pintarMovs(0); });
      return 650 + p.piezas.length * 85;
    },
    fin(p) {
      fase = 'fin'; pintarMovs(e.movs);
      const da = { nivel: def.n, gano: p.gano, estrellas: p.estrellas, puntos: p.puntos };
      en(420, () => { const r = alTerminar(da); if (!quitado) panelFin(da, r?.galletas || 0); });
      return null; // aquí termina la fila
    },
  };
  let idsJugada = [0, 0], metasVistas = [];

  function intentar(a, b) {
    if (fase !== 'lista') return;
    tomada = -1; dedo = null; pista = null; ocio = 0;
    if (!vecinasCanasta(a, b) || !e.celdas[a] || !e.celdas[b]) { sonar('cn-no'); regresar(a); sucio = true; return; }
    idsJugada = [e.celdas[a].id, e.celdas[b].id];
    if (valeJugada(e, a, b)) jugadas++;
    fase = 'anima'; cola = jugarCanasta(e, a, b).pasos;
    siguiente();
  }
  function regresar(i) { const f = i >= 0 && fichaEn(i); if (!f) return; const x = f.x, y = f.y; mover(120, (k) => { f.x = x + (colDe(i) + 0.5 - x) * k; f.y = y + (filDe(i) + 0.5 - y) * k; }); }
  function tomar(i) { tomada = i; pista = null; ocio = 0; sonar('cn-toma'); const f = fichaEn(i); if (f && !calma()) mover(170, (k) => { const z = Math.sin(k * Math.PI) * 0.14; f.sx = 1 + z; f.sy = 1 - z; }); sucio = true; }

  // ───────────── Dedo y ratón ─────────────
  function casillaDe(ev) {
    const r = lienzo.getBoundingClientRect(), x = (ev.clientX - r.left - marco) / lado, y = (ev.clientY - r.top - marco) / lado;
    // Medio marco de tolerancia: en las orillas el dedo cae fuera seguido.
    const c = Math.floor(Math.max(0, Math.min(COLS_CANASTA - 0.01, x))), f = Math.floor(Math.max(0, Math.min(FILAS_CANASTA - 0.01, y)));
    return Math.abs(x - c - 0.5) > 0.8 || Math.abs(y - f - 0.5) > 0.8 ? -1 : f * COLS_CANASTA + c;
  }
  lienzo.addEventListener('pointerdown', (ev) => {
    if (dedo || (ev.pointerType === 'mouse' && ev.button)) return;
    ev.preventDefault(); lienzo.focus({ preventScroll: true });
    if (fase !== 'lista') return;
    const i = casillaDe(ev);
    if (i < 0 || !e.celdas[i]) { tomada = -1; return; }
    cursor = i;
    if (tomada >= 0 && tomada !== i && vecinasCanasta(tomada, i)) { intentar(tomada, i); return; }
    dedo = { id: ev.pointerId, i, x: ev.clientX, y: ev.clientY, era: tomada === i };
    try { lienzo.setPointerCapture(ev.pointerId); } catch { /* dedo ya suelto */ }
    if (tomada !== i) tomar(i);
  });
  lienzo.addEventListener('pointermove', (ev) => {
    if (!dedo || ev.pointerId !== dedo.id || fase !== 'lista') return;
    const dx = (ev.clientX - dedo.x) / lado, dy = (ev.clientY - dedo.y) / lado, h = Math.abs(dx) > Math.abs(dy), d = h ? dx : dy, f = fichaEn(dedo.i);
    if (f) { f.x = colDe(dedo.i) + 0.5 + (h ? Math.max(-0.4, Math.min(0.4, dx)) : 0); f.y = filDe(dedo.i) + 0.5 + (h ? 0 : Math.max(-0.4, Math.min(0.4, dy))); sucio = true; }
    if (Math.abs(d) < 0.36) return;
    const i = dedo.i, c = colDe(i) + (h ? Math.sign(d) : 0), r = filDe(i) + (h ? 0 : Math.sign(d));
    if (c < 0 || c >= COLS_CANASTA || r < 0 || r >= FILAS_CANASTA) { regresar(i); dedo = null; tomada = -1; return; }
    intentar(i, r * COLS_CANASTA + c);
  });
  const soltar = (ev) => { if (!dedo || ev.pointerId !== dedo.id) return; regresar(dedo.i); if (dedo.era || ev.type === 'pointercancel') tomada = -1; dedo = null; sucio = true; };
  lienzo.addEventListener('pointerup', soltar);
  lienzo.addEventListener('pointercancel', soltar);

  // ───────────── Teclado ─────────────
  const FLECHAS_CN = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function leerCasilla() {
    const p = e.celdas[cursor], que = e.enredo[cursor] ? 'Enredo' : !p ? 'Vacío' : p.esp === 4 ? 'Ovillo de la Abuelita' : PIEZAS_CANASTA[p.tipo].uno + ['', ' con aguja de fila', ' con aguja de columna', ' bomba'][p.esp];
    leer(`${que}, fila ${filDe(cursor) + 1}, columna ${colDe(cursor) + 1}${e.migas[cursor] ? ', con migas' : ''}`);
  }
  raiz.addEventListener('keydown', (ev) => {
    ev.stopPropagation(); // el pueblo de atrás no debe oír las teclas
    if (ev.key === 'Escape') { ev.preventDefault(); if (tomada >= 0) { tomada = -1; sucio = true; } else if (!velo.hidden && velo.dataset.que === 'salir') cerrarPanel(); else pedirSalir(); return; }
    if (document.activeElement !== lienzo) return;
    const fl = FLECHAS_CN[ev.key];
    if (fl) {
      ev.preventDefault(); viendoTeclas = true; sucio = true; pista = null; ocio = 0;
      const c = colDe(cursor) + fl[0], r = filDe(cursor) + fl[1];
      if (c < 0 || c >= COLS_CANASTA || r < 0 || r >= FILAS_CANASTA) return;
      const i = r * COLS_CANASTA + c;
      if (tomada >= 0 && fase === 'lista') { const de = tomada; cursor = i; intentar(de, i); return; }
      cursor = i; leerCasilla();
    } else if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault(); viendoTeclas = true; sucio = true;
      if (fase !== 'lista' || ev.repeat) return;
      if (tomada === cursor) tomada = -1; else if (e.celdas[cursor]) { tomar(cursor); leer('Tomada. Elige hacia dónde con una flecha.'); }
    }
  });
  // El cursor solo se ve si lo último que se usó fue el teclado.
  raiz.addEventListener('pointerdown', () => { viendoTeclas = false; sucio = true; }, true);
  raiz.addEventListener('keydown', () => { viendoTeclas = true; }, true);
  raiz.addEventListener('keyup', (ev) => { if (ev.key === 'Tab') viendoTeclas = true; }, true);
  lienzo.addEventListener('focus', () => { sucio = true; });
  lienzo.addEventListener('blur', () => { sucio = true; });

  // ───────────── Pantallas ─────────────
  function abrirPanel(que, html) {
    velo.innerHTML = `<div class="vp-panel cn-panel">${html}</div>`; velo.dataset.que = que; velo.hidden = false;
    for (const x of raiz.children) if (x !== velo && !x.matches('.cn-lee')) x.inert = true;
    velo.querySelector('.vp-btn')?.focus({ preventScroll: true });
  }
  function cerrarPanel() {
    velo.hidden = true; velo.innerHTML = '';
    for (const x of raiz.children) x.inert = false;
    if (fase === 'panel') fase = 'lista';
    ocio = 0; lienzo.focus({ preventScroll: true });
  }
  const listaMetas = (faltas) => `<ul class="cn-pide">${e.metas.map((m, k) => `<li class="${faltas && faltas[k] <= 0 ? 'ya' : ''}"><img src="${iconoCanasta(m.clase)}" alt=""><b>${faltas && faltas[k] <= 0 ? 'Listo' : numeroCn(faltas ? faltas[k] : m.total)}</b><span>${m.tipo < 0 && m.clase !== 'puntos' ? m.clase === 'enredo' ? 'nudos' : 'migas' : nombreMetaCn(m)}</span></li>`).join('')}</ul>`;
  function panelInicio() {
    abrirPanel('inicio', `<div class="cn-abre">${caraCanasta(def.quien)}<div><small>Nivel ${def.n}</small><h2>${def.nombre}</h2></div></div><p class="cn-voz">${def.texto}</p>
      ${listaMetas()}<p class="cn-en">en <b>${def.movs}</b> movimientos</p><div class="vp-acciones"><button class="vp-btn" data-cn="empezar">¡A tejer!</button></div>`);
  }
  function panelFin({ gano, estrellas, puntos }, galletas) {
    sonar(gano ? 'cn-gana' : 'cn-pierde');
    const cierra = gano ? ['¡Canasta lista! Con más puntos salen más estrellas.', 'Buen tejido. ¡Qué bonito quedó!', '¡Perfecto! Ni una puntada suelta.'][estrellas - 1] : 'Se acabaron los movimientos, pero el estambre sigue aquí.';
    leer(gano ? `Ganaste con ${estrellas} ${estrellas === 1 ? 'estrella' : 'estrellas'} y ${numeroCn(puntos)} puntos.` : 'Perdiste. Se acabaron los movimientos.');
    abrirPanel('fin', `${gano ? `<div class="cn-estrellas" role="img" aria-label="${estrellas} de 3 estrellas">${[1, 2, 3].map((k) => `<i class="${k <= estrellas ? 'ya' : ''}">${ESTRELLA_CN}</i>`).join('')}</div>` : `<div class="cn-abre solo">${caraCanasta(def.quien)}</div>`}
      <h2>${gano ? '¡Ganaste!' : 'Casi lo logras'}</h2><p>${cierra}</p>
      ${gano ? `<div class="cn-cuenta"><span><b>${numeroCn(puntos)}</b>puntos</span>${galletas ? `<span class="cn-gana"><img src="${iconoCanasta('galleta')}" alt=""><b>+${numeroCn(galletas)}</b>galletas</span>` : ''}</div>` : `<p class="cn-en">Te faltó:</p>${listaMetas(e.metas.map((m) => m.falta))}`}
      <div class="vp-acciones">${gano ? '<button class="vp-btn" data-cn="siguiente">Siguiente nivel</button><div class="cn-dos"><button class="vp-btn suave" data-cn="otra">Otra vez</button><button class="vp-btn suave" data-cn="fuera">Salir</button></div>' : '<button class="vp-btn" data-cn="otra">Otra vez</button><button class="vp-btn suave" data-cn="fuera">Salir</button>'}</div>`);
  }
  function pedirSalir() {
    if (fase === 'fin' || fase === 'panel' || !jugadas) { alSalir(); return; }
    abrirPanel('salir', `<h2>¿Dejar la canasta?</h2><p>Se pierde lo que llevas de este nivel.</p><div class="vp-acciones"><button class="vp-btn" data-cn="seguir">Seguir jugando</button><button class="vp-btn suave" data-cn="fuera">Salir</button></div>`);
  }
  raiz.addEventListener('click', (ev) => {
    const b = ev.target.closest?.('[data-cn]');
    if (!b) return;
    sonar('boton');
    const que = b.dataset.cn;
    if (que === 'empezar' || que === 'seguir') cerrarPanel();
    else if (que === 'salir') pedirSalir();
    else if (que === 'fuera') alSalir();
    else if (que === 'otra') poner(def.n);
    else if (que === 'siguiente') poner(def.n + 1);
  });

  // ───────────── Empezar un nivel ─────────────
  function poner(n) {
    def = nivelCanasta(n);
    e = crearCanasta(def, semilla === null ? (Math.random() * 2 ** 31) | 0 : semilla + n);
    e.verPuntos = 0; puntosVistos = 0; jugadas = 0; tomada = -1; dedo = null; pista = null; ocio = 0; trauma = 0;
    tweens = []; agenda = []; bichos = []; rayos = []; letreros = []; cola = []; fichas = new Map(); contadas.clear();
    enredos = Array.from(e.enredo); migas = Array.from(e.migas); fondo = null; fase = 'panel';
    e.celdas.forEach((p, i) => {
      if (!p) return;
      const f = nuevaFicha(p, colDe(i) + 0.5, filDe(i) + 0.5);
      if (calma()) return;
      f.sx = f.sy = 0;
      mover(260, (k) => { f.sx = f.sy = rebasaCn(k); }, 120 + (colDe(i) + filDe(i)) * 28);
    });
    q('[data-cn-nivel]').textContent = `Nivel ${n}`; q('[data-cn-nombre]').textContent = def.nombre;
    q('[data-cn-metas]').innerHTML = e.metas.map((m) => `<li><img src="${iconoCanasta(m.clase)}" alt=""><b></b></li>`).join('');
    q('[data-cn-metas]').dataset.cuantas = e.metas.length;
    metasVistas = e.metas.map((m) => m.falta);
    q('[data-cn-cara]').innerHTML = caraCanasta(def.quien); decir(def.texto);
    pintarMetas(metasVistas); pintarMovs(e.movs); pintarPuntos();
    acomodar(); panelInicio();
  }

  const mira = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(acomodar) : null;
  document.fonts?.load?.("40px Caprasimo").catch(() => {});
  poner(nivel);
  mira?.observe(raiz); mira?.observe(mesa);
  cuadroPedido = requestAnimationFrame(cuadro);

  return {
    destruir() {
      if (quitado) return;
      quitado = true; cancelAnimationFrame(cuadroPedido); mira?.disconnect(); cache.clear();
      raiz.remove(); focoPrevio?.focus?.({ preventScroll: true }); focoPrevio = null;
    },
    /** Corre el reloj sin esperar (pruebas). */
    adelantar(segundos) { for (let t = 0; t < segundos * 1000 && !quitado; t += 16) avanzar(16); if (!quitado) pintar(); },
    /** Estado para pruebas: no lo cambies desde fuera. */
    mirar() {
      const r = lienzo.getBoundingClientRect();
      return { fase, e, lado, pista, tomada, cursor, fichas: [...fichas.values()], enredos, migas, centro: (i) => ({ x: r.left + marco + (colDe(i) + 0.5) * lado, y: r.top + marco + (filDe(i) + 0.5) * lado }) };
    },
  };
}

// ───────────────────────── Estilo ───────────────────────────
export const CSS_CANASTA = /* css */ `
.cn{position:absolute;inset:0;z-index:40;box-sizing:border-box;display:grid;grid-template:'alto' auto 'tabla' auto 'mesa' minmax(0,1fr) 'dice' auto / minmax(0,1fr);gap:8px;overflow:hidden;color:var(--crema);
  padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));
  background:radial-gradient(ellipse at 50% 45%,rgba(255,214,140,.2),transparent 62%),repeating-linear-gradient(0deg,rgba(255,255,255,.055) 0 26px,transparent 26px 52px),repeating-linear-gradient(90deg,rgba(255,255,255,.055) 0 26px,transparent 26px 52px),linear-gradient(#2b4f9e,#1b2f66);
  font-family:'Fredoka',ui-rounded,system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:none;animation:vp-entra .25s ease-out}
.cn *{box-sizing:border-box}
.cn ul{list-style:none;margin:0;padding:0}
.cn-alto{grid-area:alto;display:flex;align-items:center;gap:10px;min-width:0}
.cn-salir{width:44px;height:44px;flex:none;display:grid;place-items:center;border-radius:13px;background:var(--cal);color:var(--tinta);border:var(--linea);box-shadow:0 3px 0 var(--tinta)}
.vp .cn-salir{background:var(--cal);border:var(--linea);color:var(--tinta)}
.cn-salir svg{width:22px;height:22px}.cn-salir:active{transform:translateY(3px);box-shadow:none}
.cn-nombre{min-width:0;line-height:1.1}
.cn-nombre span{display:block;font-size:14px;font-weight:600;color:var(--oro)}
.cn-nombre b{display:block;font:400 21px/1.15 var(--titulo);color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cn-tabla{grid-area:tabla;display:grid;grid-template:'movs metas' auto 'puntos puntos' auto / auto minmax(0,1fr);background:linear-gradient(var(--cal),#e6efea);color:var(--tinta);border:var(--linea);border-radius:18px;box-shadow:0 4px 0 var(--tinta);overflow:hidden}
.cn-movs{grid-area:movs;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4px 12px 5px;background:var(--talavera);color:#fff;border-right:var(--linea);line-height:1}
.cn-movs b{font:400 34px/1 var(--titulo)}
.cn-movs span{font-size:14px;font-weight:500}
.cn-movs.pocos{background:var(--bugambilia)}.cn-movs.pocos b{animation:vp-latido 1s ease-in-out infinite}
.cn-metas{grid-area:metas;display:flex;justify-content:space-evenly;align-items:center;gap:4px;padding:5px 6px!important}
.cn-metas li{position:relative;display:flex;align-items:center;gap:4px;min-width:0}
.cn-metas img{width:44px;height:44px;flex:none;display:block}
.cn-metas b{font-size:22px;font-weight:700;font-variant-numeric:tabular-nums}
.cn-metas li.ya b{width:26px;height:26px;border-radius:50%;background:var(--turquesa);border:2px solid var(--tinta)}
.cn-metas li.ya b::after{content:'';display:block;width:6px;height:11px;margin:2.5px auto 0;border:solid #fff;border-width:0 3px 3px 0;transform:rotate(42deg)}
.cn-metas li.late img{animation:cn-late .32s ease-out}
@keyframes cn-late{40%{transform:scale(1.25) rotate(-6deg)}}
.cn-puntos{grid-area:puntos;display:flex;align-items:center;gap:12px;padding:5px 20px 6px 12px;border-top:var(--linea);background:var(--cal2)}
.cn-puntos b{font-size:17px;font-weight:700;min-width:58px;text-align:right;font-variant-numeric:tabular-nums}
.cn-tubo{position:relative;flex:1;height:14px;border-radius:9px;background:#fff;border:2px solid var(--tinta)}
.cn-tubo i{position:absolute;inset:0 auto 0 0;border-radius:7px;background:repeating-linear-gradient(60deg,#ffc94d 0 7px,#ffb52e 7px 14px)}
.cn-tubo em{position:absolute;top:50%;width:25px;height:25px;margin:-13px 0 0 -12.5px}
.cn-tubo svg,.cn-estrellas svg{display:block;width:100%;height:100%;fill:#cfd8d6;stroke:var(--tinta)}
.cn-tubo em.ya svg,.cn-estrellas .ya svg{fill:var(--oro)}
.cn-tubo em.ya{animation:cn-late .4s ease-out}
.cn-mesa{grid-area:mesa;position:relative;min-width:0;min-height:0;display:grid;place-items:center;overflow:hidden}
.vp .cn-mesa canvas,.cn-mesa canvas{position:absolute;inset:0;margin:auto;outline:none;touch-action:none;cursor:pointer;filter:drop-shadow(0 7px 7px rgba(6,12,34,.45))}
.cn-asa{position:absolute;inset:0;width:100%;height:100%;fill:none}
.cn.alto .cn-movs b{font-size:46px}.cn.alto .cn-metas img{width:58px;height:58px}.cn.alto .cn-metas[data-cuantas="3"] img{width:44px;height:44px}.cn.alto .cn-metas b{font-size:26px}.cn.alto .cn-movs{padding:10px 14px}
.cn.alto .cn-puntos{padding-block:9px}.cn.alto .cn-dice p{font-size:16px;padding:13px 15px}.cn.alto .cn-dice .cn-cara{width:80px;height:80px}
.cn-dice{grid-area:dice;display:flex;align-items:center;gap:12px;min-width:0;justify-self:center;width:min(100%,560px)}
.cn .cn-cara{display:block;width:58px;height:58px;flex:none;border-width:2.5px}
.cn-dice p{position:relative;flex:1;margin:0;padding:9px 13px;background:var(--cal);color:var(--tinta);border:var(--linea);border-radius:14px;font-size:15px;line-height:1.3;font-weight:500}
.cn-dice p::before{content:'';position:absolute;left:-8px;top:calc(50% - 7px);width:12px;height:12px;background:var(--cal);border:solid var(--tinta);border-width:0 0 2.5px 2.5px;transform:rotate(45deg)}
.cn:not(.acostado) .cn-dice p{min-height:88px;display:flex;align-items:center}
.cn.justo .cn-dice{display:none}
.cn-lee{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.cn-vuela{position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none;z-index:2}
/* Acostado: marcadores a la izquierda, tablero a la derecha */
.cn.acostado{grid-template:'alto mesa' auto 'tabla mesa' auto 'dice mesa' minmax(0,1fr) / minmax(230px,360px) minmax(0,640px);justify-content:center;column-gap:clamp(12px,3vw,40px);row-gap:12px}
.cn.acostado .cn-dice{align-self:start}
.cn.acostado .cn-tabla{grid-template:'movs metas' minmax(74px,auto) 'puntos puntos' auto / auto minmax(0,1fr)}
.cn.acostado .cn-metas{gap:2px;padding:6px 4px!important}
.cn.acostado .cn-metas li{flex-direction:column;gap:0}.cn.acostado .cn-metas b{line-height:1.1}
.cn.acostado .cn-metas li.ya b{margin-top:-1px}
.cn.bajito{row-gap:9px}
/* Pantallas */
.cn-velo{position:absolute;inset:0;z-index:5;display:flex;overflow-y:auto;padding:16px;background:rgba(10,16,40,.66);animation:vp-entra .2s ease-out;touch-action:pan-y}
.cn-panel{margin:auto;width:min(100%,400px)}
.cn-abre{display:flex;align-items:center;gap:14px;text-align:left}
.cn-abre.solo{justify-content:center;margin-bottom:8px}
.cn .cn-abre .cn-cara{width:82px;height:82px;border-width:3px}
.cn-abre small{font-size:15px;font-weight:600;color:#a02558}
.cn-abre h2{margin:0!important}
.vp-panel .cn-voz{margin:12px 0 14px;font-size:17px}
.cn-pide{display:flex;justify-content:center;gap:8px}
.cn-pide li{flex:1;max-width:120px;display:flex;flex-direction:column;align-items:center;padding:8px 4px;background:#fff;border:2px solid var(--tinta);border-radius:14px}
.cn-pide img{width:52px;height:52px}
.cn-pide b{font-size:20px;line-height:1.15}.cn-pide span{font-size:14px;color:var(--gris);line-height:1.15}
.cn-pide li.ya{background:#d5efe6}.cn-pide li.ya b{color:var(--turquesa)}
.vp-panel .cn-en{margin:10px 0 6px;font-size:16px}
.cn-en b{font-size:20px;color:var(--talavera)}
.cn-estrellas{display:flex;justify-content:center;align-items:flex-end;gap:4px;margin:4px 0 6px}
.cn-estrellas i{width:66px;height:66px;filter:drop-shadow(0 3px 0 rgba(29,21,38,.3))}
.cn-estrellas i:nth-child(2){width:84px;height:84px}
.cn-estrellas .ya{animation:cn-cae .5s cubic-bezier(.2,1.6,.4,1) backwards}.cn-estrellas .ya:nth-child(2){animation-delay:.2s}.cn-estrellas .ya:nth-child(3){animation-delay:.4s}
@keyframes cn-cae{from{transform:scale(2.2) rotate(-40deg);opacity:0}}
.cn-cuenta{display:flex;justify-content:center;gap:10px}
.cn-cuenta span{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;padding:8px;background:#fff;border:2px solid var(--tinta);border-radius:14px;font-size:15px;color:var(--gris)}
.cn-cuenta b{font-size:20px;color:var(--tinta)}.cn-cuenta img{width:34px;height:34px}
.cn-gana{background:#ffeec2!important}
.cn-dos{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.cn.bajito .cn-velo{padding:8px}
.cn.bajito .cn-panel{width:min(100%,620px);padding:24px 16px 14px}
.cn.bajito .cn-estrellas i{width:44px;height:44px}.cn.bajito .cn-estrellas i:nth-child(2){width:56px;height:56px}
.cn.bajito .cn-abre .cn-cara{width:58px;height:58px}
.cn.bajito .cn-voz{margin:6px 0 8px}
.cn.bajito .cn-pide li{flex-direction:row;justify-content:center;gap:6px;max-width:190px;padding:4px 8px}.cn.bajito .cn-pide img{width:38px;height:38px}
.cn.bajito .cn-en{margin:6px 0 0}
.cn.bajito .vp-acciones{margin-top:8px}
.vp-calma .cn-movs.pocos b,.vp-calma .cn-estrellas .ya,.vp-calma .cn-panel{animation:none}
@media (prefers-reduced-motion:reduce){.cn,.cn-velo,.cn-panel,.cn-movs.pocos b,.cn-estrellas .ya{animation:none!important}}
`;
