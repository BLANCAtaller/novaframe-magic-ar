/**
 * Escenarios de los mundos 2 a 7: piso, orillas, fondo y luces de cada uno.
 * (El mundo 1 es la plaza y vive en plaza.js.)
 *
 * Todo se mide desde ARENA, que cambia entre las salas largas y las de jefe.
 */

import * as THREE from 'three';
import { ARENA, PUERTA, semilla, TAU } from './datos.js';
import { GEO, pieza, eje, fusionar, caldero, lienzoTextura } from './modelos.js';
import { tinta, brasa, farolColonial, charcoDeLuz, maguey } from './plaza.js';
import { crearArbolado, crearAgua, crearVelo } from './pueblo-natura.js';
import { hongoLindo } from './pueblo-arte.js';

const pt = (x, y, z) => new THREE.Vector3(x, y, z);

/** Palo entre dos puntos. */
function palo(padre, a, b, r, mat, borde = 0.022) {
  const d = b.clone().sub(a), m = pieza(padre, GEO.cilindroBajo(), mat, { p: a.clone().add(b).multiplyScalar(0.5).toArray(), s: [r, d.length(), r], borde });
  m.quaternion.setFromUnitVectors(pt(0, 1, 0), d.normalize());
  return m;
}
/** Raíz o rama gruesa que pasa por varios puntos y se adelgaza. */
function serpiente(padre, puntos, r0, r1, mat, tramos = 10, borde = 0.03) {
  const c = new THREE.CatmullRomCurve3(puntos.map((p) => pt(...p)));
  let a = c.getPoint(0);
  for (let i = 1; i <= tramos; i++) {
    const b = c.getPoint(i / tramos), r = r0 + (r1 - r0) * (i / tramos);
    palo(padre, a, b, r, mat, borde);
    if (i < tramos) pieza(padre, r < 0.06 ? GEO.octa() : GEO.esferaBaja(), mat, { p: b.toArray(), s: r * 0.99, borde: r < 0.06 ? 0 : borde });
    a = b;
  }
}
function ovillo(padre, p, r, color, claro) {
  pieza(padre, GEO.esferaBaja(), tinta(color), { p: [p[0], p[1] + r, p[2]], s: r, borde: 0.03 });
  for (let i = 0; i < 6; i++) pieza(padre, GEO.toroBajo(), tinta(claro), { p: [p[0], p[1] + r, p[2]], s: [r * 1.005, r * 1.005, r * 1.6], r: [i * 0.7 + p[0], i * 1.1 + p[2], 0], borde: 0, sombra: false });
}
function vela(padre, p, h = 0.4, llama = '#ffc46a') {
  pieza(padre, GEO.cilindroBajo(), tinta('#f3e6cf'), { p: [p[0], p[1] + h / 2, p[2]], s: [0.09, h, 0.09], borde: 0.012 });
  pieza(padre, GEO.cilindroBajo(), tinta('#fff8e8'), { p: [p[0] + 0.06, p[1] + h * 0.72, p[2] + 0.04], s: [0.03, h * 0.5, 0.03], borde: 0, sombra: false });
  pieza(padre, GEO.octa(), brasa(llama, 2.4), { p: [p[0], p[1] + h + 0.1, p[2]], s: [0.05, 0.12, 0.05], borde: 0, sombra: false });
}
function pedrusco(padre, p, t, color, az, musgo = null) {
  pieza(padre, GEO.ico(), tinta(color), { p: [p[0], p[1] + t * 0.35, p[2]], s: [t, t * 0.78, t * 0.9], r: [az() * 3, az() * 3, az()], borde: 0.03 });
  if (musgo) pieza(padre, GEO.esferaBaja(), tinta(musgo), { p: [p[0], p[1] + t * 0.8, p[2]], s: [t * 0.72, t * 0.3, t * 0.66], borde: 0, sombra: false });
}
function racimoCristal(padre, p, t, colores, az) {
  for (let i = 0; i < 5; i++) {
    const a = az() * TAU, r = i ? 0.3 * t : 0, h = (i ? 0.5 + az() * 0.6 : 1.35) * t;
    const e = eje(padre, [p[0] + Math.cos(a) * r, p[1], p[2] + Math.sin(a) * r], [Math.sin(a) * 0.35 * (i ? 1 : 0), az() * 3, -Math.cos(a) * 0.35 * (i ? 1 : 0)]);
    const m = brasa(colores[i % colores.length], 0.45);
    pieza(e, GEO.cilindroBajo(), m, { p: [0, h * 0.35, 0], s: [0.16 * t, h * 0.7, 0.16 * t], borde: 0.02 });
    pieza(e, GEO.conoBajo(), m, { p: [0, h * 0.85, 0], s: [0.16 * t, h * 0.32, 0.16 * t], borde: 0.02 });
  }
}
/** Recorre las dos orillas largas y la de abajo. `f(x, z, lado, i)`; lado 0 = abajo. */
function orillas(paso, f) {
  const n = Math.round((ARENA.z * 2) / paso);
  for (const l of [-1, 1]) for (let i = 0; i <= n; i++) f(l * (ARENA.x + 0.35), -ARENA.z + (i / n) * ARENA.z * 2, l, i);
  const m = Math.round((ARENA.x * 2) / paso);
  for (let i = 0; i <= m; i++) f(-ARENA.x + (i / m) * ARENA.x * 2, ARENA.z + 0.4, 0, i);
  // Arriba, a los dos lados de la puerta.
  const k = Math.max(2, Math.round((ARENA.x - PUERTA.ancho / 2 - 0.6) / paso));
  for (const l of [-1, 1]) for (let i = 0; i <= k; i++) f(l * (PUERTA.ancho / 2 + 0.75 + (i / k) * (ARENA.x - PUERTA.ancho / 2 - 0.5)), -ARENA.z - 0.4, 0, i);
}
/** Lugares fuera de la arena, a los lados, arriba y abajo. */
function sembrar(az, n, { cerca = 1.6, lejos = 7 } = {}) {
  const L = [];
  for (let k = 0; k < n * 20 && L.length < n; k++) {
    const x = (az() * 2 - 1) * (ARENA.x + lejos), z = -ARENA.z - 9 + az() * (ARENA.z * 2 + 14);
    const dentro = Math.abs(x) < ARENA.x + cerca && z > -ARENA.z - cerca - 0.6 && z < ARENA.z + cerca;
    if (dentro || (z < -ARENA.z && Math.abs(x) < 3.4) || L.some((o) => Math.hypot(o.x - x, o.z - z) < 1.7)) continue;
    // Abajo nada alto: taparía a los héroes.
    L.push({ x, z, bajo: z > ARENA.z && Math.abs(x) < ARENA.x + 1 });
  }
  return L;
}
const arboleda = (o, az, n, mezcla, op = {}) => {
  const L = sembrar(az, n, op).filter((p) => !p.bajo).map((p, i) => ({ ...p, tipo: mezcla[i % mezcla.length], tam: (op.tam || 1) * (0.8 + az() * 0.45), rot: az() * TAU }));
  o.add(crearArbolado(L, true, false));
};

// ───────────────────────────── Pisos ────────────────────────────────────────

