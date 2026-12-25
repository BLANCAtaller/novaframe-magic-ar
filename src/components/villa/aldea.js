/**
 * Mundo abierto de Villa Pug: el pueblo que se explora entre aventuras.
 *
 * Solo simula (no dibuja): mapa, vecinos, misiones encadenadas, objetos que
 * se recogen, gatos hechizados que andan sueltos y un combate ligero con la
 * misma regla de siempre (quieto, Matías dispara solo). Los portales llevan a
 * los mundos de combate del motor; al volver, la misión avanza.
 *
 * El progreso se guarda en localStorage (`villapug.aldea.v1`).
 *
 * El pueblo es un `mapa` más (PUEBLO): `crearAldea({ mapa })` sirve igual para
 * las otras tierras, que están descritas en tierras.js.
 */

import { clamp, TAU, semilla, MUNDOS } from './datos.js';
import { moverGalletas } from './bolsa.js';

/** Medio ancho y medio fondo del pueblo. */
export const ALDEA = { x: 34, z: 34 };
const CLAVE_ALDEA = 'villapug.aldea.v1';
const R_HEROE = 0.42;
const R_GATO = 0.4;
const DISTANCIA_HABLAR = 2.3;

// ───────────────────────────── Mapa ─────────────────────────────────────────

export const ZONAS_ALDEA = [
  { clave: 'plaza', nombre: 'Plaza de Villa Pug', x: 0, z: 0, r: 9, llega: [0, 6.4] },
  { clave: 'casa', nombre: 'Casa de la Abuelita', x: -17, z: 14, r: 8, llega: [-12.5, 17] },
  { clave: 'callejon', nombre: 'El Callejón', x: 24, z: 2, r: 9, llega: [22, 2] },
  { clave: 'bosque', nombre: 'Orilla del Bosque', x: 0, z: -26, r: 11, llega: [0, -20.5] },
  { clave: 'raices', nombre: 'Camino de Raíces', x: -25, z: -20, r: 9, llega: [-22, -19.5] },
  { clave: 'cristal', nombre: 'Colina de Cristal', x: 25, z: -24, r: 9, llega: [22, -22] },
  { clave: 'guarida', nombre: 'Pantano Púrpura', x: 23, z: 25, r: 9, llega: [20.5, 23.5] },
];
const CAMPO = { clave: 'campo', nombre: 'Campos de Villa Pug' };

export const zonaAldea = (x, z) => zonaEn(ZONAS_ALDEA, CAMPO, x, z);
function zonaEn(zonas, campo, x, z) {
  let mejor = null;
  let dm = Infinity;
  for (const Z of zonas) {
    const d = Math.hypot(x - Z.x, z - Z.z) / Z.r;
    if (d < 1 && d < dm) { dm = d; mejor = Z; }
  }
  return mejor || campo;
}

/** Caminos de tierra: de la plaza a cada rincón. */
export const CAMINOS_ALDEA = [
  [[0, 0], [-8, 7], [-15, 12]],
  [[0, 0], [9, 1], [18, 2], [31, 2]],
  [[0, 0], [0, -12], [0, -27]],
  [[0, -12], [-12, -16], [-24, -21]],
  [[0, -12], [12, -18], [25, -25]],
  [[0, 0], [8, 10], [16, 19], [22, 26]],
  [[0, 0], [5, -6], [9, -12]],
  [[0, -26], [-6, -28], [-10.5, -29.5]],
];

/** Portales a los mundos de combate. */
export const PORTALES_ALDEA = [
  { mundo: 0, x: 9.5, z: -13.5 },
  { mundo: 1, x: 0, z: -30 },
  { mundo: 2, x: -27, z: -23 },
  { mundo: 3, x: 28, z: -28 },
  { mundo: 4, x: 25.5, z: 29 },
  { mundo: 5, x: 18.2, z: 27.6 },
  { mundo: 6, x: -10.5, z: -31.5 },
];

/** Vecinos. `aparece` decide si ya están en el pueblo. */
export const VECINOS = {
  abuelita: { x: -13.5, z: 15.5, mira: -2.2 },
  chopper: { x: -11.2, z: 12.8, mira: -2.6 },
  topper: { x: -9.8, z: 14.2, mira: -2.4 },
  darwin: { x: 0.2, z: 4.3, mira: -1.6 },
  chuy: { x: -4.2, z: -19.5, mira: 0.4 },
  jesus: { x: 3.6, z: -19.8, mira: -0.4 },
  maya: { x: -15.8, z: 18.6, mira: -1.6 },
};

/** Nombres para los avisos ("Vuelve con…"). */
const NOMBRES_VECINOS = {
  abuelita: 'la Abuelita Mona', chopper: 'Chopper', topper: 'Topper', darwin: 'Darwin',
  chuy: 'Chuy', jesus: 'Jesús', maya: 'Maya',
};