/** Losas irregulares por filas, con canto de luz. */
function losas(c, W, H, az, { fila, tonos, junta, brillo = 'rgba(255,255,255,0.13)', sombra = 'rgba(0,0,0,0.3)', radio = 8 }) {
  c.fillStyle = junta; c.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += fila) for (let x = -az() * fila; x < W;) {
    const w = fila * (1 + az() * 1.3);
    c.fillStyle = tonos[Math.floor(az() * tonos.length)];
    c.beginPath(); c.roundRect(x + 2.5, y + 2.5, w - 5, fila - 5, radio); c.fill();
    c.strokeStyle = brillo; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 9, y + 5); c.lineTo(x + w - 9, y + 5); c.stroke();
    c.strokeStyle = sombra; c.beginPath(); c.moveTo(x + 9, y + fila - 4); c.lineTo(x + w - 9, y + fila - 4); c.stroke();
    if (az() < 0.15) { c.strokeStyle = sombra; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + w * 0.4, y + 4); c.lineTo(x + w * 0.52, y + fila * 0.5); c.lineTo(x + w * 0.45, y + fila - 5); c.stroke(); }
    x += w;
  }
}
/** Vereda que serpentea de abajo a arriba. */
function vereda(c, W, H, ancho, color, onda = 0.1) {
  c.strokeStyle = color; c.lineWidth = ancho; c.lineCap = 'round'; c.beginPath();
  for (let i = -1; i <= 41; i++) { const y = (i / 40) * H, x = W / 2 + Math.sin(i * 0.42) * W * onda * Math.min(1, (40 - i) / 5, i / 5 + 0.2); if (i < 0) c.moveTo(x, y); else c.lineTo(x, y); }
  c.stroke();
}
function manchar(c, W, H, az, colores, n, r0, r1, alfa) {
  for (let i = 0; i < n; i++) {
    c.globalAlpha = alfa * (0.4 + az() * 0.6); c.fillStyle = colores[Math.floor(az() * colores.length)];
    c.beginPath(); c.ellipse(az() * W, az() * H, r0 + az() * (r1 - r0), (r0 + az() * (r1 - r0)) * 0.7, az() * 3, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
}
function matitas(c, W, H, az, n, colores, evita = 0) {
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = az() * W, y = az() * H;
    if (evita && Math.abs(x - W / 2) < evita * (0.7 + az() * 0.6)) continue;
    c.strokeStyle = colores[i % colores.length]; c.lineWidth = 1.6 + az() * 1.8;
    for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(x + k * 2.5, y); c.quadraticCurveTo(x + k * 4, y - 7, x + k * 8, y - 11 - az() * 7); c.stroke(); }
  }
}
function runaDibujada(c, x, y, r, color, alfa = 0.6) {
  c.save(); c.translate(x, y); c.strokeStyle = c.fillStyle = color; c.globalAlpha = alfa; c.lineWidth = r * 0.06;
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.82, 0, TAU); c.stroke();
  // Una huellita: la marca de Villa Pug.
  c.beginPath(); c.ellipse(0, r * 0.2, r * 0.3, r * 0.24, 0, 0, TAU); c.fill();
  for (const [a, b] of [[-0.36, -0.08], [-0.14, -0.32], [0.14, -0.32], [0.36, -0.08]]) { c.beginPath(); c.ellipse(a * r, b * r, r * 0.11, r * 0.14, 0, 0, TAU); c.fill(); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86); c.lineTo(Math.cos(a + 0.1) * r * 0.96, Math.sin(a + 0.1) * r * 0.96); c.stroke(); }
  c.restore();
}

const PISOS = {
  bosque(c, W, H, az) {
    c.fillStyle = '#2c6248'; c.fillRect(0, 0, W, H);
    manchar(c, W, H, az, ['#387a52', '#245440', '#468a56', '#2f6e58'], 240, 24, 90, 0.4);
    vereda(c, W, H, W * 0.36, 'rgba(92,82,62,0.35)'); vereda(c, W, H, W * 0.28, '#6d6049'); vereda(c, W, H, W * 0.2, '#7d6e54');
    for (let i = 0; i < 90; i++) { const y = az() * H, k = y / H * 40, x = W / 2 + Math.sin(k * 0.42) * W * 0.1 + (az() - 0.5) * W * 0.24; c.fillStyle = az() < 0.5 ? '#94836a' : '#5c5240'; c.beginPath(); c.ellipse(x, y, 5 + az() * 11, 4 + az() * 6, az() * 3, 0, TAU); c.fill(); }
    matitas(c, W, H, az, 1500, ['#5da868', '#3f8a58', '#79c072', '#2a6a4c'], W * 0.15);
    manchar(c, W, H, az, ['#d98a4a', '#c05a3a', '#e8b45c'], 120, 4, 9, 0.75);
    for (let i = 0; i < 70; i++) { c.fillStyle = '#b8fff0'; c.globalAlpha = 0.7; c.beginPath(); c.arc(az() * W, az() * H, 2 + az() * 2, 0, TAU); c.fill(); } c.globalAlpha = 1;
  },
  raices(c, W, H, az) {
    c.fillStyle = '#86603f'; c.fillRect(0, 0, W, H);
    manchar(c, W, H, az, ['#956d48', '#75523a', '#a27a52', '#6d5a3a'], 220, 24, 80, 0.42);
    matitas(c, W, H, az, 700, ['#a8a052', '#7f8a44', '#c2a85a'], W * 0.24);
    // Tapete tejido de punto: la vereda que lleva a la cabaña.
    const a = W * 0.4, x0 = (W - a) / 2, col = ['#c8473f', '#e9b24c', '#2f8f88', '#efe0c2', '#c8473f', '#8a4fc0'], paso = W / 40, alto = paso * 0.86;
    c.fillStyle = 'rgba(40,20,14,0.35)'; c.fillRect(x0 - 7, 0, a + 14, H);
    c.fillStyle = '#7a2f2c'; c.fillRect(x0, 0, a, H);
    c.lineCap = 'round'; c.lineWidth = paso * 0.42;
    for (let y = 0, f = 0; y < H + alto; y += alto, f++) for (let x = x0 + paso / 2, k = 0; x < x0 + a; x += paso, k++) {
      const franja = Math.floor(f / 7) % 6, rombo = (k + f) % 8 === 0 || (k - f + 800) % 8 === 0;
      c.strokeStyle = rombo ? '#fff0d2' : col[franja]; c.globalAlpha = 0.86 + az() * 0.14;
      c.beginPath(); c.moveTo(x - paso * 0.3, y - alto * 0.34); c.lineTo(x, y + alto * 0.24); c.lineTo(x + paso * 0.3, y - alto * 0.34); c.stroke();
    }
    c.globalAlpha = 1;
    manchar(c, W, H, az, ['#e0763a', '#d1452f', '#f0b545'], 170, 4, 9, 0.85);
  },
  cristal(c, W, H, az) {
    c.fillStyle = '#2b5a78'; c.fillRect(0, 0, W, H);
    manchar(c, W, H, az, ['#336c86', '#274c74', '#3d7d8c', '#3a5a92'], 240, 24, 90, 0.42);
    matitas(c, W, H, az, 1500, ['#58a8ac', '#4584ac', '#86cfc4', '#5b78bc'], W * 0.1);
    // Piedras para ir pisando.
    for (let i = 0; i < H / 62; i++) {
      const y = i * 62 + 30, x = W / 2 + Math.sin(i * 0.6) * W * 0.12, r = 30 + az() * 13;
      for (const [dy, t, k] of [[5, '#18344e', 1], [0, '#8b9cc2', 1], [-3, '#a7b7d8', 0.8]]) { c.fillStyle = t; c.beginPath(); c.ellipse(x + (i % 2 ? 18 : -18), y + dy, r * k * 1.2, r * k * 0.82, az() * 0.6, 0, TAU); c.fill(); }
    }
    for (let i = 0; i < 100; i++) { const x = az() * W, y = az() * H; c.fillStyle = ['#ffc6ec', '#d8c4ff', '#ffffff'][i % 3]; for (let k = 0; k < 5; k++) { const q = k * TAU / 5; c.beginPath(); c.arc(x + Math.cos(q) * 4, y + Math.sin(q) * 4, 3, 0, TAU); c.fill(); } c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); }
  },
  puerta(c, W, H, az) {
    losas(c, W, H, az, { fila: W / 11, tonos: ['#a08a68', '#927c5e', '#ae9974', '#87755c', '#9c8f70'], junta: '#4c4630' });
    manchar(c, W, H, az, ['#6f8a48', '#59773f'], 90, 14, 46, 0.5);
    matitas(c, W, H, az, 420, ['#8fae54', '#6a8c42'], W * 0.2);
    for (let y = H - W * 0.55; y > 0; y -= W * 1.05) runaDibujada(c, W / 2, y, W * 0.24, '#ffe29a', 0.55);
  },
  caldero(c, W, H, az) {
    losas(c, W, H, az, { fila: W / 14, tonos: ['#3d4a4c', '#354144', '#475659', '#3a4a45'], junta: '#141d1e', brillo: 'rgba(170,255,200,0.1)' });
    // Canales de caldo verde que corren entre las piedras.
    for (const [w, col] of [[26, '#0e1a18'], [17, '#3c9a4a'], [9, '#8cff7a']]) {
      c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round';
      for (const l of [-1, 1]) { c.beginPath(); for (let i = -1; i <= 30; i++) { const y = (i / 29) * H, x = W / 2 + l * (W * 0.34 + Math.sin(i * 0.9 + l) * W * 0.05); if (i < 0) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke(); }
    }
    manchar(c, W, H, az, ['#b46cff', '#8cff7a'], 60, 3, 7, 0.6);
  },
  espejo(c, W, H, az) {
    const n = 10, l = W / n;
    for (let y = 0, j = 0; y < H; y += l, j++) for (let i = 0; i < n; i++) {
      const o = (i + j) % 2; c.fillStyle = o ? ['#4a4470', '#524b7a'][Math.floor(az() * 2)] : ['#8f86b8', '#9990c2'][Math.floor(az() * 2)];
      c.fillRect(i * l, y, l, l);
      c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 2; c.beginPath(); c.moveTo(i * l + 5, y + l - 6); c.lineTo(i * l + 5, y + 5); c.lineTo(i * l + l - 6, y + 5); c.stroke();
      if (az() < 0.4) { c.strokeStyle = o ? 'rgba(150,140,200,0.35)' : 'rgba(70,60,110,0.25)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(i * l + az() * l, y); c.bezierCurveTo(i * l + az() * l, y + l * 0.3, i * l + az() * l, y + l * 0.7, i * l + az() * l, y + l); c.stroke(); }
    }
    // Alfombra vino con greca bordada en oro.
    const a = W * 0.34, x0 = (W - a) / 2;
    c.fillStyle = 'rgba(10,6,24,0.4)'; c.fillRect(x0 - 8, 0, a + 16, H); c.fillStyle = '#6d1f4a'; c.fillRect(x0, 0, a, H);
    c.fillStyle = '#e0ae4a'; for (const x of [x0 + 7, x0 + a - 13]) c.fillRect(x, 0, 6, H);
    c.strokeStyle = '#e0ae4a'; c.lineWidth = 4;
    for (let y = 30; y < H; y += 74) { c.beginPath(); c.moveTo(W / 2, y - 24); c.lineTo(W / 2 + 26, y); c.lineTo(W / 2, y + 24); c.lineTo(W / 2 - 26, y); c.closePath(); c.stroke(); c.fillStyle = '#a53a6c'; c.fill(); }
  },
};
export function pintarPisoMundo(clave, c, W, H) {
  PISOS[clave](c, W, H, semilla(clave.length * 97 + 5));
  // Sombra suave en las orillas: la arena se ve hundida entre su cerca.
  for (const [x0, y0, x1, y1] of [[0, 0, W * 0.12, 0], [W, 0, W * 0.88, 0], [0, 0, 0, W * 0.12], [0, H, 0, H - W * 0.1]]) {
    const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(8,10,26,0.45)'); g.addColorStop(1, 'rgba(8,10,26,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
}

const AFUERA = {
  bosque: ['#25604a', ['#1f5240', '#2f7050', '#2a6858'], ['#4fa066', '#3a8258', '#6ab878']],
  raices: ['#8a6038', ['#7a5232', '#9c7040', '#876a3a'], ['#c2983e', '#a8863a', '#d0703a']],
  cristal: ['#2a5680', ['#244a74', '#30668c', '#3a5a90'], ['#58a4b8', '#4a88b4', '#8fd0d0']],
  puerta: ['#73803f', ['#64723a', '#869048', '#7d7a46'], ['#a8b85a', '#8ea04a', '#c4c06a']],
  caldero: ['#2a373c', ['#222e34', '#35464a', '#2c4240'], ['#3e5a54', '#4a6a5c']],
  espejo: ['#352a5e', ['#2c2250', '#40346e', '#3a2a62'], ['#4c3e80', '#5a4890']],
};
/** Suelo de los alrededores: manchas y matas que se repiten sin costura. */
export function texturaAfuera(clave) {
  const [base, manchas, matas] = AFUERA[clave], az = semilla(clave.length * 53 + 1), L = 512;
  const t = lienzoTextura(L, L, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, L, L);
    // Cada trazo se pinta también del otro lado para que no se note la unión.
    const vueltas = (f) => { for (const a of [-L, 0, L]) for (const b of [-L, 0, L]) { c.save(); c.translate(a, b); f(); c.restore(); } };
    for (let i = 0; i < 46; i++) { const x = az() * L, y = az() * L, r = 22 + az() * 52, k = manchas[i % 3]; vueltas(() => { c.globalAlpha = 0.4; c.fillStyle = k; c.beginPath(); c.ellipse(x, y, r, r * 0.65, 0, 0, TAU); c.fill(); }); }
    c.globalAlpha = 0.85; c.lineCap = 'round';
    for (let i = 0; i < 120; i++) { const x = az() * L, y = az() * L, h = 7 + az() * 7, k = matas[i % matas.length]; vueltas(() => { if (clave === 'espejo') { c.fillStyle = k; c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillRect(-3, -3, 6, 6); c.restore(); return; } c.strokeStyle = k; c.lineWidth = 2.6; for (let j = -1; j <= 1; j++) { c.beginPath(); c.moveTo(x + j * 3, y); c.quadraticCurveTo(x + j * 4, y - h * 0.6, x + j * 8, y - h); c.stroke(); } }); }
    c.globalAlpha = 1;
  });
  t.repeat.set(11, 13);
  t.userData.propia = true;
  return t;
}

// ───────────────────────────── Escenarios ───────────────────────────────────

const ARMAR = {
  /** Bosque de los Susurros: troncos con cara, hongos que alumbran, neblina verde. */
  bosque(o, vivo, az, luces) {
    const corteza = [tinta('#5b4336'), tinta('#6b5040'), tinta('#4d3a32')];
    orillas(1.35, (x, z, l, i) => {
      if (i % 5 === 2) { const h = hongoLindo(i % 2 ? 1 : 2, az); h.position.set(x, 0, z); h.scale.setScalar(1.5 + az() * 0.7); o.add(h); return; }
      if (i % 3 === 0) { pedrusco(o, [x, 0, z], 0.5 + az() * 0.25, ['#5f7070', '#6d7d78', '#52615f'][i % 3], az, '#5a9a56'); return; }
      // Leño tirado con musgo.
      const v = l ? pt(0, 0, 0.72) : pt(0.72, 0, 0), y = 0.28 + az() * 0.08;
      palo(o, pt(x, y, z).sub(v), pt(x, y + (az() - 0.5) * 0.2, z).add(v), 0.27, corteza[i % 3], 0.03);
      for (const s of [-1, 1]) { const p = pt(x, y, z).addScaledVector(v, s * 1.01); pieza(o, GEO.esferaBaja(), tinta('#c9a273'), { p: p.toArray(), s: l ? [0.22, 0.22, 0.04] : [0.04, 0.22, 0.22], borde: 0 }); }
      pieza(o, GEO.esferaBaja(), tinta('#5fa05a'), { p: [x, y + 0.24, z], s: l ? [0.24, 0.1, 0.55] : [0.55, 0.1, 0.24], borde: 0, sombra: false });
    });
    // Árboles viejos con cara: susurran a los lados.
    for (let i = 0; i < Math.round(ARENA.z / 3.2); i++) {
      const l = i % 2 ? 1 : -1, z = ARENA.z - 3 - i * 6.2; if (z < -ARENA.z) break;
      const q = eje(o, [l * (ARENA.x + 2.3), 0, z], [0, -l * 1.15, 0]);
      serpiente(q, [[0, -0.2, 0], [0.1, 1.4, 0], [-0.15, 2.8, 0], [0.2, 4.4, -0.2]], 0.85, 0.5, corteza[i % 3], 7, 0.05);
      for (const s of [-1, 1]) {
        serpiente(q, [[s * 0.4, 0.3, 0.2], [s * 1, 0.1, 0.5], [s * 1.5, -0.15, 0.7]], 0.3, 0.1, corteza[1], 4);
        serpiente(q, [[s * 0.3, 2.7, 0], [s * 1.2, 3.3, 0.2], [s * 1.7, 4.2, 0.1]], 0.26, 0.09, corteza[1], 5);
        pieza(q, GEO.esferaBaja(), tinta('#1b1418'), { p: [s * 0.3, 1.75, 0.68], s: [0.17, 0.22, 0.12], borde: 0.02, sombra: false });
        pieza(q, GEO.esferaBaja(), brasa('#c8ff7a', 1.5), { p: [s * 0.3, 1.72, 0.79], s: 0.06, borde: 0, sombra: false });
        palo(q, pt(s * 0.12, 2.03, 0.74), pt(s * 0.52, 2.18, 0.6), 0.07, corteza[2], 0.015);
      }
      pieza(q, GEO.cono(), corteza[1], { p: [0, 1.45, 0.85], s: [0.12, 0.4, 0.12], r: [1.4, 0, 0], borde: 0.02 });
      pieza(q, GEO.esferaBaja(), tinta('#1b1418'), { p: [0, 1.02, 0.76], s: [0.26, 0.1 + (i % 3) * 0.05, 0.1], borde: 0.02, sombra: false });
    }
    arboleda(o, az, 44, ['oyamel', 'encino', 'oyamel', 'ahuehuete', 'fresno'], { cerca: 3.1, lejos: 11 });
    for (const p of sembrar(az, 34, { cerca: 1.1, lejos: 5 })) { const h = hongoLindo(Math.floor(az() * 3), az); h.position.set(p.x, 0, p.z); h.scale.setScalar(0.8 + az() * 1.4); o.add(h); }
    luces.push('#5fe8d8', '#9affa0');
    vivo.push({ tipo: 'luciernagas', color: ['#d8ff7a', '#9ffff0'], n: 26 });
  },

  /** Cabaña de Lana: otoño, agujas gigantes por cerca, ropa tejida al sol. */
  raices(o, vivo, az, luces) {
    const lana = [['#c8473f', '#e8756a'], ['#e0a03c', '#f6c56c'], ['#2f8f88', '#58bdb2'], ['#8a4fc0', '#b687e4'], ['#d9cdb4', '#f4ead6']];
    let ant = null;
    orillas(1.7, (x, z, l, i) => {
      // Aguja de tejer clavada; de una a otra va una hebra.
      const c = lana[i % 5];
      palo(o, pt(x, -0.1, z), pt(x + (az() - 0.5) * 0.12, 1.45, z), 0.075, tinta(i % 2 ? '#dcb27a' : '#c9945a'));
      pieza(o, GEO.esfera(), tinta(c[0]), { p: [x, 1.55, z], s: 0.17, borde: 0.022 });
      if (ant && ant.l === l && Math.hypot(ant.x - x, ant.z - z) < 2.5) for (const y of [0.45, 0.95]) serpiente(o, [[ant.x, y, ant.z], [(ant.x + x) / 2, y - 0.16, (ant.z + z) / 2], [x, y, z]], 0.05, 0.05, tinta(lana[(i + (y > 0.5 ? 2 : 0)) % 5][0]), 4, 0.012);
      if (i % 4 === 1) ovillo(o, [x + l * 0.75, 0, z + 0.4], 0.45 + az() * 0.25, c[0], c[1]);
      ant = { x, z, l };
    });
    // La cabaña: paredes de punto y techo de estambre enrollado.
    const k = eje(o, [0, 0, -ARENA.z - 3.6]);
    for (let f = 0; f < 9; f++) pieza(k, GEO.toro(), tinta(lana[[0, 0, 4, 0, 0, 1, 0, 0, 4][f]][f % 2]), { p: [0, 0.2 + f * 0.32, 0], s: [2.9, 2.3, 1.05], r: [Math.PI / 2, 0, 0], borde: 0.02 });
    pieza(k, GEO.cilindro(), tinta('#8f2f2c'), { p: [0, 1.45, 0], s: [2.85, 2.9, 2.25], borde: 0 });
    for (let f = 0; f < 11; f++) { const r = 3.7 * (1 - f / 11.5); pieza(k, GEO.toro(), tinta(f % 3 === 2 ? '#f6c56c' : f % 2 ? '#2f8f88' : '#287a76'), { p: [0, 3 + f * 0.31, 0], s: [r, r * 0.8, 1.05], r: [Math.PI / 2, 0, 0], borde: 0.02 }); }
    pieza(k, GEO.cono(), tinta('#236a68'), { p: [0, 4.6, 0], s: [3.6, 3.4, 2.9], borde: 0 });
    pieza(k, GEO.esfera(), tinta('#f4ead6'), { p: [0, 6.5, 0], s: 0.5, borde: 0.03 });
    for (const x of [-1.9, 1.9]) { pieza(k, GEO.cilindro(), brasa('#ffc85a', 1.1), { p: [x, 1.6, 1.86], s: [0.46, 0.1, 0.46], r: [Math.PI / 2, 0, -x * 0.25], borde: 0.04 }); luces.push(null); }
    pieza(k, GEO.cilindro(), tinta('#5a3424'), { p: [0, 1.1, 2.2], s: [0.95, 0.2, 1.2], r: [Math.PI / 2, 0, 0], borde: 0.04 });
    // Tendederos con bufandas y suéteres.
    for (const l of [-1, 1]) for (let z = ARENA.z - 5; z > -ARENA.z + 2; z -= 9) {
      const x = l * (ARENA.x + 2.1), a = pt(x, 2.5, z), b = pt(x + l * 0.6, 2.5, z - 4.4);
      for (const q of [a, b]) palo(o, pt(q.x, 0, q.z), pt(q.x, 2.6, q.z), 0.08, tinta('#8a5a3a'));
      serpiente(o, [a.toArray(), [(a.x + b.x) / 2, 2.2, (a.z + b.z) / 2], b.toArray()], 0.022, 0.022, tinta('#f4ead6'), 5, 0);
      for (let q = 0; q < 4; q++) {
        const u = (q + 0.6) / 4.2, c = lana[(q + Math.round(Math.abs(z))) % 5], e = eje(o, [a.x + (b.x - a.x) * u, 1.75 - Math.sin(u * 3.1) * 0.25, a.z + (b.z - a.z) * u], [0, Math.PI / 2, (az() - 0.5) * 0.15]);
        for (let f = 0; f < 5; f++) pieza(e, GEO.caja(), tinta(c[f % 2]), { p: [0, 0.4 - f * 0.2, 0], s: [q % 2 ? 0.4 : 0.72, 0.2, 0.07], borde: 0.016 });
        if (!(q % 2)) for (const s of [-1, 1]) pieza(e, GEO.caja(), tinta(c[0]), { p: [s * 0.45, 0.2, 0], s: [0.22, 0.6, 0.07], r: [0, 0, s * 0.35], borde: 0.016 });
      }
    }
    arboleda(o, az, 36, ['flamboyan', 'flamboyan', 'naranjo', 'encino'], { cerca: 3.4, lejos: 11 });
    for (const p of sembrar(az, 18, { cerca: 1.4, lejos: 5 })) ovillo(o, [p.x, 0, p.z], 0.35 + az() * 0.4, ...lana[Math.floor(az() * 5)]);
    luces.length = 0; luces.push('#ffb45a', '#ff9a4a');
    vivo.push({ tipo: 'hojas', color: ['#e0763a', '#f0b545', '#d1452f'] });
  },

  /** Bosque Lejano: noche azul, lagunas, cristales y farolitos de papel que flotan. */
  cristal(o, vivo, az, luces) {
    const vidrio = ['#8fd8ff', '#c7a4ff', '#ffb4e4', '#9af0e0'];
    orillas(1.45, (x, z, l, i) => {
      if (i % 3 === 1) racimoCristal(o, [x, 0, z], 0.62 + az() * 0.4, [vidrio[i % 4], vidrio[(i + 1) % 4]], az);
      else pedrusco(o, [x, 0, z], 0.52 + az() * 0.24, ['#5c6c94', '#6c7ca8', '#4f5e88'][i % 3], az, '#4fa39c');
    });
    for (const l of [-1, 1]) for (let z = ARENA.z - 4; z > -ARENA.z; z -= 11) {
      const w = crearAgua(2.2, 4, { hondo: '#1b3f7a', bajo: '#4fb0d0', espuma: '#e4f6ff', semillaAgua: Math.abs(Math.round(z)) + 3 });
      w.position.set(l * (ARENA.x + 3.6), 0.02, z - (l > 0 ? 4 : 0)); vivo.push({ tipo: 'suelto', obj: w });
    }
    // Arco de piedra al fondo, con estrellas dentro.
    const q = eje(o, [0, 0, -ARENA.z - 4.4]);
    for (let i = 0; i <= 14; i++) { const a = -0.3 + (i / 14) * (Math.PI + 0.6); pieza(q, GEO.caja(), tinta(['#7f8ab4', '#6c78a4', '#929dc4'][i % 3]), { p: [Math.cos(a) * 2.7, 2.4 + Math.sin(a) * 2.7, 0], s: [0.85, 0.72, 0.95], r: [0, 0, a], borde: 0.04 }); }
    const velo = crearVelo(); velo.scale.set(2.35, 2.35, 1); velo.position.set(0, 2.4, -ARENA.z - 4.4); velo.material.uniforms.tono.value.set('#6f7cff'); vivo.push({ tipo: 'suelto', obj: velo });
    for (const l of [-1, 1]) racimoCristal(q, [l * 3.6, 0, 0.6], 1.9, vidrio, az);
    arboleda(o, az, 40, ['jacaranda', 'sauce', 'jacaranda', 'oyamel'], { cerca: 3.2, lejos: 11 });
    // Farolitos de papel.
    for (let i = 0; i < 12; i++) {
      const f = new THREE.Group(), c = ['#ffb0d8', '#ffe08a', '#a8e4ff'][i % 3];
      pieza(f, GEO.esfera(), brasa(c, 0.9), { s: [0.3, 0.38, 0.3], borde: 0.025, sombra: false });
      for (const y of [-0.22, -0.08, 0.08, 0.22]) { const r = 0.305 * Math.sqrt(1 - (y / 0.38) ** 2); pieza(f, GEO.toroFino(), tinta('#c2476e'), { p: [0, y, 0], s: [r, r, 0.22], r: [Math.PI / 2, 0, 0], borde: 0, sombra: false }); }
      for (const y of [-0.38, 0.38]) pieza(f, GEO.cilindroBajo(), tinta('#e0b04a'), { p: [0, y, 0], s: [0.1, 0.06, 0.1], borde: 0.01, sombra: false });
      pieza(f, GEO.conoBajo(), tinta('#c2476e'), { p: [0, -0.58, 0], s: [0.06, 0.32, 0.06], borde: 0.01, sombra: false });
      f.position.set((i % 2 ? 1 : -1) * (ARENA.x + 1 + az() * 2.2), 2 + az() * 1.1, ARENA.z - (i / 12) * ARENA.z * 2);
      vivo.push({ tipo: 'flota', obj: f, y: f.position.y, f: az() * 6 });
    }
    luces.push('#7fb4ff', '#ff9fe0');
    vivo.push({ tipo: 'luciernagas', color: ['#ffd0f0', '#a9e8ff'], n: 22 });
  },

  /** La Puerta de Raíces: ruinas doradas que las raíces se comieron. */
  puerta(o, vivo, az, luces) {
    const raiz = [tinta('#6d4a34'), tinta('#7d5940'), tinta('#5b3d2e')], piedra = ['#b89c70', '#a58a62', '#cbb084'];
    orillas(2.35, (x, z, l, i) => {
      if (i % 3 === 0) {
        // Columna rota con su runa encendida.
        const h = 0.9 + ((i * 7) % 3) * 0.55;
        pieza(o, GEO.caja(), tinta(piedra[1]), { p: [x, 0.14, z], s: [0.95, 0.28, 0.95], borde: 0.03 });
        pieza(o, GEO.cilindro(), tinta(piedra[i % 3]), { p: [x, 0.28 + h / 2, z], s: [0.34, h, 0.34], borde: 0.03 });
        for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; pieza(o, GEO.cilindroBajo(), tinta(piedra[2]), { p: [x + Math.cos(a) * 0.31, 0.28 + h / 2, z + Math.sin(a) * 0.31], s: [0.06, h * 0.96, 0.06], borde: 0, sombra: false }); }
        pieza(o, GEO.caja(), tinta(piedra[1]), { p: [x, 0.36 + h, z], s: [0.85, 0.2, 0.85], r: [0, 0.2, i % 2 ? 0.1 : 0], borde: 0.03 });
        pieza(o, GEO.octa(), brasa('#ffd36a', 1.4), { p: [x, 0.75 + h, z], s: [0.13, 0.22, 0.13], borde: 0.015 });
      } else {
        const v = l ? [0, 1.2] : [1.2, 0], a = 0.5 + az() * 0.55;
        serpiente(o, [[x - v[0], -0.15, z - v[1]], [x - v[0] * 0.4, a, z - v[1] * 0.4 + 0.1], [x + v[0] * 0.4, a * 0.7, z + v[1] * 0.4], [x + v[0] * 1.1, -0.15, z + v[1] * 1.1]], 0.26, 0.17, raiz[i % 3], 7);
        pedrusco(o, [x + l * 0.5, 0, z], 0.4 + az() * 0.2, piedra[i % 3], az, '#7a9a4a');
      }
    });
    for (const l of [-1, 1]) for (let z = ARENA.z - 1; z > -ARENA.z - 2; z -= 7.5) {
      // Raíces enormes que bajan de lo alto.
      const x = l * (ARENA.x + 1.8 + az());
      serpiente(o, [[x, -0.3, z], [x + l * 0.3, 1.8, z - 1], [x + l * 1.6, 3.1, z - 2.2], [x + l * 4, 3.2, z - 3], [x + l * 6.5, 1, z - 4]], 0.62, 0.4, raiz[Math.floor(az() * 3)], 11, 0.05);
      maguey(o, [l * (ARENA.x + 1.5), 0, z - 3.6], 1.3, az);
    }
    for (const l of [-1, 1]) {
      const b = eje(o, [l * 5, 0, -ARENA.z - 3.2]);
      for (let f = 0; f < 5; f++) for (let x = -2; x <= 2; x++) if (!(f === 4 && x * l > 0)) pieza(b, GEO.caja(), tinta(piedra[(f + x + 6) % 3]), { p: [x + (f % 2) * 0.35, 0.36 + f * 0.7, 0], s: [0.96, 0.66, 0.9], borde: 0.03 });
      serpiente(b, [[-2.4 * l, 4.4, 0.2], [-0.8 * l, 2.7, 0.7], [0.6 * l, 1.6, 0.6], [2 * l, -0.2, 1]], 0.4, 0.2, raiz[1], 9, 0.04);
    }
    arboleda(o, az, 30, ['ahuehuete', 'encino', 'fresno'], { cerca: 4.2, lejos: 12 });
    luces.push('#ffc45a', '#ffd98a');
    vivo.push({ tipo: 'luciernagas', color: ['#ffd36a', '#fff0b0'], n: 20 });
  },

  /** El Caldero: cueva húmeda con frascos, velas y caldo que alumbra. */
  caldero(o, vivo, az, luces) {
    const roca = ['#3e4650', '#4a525e', '#343b46'], frasco = ['#8cff7a', '#ff7ab8', '#7ac8ff', '#ffc24a', '#c08cff'];
    orillas(1.5, (x, z, l, i) => {
      if (i % 4 === 2) {
        // Repisa con frascos.
        const e = eje(o, [x, 0, z], [0, l ? -l * Math.PI / 2 : 0, 0]);
        pieza(e, GEO.caja(), tinta('#6b4430'), { p: [0, 0.62, 0], s: [1.35, 0.1, 0.5], borde: 0.025 });
        for (const s of [-0.55, 0.55]) pieza(e, GEO.caja(), tinta('#573626'), { p: [s, 0.3, 0], s: [0.12, 0.6, 0.42], borde: 0.02 });
        for (let k = 0; k < 4; k++) { const c = frasco[(i + k) % 5], X = -0.48 + k * 0.32, h = 0.2 + az() * 0.12; pieza(e, GEO.esferaBaja(), brasa(c, 0.8), { p: [X, 0.68 + h * 0.6, 0], s: [0.13, h * 0.7, 0.13], borde: 0.016 }); pieza(e, GEO.cilindroBajo(), tinta('#c99a68'), { p: [X, 0.72 + h * 1.3, 0], s: [0.055, 0.09, 0.055], borde: 0.01 }); }
        return;
      }
      pedrusco(o, [x, 0, z], 0.55 + az() * 0.35, roca[i % 3], az, i % 3 ? null : '#4c7a5c');
      if (i % 3 === 0) vela(o, [x - (l || 0) * 0.35, 0.45, z], 0.3 + az() * 0.25);
    });
    for (const p of sembrar(az, 60, { cerca: 1.6, lejos: 9 })) {
      const h = p.bajo ? 0.7 : 1.6 + az() * 3.4, r = 0.5 + az() * 0.5;
      pieza(o, GEO.conoBajo(), tinta(roca[Math.floor(az() * 3)]), { p: [p.x, h / 2 - 0.1, p.z], s: [r, h, r], r: [0, az() * 3, (az() - 0.5) * 0.12], borde: 0.04 });
      if (az() < 0.3) { const g = hongoLindo(1 + Math.floor(az() * 2), az); g.position.set(p.x + 0.8, 0, p.z + 0.5); g.scale.setScalar(1.3); o.add(g); }
    }
    // Al fondo, el humo del caldero grande y una luna de ventana.
    const c = caldero(); c.scale.setScalar(1.9); c.position.set(0, 0, -ARENA.z - 4.6); vivo.push({ tipo: 'suelto', obj: c }, { tipo: 'caldero', obj: c });
    for (const l of [-1, 1]) for (let i = 0; i < 3; i++) vela(o, [l * (1.9 + i * 0.4), 0, -ARENA.z - 3.4 + i * 0.5], 0.9 - i * 0.2);
    o.add(crearArbolado(sembrar(az, 12, { cerca: 3.6, lejos: 9 }).filter((p) => !p.bajo).map((p) => ({ ...p, tipo: 'seco', tam: 1.2 + az() * 0.5 })), true, false));
    luces.push('#7dff8a', '#ffb05a');
    vivo.push({ tipo: 'burbujas', color: ['#8cff7a', '#d0ffb0'] });
  },

  /** La Jaula del Espejo: salón de la bruja, lleno de espejos y cortinas. */
  espejo(o, vivo, az, luces) {
    const oro = tinta('#d9a441'), marmol = ['#7a70a6', '#6b6196'];
    orillas(1.6, (x, z, l, i) => {
      pieza(o, GEO.caja(), tinta(marmol[i % 2]), { p: [x, 0.22, z], s: l ? [0.6, 0.44, 1.62] : [1.62, 0.44, 0.6], borde: 0.03 });
      pieza(o, GEO.caja(), oro, { p: [x, 0.47, z], s: l ? [0.68, 0.07, 1.62] : [1.62, 0.07, 0.68], borde: 0.015 });
      if (!l) { if (i % 3 === 1 && z > 0) vela(o, [x, 0.5, z], 0.35, '#d9a8ff'); return; }
      const e = eje(o, [x + l * 0.35, 0.5, z], [0, -l * 1.25, 0]);
      if (i % 3 === 1) {
        // Espejo de marco dorado; cada uno mira hacia adentro.
        pieza(e, GEO.toro(), oro, { p: [0, 1.25, 0], s: [0.62, 0.95, 0.8], borde: 0.025 });
        pieza(e, GEO.disco(), brasa('#9fc4ff', 0.55), { p: [0, 1.25, 0.02], s: [0.58, 0.9, 1], borde: 0, sombra: false });
        for (const [a, b, w] of [[-0.16, 1.5, 0.09], [0.02, 1.3, 0.04]]) pieza(e, GEO.caja(), brasa('#f2f8ff', 0.9), { p: [a, b, 0.04], s: [w, 0.8, 0.01], r: [0, 0, -0.5], borde: 0, sombra: false });
        pieza(e, GEO.octa(), brasa('#c27bff', 1), { p: [0, 2.35, 0.05], s: [0.14, 0.2, 0.09], borde: 0.018 });
      } else if (i % 3 === 0) {
        // Candelabro.
        palo(e, pt(0, 0, 0), pt(0, 1.3, 0), 0.06, oro);
        for (const s of [-0.32, 0, 0.32]) { pieza(e, GEO.cilindroBajo(), oro, { p: [s, 1.3 + (s ? 0 : 0.14), 0], s: [0.11, 0.05, 0.11], borde: 0.012 }); vela(e, [s, 1.32 + (s ? 0 : 0.14), 0], 0.28, '#d9a8ff'); }
        palo(e, pt(-0.32, 1.28, 0), pt(0.32, 1.28, 0), 0.035, oro);
      }
    });
    // Columnas con cortinas recogidas y, detrás, más oscuridad.
    for (const l of [-1, 1]) for (let z = ARENA.z - 2; z > -ARENA.z - 1; z -= 5.2) {
      const x = l * (ARENA.x + 2.4);
      pieza(o, GEO.cilindro(), tinta('#5b5288'), { p: [x, 2.4, z], s: [0.42, 4.8, 0.42], borde: 0.04 });
      for (const y of [0.2, 4.6]) pieza(o, GEO.cilindro(), oro, { p: [x, y, z], s: [0.56, 0.3, 0.56], borde: 0.03 });
      for (let k = 0; k < 7; k++) { const u = k / 6; pieza(o, GEO.cilindroBajo(), tinta(k % 2 ? '#7a2258' : '#92306c'), { p: [x + l * 0.25, 2.5 + Math.abs(u - 0.5) * 1.1, z - 0.7 - u * 3.8], s: [0.33, 4.2 - Math.abs(u - 0.5) * 2, 0.33], borde: 0.025 }); }
    }
    // Vitral al fondo.
    const v = eje(o, [0, 0, -ARENA.z - 3.2]);
    pieza(v, GEO.caja(), tinta('#453c70'), { p: [0, 2.8, -0.4], s: [ARENA.x * 2 + 6, 5.6, 0.5], borde: 0 });
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; pieza(v, GEO.conoBajo(), brasa(['#c27bff', '#ff8fd0', '#7fb8ff', '#ffd36a'][i % 4], 0.9), { p: [Math.cos(a) * 1.05, 3.6 + Math.sin(a) * 1.05, 0], s: [0.23, 1.7, 0.06], r: [0, 0, a + Math.PI / 2], borde: 0, sombra: false }); }
    pieza(v, GEO.toro(), oro, { p: [0, 3.6, 0], s: 2, borde: 0.04 }); pieza(v, GEO.esfera(), brasa('#fff0c8', 1.2), { p: [0, 3.6, 0.05], s: [0.3, 0.3, 0.1], borde: 0.02 });
    for (const l of [-1, 1]) farolColonial(v, [l * 3.4, 2.4, 0.3], 1.5);
    luces.push('#b98cff', '#ff9ad8');
    vivo.push({ tipo: 'luciernagas', color: ['#d98cff', '#cfe0ff'], n: 18 });
  },
};