function distSeg(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const k = clamp(((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz || 1), 0, 1);
  return Math.hypot(px - (ax + vx * k), pz - (az + vz * k));
}
function cercaDeCamino(x, z, margen) {
  for (const c of CAMINOS_ALDEA) {
    for (let i = 0; i < c.length - 1; i++) {
      if (distSeg(x, z, c[i][0], c[i][1], c[i + 1][0], c[i + 1][1]) < margen) return true;
    }
  }
  return false;
}

/** Objetos que se recogen en las misiones. */
export const OBJETOS_ALDEA = {
  ovillo: [[-6.6, 9.4], [14, 14], [-6.2, -5.6], [31.8, 11], [-28, 3], [6, 19]].map(([x, z], i) => ({ id: `ov${i}`, x, z, color: ['#ff8fb1', '#7fd8ff', '#ffd35c', '#9be07a', '#c99bff', '#ff9a3d'][i] })),
  huella: [[20.2, -6.6], [16, -8.5], [13.5, -10.5], [11.5, -12]].map(([x, z], i) => ({ id: `hu${i}`, x, z, rot: Math.atan2(-2.5, -2.5) + i * 0.15 })),
  bellota: [[-10.6, -19], [10.6, -21.4], [-5.8, -24], [18.4, -14.4], [-17.6, -26.6], [9.4, 13.6]].map(([x, z], i) => ({ id: `be${i}`, x, z })),
  hongo: [[-8, -21], [7, -24], [-14, -29], [15, -20], [3, -32.5]].map(([x, z], i) => ({ id: `ho${i}`, x, z })),
};

/** Botones que la Abuelita perdió por todo el pueblo: premio para quien explora. */
export const BOTONES = [
  [-6.4, 2.2], [15.6, -7.6], [-21.8, 2.6], [-24.2, 19.6], [6.4, 24.6], [32, 6.2],
  [-30.6, -12.4], [-10, -26.6], [12.2, -28.4], [31.4, -19.6], [14.4, 30.6], [-13.4, 28.6],
].map(([x, z], i) => ({ id: i, x, z }));

/** Lugares con los que se puede hacer algo. `r` es desde dónde se alcanzan. */
export const SITIOS = [
  { clave: 'kiosco', x: 0, z: 0, r: 3.5, accion: 'Tocar el tambor' },
  { clave: 'fuente', x: -17.5, z: 4.4, r: 2.7, accion: 'Tomar agua fresca' },
  { clave: 'campana', x: -17.5, z: 0.7, r: 1.7, accion: 'Tocar la campana' },
  { clave: 'tablero', x: -6.2, z: -7.2, r: 1.6, accion: 'Leer el tablero' },
  { clave: 'panaderia', x: 10.8, z: -3.9, r: 1.8, accion: 'Probar una galleta' },
  { clave: 'pozo', x: -23.4, z: 15.6, r: 2.2, accion: 'Pedir un deseo' },
  { clave: 'muelle', x: 1.3, z: 22.6, r: 1.8, accion: 'Mirar la laguna' },
];

/**
 * Lo que hay en el pueblo, igual para la simulación (choques) y la escena.
 * Cada pieza: { tipo, x, z, rot, tam, … } y su choque: `r` (círculo; 0 si se
 * atraviesa) o `caja` [medio ancho, medio fondo].
 */
function construirDecorAldea() {
  const al = semilla(20240611);
  const lista = [];
  const lejosDe = (o, x, z) => (o.caja ? Math.hypot(Math.max(0, Math.abs(o.x - x) - o.caja[0]), Math.max(0, Math.abs(o.z - z) - o.caja[1])) : Math.hypot(o.x - x, o.z - z) - (o.r || 0.5));
  const fijos = [...PORTALES_ALDEA.map((p) => [p.x, p.z, 2.8]), ...Object.values(VECINOS).map((v) => [v.x, v.z, 2.4]),
    ...Object.values(OBJETOS_ALDEA).flat().map((o) => [o.x, o.z, 1.1]), ...BOTONES.map((o) => [o.x, o.z, 0.9]), ...SITIOS.map((o) => [o.x, o.z, 1.6])];
  /** ¿Cabe algo de radio `r`? `aire` es cuánto se separa de lo demás. */
  const libre = (x, z, r, aire = 0.5) => Math.abs(x) < ALDEA.x - 1 && Math.abs(z) < ALDEA.z - 1 &&
    !lista.some((o) => lejosDe(o, x, z) < r + aire) && !fijos.some(([a, b, m]) => Math.hypot(a - x, b - z) < r + m);
  const poner = (o) => { lista.push({ rot: 0, tam: 1, ...o }); };
  const casa = (x, z, w, d, o) => poner({ tipo: 'casa', x, z, w, d, caja: [w / 2 + 0.1, d / 2 + 0.1], ...o });

  // ── Plaza: kiosco al centro, bancas, faroles y el tianguis al sur ──
  poner({ tipo: 'kiosco', x: 0, z: 0, r: 2.45 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + TAU / 8;
    poner({ tipo: 'banca', x: Math.cos(a) * 5.3, z: Math.sin(a) * 5.3, r: 0.6, rot: -a + Math.PI / 2 + Math.PI });
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    poner({ tipo: 'farol', x: Math.cos(a) * 7.5, z: Math.sin(a) * 7.5, r: 0.25 });
  }
  for (const [x, z, giro] of [[7.1, 3.4, 0.7], [-7.4, -1.9, 2.4], [2.6, -8.1, 1.2], [-3.1, 7.9, 0.2]]) poner({ tipo: 'jardinera', x, z, r: 0.75, rot: giro });
  poner({ tipo: 'alcaldia', x: -10.6, z: -9.6, caja: [3.6, 1.9] });
  poner({ tipo: 'iglesia', x: -17.5, z: -3.4, caja: [2.9, 3] });
  poner({ tipo: 'fuente', x: -17.5, z: 4.4, r: 1.5 });
  casa(10.8, -6.1, 4.4, 3, { color: '#f0b04c', zocalo: '#b5532f', letrero: 'Panadería', toldo: ['#e2574c', '#fff3df'], pisos: 1 });
  casa(13.4, 6.8, 4, 3, { color: '#e86f8f', zocalo: '#8c2f58', letrero: 'Estambres', toldo: ['#2f9c95', '#fff3df'], pisos: 2 });
  casa(-12, 1.4, 3.6, 3, { color: '#3f8fc4', zocalo: '#24507f', pisos: 1 });
  for (const [x, z, giro, clase] of [[-3.6, 11.2, 0.12, 'fruta'], [0.2, 11.7, 0, 'flores'], [3.9, 11.5, -0.1, 'barro']]) poner({ tipo: 'puesto', x, z, caja: [1.3, 0.8], rot: giro, clase });

  // ── Casa de la Abuelita: huerto, pozo, tendedero y cerca ──
  poner({ tipo: 'casaAbuelita', x: -19, z: 11.2, caja: [2.9, 2.1] });
  poner({ tipo: 'pozo', x: -23.4, z: 15.6, r: 0.95 });
  poner({ tipo: 'tendedero', x: -20.2, z: 19.8, r: 0, rot: 0.1 });
  poner({ tipo: 'huerto', x: -19.2, z: 16.2, r: 0 });
  for (const [x, z] of [[-24.6, 10.4], [-14.6, 9.6], [-12, 21.2]]) poner({ tipo: 'naranjo', x, z, r: 0.45, tam: 0.9 + al() * 0.15 });

  // ── El Callejón: portales al norte, casas al sur y la calle empedrada en medio ──
  const fachadas = [['#d9643f', '#7a2f2a'], ['#3fa39a', '#1f5b62'], ['#f2c25a', '#a8552c'], ['#c74f82', '#6e2450'], ['#6f8fd6', '#33457f'], ['#e98a4c', '#8a3c2c'], ['#8fbf6a', '#3f6b45']];
  [18, 22.6, 27.2, 31.4].forEach((x, i) => casa(x, -3.8, 4, 3, { color: fachadas[i][0], zocalo: fachadas[i][1], pisos: i % 2 ? 2 : 1, toldo: i === 2 ? ['#3f6fc4', '#fff3df'] : null, letrero: i === 2 ? 'Barbería' : null }));
  [20.4, 25, 29.4].forEach((x, i) => casa(x, 8.6, 3.8, 3, { color: fachadas[i + 4][0], zocalo: fachadas[i + 4][1], pisos: i === 1 ? 2 : 1, azotea: i === 0 }));
  for (const [x, z] of [[17.4, 4.9], [23, -1.5], [28, 4.9], [32.2, -1.4]]) poner({ tipo: 'farol', x, z, r: 0.25 });
  for (const [x, z] of [[20.3, -1.6], [24.9, -1.7], [22.7, 5.6], [31.6, 5]]) poner({ tipo: 'maceta', x, z, r: 0.45, rot: al() * 6, tam: 0.42 });

  // ── Laguna, milpa, campo de cempasúchil y molino ──
  poner({ tipo: 'laguna', x: -4, z: 23.4, r: 4.7 });
  poner({ tipo: 'sauce', x: -10.2, z: 25.6, r: 0.6, tam: 1.1 });
  poner({ tipo: 'sauce', x: -6.6, z: 17.3, r: 0.6, tam: 0.95 });
  poner({ tipo: 'milpa', x: 10.2, z: 28, r: 0, w: 6.4, d: 5.6 });
  poner({ tipo: 'cempasuchil', x: -28.2, z: 4, r: 0, w: 8.4, d: 8.4 });
  poner({ tipo: 'molino', x: -29.6, z: -4.6, r: 1.5 });
  poner({ tipo: 'carreta', x: -23.2, z: 7.4, r: 0.9, rot: 0.5 });

  // ── Camino de Raíces: ahuehuetes viejos con raíces que cruzan ──
  for (const [x, z, t] of [[-20.6, -24.6, 1.25], [-30.4, -17.4, 1.3], [-17.4, -12.6, 1]]) poner({ tipo: 'ahuehuete', x, z, r: 1.2 * t, tam: t });
  for (const [x, z, g] of [[-20.6, -16.2, 0.4], [-28.8, -26.6, 1.2], [-31.4, -22.8, 2.2]]) poner({ tipo: 'raiz', x, z, r: 0, rot: g, tam: 1 });
  poner({ tipo: 'caldero', x: -25.6, z: -15.4, r: 0.8 });
  for (const [x, z] of [[-29, -15.2], [-16.6, -21.6], [-24.2, -28.6], [-31.6, -9.2]]) if (libre(x, z, 0.8)) poner({ tipo: 'roca', x, z, r: 0.8, tam: 1.3, rot: al() * 6 });

  // ── Colina de Cristal ──
  for (const [x, z, t, c] of [[20.2, -26, 1.5, 0], [31.4, -23.6, 1.6, 1], [24.6, -30.6, 1.3, 2], [18.4, -20.2, 1, 1], [30.6, -31.2, 1.2, 0], [27.4, -18.6, 0.9, 2]]) poner({ tipo: 'cristal', x, z, r: 0.75 * t, tam: t, rot: al() * 6, tono: c });

  // ── Pantano Púrpura ──
  for (const [x, z, t] of [[17.6, 27, 1.2], [29.6, 18.6, 1.1], [31.2, 27.2, 1.3], [16.6, 14.6, 0.9]]) if (libre(x, z, 0.6)) poner({ tipo: 'seco', x, z, r: 0.5, tam: t, rot: al() * 6 });
  for (const [x, z, w, d] of [[27.6, 24.4, 2.3, 1.6], [21.8, 31.4, 1.9, 1.2], [18.2, 21.8, 0, 0]]) if (w) poner({ tipo: 'charco', x, z, r: 0, w, d, rot: al() * 3 });
  poner({ tipo: 'jaula', x: 30.4, z: 22, r: 0.9 });
  for (let i = 0; i < 60; i++) {
    const x = 14 + al() * 19, z = 16 + al() * 17;
    if (cercaDeCamino(x, z, 1.8) || !libre(x, z, 0.4)) continue;
    poner(al() < 0.62 ? { tipo: 'hongo', x, z, r: 0, tam: 0.9 + al() * 1.1, tono: 2, rot: al() * 6 } : { tipo: 'roca', x, z, r: 0.6, tam: 0.8 + al() * 0.5, rot: al() * 6, tono: 1 });
  }

  // ── Bosque: oyameles y encinos espesos, con un claro para el camino ──
  for (let i = 0, n = 0; i < 900 && n < 72; i++) {
    const x = (al() * 2 - 1) * (ALDEA.x - 1.5), z = -16.5 - al() * (ALDEA.z - 18);
    const orilla = Math.abs(x) < 15 ? 0.75 : 0.4; // más ralo en raíces y cristal
    if (al() > orilla || cercaDeCamino(x, z, 2.3) || !libre(x, z, 0.5, 1.1)) continue;
    n++;
    poner({ tipo: al() < 0.76 ? 'oyamel' : 'encino', x, z, r: 0.45, tam: 0.85 + al() * 0.55, rot: al() * 6 });
  }
  for (let i = 0; i < 46; i++) {
    const x = (al() * 2 - 1) * 19, z = -15.5 - al() * 17;
    if (!libre(x, z, 0.2, 0.2) || cercaDeCamino(x, z, 1.5)) continue;
    poner({ tipo: 'hongo', x, z, r: 0, tam: 0.5 + al() * 0.7, tono: al() < 0.6 ? 0 : 1, rot: al() * 6 });
  }
  // ── Campos: jacarandas, fresnos, flamboyanes, nopales y magueyes ──
  for (const [x, z] of [[-6.8, 13.2], [8.4, 5.8], [-14.6, -7.4], [6.2, -9.6]]) if (libre(x, z, 0.5, 0.2) && !cercaDeCamino(x, z, 1.7)) poner({ tipo: 'jacaranda', x, z, r: 0.45, tam: 1.05 + al() * 0.15, rot: al() * 6 });
  for (let i = 0, n = 0; i < 700 && n < 40; i++) {
    const x = (al() * 2 - 1) * (ALDEA.x - 2), z = -14 + al() * (ALDEA.z + 12);
    if (Math.hypot(x, z) < 12 || cercaDeCamino(x, z, 2.2) || zonaAldea(x, z).clave === 'guarida' || !libre(x, z, 0.5, 1.7)) continue;
    n++;
    const c = al();
    const seco = x > 12 && z < 14;
    const tipo = seco ? (c < 0.4 ? 'nopal' : c < 0.65 ? 'maguey' : c < 0.85 ? 'fresno' : 'flamboyan') : c < 0.36 ? 'fresno' : c < 0.6 ? 'jacaranda' : c < 0.74 ? 'flamboyan' : c < 0.86 ? 'encino' : 'nopal';
    poner({ tipo, x, z, r: tipo === 'maguey' || tipo === 'nopal' ? 0.6 : 0.45, tam: 0.85 + al() * 0.4, rot: al() * 6 });
  }
  // ── Orilla: el bosque cierra el pueblo en dos filas ──
  for (let k = -ALDEA.x - 2; k <= ALDEA.x + 2; k += 2.3) {
    for (const [x, z] of [[k, -ALDEA.z - 1], [k, ALDEA.z + 1], [-ALDEA.x - 1, k], [ALDEA.x + 1, k]]) {
      const fuera = 1 + ((Math.round(k * 10) % 2) ? 0 : 0.07);
      poner({ tipo: al() < 0.7 ? 'oyamel' : 'encino', x: x * fuera + (al() - 0.5), z: z * fuera + (al() - 0.5), r: 0, tam: 1.1 + al() * 0.5, rot: al() * 6 });
    }
  }
  return lista;
}
/**
 * Pasajes a las otras tierras y lugares agregados después. No entran al
 * sembrado: solo quitan lo que les estorba, para no mover el resto del pueblo.
 */
export const PASAJES_PUEBLO = [
  { a: 'hondo', x: 11, z: -31, nombre: 'Bosque Hondo', tono: '#7fd66a' },
  { a: 'costa', x: 31, z: -11, nombre: 'Costa Caracola', tono: '#3fd0e0' },
  { a: 'medianoche', x: -27, z: 27, nombre: 'Valle de Medianoche', tono: '#ff9a3d' },
];
const SITIOS_NUEVOS = [
  { clave: 'boutique', x: 13.4, z: 9.2, r: 1.7, accion: 'Entrar a Estambres y Trapitos' },
  { clave: 'canasta', x: 0.2, z: 10.2, r: 1.5, accion: 'Jugar a La Canasta' },
];
export const DECOR_ALDEA = construirDecorAldea().filter((o) => o.caja || o.r > 3 || Math.abs(o.x) > 33.5 || Math.abs(o.z) > 33.5
  || (!PASAJES_PUEBLO.some((p) => Math.hypot(p.x - o.x, p.z - o.z) < 3.1 + (o.r || 0)) && !SITIOS_NUEVOS.some((p) => Math.hypot(p.x - o.x, p.z - o.z) < 1.3 + (o.r || 0))));
SITIOS.push(...SITIOS_NUEVOS);
const CHOQUES = DECOR_ALDEA.filter((o) => o.r > 0 || o.caja);
/** Lo más cerca que `o` está de un punto, y hacia dónde queda la salida. */
function contacto(o, x, z) {
  if (!o.caja) { const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz) || 1e-4; return { d: d - o.r, nx: dx / d, nz: dz / d }; }
  const dx = x - o.x, dz = z - o.z;
  const px = Math.abs(dx) - o.caja[0], pz = Math.abs(dz) - o.caja[1];
  if (px <= 0 && pz <= 0) return px > pz ? { d: px, nx: Math.sign(dx) || 1, nz: 0 } : { d: pz, nx: 0, nz: Math.sign(dz) || 1 };
  const ex = Math.max(0, px) * Math.sign(dx), ez = Math.max(0, pz) * Math.sign(dz), d = Math.hypot(ex, ez) || 1e-4;
  return { d, nx: ex / d, nz: ez / d };
}
export function chocaEnAldea(x, z, r) { return CHOQUES.some((o) => contacto(o, x, z).d < r); }

/**
 * Qué hace cada vecino cuando nadie le habla: a dónde va (desde su lugar), qué
 * hace ahí y cuánto tarda.
 */
const RUTINAS = {
  abuelita: { vel: 0.9, pasos: [[0, 0, 'teje', 9], [-1.6, -0.4, 'mira', 3], [-1.2, 1.2, 'riega', 4]] },
  chopper: { vel: 3, pasos: [[0, 0, 'mira', 2], [1.8, 1.6, 'juega', 1.4], [-0.6, 2.4, 'juega', 1.2], [2.4, -0.6, 'juega', 1]] },
  topper: { vel: 3.1, pasos: [[0, 0, 'mira', 2.4], [0.6, 1.4, 'juega', 1], [-1.8, 1, 'juega', 1.4], [1.4, -1.6, 'juega', 1.2]] },
  darwin: { vel: 1.3, pasos: [[0, 0, 'cocina', 7], [1.8, 0.5, 'mira', 2.5], [-1.9, 0.6, 'saluda', 2.5]] },
  chuy: { vel: 1.2, pasos: [[0, 0, 'pica', 6], [-1.3, 1.3, 'pica', 5], [0.8, 1.7, 'mira', 3]] },
  jesus: { vel: 1.5, pasos: [[0, 0, 'mira', 4], [1.2, 1.4, 'juega', 2], [-0.4, 2.1, 'mira', 3]] },
  maya: { vel: 1.4, pasos: [[0, 0, 'mira', 3], [1.8, 0.6, 'riega', 5], [-1.6, 0.8, 'riega', 5]] },
};
const DESEOS = [
  'La moneda hace plop. Pides un deseo en secreto… algo con galletas.',
  'El agua del pozo te devuelve tu reflejo. Hoy te ves muy detective.',
  'Pides que la Abuelita esté bien. El pozo suena como si dijera que sí.',
  'Gio mira hacia el fondo y maúlla. El pozo le contesta otro maullido.',
];
const LAGUNA = [
  'Los patos se acercan a ver si traes pan. No traes. Se van muy dignos.',
  'El agua está tranquila. Se ven las nubes al revés.',
  'Una rana te guiña el ojo. O tenía algo en el ojo.',
];

// ───────────────────────────── Misiones ─────────────────────────────────────

/**
 * Cadena de misiones. Tipos: hablar · recoger (objeto, meta) · liberar (zona,
 * meta) · expedicion (mundo). `da` es quien la ofrece ('auto' si empieza sola)
 * y `entrega` a quién se le reporta (null: se cumple al terminar el objetivo).
 */
export const MISIONES = [
  {
    clave: 'bienvenida', titulo: 'La banca vacía', tipo: 'hablar', da: 'chopper', xp: 30,
    texto: 'Habla con los gemelos junto a la casa de la Abuelita',
    dar: [
      ['chopper', '¡Alcalde Detective! La Banca de la Abuelita está vacía. ¡Solo dejó una bufanda a medio terminar!'],
      ['matias', '¿Y ese rastro de migas de galleta que sale de tu boca, Chopper?'],
      ['topper', '¡No fuimos nosotros! Solo encontramos las galletas que dejó. …Bueno, nos comimos dos.'],
      ['gio', '¡Miau! Y hay hilos púrpura por todo el pueblo. Esto huele a hechizo.'],
      ['matias', 'Un caso para el Alcalde Detective. Lo vamos a resolver.'],
    ],
  },
  {
    clave: 'ovillos', titulo: 'La bufanda a medio terminar', tipo: 'recoger', objeto: 'ovillo', meta: 6, da: 'topper', entrega: 'topper', xp: 90,
    texto: 'Recoge los ovillos de la Abuelita que el viento regó por el pueblo',
    dar: [
      ['topper', 'El viento regó los ovillos de la bufanda por todo el pueblo. Si los juntamos, la Abuelita podrá terminarla cuando vuelva.'],
      ['gio', '¡Yo los huelo desde aquí! Hay uno cerca de la plaza.'],
    ],
    entregar: [
      ['topper', '¡Todos! Los guardo en la canasta de la Abuelita.'],
      ['chopper', 'Darwin, el chef de la plaza, estaba muy enojado esta mañana. Pregúntenle.'],
    ],
  },
  {
    clave: 'callejon', titulo: 'Ojos púrpura', tipo: 'liberar', zona: 'callejon', meta: 5, da: 'darwin', entrega: 'darwin', xp: 120,
    texto: 'Libera a los gatos hechizados del Callejón',
    dar: [
      ['darwin', '¡Unos gatos con los ojos púrpura se llevaron mi bandeja de galletas! Se escondieron en el Callejón.'],
      ['darwin', 'Tienen estambre enredado en las patas. Eso no es normal, ni siquiera para un gato.'],
      ['matias', 'Un hueso bien lanzado rompe el estambre. Ahorita volvemos, Darwin.'],
    ],
    entregar: [
      ['darwin', '¡Volvieron a ser ellos! Me contaron que una señora con sombrero picudo les dio galletas… y luego el hechizo.'],
      ['darwin', 'Dejó huellas púrpura detrás de las casas del Callejón. ¡Síguelas, detective!'],
    ],
  },
  {
    clave: 'huellas', titulo: 'Huellas púrpura', tipo: 'recoger', objeto: 'huella', meta: 4, da: 'auto', entrega: null, xp: 80,
    texto: 'Sigue las huellas con la lupa del detective',
    fin: [
      ['matias', 'Las huellas terminan aquí… ¡en un portal tejido con estambre!'],
      ['gio', 'Del otro lado se ve la Banca de la Abuelita, rodeada de gatos hechizados.'],
    ],
  },
  {
    clave: 'exp1', titulo: 'La Banca de la Abuelita', tipo: 'expedicion', mundo: 0, da: 'auto', entrega: 'chopper', xp: 200,
    texto: 'Entra al portal y libera la Banca de la Abuelita',
    entregar: [
      ['chopper', '¿Un hilo de lana púrpura en una rama espinosa? ¡Es el favorito de la Abuelita!'],
      ['matias', 'El rastro va al Bosque de los Susurros. Su portal acaba de encenderse.'],
    ],
  },
  {
    clave: 'exp2', titulo: 'El Bosque de los Susurros', tipo: 'expedicion', mundo: 1, da: 'chopper', entrega: 'chuy', xp: 250,
    texto: 'Cruza el portal del bosque y sigue el hilo de lana',
    dar: [['topper', 'Nosotros vamos detrás de ustedes. ¡Somos expertos en encontrar grietas!']],
    entregar: [
      ['chuy', 'Gracias por acompañarnos en el claro. Esa cabaña tejida de lana… huele a galletas, pero me da escalofríos.'],
      ['jesus', 'Antes de entrar, hablen conmigo. Sé cómo debilitar una trampa de estambre.'],
    ],
  },
  {
    clave: 'hongos', titulo: 'Luz del bosque', tipo: 'recoger', objeto: 'hongo', meta: 5, da: 'jesus', entrega: 'jesus', xp: 150,
    texto: 'Busca los hongos luminosos en la orilla del bosque',
    dar: [
      ['jesus', 'Los hongos que brillan tienen una luz que afloja el estambre de la bruja.'],
      ['jesus', 'Tráiganme cinco y abriré el camino de raíces que lleva a la cabaña.'],
    ],
    entregar: [
      ['jesus', '¡Qué bonitos! Mira cómo se encendió el portal del Camino de Raíces.'],
      ['narra', 'Desde la cabaña de lana se escucha un tarareo conocido. ¿La Abuelita?'],
    ],
  },
  {
    clave: 'exp3', titulo: 'La Cabaña de Lana', tipo: 'expedicion', mundo: 2, da: 'auto', entrega: 'abuelita', xp: 280,
    texto: 'Entra a la cabaña, rescata a la Abuelita y libera a los gemelos de la red',
    entregar: [
      ['abuelita', '¡Mis niños! Sabía que vendrían. Mis agujas no son solo para bufandas.'],
      ['abuelita', 'Pero esa bruja se volvió cuervo y la cabaña nos mandó lejos… ¡y Topper se perdió en la niebla!'],
    ],
  },
  {
    clave: 'exp4', titulo: 'El Bosque Lejano', tipo: 'expedicion', mundo: 3, da: 'auto', entrega: 'abuelita', xp: 320,
    texto: 'Cruza el portal de la Colina de Cristal y encuentra a Topper',
    entregar: [
      ['topper', '¡Unas sombras con nuestra cara me rodearon! ¡Daban mucho miedo!'],
      ['abuelita', 'Para volver del todo hay que regresar a la cabaña de la bruja. Raíces, runas… y su caldero.'],
    ],
  },
  {
    clave: 'bosque', titulo: 'Bosque libre', tipo: 'liberar', zona: 'bosque', meta: 8, da: 'maya', entrega: 'maya', xp: 200,
    texto: 'Libera a los gatos que rondan la orilla del bosque',
    dar: [
      ['maya', 'Antes de ir por el caldero, hay gatos hechizados rondando el bosque. No los dejemos así.'],
      ['gio', 'Yo te cubro, Matías. ¡Miau!'],
    ],
    entregar: [
      ['maya', 'El bosque ya está tranquilo. El Pantano Púrpura brilla más que nunca: ahí está el caldero de la bruja.'],
    ],
  },
  {
    clave: 'exp5', titulo: 'La Puerta de Raíces', tipo: 'expedicion', mundo: 4, da: 'auto', entrega: 'abuelita', xp: 420,
    texto: 'Cruza el portal del Pantano Púrpura y abre la puerta de la cabaña',
    entregar: [
      ['abuelita', '¡La puerta se abrió! Cada quien puso lo suyo. Así se abren las puertas difíciles.'],
      ['matias', 'Adentro hay un caldero que ruge solo. No me gusta cómo nos mira.'],
      ['abuelita', 'A un caldero enojado se le calma con buena cocina. Pregúntenle a Darwin.'],
    ],
  },
  {
    clave: 'ingredientes', titulo: 'Ingredientes estables', tipo: 'recoger', objeto: 'bellota', meta: 6, da: 'darwin', entrega: 'darwin', xp: 220,
    texto: 'Junta las bellotas doradas que cayeron por el bosque y los caminos',
    dar: [
      ['darwin', 'Magia inestable, ¿eh? Eso se arregla igual que un estofado que se corta: con bellotas doradas.'],
      ['darwin', 'Seis. Ni cinco ni siete. Con siete sabe a calcetín.'],
      ['gio', 'Las ardillas las esconden cerca de los árboles. ¡Yo busco arriba!'],
    ],
    entregar: [
      ['darwin', '¡Doradas y pesaditas! Con esto aguanta cualquier caldero.'],
      ['chuy', 'El segundo portal del pantano ya prendió. Me llevo el pico para anclarnos.'],
    ],
  },
  {
    clave: 'exp6', titulo: 'El Caldero', tipo: 'expedicion', mundo: 5, da: 'auto', entrega: 'abuelita', xp: 600,
    texto: 'Entra a la cabaña y teje el camino a casa antes de que el caldero lo impida',
    entregar: [
      ['abuelita', '¡Lo logramos! Tejimos el camino a casa entre todos, punto por punto.'],
      ['darwin', '¡Estofado de bellotas para todo Villa Pug! ¡A celebrar!'],
      ['narra', 'Hubo música, galletas y abrazos. Pero la Abuelita no dejaba de mirar a tres de sus nietos.'],
    ],
  },
  {
    clave: 'sospecha', titulo: 'Sonrisas que no llegan', tipo: 'hablar', da: 'abuelita', xp: 150,
    texto: 'La Abuelita quiere preguntarte algo a solas',
    dar: [
      ['abuelita', 'Matías, mi niño… ¿de qué color era la bufanda que dejé a medio terminar?'],
      ['matias', '…De color… bufanda.'],
      ['abuelita', 'Ya veo. Anda, ve a descansar.'],
      ['gio', 'Ese no es Matías. No olfateó las galletas ni una sola vez. ¡Ni una!'],
      ['abuelita', 'Yo distraigo a estos tres. Tú sigue el hilo, Gio. El verdadero debe estar esperándote.'],
    ],
  },
  {
    clave: 'cristal', titulo: 'El reflejo equivocado', tipo: 'liberar', zona: 'cristal', meta: 8, da: 'maya', entrega: 'maya', xp: 320,
    texto: 'Libera a los gatos de la Colina de Cristal para que Gio encuentre el hilo',
    dar: [
      ['maya', 'Yo también lo noté: pasó junto a mí y su sombra iba para el otro lado.'],
      ['maya', 'Los cristales de la colina reflejan lo que está lejos. Si la despejan, a lo mejor se ve dónde está el de verdad.'],
    ],
    entregar: [
      ['maya', 'En el cristal grande se ve… ¡una jaula! Con Matías, Chopper y Topper adentro.'],
      ['gio', 'Y un hilo púrpura que sale del fondo del bosque. ¡Aguanten, ya voy!'],
    ],
  },
  {
    clave: 'exp7', titulo: 'La Jaula del Espejo', tipo: 'expedicion', mundo: 6, da: 'auto', entrega: null, xp: 900,
    texto: 'Sigue el hilo hasta lo hondo del bosque y saca a los verdaderos de la jaula',
    fin: [
      ['matias', 'Gio, ¿de verdad te creíste que ese era yo?'],
      ['gio', 'Ni un minuto. Tú no dejas migas: tú te las comes.'],
      ['chopper', 'Los impostores siguen en nuestra casa. ¡Durmiendo en MI cojín!'],
      ['matias', 'Entonces entraremos de puntitas. Un buen detective no avisa que ya sabe la verdad.'],
      ['narra', 'Fin del Capítulo 1. Puedes seguir explorando Villa Pug y volver a cualquier portal.'],
    ],
  },
];
const INDICE_EXP = Object.fromEntries(MISIONES.map((m, i) => [m.tipo === 'expedicion' ? m.mundo : -1, i]).filter(([k]) => k >= 0));

const CHARLAS_SUELTAS = {
  abuelita: [
    [['abuelita', 'Punto por punto, con amor. Así se teje y así se arregla todo.']],
    [['abuelita', 'Si te lastimas, ven a casa. Siempre tengo caldito de pollo.']],
  ],
  chopper: [[['chopper', '¡Soy Chopper el Intrépido! Topper es el inquieto. Bueno, los dos somos un poco las dos cosas.']]],
  topper: [[['topper', '¿Tienes galletas? …Pregunto por una investigación.']]],
  darwin: [
    [['darwin', 'Un buen estofado lleva bellotas, paciencia y una pizca de valentía.']],
    [['darwin', 'Mis especias anulan hasta la savia de luna. Pregúntale a cualquier bruja.']],
  ],
  chuy: [[['chuy', 'Mis patas conocen la piedra y la tierra. Todo tiene un punto débil, como una mina.']]],
  jesus: [[['jesus', 'Yo conozco el flujo del agua. La magia, a veces, corre igualito.']]],
  maya: [[['maya', 'El Alcalde Detective siempre resuelve el caso. Yo le cuido la espalda.']]],
};

// ───────────────────────────── Guardado ─────────────────────────────────────

function progresoVacio(T) {
  return { mision: 0, paso: T.misiones[0].da === 'auto' ? 'objetivo' : 'dar', cuenta: 0, recogidos: [], x: T.inicio[0], z: T.inicio[1], fin: false, botones: [], visitadas: [T.primera], encendidas: [] };
}
function leerAldea(T) {
  const MISIONES = T.misiones;
  try {
    const d = JSON.parse(window.localStorage.getItem(T.guardado) || 'null');
    if (d && typeof d.mision === 'number') {
      const P = { ...progresoVacio(T), ...d };
      // Partidas de antes de los botones y del mapa.
      if (!Array.isArray(P.botones)) P.botones = [];
      if (!Array.isArray(P.visitadas)) P.visitadas = [T.primera];
      if (!Array.isArray(P.encendidas)) P.encendidas = [];
      // Quien terminó el capítulo cuando era más corto sigue en la misión nueva.
      if (P.fin && P.mision < MISIONES.length) {
        P.fin = false;
        P.cuenta = 0;
        P.recogidos = [];
        P.paso = MISIONES[P.mision].da === 'auto' ? 'objetivo' : 'dar';
      }
      return P;
    }
  } catch { /* sin almacenamiento */ }
  return progresoVacio(T);
}
function guardarAldea(T, P) {
  try { window.localStorage.setItem(T.guardado, JSON.stringify(P)); } catch { /* sin almacenamiento */ }
}

/** El pueblo, descrito como cualquier otra tierra. */
export const PUEBLO = {
  clave: 'aldea', nombre: 'Villa Pug', guardado: CLAVE_ALDEA, inicio: [-11, 13], primera: 'casa',
  lado: ALDEA, zonas: ZONAS_ALDEA, campo: CAMPO, caminos: CAMINOS_ALDEA, portales: PORTALES_ALDEA, pasajes: PASAJES_PUEBLO,
  vecinos: VECINOS, nombres: NOMBRES_VECINOS, objetos: OBJETOS_ALDEA, nombresObjeto: { ovillo: 'Ovillo', huella: 'Huella', hongo: 'Hongo', bellota: 'Bellota' },
  botones: BOTONES, tesoro: { uno: 'Botón', xp: 30, xpTodos: 400, titulo: '¡Todos los botones!', texto: 'La Abuelita ya puede terminar su bufanda' },
  sitios: SITIOS, decor: DECOR_ALDEA, rutinas: RUTINAS, misiones: MISIONES, charlas: CHARLAS_SUELTAS, luces: [],
  desmayo: { x: -11.9, z: 14.3, texto: 'La Abuelita lo cuidará en casa' },
  /**
   * La Abuelita vuelve al rescatarla en la Cabaña de Lana; los gemelos se van
   * con el grupo a la cabaña (Chopper vuelve con ella y Topper hasta que lo
   * encuentran en el Bosque Lejano).
   */
  presente: (clave, P, rescatado) => {
    const enCabana = P.mision >= INDICE_EXP[2];
    if (clave === 'abuelita') return rescatado(2);
    if (clave === 'chopper') return !enCabana || rescatado(2);
    if (clave === 'topper') return !enCabana || rescatado(3);
    return true;
  },
  /** Cuándo se puede cruzar a cada tierra, y qué se lee si todavía no. */
  pasaje: (a, P, rescatado) => P.fin || { costa: P.mision >= 3, hondo: rescatado(2), medianoche: rescatado(3) }[a],
  cerrado: { costa: 'El arco de caracolas está apagado. Primero ayuda en el pueblo.', hondo: 'Raíces dormidas cierran el paso. Quizá la Abuelita sepa despertarlas, cuando vuelva.', medianoche: 'Las velas del arco están apagadas. Algo, del otro lado, respira. Todavía no.' },
  /** Cuántos gatos ronda cada zona según el avance de la historia. */
  cupos: (P) => ({ callejon: P.mision >= 1 ? 5 : 0, bosque: P.mision >= INDICE_EXP[1] ? 5 : 0, raices: P.mision >= INDICE_EXP[2] ? 3 : 0, cristal: P.mision >= INDICE_EXP[3] ? 3 : 0, guarida: P.mision >= INDICE_EXP[4] && !P.fin ? 4 : 0 }),
  clases: {}, companero: null, descosido: null,
};

/** Enemigos que andan sueltos. `gato` sale veloz a veces; los demás no cambian. */
const CLASES_SUELTAS = {
  gato: { hp: 24, vel: 2.4, dano: 9, xp: 10, r: R_GATO, nombre: 'Gato hechizado' },
  veloz: { hp: 16, vel: 3.3, dano: 7, xp: 14, r: R_GATO, nombre: 'Gato hechizado' },
  lobo: { hp: 46, vel: 3.7, dano: 13, xp: 22, r: 0.55, nombre: 'Lobo hechizado' },
  cangrejo: { hp: 38, vel: 2.5, dano: 11, xp: 18, r: 0.5, nombre: 'Cangrejo hechizado' },
  anima: { hp: 34, vel: 2.9, dano: 12, xp: 20, r: 0.42, nombre: 'Ánima enredada', flota: true },
};

// ───────────────────────────── Simulación ───────────────────────────────────

/**
 * @param {{ alXp: (n:number)=>void }} op El motor suma la experiencia al árbol.
 */
export function crearAldea({ alXp, mapa = PUEBLO } = {}) {
  const T = mapa;
  const { lado: ALDEA, zonas: ZONAS_ALDEA, campo: CAMPO, portales: PORTALES_ALDEA, pasajes: PASAJES, vecinos: VECINOS, nombres: NOMBRES_VECINOS, objetos: OBJETOS_ALDEA, botones: BOTONES, sitios: SITIOS, rutinas: RUTINAS, misiones: MISIONES, charlas: CHARLAS_SUELTAS, luces: LUCES } = T;
  const CHOQUES = T.decor.filter((o) => o.r > 0 || o.caja);
  const chocaEnAldea = (x, z, r) => CHOQUES.some((o) => Math.abs(o.x - x) < 9 && Math.abs(o.z - z) < 9 && contacto(o, x, z).d < r);
  const zonaAldea = (x, z) => zonaEn(ZONAS_ALDEA, CAMPO, x, z);
  let P = leerAldea(T);
  let B = { vida: 0, dano: 1, cadencia: 1, vel: 1, critico: 0, critDano: null };
  let idBanner = 50000;
  let relojGuardar = 0;
  let siguienteId = 1;

  const A = {
    heroe: null, gio: null,
    enemigos: [], libres: [], proyectiles: [],
    eventos: [], banner: null, charla: null,
    reloj: 0, desmayo: 0, zona: CAMPO, sacudida: 0,
    /** Dónde anda cada vecino y qué hace (la escena los anima con esto). */
    vecinos: Object.fromEntries(Object.entries(VECINOS).map(([clave, v]) => [clave, { clave, x: v.x, z: v.z, dir: v.mira, moviendo: false, andar: 0, acto: RUTINAS[clave].pasos[0][2], paso: 0, reloj: 2 + Math.random() * 4, vx: 0, vz: 0, quieto: 0 }])),
    /** Segundos que le quedan a la fiesta del tambor y a la galleta. */
    fiesta: 0, galleta: 0, descansa: false,
    /** Galletas tiradas por el suelo: { id, x, z, vuelve }. */
    galletas: [],
    /** Quien acompaña a Matías en una tierra (Bruma), y El Descosido. */
    amigo: null, descosido: null, sustos: 0,
  };

  function nuevoHeroe(clave, x, z) {
    return { clave, x, z, dir: 0, vida: 100, vidaMax: 100, invul: 0, golpe: 0, recarga: 0.4, quieto: 0, andar: 0, moviendo: false, ataque: 0, vx: 0, vz: 0 };
  }

  function mision() { return MISIONES[P.mision] || null; }
  function guardar() { P.x = A.heroe.x; P.z = A.heroe.z; guardarAldea(T, P); }
  function banner(titulo, sub, tipo = 'mision') { A.banner = { id: ++idBanner, tipo, titulo, sub }; }

  /** Entra al pueblo (al abrir el modo o al volver de una expedición). */
  function entrar(bonos, desde) {
    B = bonos || B;
    P = leerAldea(T);
    const vidaMax = 100 + (B.vida || 0);
    let x = P.x, z = P.z;
    if (desde !== undefined) {
      // `desde`: un mundo de combate, o la clave de la tierra de donde se llega.
      const p = PORTALES_ALDEA.find((q) => q.mundo === desde) || PASAJES.find((q) => q.a === desde);
      if (p) { x = p.x + (p.sale?.[0] || 0); z = p.z + (p.sale?.[1] ?? 2.6); }
    }
    A.heroe = nuevoHeroe('matias', x, z);
    A.heroe.vida = A.heroe.vidaMax = vidaMax;
    A.gio = nuevoHeroe('gio', x + 1.2, z + 0.8);
    empujar(A.heroe, R_HEROE); empujar(A.gio, R_HEROE); // una partida vieja pudo quedar donde ahora hay una casa
    A.fiesta = A.galleta = 0;
    A.enemigos.length = 0; A.libres.length = 0; A.proyectiles.length = 0;
    A.charla = null; A.desmayo = 0;
    sembrarGalletas();
    prepararAmigo();
    prepararDescosido();
    poblar(true);
    A.zona = zonaAldea(x, z);
    banner(A.zona.nombre, mision() ? `Misión: ${mision().titulo}` : 'Explora libremente', 'zona');
    if (!P.visitadas.includes(A.zona.clave) && A.zona.llega) P.visitadas.push(A.zona.clave);
    if (P.paso === 'objetivo') alEmpezar();
  }

  // ── Misiones ──
  function completar() {
    const M = mision();
    if (!M) return;
    const pago = M.galletas ?? Math.round(M.xp / 4);
    alXp?.(M.xp);
    moverGalletas(pago);
    A.eventos.push({ tipo: 'despejada' }, { tipo: 'dinero', x: A.heroe.x, z: A.heroe.z, n: pago });
    banner('¡Misión cumplida!', `${M.titulo} · +${M.xp} de experiencia · +${pago} galletas`);
    P.mision++;
    P.cuenta = 0;
    P.recogidos = [];
    const sig = mision();
    if (!sig) { P.fin = true; P.paso = 'hecha'; }
    else P.paso = sig.da === 'auto' ? 'objetivo' : 'dar';
    prepararAmigo();
    guardar();
    if (P.paso === 'objetivo') alEmpezar();
  }

  function objetivoCumplido() {
    const M = mision();
    if (M.fin && !M.entrega) {
      abrirCharla(M.fin, completar);
      return;
    }
    if (M.entrega) {
      P.paso = 'entregar';
      banner('¡Objetivo cumplido!', `Vuelve con ${nombreVecino(M.entrega)}`);
      A.eventos.push({ tipo: 'regalo' });
      guardar();
    } else completar();
  }

  function nombreVecino(clave) {
    return NOMBRES_VECINOS[clave] || clave;
  }

  /** ¿Ya terminó (o está por entregar) la expedición a ese mundo? */
  function rescatado(mundo) {
    return P.mision > INDICE_EXP[mundo] || (P.mision === INDICE_EXP[mundo] && P.paso === 'entregar');
  }

  /** ¿Está ese vecino ahora mismo en esta tierra? */
  const presente = (clave) => T.presente(clave, P, rescatado);
  const pasajeAbierto = (a) => !T.pasaje || !!T.pasaje(a, P, rescatado);

  function portalAbierto(mundo) {
    const i = INDICE_EXP[mundo];
    return P.mision > i || (P.mision === i && P.paso !== 'dar');
  }

  function abrirCharla(lineas, alTerminar) {
    A.charla = { lineas, alTerminar };
    detener();
  }
  function cerrarCharla() {
    const c = A.charla;
    A.charla = null;
    c?.alTerminar?.();
  }
  function detener() {
    for (const h of [A.heroe, A.gio]) { h.vx = 0; h.vz = 0; h.moviendo = false; }
  }

  /** Lo más cercano con lo que se puede interactuar. */
  function cercano() {
    const h = A.heroe;
    if (!h) return null;
    let mejor = null, dm = DISTANCIA_HABLAR;
    for (const [clave, v] of Object.entries(A.vecinos)) {
      if (!presente(clave)) continue;
      const d = Math.hypot(v.x - h.x, v.z - h.z);
      if (d < dm) { dm = d; mejor = { tipo: 'vecino', clave }; }
    }
    for (const p of PORTALES_ALDEA) {
      const d = Math.hypot(p.x - h.x, p.z - h.z);
      if (d < dm + 0.4) { dm = d; mejor = { tipo: 'portal', mundo: p.mundo, abierto: portalAbierto(p.mundo) }; }
    }
    for (const p of PASAJES) {
      const d = Math.hypot(p.x - h.x, p.z - h.z);
      if (d < dm + 0.5) { dm = d; mejor = { tipo: 'pasaje', pasaje: p, abierto: pasajeAbierto(p.a) }; }
    }
    for (const l of LUCES) if (!P.encendidas.includes(l.id) && Math.hypot(l.x - h.x, l.z - h.z) < 2.6) mejor = { tipo: 'luz', luz: l };
    if (mejor) return mejor;
    for (const s of SITIOS) if (Math.hypot(s.x - h.x, s.z - h.z) < s.r) return { tipo: 'sitio', sitio: s };
    return null;
  }

  const alAzar = (l) => l[Math.floor(Math.random() * l.length)];
  /** Lo que pasa al usar un lugar del pueblo. */
  function usarSitio(s) {
    const h = A.heroe;
    A.eventos.push({ tipo: 'sitio', sitio: s.clave, x: s.x, z: s.z });
    const letra = (texto) => A.eventos.push({ tipo: 'texto', x: h.x, z: h.z, texto });
    if (s.dice) abrirCharla(alAzar(s.dice));
    else if (s.clave === 'boutique' || s.clave === 'canasta') return { abrir: s.clave };
    else if (s.clave === 'kiosco') { A.fiesta = 7; letra('¡A bailar!'); }
    else if (s.clave === 'fuente') { h.vida = h.vidaMax; letra('¡Vida llena!'); }
    else if (s.clave === 'campana') letra('¡Talán, talán!');
    else if (s.clave === 'panaderia') { A.galleta = 25; letra('¡Patitas veloces!'); }
    else if (s.clave === 'pozo') abrirCharla([['narra', alAzar(DESEOS)]]);
    else if (s.clave === 'muelle') abrirCharla([['narra', alAzar(LAGUNA)]]);
    else if (s.clave === 'tablero') {
      const M = mision(), faltan = BOTONES.length - P.botones.length;
      abrirCharla([
        ['narra', M ? `CASO ABIERTO: «${M.titulo}». ${M.texto}.` : 'Todos los casos de este capítulo están resueltos. ¡Gracias, Alcalde Detective!'],
        ['narra', faltan ? `SE BUSCAN: los botones de la Abuelita. Ya aparecieron ${P.botones.length} de ${BOTONES.length}. Brillan entre los árboles y detrás de las casas.` : 'Los botones de la Abuelita ya aparecieron todos. ¡Qué buen olfato!'],
        ['narra', 'AVISO: hay tres caminos nuevos fuera del pueblo. El de los árboles va al Bosque Hondo, el de las caracolas a la Costa y el de las velas… mejor no ir de noche.'],
      ]);
    }
    return null;
  }

  /** Va directo a un lugar ya visitado (desde el mapa del diario). */
  function viajar(clave) {
    const Z = ZONAS_ALDEA.find((q) => q.clave === clave);
    if (!Z || !P.visitadas.includes(clave) || A.desmayo > 0 || A.descosido?.estado === 'corre') return false;
    [A.heroe.x, A.heroe.z] = Z.llega;
    A.gio.x = A.heroe.x + 1; A.gio.z = A.heroe.z + 0.8;
    A.heroe.invul = 1.5;
    A.enemigos = A.enemigos.filter((g) => Math.hypot(g.x - A.heroe.x, g.z - A.heroe.z) > 6);
    A.eventos.push({ tipo: 'viaje', x: A.heroe.x, z: A.heroe.z });
    guardar();
    return true;
  }

  /** Los vecinos viven: van y vienen cerca de su lugar, y se paran a saludar. */
  function moverVecinos(dt) {
    const h = A.heroe, M = mision();
    for (const v of Object.values(A.vecinos)) {
      const base = VECINOS[v.clave], R = RUTINAS[v.clave];
      if (v.sigue) { seguir(v, dt); continue; }
      const dh = Math.hypot(h.x - v.x, h.z - v.z);
      const loBuscan = M && ((P.paso === 'dar' && M.da === v.clave) || (P.paso === 'entregar' && M.entrega === v.clave));
      let meta = null;
      if (A.fiesta > 0 && Math.hypot(v.x, v.z) < 12) v.acto = 'baila';
      else if (dh < 3) { v.acto = 'atiende'; v.reloj = Math.max(v.reloj, 1); }
      else if (Math.hypot(h.x - base.x, h.z - base.z) < 4.5) meta = [h.x, h.z]; // sale a recibir
      else {
        const [px, pz, acto, dura] = loBuscan ? [0, 0, 'saluda', 2] : R.pasos[v.paso];
        meta = [base.x + px, base.z + pz];
        if (Math.hypot(meta[0] - v.x, meta[1] - v.z) < 0.25) {
          meta = null;
          v.acto = acto;
          v.reloj -= dt;
          if (v.reloj <= 0 && !loBuscan) { v.paso = (v.paso + 1) % R.pasos.length; v.reloj = R.pasos[v.paso][3] * (0.7 + Math.random() * 0.6) || dura; }
        }
      }
      const dx = meta ? meta[0] - v.x : 0, dz = meta ? meta[1] - v.z : 0, d = Math.hypot(dx, dz);
      mover(v, d > 0.15 ? { x: dx / d, z: dz / d, mag: 1 } : null, dt, R.vel);
      if (v.moviendo) v.acto = 'camina';
      else if (v.acto === 'atiende' || v.acto === 'saluda') v.dir = Math.atan2(h.z - v.z, h.x - v.x);
      else if (v.acto !== 'juega' && v.acto !== 'baila') v.dir = Math.PI / 2 + (v.clave.length % 3 - 1) * 0.55; // de cara a quien juega
      empujar(v, 0.35);
    }
  }

  /** Hablar o entrar. Devuelve { expedicion: n } si hay que ir a un mundo. */
  function interactuar() {
    if (A.charla || A.desmayo > 0) return null;
    if (distraer()) return null;
    const c = cercano();
    if (!c) return null;
    const M = mision();
    if (c.tipo === 'portal') {
      if (!c.abierto) {
        abrirCharla([['narra', 'El portal está enredado en estambre púrpura. Todavía no se puede cruzar.']]);
        return null;
      }
      guardar();
      return { expedicion: c.mundo };
    }
    if (c.tipo === 'pasaje') {
      if (!c.abierto) { abrirCharla([['narra', T.cerrado?.[c.pasaje.a] || 'El paso está cerrado.']]); return null; }
      if (A.descosido) A.descosido.estado = 'lejos';
      guardar();
      return { tierra: c.pasaje.a };
    }
    if (c.tipo === 'luz') { encender(c.luz); return null; }
    if (c.tipo === 'sitio') return usarSitio(c.sitio);
    const quien = c.clave;
    if (M && P.paso === 'dar' && M.da === quien) {
      abrirCharla(M.dar || [], () => {
        if (M.tipo === 'hablar') completar();
        else { P.paso = 'objetivo'; banner('Nueva misión', M.titulo); A.eventos.push({ tipo: 'carta' }); guardar(); alEmpezar(); }
      });
    } else if (M && M.tipo === 'canasta' && P.paso === 'objetivo' && (M.da === quien || M.con === quien)) {
      return { abrir: 'canasta', nivel: M.nivel };
    } else if (M && P.paso === 'entregar' && M.entrega === quien) {
      abrirCharla(M.entregar || [], completar);
    } else {
      const opciones = CHARLAS_SUELTAS[quien] || [[['narra', '…']]];
      const pista = M && P.paso !== 'dar' ? [[quien, `¿${M.titulo}? ${M.texto}.`]] : null;
      abrirCharla(pista && Math.random() < 0.5 ? pista : opciones[Math.floor(Math.random() * opciones.length)]);
    }
    return null;
  }

  /** Al volver de un mundo de combate. */
  function volverDeExpedicion(mundo, exito) {
    const M = mision();
    if (exito && M && M.tipo === 'expedicion' && M.mundo === mundo && P.paso === 'objetivo') {
      P.paso = 'entregar';
      guardar();
      banner('¡Mundo superado!', `Vuelve con ${nombreVecino(M.entrega)}`);
    }
  }

  // ── Tierras nuevas: seguir, encender, minijuego, compañía ──
  /** Un vecino que va con Matías (la Abuelita en el Bosque Hondo). */
  function seguir(v, dt) {
    const h = A.heroe, dx = h.x - v.x, dz = h.z - v.z, d = Math.hypot(dx, dz) || 1;
    mover(v, d > 1.7 ? { x: dx / d, z: dz / d, mag: 1 } : null, dt, d > 6 ? 4.4 : 3.2);
    v.acto = v.moviendo ? 'camina' : 'atiende';
    if (!v.moviendo) v.dir = Math.atan2(dz, dx);
    empujar(v, 0.35);
    const M = mision();
    if (M?.tipo === 'escoltar' && P.paso === 'objetivo' && Math.hypot(v.x - M.meta.x, v.z - M.meta.z) < 3.4 && Math.hypot(h.x - M.meta.x, h.z - M.meta.z) < 3.4) { v.sigue = false; objetivoCumplido(); }
  }
  /** Lo que se prepara cuando una misión empieza (o al volver a entrar). */
  function alEmpezar() {
    const M = mision();
    for (const v of Object.values(A.vecinos)) v.sigue = false;
    if (M?.tipo === 'escoltar') {
      const v = A.vecinos[M.quien];
      v.sigue = true;
      if (Math.hypot(v.x - A.heroe.x, v.z - A.heroe.z) > 14) { v.x = A.heroe.x + 1.4; v.z = A.heroe.z + 1; }
    }
    if (M?.tipo === 'encender' && P.encendidas.length >= M.meta) objetivoCumplido();
    poblar(true);
  }
  function encender(l) {
    P.encendidas.push(l.id);
    A.eventos.push({ tipo: 'enciende', x: l.x, z: l.z }, { tipo: 'dinero', x: l.x, z: l.z, n: 5 });
    moverGalletas(5);
    const M = mision();
    if (M?.tipo === 'encender' && P.paso === 'objetivo') {
      P.cuenta = P.encendidas.length;
      A.eventos.push({ tipo: 'texto', x: l.x, z: l.z, texto: `${Math.min(P.cuenta, M.meta)}/${M.meta}` });
      if (P.cuenta >= M.meta) { objetivoCumplido(); return; }
    }
    guardar();
  }
  /** El minijuego avisa que se ganó: cuenta si una misión lo pedía. */
  function ganoCanasta() {
    const M = mision();
    if (M?.tipo === 'canasta' && P.paso === 'objetivo') objetivoCumplido();
  }
  function prepararAmigo() {
    const C = T.companero;
    if (!C || !A.heroe || P.mision < C.desde) { A.amigo = null; return; }
    if (!A.amigo) A.amigo = { clave: C.clave, x: A.heroe.x - 1.4, z: A.heroe.z + 1, dir: 0, vx: 0, vz: 0, andar: 0, moviendo: false, quieto: 0, ataque: 0, recarga: 0 };
  }
  /** Bruma corre al lado y embiste a los que se acercan. */
  function moverAmigo(dt) {
    const q = A.amigo, h = A.heroe;
    if (!q) return;
    q.ataque = Math.max(0, q.ataque - dt * 3);
    q.recarga -= dt;
    let presa = null, dm = 6.5;
    for (const g of A.enemigos) { const d = Math.hypot(g.x - h.x, g.z - h.z); if (g.aparece < 0.5 && d < dm) { dm = d; presa = g; } }
    const tx = presa ? presa.x : h.x + Math.cos(h.dir + 2.3) * 1.8, tz = presa ? presa.z : h.z + Math.sin(h.dir + 2.3) * 1.8;
    const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz) || 1;
    if (d > 16) { q.x = h.x - 1.4; q.z = h.z + 1; return; }
    mover(q, d > (presa ? 1 : 0.7) ? { x: dx / d, z: dz / d, mag: presa ? 1 : clamp(d / 2.4, 0, 1) } : null, dt, presa ? 7 : 5.4);
    empujar(q, 0.5);
    if (presa && d < 1.5 && q.recarga <= 0) {
      q.recarga = 1.1; q.ataque = 1;
      const a = Math.atan2(dz, dx);
      golpear(presa, 11, a, false, 'zarpa');
    }
  }

  // ── Galletas por el suelo ──
  function sembrarGalletas() {
    A.galletas.length = 0;
    const az = semilla(Math.floor(Math.random() * 1e6) + 1);
    for (let i = 0; i < 400 && A.galletas.length < 26; i++) {
      const x = (az() * 2 - 1) * (ALDEA.x - 4), z = (az() * 2 - 1) * (ALDEA.z - 4);
      if (choca(x, z, 0.8)) continue;
      // En grupitos de tres: dan ganas de seguirlos.
      for (let k = 0; k < 3; k++) {
        const gx = x + k * 1.1 * Math.cos(i), gz = z + k * 1.1 * Math.sin(i);
        if (!choca(gx, gz, 0.6)) A.galletas.push({ id: siguienteId++, x: gx, z: gz, vuelve: 0 });
      }
    }
  }
  function soltarGalleta(x, z, n) {
    for (let k = 0; k < n; k++) { const a = Math.random() * TAU; A.galletas.push({ id: siguienteId++, x: x + Math.cos(a) * 0.9, z: z + Math.sin(a) * 0.9, vuelve: 0, suelta: true }); }
  }
  function juntarGalletas(dt) {
    let n = 0;
    for (let i = A.galletas.length - 1; i >= 0; i--) {
      const g = A.galletas[i];
      if (g.vuelve > 0) { g.vuelve -= dt; continue; }
      const h = [A.heroe, A.gio].find((q) => Math.hypot(q.x - g.x, q.z - g.z) < 1);
      if (!h) continue;
      n++;
      A.eventos.push({ tipo: 'dinero', x: g.x, z: g.z, n: 1 });
      if (g.suelta) A.galletas.splice(i, 1); else g.vuelve = 100 + Math.random() * 80;
    }
    if (n) moverGalletas(n);
  }

  // ── El Descosido ──
  const enLuz = (x, z) => LUCES.some((l) => P.encendidas.includes(l.id) && Math.hypot(l.x - x, l.z - z) < T.descosido.luz)
    || ZONAS_ALDEA.some((Z) => Z.segura && Math.hypot(Z.x - x, Z.z - z) < Z.r);
  function prepararDescosido() {
    A.descosido = T.descosido ? { estado: 'lejos', x: 0, z: 0, dir: 0, vx: 0, vz: 0, andar: 0, quieto: 0, moviendo: false, t: 0, espera: 14 + Math.random() * 10, corrida: 0, senuelo: null } : null;
    A.sustos = 0;
  }
  /**
   * No se le puede pegar. Aparece lejos y mira; si te acercas o lo dejas mirar
   * demasiado, corre más que tú, pero cada tanto pisa sus propios hilos. Se
   * escapa llegando a una luz. Una vez por persecución, Gio le avienta su ovillo.
   */
  function moverDescosido(dt) {
    const D = A.descosido, h = A.heroe, C = T.descosido;
    if (!D || P.mision < C.desde) return;
    const M = mision(), dx = h.x - D.x, dz = h.z - D.z, d = Math.hypot(dx, dz) || 1;
    const pasa = (estado, tipo) => { D.estado = estado; D.t = 0; if (tipo) A.eventos.push({ tipo, x: D.x, z: D.z }); };
    D.t += dt;
    D.peligro = D.estado === 'corre' ? clamp(1.1 - d / 16, 0.25, 1) : D.estado === 've' ? 0.8 : D.estado === 'acecha' ? 0.3 : 0;
    if (D.estado === 'lejos') {
      const prisa = M?.tipo === 'huir' && P.paso === 'objetivo' ? 2.5 : 1;
      if (!enLuz(h.x, h.z)) D.espera -= dt * prisa;
      if (D.espera > 0) return;
      for (let k = 0; k < 24; k++) {
        const a = Math.random() * TAU, x = h.x + Math.cos(a) * 11.5, z = h.z + Math.sin(a) * 8.5;
        if (Math.abs(x) > ALDEA.x - 3 || Math.abs(z) > ALDEA.z - 3 || choca(x, z, 0.8) || enLuz(x, z)) continue;
        D.x = x; D.z = z; D.dir = Math.atan2(h.z - z, h.x - x);
        D.senuelo = null; D.usado = false; D.corrida = 0; D.enredo = 0;
        pasa('acecha', 'dz-susurro');
        return;
      }
      D.espera = 2;
    } else if (D.estado === 'acecha') {
      D.dir = Math.atan2(dz, dx);
      if (enLuz(h.x, h.z) && D.t > 2) { D.espera = 25; pasa('lejos'); }
      else if (d < 7 || D.t > 5.5) pasa('ve', 'dz-ve');
      else if (d > 24) { D.espera = 12; pasa('lejos'); }
    } else if (D.estado === 've') {
      D.dir = Math.atan2(dz, dx);
      if (D.t > 1.1) { pasa('corre', 'dz-grito'); A.sacudida = 0.7; }
    } else if (D.estado === 'corre') {
      if (enLuz(h.x, h.z)) {
        pasa('busca', 'dz-salvo');
        A.sustos++;
        soltarGalleta(h.x, h.z, 6);
        A.eventos.push({ tipo: 'texto', x: h.x, z: h.z, texto: '¡A salvo!' });
        if (M?.tipo === 'huir' && P.paso === 'objetivo') {
          P.cuenta++;
          if (P.cuenta >= M.meta) objetivoCumplido(); else guardar();
        }
        return;
      }
      let tx = h.x, tz = h.z, v = 4.9 * (B.vel || 1) * C.rapidez;
      if (D.senuelo) { tx = D.senuelo.x; tz = D.senuelo.z; D.senuelo.t -= dt; if (D.senuelo.t <= 0) D.senuelo = null; }
      D.corrida += dt;
      if (D.enredo > 0) { D.enredo -= dt; v = 0; }
      else if (D.corrida > 2.7) { D.corrida = 0; D.enredo = 0.85; A.eventos.push({ tipo: 'dz-paso', x: D.x, z: D.z }); }
      const ex = tx - D.x, ez = tz - D.z, e = Math.hypot(ex, ez) || 1;
      mover(D, e > 0.5 && v ? { x: ex / e, z: ez / e, mag: 1 } : null, dt, v || 1);
      D.paso = (D.paso || 0) + (D.moviendo ? dt : 0);
      if (D.paso > 0.26) { D.paso = 0; A.eventos.push({ tipo: 'dz-paso', x: D.x, z: D.z }); }
      if (D.t > 24 || e > 30) { D.espera = 40; pasa('lejos', 'dz-pierde'); return; }
      if (d < 1.15 && D.enredo <= 0) {
        pasa('atrapa', 'dz-atrapa');
        A.sacudida = 1;
        A.quitadas = -moverGalletas(-15);
        A.desmayo = 2.6; A.porDescosido = true;
      }
    } else if (D.estado === 'busca') {
      // Da vueltas en la orilla de la luz, y se va caminando hacia atrás.
      D.dir = Math.atan2(dz, dx);
      if (D.t > 3.4) { D.espera = 38 + Math.random() * 30; pasa('lejos', 'dz-pierde'); }
    } else if (D.estado === 'atrapa' && A.desmayo <= 0) { D.espera = 40; pasa('lejos'); }
  }
  /** Gio avienta su ovillo: El Descosido va por él unos segundos. */
  function distraer() {
    const D = A.descosido;
    if (!D || D.estado !== 'corre' || D.usado) return false;
    const a = Math.atan2(D.z - A.heroe.z, D.x - A.heroe.x) + (Math.random() < 0.5 ? 1.2 : -1.2);
    D.usado = true;
    D.senuelo = { x: D.x + Math.cos(a) * 6, z: D.z + Math.sin(a) * 6, t: 2.6 };
    A.gio.ataque = 1;
    A.eventos.push({ tipo: 'disparo', heroe: 'gio', x: A.gio.x, z: A.gio.z, a }, { tipo: 'texto', x: A.gio.x, z: A.gio.z, texto: '¡Miau! ¡Ve por él!' });
    return true;
  }

  // ── Objetos visibles según la misión ──
  function objetosVisibles() {
    const M = mision();
    if (!M || M.tipo !== 'recoger' || P.paso !== 'objetivo') return [];
    return OBJETOS_ALDEA[M.objeto].filter((o) => !P.recogidos.includes(o.id)).map((o) => ({ ...o, tipo: M.objeto }));
  }

  /** Hacia dónde apunta la flecha de la misión. */
  function objetivo() {
    const M = mision();
    if (!M) return null;
    if (P.paso === 'dar') return M.da === 'auto' ? null : { x: A.vecinos[M.da].x, z: A.vecinos[M.da].z, texto: nombreVecino(M.da) };
    if (P.paso === 'entregar') return { x: A.vecinos[M.entrega].x, z: A.vecinos[M.entrega].z, texto: nombreVecino(M.entrega) };
    if (M.tipo === 'recoger') {
      const h = A.heroe;
      const lista = objetosVisibles();
      if (!lista.length) return null;
      const o = lista.reduce((a, b) => (Math.hypot(a.x - h.x, a.z - h.z) < Math.hypot(b.x - h.x, b.z - h.z) ? a : b));
      return { x: o.x, z: o.z, texto: T.nombresObjeto[M.objeto] };
    }
    if (M.tipo === 'encender') {
      const h = A.heroe, l = LUCES.filter((q) => !P.encendidas.includes(q.id)).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
      return l ? { x: l.x, z: l.z, texto: 'Ofrenda' } : null;
    }
    if (M.tipo === 'ir' || M.tipo === 'escoltar') return { ...M.meta, texto: M.meta.texto };
    if (M.tipo === 'canasta') { const v = A.vecinos[M.con || M.da]; return { x: v.x, z: v.z, texto: nombreVecino(M.con || M.da) }; }
    if (M.tipo === 'huir') {
      const h = A.heroe, D = A.descosido;
      if (!D || !['corre', 've'].includes(D.estado)) return null;
      const l = LUCES.filter((q) => P.encendidas.includes(q.id)).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
      return l ? { x: l.x, z: l.z, texto: '¡A la luz!' } : null;
    }
    if (M.tipo === 'liberar') {
      const Z = ZONAS_ALDEA.find((q) => q.clave === M.zona);
      const h = A.heroe;
      const cerca = A.enemigos.filter((g) => g.zona === M.zona);
      if (Math.hypot(h.x - Z.x, h.z - Z.z) < Z.r && cerca.length) {
        const g = cerca.reduce((a, b) => (Math.hypot(a.x - h.x, a.z - h.z) < Math.hypot(b.x - h.x, b.z - h.z) ? a : b));
        return { x: g.x, z: g.z, texto: CLASES_SUELTAS[g.clase].nombre };
      }
      return { x: Z.x, z: Z.z, texto: Z.nombre };
    }
    if (M.tipo === 'expedicion') {
      const p = PORTALES_ALDEA.find((q) => q.mundo === M.mundo);
      return { x: p.x, z: p.z, texto: MUNDOS[M.mundo].nombre };
    }
    return null;
  }

  // ── Gatos sueltos ──
  function cupos() {
    const c = T.cupos(P);
    const M = mision();
    if (M?.tipo === 'liberar' && P.paso === 'objetivo') c[M.zona] = Math.max(c[M.zona] || 0, M.meta > 5 ? 7 : 5);
    return c;
  }
  let relojSpawn = 0;
  function poblar(inmediato = false) {
    const c = cupos();
    for (const [zona, n] of Object.entries(c)) {
      const hay = A.enemigos.filter((g) => g.zona === zona).length;
      const faltan = inmediato ? n - hay : Math.min(1, n - hay);
      for (let i = 0; i < faltan; i++) soltarGatoAldea(zona);
    }
  }
  function soltarGatoAldea(zona) {
    const Z = ZONAS_ALDEA.find((q) => q.clave === zona);
    for (let k = 0; k < 20; k++) {
      const a = Math.random() * TAU, r = Math.random() * Z.r * 0.8;
      const x = Z.x + Math.cos(a) * r, z = Z.z + Math.sin(a) * r;
      if (choca(x, z, R_GATO + 0.2)) continue;
      if (A.heroe && Math.hypot(x - A.heroe.x, z - A.heroe.z) < 7) continue;
      if (T.descosido && enLuz(x, z)) continue;
      const clase = T.clases[zona] || (zona !== 'callejon' && Math.random() < 0.3 ? 'veloz' : 'gato'), C = CLASES_SUELTAS[clase];
      const hp = C.hp * (1 + Math.max(0, Object.keys(cupos()).indexOf(zona)) * 0.25);
      A.enemigos.push({
        id: siguienteId++, tipo: clase === 'veloz' ? 'veloz' : 'normal', clase, zona, x, z, dir: a, hp, hpMax: hp,
        vel: C.vel, estado: 'pasea', meta: null, reloj: Math.random() * 2, golpe: 0, recarga: 0, andar: 0, moviendo: false, vx: 0, vz: 0, aparece: 1,
      });
      A.eventos.push({ tipo: 'aparece', x, z });
      return;
    }
  }

  // ── Choques ──
  function choca(x, z, r) {
    return chocaEnAldea(x, z, r);
  }
  function empujar(a, r) {
    for (const o of CHOQUES) {
      const c = contacto(o, a.x, a.z);
      if (c.d < r) { a.x += c.nx * (r - c.d); a.z += c.nz * (r - c.d); }
    }
    a.x = clamp(a.x, -ALDEA.x + 1.5, ALDEA.x - 1.5);
    a.z = clamp(a.z, -ALDEA.z + 1.5, ALDEA.z - 1.5);
  }

  function masCercano(x, z, rango) {
    let mejor = null, dm = rango;
    for (const g of A.enemigos) {
      if (g.aparece > 0.6) continue;
      const d = Math.hypot(g.x - x, g.z - z);
      if (d < dm) { dm = d; mejor = g; }
    }
    return mejor;
  }

  function lanzar(h, g, tipo) {
    const a = Math.atan2(g.z - h.z, g.x - h.x);
    h.dir = a;
    h.ataque = 1;
    const critico = tipo === 'hueso' && Math.random() < 0.08 + (B.critico || 0);
    const dano = (tipo === 'hueso' ? 10 * (B.dano || 1) : 6) * (critico ? (B.critDano || 2) : 1);
    A.proyectiles.push({ tipo, x: h.x + Math.cos(a) * 0.5, z: h.z + Math.sin(a) * 0.5, vx: Math.cos(a) * 13, vz: Math.sin(a) * 13, vida: 0.9, dano, critico, de: h.clave, giro: 0 });
    A.eventos.push({ tipo: 'disparo', heroe: h.clave, x: h.x, z: h.z, a });
  }

  function liberarGato(g, a) {
    A.enemigos.splice(A.enemigos.indexOf(g), 1);
    A.libres.push({ id: g.id, tipo: g.tipo, clase: g.clase, x: g.x, z: g.z, dir: a, vida: 2.6, salto: 0 });
    A.eventos.push({ tipo: 'liberado', x: g.x, z: g.z });
    alXp?.(CLASES_SUELTAS[g.clase].xp);
    soltarGalleta(g.x, g.z, g.clase === 'gato' || g.clase === 'veloz' ? 2 : 3);
    const M = mision();
    if (M?.tipo === 'liberar' && P.paso === 'objetivo' && g.zona === M.zona) {
      P.cuenta++;
      A.eventos.push({ tipo: 'texto', x: g.x, z: g.z, texto: `${P.cuenta}/${M.meta}` });
      if (P.cuenta >= M.meta) objetivoCumplido();
      else guardar();
    }
  }

  function golpear(g, dano, a, critico, arma) {
    g.hp -= dano;
    g.golpe = 1;
    g.x += Math.cos(a) * 0.35; g.z += Math.sin(a) * 0.35;
    g.estado = 'persigue';
    A.eventos.push({ tipo: 'impacto', x: g.x, z: g.z, critico, arma, a }, { tipo: 'numero', x: g.x, z: g.z, n: Math.round(dano), critico });
    if (g.hp <= 0) liberarGato(g, a);
  }

  function herirHeroe(h, dano, desdeX, desdeZ) {
    if (h.invul > 0 || A.desmayo > 0) return;
    h.vida -= dano;
    h.invul = 1;
    h.golpe = 1;
    A.sacudida = Math.min(1, A.sacudida + 0.45);
    const a = Math.atan2(h.z - desdeZ, h.x - desdeX);
    h.x += Math.cos(a) * 0.8; h.z += Math.sin(a) * 0.8;
    A.eventos.push({ tipo: 'herido', x: h.x, z: h.z });
    if (h.vida <= 0) {
      h.vida = 0;
      A.desmayo = 2.2;
      A.eventos.push({ tipo: 'caido' });
      banner('Matías se desmayó…', T.desmayo.texto, 'jefe');
    }
  }

  // ── Movimiento ──
  function mover(h, d, dt, vel) {
    const quiere = d && d.mag > 0;
    const objetivoVx = quiere ? d.x * vel * d.mag : 0;
    const objetivoVz = quiere ? d.z * vel * d.mag : 0;
    const k = Math.min(1, dt * (quiere ? 12 : 16));
    h.vx += (objetivoVx - h.vx) * k;
    h.vz += (objetivoVz - h.vz) * k;
    h.x += h.vx * dt;
    h.z += h.vz * dt;
    const rapidez = Math.hypot(h.vx, h.vz);
    h.moviendo = rapidez > 0.4;
    if (h.moviendo) { h.dir = Math.atan2(h.vz, h.vx); h.andar += dt * rapidez * 3.2; h.quieto = 0; } else h.quieto += dt;
  }

  /**
   * Un paso de simulación. `dirs[0]` mueve a Matías; `dirs[1]` a Gio si lo
   * controla una persona (si no, Gio lo sigue solo).
   */
  function avanzar(dt, dirs, gioManual) {
    A.reloj += dt;
    A.sacudida = Math.max(0, A.sacudida - dt * 2.4);
    const h = A.heroe, gi = A.gio;
    if (A.charla) return;

    // Desmayo: volver a casa con la vida llena.
    if (A.desmayo > 0) {
      A.desmayo -= dt;
      if (A.descosido) { A.descosido.t += dt; A.descosido.peligro = 0; }
      if (A.desmayo <= 0) {
        if (A.porDescosido) banner('El Descosido te alcanzó', A.quitadas ? `Se llevó ${A.quitadas} galletas` : 'Despiertas junto a una luz', 'jefe');
        // Quien cayó en el valle despierta en la luz más cercana.
        const luz = A.porDescosido && LUCES.filter((l) => P.encendidas.includes(l.id)).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
        h.x = luz ? luz.x : T.desmayo.x; h.z = luz ? luz.z + 1.8 : T.desmayo.z;
        A.porDescosido = false;
        if (A.amigo) { A.amigo.x = h.x - 1; A.amigo.z = h.z + 1; }
        gi.x = h.x + 1; gi.z = h.z + 0.8;
        h.vida = h.vidaMax; h.invul = 2;
        A.enemigos = A.enemigos.filter((g) => Math.hypot(g.x - h.x, g.z - h.z) > 10);
      }
      return;
    }

    A.fiesta = Math.max(0, A.fiesta - dt);
    A.galleta = Math.max(0, A.galleta - dt);
    moverVecinos(dt);
    const vel = 4.9 * (B.vel || 1) * (A.galleta > 0 ? 1.35 : 1);
    mover(h, dirs[0], dt, vel);
    empujar(h, R_HEROE);
    for (const q of [h, gi]) {
      q.invul = Math.max(0, q.invul - dt);
      q.golpe = Math.max(0, q.golpe - dt * 3);
      q.ataque = Math.max(0, q.ataque - dt * 4);
      q.recarga -= dt;
    }

    // Gio: la controla una persona o sigue a Matías y lo cubre.
    if (gioManual) mover(gi, dirs[1], dt, vel);
    else {
      const tx = h.x - Math.cos(h.dir) * 1.3 + Math.cos(h.dir + Math.PI / 2) * 0.9;
      const tz = h.z - Math.sin(h.dir) * 1.3 + Math.sin(h.dir + Math.PI / 2) * 0.9;
      const dx = tx - gi.x, dz = tz - gi.z;
      const d = Math.hypot(dx, dz);
      if (d > 12) { gi.x = tx; gi.z = tz; }
      mover(gi, d > 0.5 ? { x: dx / d, z: dz / d, mag: clamp(d / 2.2, 0, 1) } : null, dt, vel * 1.08);
    }
    empujar(gi, R_HEROE);
    moverAmigo(dt);
    juntarGalletas(dt);
    moverDescosido(dt);
    if (A.desmayo > 0) return;

    // Disparo automático: quieto y con un gato cerca.
    const objetivoH = masCercano(h.x, h.z, 7.5);
    if (objetivoH && h.quieto > 0.12 && h.recarga <= 0) { lanzar(h, objetivoH, 'hueso'); h.recarga = 0.5 * (B.cadencia || 1); }
    const objetivoG = masCercano(gi.x, gi.z, 6.5);
    if (objetivoG && gi.quieto > 0.12 && gi.recarga <= 0) { lanzar(gi, objetivoG, 'ovillo'); gi.recarga = 0.85; }

    // Proyectiles.
    for (let i = A.proyectiles.length - 1; i >= 0; i--) {
      const p = A.proyectiles[i];
      p.vida -= dt;
      p.x += p.vx * dt; p.z += p.vz * dt;
      p.giro += dt * 18;
      let fuera = p.vida <= 0 || choca(p.x, p.z, 0.05);
      if (!fuera) {
        for (const g of A.enemigos) {
          if (Math.hypot(g.x - p.x, g.z - p.z) > R_GATO + 0.2) continue;
          golpear(g, p.dano, Math.atan2(p.vz, p.vx), p.critico, p.tipo);
          fuera = true;
          break;
        }
      }
      if (fuera) A.proyectiles.splice(i, 1);
    }

    // Gatos hechizados: pasean por su zona y persiguen a Matías si lo ven.
    for (const g of A.enemigos) {
      g.aparece = Math.max(0, g.aparece - dt * 1.5);
      g.golpe = Math.max(0, g.golpe - dt * 4);
      g.recarga = Math.max(0, g.recarga - dt);
      const Z = ZONAS_ALDEA.find((q) => q.clave === g.zona);
      const dh = Math.hypot(h.x - g.x, h.z - g.z);
      const lejosCasa = Math.hypot(g.x - Z.x, g.z - Z.z) > Z.r + 6;
      if (dh < 6.5 && !lejosCasa) g.estado = 'persigue';
      else if (g.estado === 'persigue' && (dh > 11 || lejosCasa)) { g.estado = 'pasea'; g.meta = null; }
      let tx, tz, v;
      if (g.estado === 'persigue') { tx = h.x; tz = h.z; v = g.vel; }
      else {
        g.reloj -= dt;
        if (!g.meta || g.reloj <= 0 || Math.hypot(g.meta.x - g.x, g.meta.z - g.z) < 0.5) {
          const a = Math.random() * TAU, r = Math.random() * Z.r * 0.8;
          g.meta = { x: Z.x + Math.cos(a) * r, z: Z.z + Math.sin(a) * r };
          g.reloj = 2 + Math.random() * 3;
        }
        tx = g.meta.x; tz = g.meta.z; v = g.vel * 0.45;
      }
      if (g.aparece > 0.4) v = 0;
      const dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz) || 1;
      mover(g, { x: dx / d, z: dz / d, mag: d > 0.6 ? 1 : 0 }, dt, v);
      const C = CLASES_SUELTAS[g.clase];
      if (!C.flota) empujar(g, C.r);
      if (dh < R_HEROE + C.r + 0.15 && g.recarga <= 0) {
        herirHeroe(h, C.dano, g.x, g.z);
        g.recarga = 0.9;
      }
    }
    // Que no se encimen.
    for (let i = 0; i < A.enemigos.length; i++) {
      for (let j = i + 1; j < A.enemigos.length; j++) {
        const a = A.enemigos[i], b = A.enemigos[j];
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
        if (d > 0 && d < R_GATO * 2) { const k = (R_GATO * 2 - d) / 2; a.x -= (dx / d) * k; a.z -= (dz / d) * k; b.x += (dx / d) * k; b.z += (dz / d) * k; }
      }
    }

    // Gatos liberados: se van brincando.
    for (let i = A.libres.length - 1; i >= 0; i--) {
      const l = A.libres[i];
      l.vida -= dt;
      l.salto += dt;
      l.x += Math.cos(l.dir) * dt * 2.4; l.z += Math.sin(l.dir) * dt * 2.4;
      if (l.vida <= 0) A.libres.splice(i, 1);
    }

    // Vida: se recupera lejos del peligro.
    if (!A.enemigos.some((g) => Math.hypot(g.x - h.x, g.z - h.z) < 9)) h.vida = Math.min(h.vidaMax, h.vida + dt * 7);

    // Recoger objetos.
    const M = mision();
    if (M?.tipo === 'recoger' && P.paso === 'objetivo') {
      for (const o of objetosVisibles()) {
        if (Math.hypot(o.x - h.x, o.z - h.z) > 1.1) continue;
        P.recogidos.push(o.id);
        P.cuenta = P.recogidos.length;
        A.eventos.push({ tipo: 'recoge', x: o.x, z: o.z, objeto: o.tipo, color: o.color });
        A.eventos.push({ tipo: 'aprende' });
        A.eventos.push({ tipo: 'texto', x: o.x, z: o.z, texto: `${P.cuenta}/${M.meta}` });
        if (P.cuenta >= M.meta) objetivoCumplido();
        else guardar();
      }
    }

    // Llegar a un lugar.
    if (M?.tipo === 'ir' && P.paso === 'objetivo' && Math.hypot(h.x - M.meta.x, h.z - M.meta.z) < (M.meta.r || 2.6)) objetivoCumplido();

    // Botones perdidos de la Abuelita (o el tesoro de cada tierra).
    for (const b of BOTONES) {
      if (P.botones.includes(b.id) || Math.hypot(b.x - h.x, b.z - h.z) > 1) continue;
      P.botones.push(b.id);
      A.eventos.push({ tipo: 'recoge', x: b.x, z: b.z, objeto: 'boton', color: '#ffd36a' }, { tipo: 'aprende' }, { tipo: 'texto', x: b.x, z: b.z, texto: `${T.tesoro.uno} ${P.botones.length}/${BOTONES.length}` });
      const todos = P.botones.length === BOTONES.length;
      alXp?.(todos ? T.tesoro.xpTodos : T.tesoro.xp);
      moverGalletas(todos ? 100 : 10);
      if (todos) { banner(T.tesoro.titulo, `${T.tesoro.texto} · +${T.tesoro.xpTodos} de experiencia · +100 galletas`); A.eventos.push({ tipo: 'despejada' }); }
      guardar();
    }

    // Zona actual (cambia el letrero).
    const zona = zonaAldea(h.x, h.z);
    if (zona.clave !== A.zona.clave) {
      A.zona = zona;
      banner(zona.nombre, '', 'zona');
      if (zona.llega && !P.visitadas.includes(zona.clave)) { P.visitadas.push(zona.clave); guardar(); }
    }

    relojSpawn -= dt;
    if (relojSpawn <= 0) { relojSpawn = 6; poblar(); }
    relojGuardar += dt;
    if (relojGuardar > 5) { relojGuardar = 0; guardar(); }
  }

  /** Lo que la interfaz necesita para el HUD del pueblo. */
  function hud() {
    const M = mision();
    const c = cercano();
    let accion = null;
    if (c?.tipo === 'vecino') accion = { texto: `Hablar con ${nombreVecino(c.clave).replace(/^la /, '')}`, clave: c.clave };
    else if (c?.tipo === 'portal') accion = { texto: c.abierto ? `Entrar: ${MUNDOS[c.mundo].nombre}` : 'Portal enredado', portal: true, abierto: c.abierto };
    else if (c?.tipo === 'pasaje') accion = { texto: c.abierto ? `Ir a ${c.pasaje.nombre}` : `${c.pasaje.nombre}: cerrado`, portal: true, abierto: c.abierto };
    else if (c?.tipo === 'luz') accion = { texto: 'Encender la ofrenda', sitio: true };
    else if (c?.tipo === 'sitio') accion = { texto: c.sitio.accion, sitio: true };
    const D = A.descosido;
    if (D?.estado === 'corre' && !D.usado) accion = { texto: '¡Aventar el ovillo!', sitio: true, urge: true };
    let progreso = '';
    if (M && P.paso === 'objetivo' && ['recoger', 'liberar', 'encender', 'huir'].includes(M.tipo)) progreso = `${Math.min(P.cuenta, M.meta)}/${M.meta}`;
    const pasoTexto = !M ? '' : P.paso === 'dar' ? `Habla con ${nombreVecino(M.da)}` : P.paso === 'entregar' ? `Vuelve con ${nombreVecino(M.entrega)}` : M.texto;
    return {
      tierra: T.clave, tierraNombre: T.nombre, tesoro: T.tesoro.uno,
      atrapado: D?.estado === 'atrapa' && A.desmayo > 0,
      persigue: D && ['corre', 've'].includes(D.estado) ? D.estado : null,
      zona: A.zona.nombre,
      vida: Math.ceil(A.heroe?.vida || 0), vidaMax: A.heroe?.vidaMax || 100,
      mision: M ? { titulo: M.titulo, texto: pasoTexto, progreso, paso: P.paso, numero: P.mision + 1, quien: P.paso === 'entregar' || M.da === 'auto' ? M.entrega : M.da } : null,
      total: MISIONES.length,
      fin: P.fin,
      mundosHechos: P.fin ? MUNDOS.length : MUNDOS.filter((_, i) => rescatado(i)).length,
      accion,
      botones: P.botones.length, botonesTotal: BOTONES.length,
      mapa: {
        zonas: ZONAS_ALDEA.map((q) => ({ clave: q.clave, nombre: q.nombre, x: q.x, z: q.z, r: q.r, visitada: P.visitadas.includes(q.clave) })),
        vecinos: A.heroe ? Object.values(A.vecinos).filter((v) => presente(v.clave) && P.visitadas.includes(zonaEn(ZONAS_ALDEA, CAMPO, T.vecinos[v.clave].x, T.vecinos[v.clave].z).clave)).map((v) => ({ clave: v.clave, x: T.vecinos[v.clave].x, z: T.vecinos[v.clave].z })) : [],
        heroe: A.heroe ? { x: A.heroe.x, z: A.heroe.z } : null, objetivo: A.heroe ? objetivo() : null,
      },
      banner: A.banner,
      charla: A.charla ? A.charla.lineas : null,
      diario: MISIONES.map((m, i) => ({
        titulo: m.titulo, texto: m.texto,
        estado: i < P.mision ? 'hecha' : i === P.mision ? (P.paso === 'dar' ? 'nueva' : 'activa') : 'bloqueada',
      })),
    };
  }

  return {
    A, entrar, avanzar, interactuar, cerrarCharla, volverDeExpedicion, hud,
    objetosVisibles, objetivo, presente, portalAbierto, pasajeAbierto, ganoCanasta, enLuz: (x, z) => !!T.descosido && enLuz(x, z), guardar, viajar, mapa: T,
    encendida: (id) => P.encendidas.includes(id),
    botonesVisibles: () => BOTONES.filter((b) => !P.botones.includes(b.id)),
    /** '!' si tiene misión para dar, '?' si espera una entrega. */
    marcador: (clave) => {
      const M = mision();
      if (!M) return null;
      if (P.paso === 'dar' && M.da === clave) return '!';
      if (P.paso === 'entregar' && M.entrega === clave) return '?';
      return null;
    },
    progreso: () => P,
    /** Solo pruebas: salta a una misión. */
    saltar: (i, paso = 'objetivo') => { P.mision = clamp(i, 0, MISIONES.length); P.paso = paso; P.cuenta = 0; P.recogidos = []; guardar(); prepararAmigo(); poblar(true); if (paso === 'objetivo') alEmpezar(); },
    /** Solo pruebas: lleva a Matías a un punto. */
    teletransportar: (x, z) => { A.heroe.x = x; A.heroe.z = z; A.gio.x = x + 1; A.gio.z = z + 0.8; },
    reiniciar: () => { P = progresoVacio(T); guardarAldea(T, P); },
  };
}