/** Arco de la puerta de cada mundo: lo primero que se ve al fondo de la sala. */
function arcoSalida(o, clave, az) {
  const q = eje(o, [0, 0, -ARENA.z - 0.55]), r = PUERTA.ancho / 2 + 0.35;
  const madera = tinta({ bosque: '#5b4336', raices: '#a5703f', cristal: '#7f8ab4', puerta: '#6d4a34', caldero: '#444c58', espejo: '#d9a441' }[clave]);
  if (['bosque', 'puerta'].includes(clave)) {
    for (const l of [-1, 1]) for (let k = 0; k < 3; k++) serpiente(q, [[l * (r + 0.5 + k * 0.35), -0.2, k * 0.2], [l * (r + 0.05), 1.3, (k - 1) * 0.15], [l * (r * 0.6), 2.5 + k * 0.12, 0], [-l * 0.35, 2.95 + k * 0.14, (k - 1) * 0.15]], 0.24, 0.09, madera, 10);
    for (let i = 0; i < 16; i++) { const a = (i / 15) * Math.PI; pieza(q, GEO.ico(), tinta(i % 3 ? '#5f9a58' : '#86bf62'), { p: [Math.cos(a) * r * 1.02, 1.5 + Math.sin(a) * 1.5, 0.1 + az() * 0.2], s: [0.28, 0.17, 0.24], r: [0, az() * 3, 0], borde: 0.02 }); }
  } else for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI;
    pieza(q, clave === 'raices' ? GEO.esfera() : GEO.caja(), clave === 'raices' ? tinta(['#c8473f', '#e0a03c', '#2f8f88'][i % 3]) : madera, { p: [Math.cos(a) * r, 1.45 + Math.sin(a) * r * 0.85, 0], s: clave === 'raices' ? 0.27 : [0.42, 0.36, 0.45], r: [0, 0, a], borde: 0.025 });
  }
  if (!['bosque', 'puerta'].includes(clave)) for (const l of [-1, 1]) pieza(q, GEO.cilindro(), madera, { p: [l * r, 0.75, 0], s: [0.24, 1.5, 0.24], borde: 0.03 });
  for (const l of [-1, 1]) farolColonial(q, [l * (r + 0.05), 1.55, 0.42], 0.95);
}

/**
 * Arma el escenario de un mundo.
 * @returns {{ estatico, vivo, luces }} `vivo` es lo que se mueve; `luces`, [x, y, z, color].
 */
export function crearEscenario(clave) {
  const o = new THREE.Group(), vivo = [], tonos = [], az = semilla(clave.length * 131 + 9);
  ARMAR[clave](o, vivo, az, tonos);
  arcoSalida(o, clave, az);
  // El arbolado se repite por instancias: se saca antes de fusionar lo demás.
  const sueltos = []; o.traverse((n) => { if (n.isInstancedMesh) sueltos.push(n); });
  for (const m of sueltos) m.removeFromParent();
  const estatico = fusionar(o);
  if (sueltos.length) estatico.add(...sueltos);
  const luces = [];
  for (const l of [-1, 1]) for (let i = 0, z = -ARENA.z + 2; z < ARENA.z - 3.5; z += 6.6, i++) {
    const c = charcoDeLuz(tonos[(i + (l > 0 ? 1 : 0)) % 2], 3, 0.3);
    c.position.set(l * (ARENA.x - 0.6), 0.016, z + (l > 0 ? 2 : 0)); estatico.add(c);
  }
  for (const [x, i] of [[-1, 0], [1, 1]]) luces.push([x * (ARENA.x - 1), 2.7, -5, tonos[i]], [x * (ARENA.x - 1), 2.7, 5, tonos[1 - i]]);
  return { estatico, vivo, luces };
}

// ───────────────────────────── Obstáculos ───────────────────────────────────

/** Estorbo del mundo (radio 1; la escena lo escala). null si lo hace otro módulo. */
export function crearEstorbo(tipo, i = 0) {
  const o = new THREE.Group(), az = semilla(i * 7 + 3);
  if (tipo === 'tocon') {
    pieza(o, GEO.cilindro(), tinta('#6b5040'), { p: [0, 0.36, 0], s: [0.8, 0.72, 0.8], borde: 0.035 });
    for (let k = 0; k < 6; k++) { const a = k * 1.05; serpiente(o, [[Math.cos(a) * 0.62, 0.45, Math.sin(a) * 0.62], [Math.cos(a) * 0.9, 0.16, Math.sin(a) * 0.9], [Math.cos(a) * 1.15, -0.06, Math.sin(a) * 1.15]], 0.2, 0.08, tinta(k % 2 ? '#5b4336' : '#735744'), 3); }
    pieza(o, GEO.cilindro(), tinta('#d8b07a'), { p: [0, 0.73, 0], s: [0.72, 0.03, 0.72], borde: 0.012 });
    for (const r of [0.52, 0.33, 0.15]) pieza(o, GEO.toroFino(), tinta('#a7804f'), { p: [0, 0.75, 0], s: [r, r, 0.3], r: [Math.PI / 2, 0, 0], borde: 0, sombra: false });
    const h = hongoLindo(i % 3, az); h.position.set(0.72, 0.1, 0.42); h.scale.setScalar(1); o.add(h);
  } else if (tipo === 'canasto') {
    for (let f = 0; f < 5; f++) pieza(o, GEO.toro(), tinta(f % 2 ? '#c08a4c' : '#d9a663'), { p: [0, 0.12 + f * 0.15, 0], s: [0.62 + f * 0.045, 0.62 + f * 0.045, 0.62], r: [Math.PI / 2, 0, 0], borde: 0.018 });
    pieza(o, GEO.cilindro(), tinta('#a87440'), { p: [0, 0.36, 0], s: [0.66, 0.68, 0.66], borde: 0 });
    [['#c8473f', '#e8756a'], ['#2f8f88', '#58bdb2'], ['#e0a03c', '#f6c56c']].forEach(([a, b], k) => { const q = k * 2.1 + i; ovillo(o, [Math.cos(q) * 0.33, 0.62, Math.sin(q) * 0.33], 0.33, a, b); });
    palo(o, pt(-0.35, 0.8, 0.1), pt(0.5, 1.75, -0.25), 0.04, tinta('#e8d2a8')); palo(o, pt(0.35, 0.8, 0.1), pt(-0.4, 1.7, -0.2), 0.04, tinta('#e8d2a8'));
  } else if (tipo === 'tronco') {
    pedrusco(o, [0, 0, 0], 0.85, '#6c7ca8', az, '#4fa39c'); racimoCristal(o, [0.25, 0.35, 0.3], 0.75, ['#8fd8ff', '#c7a4ff', '#ffb4e4'], az); racimoCristal(o, [-0.6, 0, 0.35], 0.5, ['#9af0e0', '#8fd8ff'], az);
  } else if (tipo === 'raiz') {
    for (let k = 0; k < 4; k++) { const a = k * 0.8 + i, x = Math.cos(a), z = Math.sin(a); serpiente(o, [[-x * 0.95, -0.12, -z * 0.95], [-x * 0.4, 0.75 + (k % 2) * 0.35, -z * 0.4], [x * 0.4, 0.85, z * 0.4], [x * 0.95, -0.12, z * 0.95]], 0.21, 0.14, tinta(['#6d4a34', '#7d5940', '#5b3d2e'][k % 3]), 8); }
    pieza(o, GEO.octa(), brasa('#ffd36a', 1.3), { p: [0, 0.36, 0], s: [0.2, 0.3, 0.2], borde: 0.02 });
  } else if (tipo === 'olla') {
    pieza(o, GEO.esfera(), tinta('#8a4a38'), { p: [0, 0.52, 0], s: [0.86, 0.6, 0.86], borde: 0.035 });
    pieza(o, GEO.toro(), tinta('#a55c44'), { p: [0, 0.98, 0], s: [0.6, 0.6, 0.6], r: [Math.PI / 2, 0, 0], borde: 0.02 });
    pieza(o, GEO.disco(), brasa(['#8cff7a', '#ff7ab8', '#ffc24a'][i % 3], 1.2), { p: [0, 1.03, 0], s: 0.52, r: [-Math.PI / 2, 0, 0], borde: 0, sombra: false });
    for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; pieza(o, GEO.octa(), tinta(k % 2 ? '#f0c45a' : '#58bdb2'), { p: [Math.cos(a) * 0.85, 0.55, Math.sin(a) * 0.85], s: [0.07, 0.12, 0.07], borde: 0, sombra: false }); }
    for (const [x, z, s] of [[0.22, 0.1, 0.13], [-0.2, 0.2, 0.09], [0, -0.25, 0.11]]) pieza(o, GEO.esferaBaja(), brasa('#eaffd8', 0.9), { p: [x, 1.07, z], s, borde: 0, sombra: false });
  } else if (tipo === 'baul') {
    const m = tinta('#6a3a66'), oro = tinta('#d9a441');
    pieza(o, GEO.caja(), m, { p: [0, 0.36, 0], s: [1.45, 0.72, 1], borde: 0.035 }); pieza(o, GEO.cilindro(), tinta('#7d4a78'), { p: [0, 0.72, 0], s: [0.5, 1.45, 0.34], r: [0, 0, Math.PI / 2], borde: 0.03 });
    for (const x of [-0.5, 0.5]) { pieza(o, GEO.caja(), oro, { p: [x, 0.36, 0], s: [0.14, 0.75, 1.06], borde: 0.012 }); pieza(o, GEO.cilindro(), oro, { p: [x, 0.72, 0], s: [0.53, 0.14, 0.37], r: [0, 0, Math.PI / 2], borde: 0.012 }); }
    pieza(o, GEO.caja(), oro, { p: [0, 0.68, 0.53], s: [0.26, 0.3, 0.06], borde: 0.015 }); pieza(o, GEO.esferaBaja(), tinta('#2a1b2e'), { p: [0, 0.66, 0.57], s: 0.05, borde: 0, sombra: false });
  } else return null;
  return fusionar(o);
}
