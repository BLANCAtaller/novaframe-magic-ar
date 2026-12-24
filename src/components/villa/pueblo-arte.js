/**
 * Construcciones y objetos del pueblo: casas de colores, alcaldía, iglesia,
 * kiosco, tianguis, la casa de la Abuelita, molino, cristales, portales…
 *
 * Todo se arma con piezas de código. Lo quieto se funde por zonas en pocas
 * mallas (ver `crearConstrucciones`); lo que se mueve va aparte.
 */

import * as THREE from 'three';
import { TAU, semilla } from './datos.js';
import { GEO, toon, plano, pieza, eje, fusionar, lienzoTextura, caldero, jaula } from './modelos.js';
import { NOCHE, tinta, brasa, vertiente, farolColonial, bugambilia, arcada, texturaTalavera, macetaTalavera, maguey, tira, charcoDeLuz } from './plaza.js';
import { conMirilla, crearAgua, crearVelo } from './pueblo-natura.js';

const PI = Math.PI;
const CALIZA = '#f6e9d2', CANTERA = '#d9b48f', CANTERA2 = '#bd9272', MADERA = '#7a4a2e', MADERA2 = '#a56f42', HIERRO = '#2f2733';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Barra entre dos puntos. */
function barra(padre, a, b, r, mat, o = {}) {
  const d = new THREE.Vector3().subVectors(b, a), m = pieza(padre, o.geo || GEO.cilindroBajo(), mat, { p: a.clone().add(b).multiplyScalar(0.5).toArray(), s: [r, d.length(), r], borde: o.borde ?? 0.015, sombra: o.sombra ?? true });
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  return m;
}

const rotulos = new Map();
/** Rótulo pintado a mano. */
function rotulo(texto, { fondo = '#7a2f2a', letra = '#fff1d2', w = 512, h = 128, orla = '#ffc857', tam = 74 } = {}) {
  const id = [texto, fondo, w, h].join();
  if (rotulos.has(id)) return rotulos.get(id);
  const t = lienzoTextura(w, h, (c) => {
    c.fillStyle = fondo; c.fillRect(0, 0, w, h);
    c.strokeStyle = orla; c.lineWidth = 7; c.strokeRect(9, 9, w - 18, h - 18);
    c.fillStyle = letra; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `${tam}px Caprasimo, Georgia, serif`;
    while (c.measureText(texto).width > w - 50) { tam -= 4; c.font = `${tam}px Caprasimo, Georgia, serif`; }
    c.fillText(texto, w / 2, h / 2 + 5);
  });
  const m = toon('#ffffff', { mapa: t });
  rotulos.set(id, m);
  return m;
}
let talavera = null;
const matAzulejo = () => { if (!talavera) { talavera = toon('#ffffff', { mapa: texturaTalavera() }); } return talavera; };

/** Pared con aplanado: el color con parches más claros y gastados. */
function aplanado(padre, w, h, z, color, az) {
  const claro = new THREE.Color(color).lerp(new THREE.Color('#fff2d8'), 0.24), oscuro = new THREE.Color(color).multiplyScalar(0.86);
  for (let i = 0; i < w * 2.4; i++) {
    const k = az() < 0.55;
    pieza(padre, GEO.caja(), tinta(`#${(k ? claro : oscuro).getHexString()}`), { p: [(az() - 0.5) * (w - 0.5), 0.75 + az() * (h - 1), z + 0.004 + i * 0.0003], s: [0.16 + az() * 0.42, 0.045 + az() * 0.05, 0.01], borde: 0, sombra: false });
  }
  // Ladrillos que se asoman donde se cayó el aplanado.
  for (let i = 0; i < 2; i++) {
    const x = (az() - 0.5) * (w - 0.8), y = 0.8 + az() * (h - 1.4);
    for (let k = 0; k < 5; k++) pieza(padre, GEO.caja(), tinta(k % 2 ? '#b0593c' : '#9c4a33'), { p: [x + ((k % 2) * 0.2 - 0.1) + (k > 2 ? 0.08 : 0), y + Math.floor(k / 2) * 0.1, z + 0.012], s: [0.18, 0.08, 0.02], borde: 0, sombra: false });
  }
}

/** Ventana de pueblo: marco de cantera, contraventanas y macetas. Mira a +z. */
function ventanal(padre, p, { w = 0.8, h = 1.05, hoja = '#2f6d6a', flores = true, balcon = false } = {}, az) {
  const o = eje(padre, p);
  pieza(o, GEO.caja(), tinta(CALIZA), { s: [w + 0.24, h + 0.24, 0.12], borde: 0.022 });
  pieza(o, GEO.caja(), brasa('#ffb457', 0.75), { p: [0, 0, 0.04], s: [w, h, 0.08], borde: 0, sombra: false });
  pieza(o, GEO.caja(), tinta('#ffe2a4'), { p: [-w * 0.2, h * 0.18, 0.082], s: [w * 0.3, h * 0.4, 0.004], borde: 0, sombra: false });
  for (const [x, y, sx, sy] of [[0, 0, 0.05, h], [0, h * 0.08, w, 0.05]]) pieza(o, GEO.caja(), tinta(MADERA), { p: [x, y, 0.09], s: [sx, sy, 0.04], borde: 0, sombra: false });
  for (const l of [-1, 1]) {
    const c = eje(o, [l * (w / 2 + 0.05), 0, 0.09], [0, -l * 0.45, 0]);
    pieza(c, GEO.caja(), tinta(hoja), { p: [l * 0.17, 0, 0], s: [0.34, h + 0.06, 0.05], borde: 0.014 });
    for (let i = 0; i < 4; i++) pieza(c, GEO.caja(), tinta(`#${new THREE.Color(hoja).multiplyScalar(0.72).getHexString()}`), { p: [l * 0.17, h * (0.34 - i * 0.22), 0.03], s: [0.24, 0.05, 0.02], borde: 0, sombra: false });
  }
  pieza(o, GEO.caja(), tinta(CALIZA), { p: [0, h / 2 + 0.2, 0.06], s: [w + 0.42, 0.12, 0.26], borde: 0.02 });
  if (balcon) {
    pieza(o, GEO.caja(), tinta(CANTERA), { p: [0, -h / 2 - 0.16, 0.3], s: [w + 0.8, 0.12, 0.62], borde: 0.02 });
    for (let i = 0; i <= 8; i++) pieza(o, GEO.cilindroBajo(), tinta(HIERRO), { p: [-(w + 0.7) / 2 + ((w + 0.7) * i) / 8, -h / 2 + 0.12, 0.57], s: [0.017, 0.46, 0.017], borde: 0, sombra: false });
    pieza(o, GEO.caja(), tinta(HIERRO), { p: [0, -h / 2 + 0.36, 0.57], s: [w + 0.78, 0.045, 0.06], borde: 0.01 });
    for (const l of [-1, 1]) pieza(o, GEO.caja(), tinta(HIERRO), { p: [l * (w + 0.72) / 2, -h / 2 + 0.36, 0.3], s: [0.045, 0.045, 0.56], borde: 0 });
  } else pieza(o, GEO.caja(), tinta(CALIZA), { p: [0, -h / 2 - 0.16, 0.12], s: [w + 0.36, 0.1, 0.34], borde: 0.02 });
  if (flores) {
    const zf = balcon ? 0.5 : 0.2, yf = -h / 2 - 0.02;
    for (const x of [-w * 0.3, 0, w * 0.3]) pieza(o, GEO.cilindroBajo(), tinta('#c5623c'), { p: [x, yf, zf], s: [0.09, 0.15, 0.09], borde: 0.012 });
    const tonos = [['#ff5d8f', '#ffd0dd'], ['#ff7a3c', '#ffd25a'], ['#ffffff', '#ffe08a']][Math.floor(az() * 3)];
    for (let i = 0; i < 15; i++) { const v = i < 5; pieza(o, GEO.ico(), tinta(v ? '#4c8f45' : tonos[i % 2]), { p: [(az() - 0.5) * w * 0.95, yf + 0.12 + az() * 0.13, zf + (az() - 0.5) * 0.18], s: v ? 0.1 : 0.052 + az() * 0.03, borde: 0, sombra: false }); }
  }
  return o;
}

/** Portón de madera con arco de cantera, clavos y escalón. Mira a +z. */
function puertaArco(padre, p, { w = 0.95, h = 1.7, color = MADERA } = {}) {
  const o = eje(padre, p);
  const claro = `#${new THREE.Color(color).lerp(new THREE.Color('#ffd9a0'), 0.18).getHexString()}`;
  pieza(o, GEO.caja(), tinta(color), { p: [0, h / 2, 0.03], s: [w, h, 0.08], borde: 0 });
  pieza(o, GEO.cilindro(), tinta(color), { p: [0, h, 0.03], s: [w / 2, 0.08, w / 2], r: [PI / 2, 0, 0], borde: 0 });
  for (let i = 0; i < 4; i++) pieza(o, GEO.caja(), tinta(claro), { p: [-w * 0.375 + i * w * 0.25, h * 0.52, 0.075], s: [w * 0.2, h * 0.98, 0.025], borde: 0, sombra: false });
  for (const y of [0.35, 0.95]) for (let i = 0; i < 4; i++) pieza(o, GEO.esferaBaja(), tinta('#e0b04c'), { p: [-w * 0.375 + i * w * 0.25, y, 0.1], s: 0.032, borde: 0, sombra: false });
  for (const l of [-1, 1]) for (let k = 0; k < 4; k++) pieza(o, GEO.caja(), tinta(k % 2 ? CALIZA : CANTERA), { p: [l * (w / 2 + 0.11), (h / 4) * (k + 0.5), 0.03], s: [0.24, h / 4 - 0.02, 0.16], borde: 0.012 });
  for (let i = 0; i < 7; i++) { const a = ((i + 0.5) / 7) * PI, r = w / 2 + 0.11; pieza(o, GEO.caja(), tinta(i % 2 ? CALIZA : CANTERA), { p: [Math.cos(a) * r, h + Math.sin(a) * r, 0.03], s: [0.24, 0.27, 0.16], r: [0, 0, a], borde: 0.012 }); }
  pieza(o, GEO.caja(), tinta(CANTERA2), { p: [0, 0.06, 0.24], s: [w + 0.6, 0.12, 0.5], borde: 0.02 });
}

/** Toldo a rayas con olanes. Sale de la pared hacia +z. */
function toldo(padre, p, w, [a, b]) {
  const o = eje(padre, p, [0.42, 0, 0]), n = Math.max(5, Math.round(w / 0.34)) | 1, t = w / n;
  for (let i = 0; i < n; i++) {
    const c = tinta(i % 2 ? b : a), x = -w / 2 + t * (i + 0.5);
    pieza(o, GEO.caja(), c, { p: [x, 0, 0.5], s: [t, 0.05, 1.05], borde: 0 });
    pieza(o, GEO.cilindroBajo(), c, { p: [x, -0.05, 1.04], s: [t / 2, 0.04, 0.16], r: [PI / 2 - 0.42, 0, 0], borde: 0, sombra: false });
  }
  pieza(o, GEO.caja(), tinta(HIERRO), { p: [0, -0.02, 0.5], s: [w + 0.02, 0.03, 1.06], borde: 0.03 });
}

/** Techo de tejas a dos aguas con su cumbrera. */
function tejado(o, w, d, h, az, alza = 0.72) {
  const media = d / 2 + 0.4, ang = Math.atan2(alza, d / 2);
  for (const l of [0, 1]) vertiente(eje(eje(o, [0, h + alza + 0.06, 0], [0, l * PI, 0]), [0, 0, 0], [ang, 0, 0]), w + 0.5, media / Math.cos(ang), az, { fila: 0.34, tramo: 0.46 });
  const n = Math.round((w + 0.5) / 0.36);
  for (let i = 0; i < n; i++) pieza(o, GEO.cilindroBajo(), tinta(NOCHE.teja[i % 4]), { p: [-(w + 0.5) / 2 + ((w + 0.5) * (i + 0.5)) / n, h + alza + 0.08, 0], s: [0.13, 0.4, 0.13], r: [0, 0, PI / 2], borde: 0.018 });
}
function hastial(o, w, d, h, color, alza = 0.72) {
  const f = new THREE.Shape(); f.moveTo(-d / 2, 0); f.lineTo(d / 2, 0); f.lineTo(0, alza); f.closePath();
  const geo = new THREE.ExtrudeGeometry(f, { depth: w - 0.1, bevelEnabled: false }); geo.translate(0, 0, -(w - 0.1) / 2);
  geo.userData.propia = true;
  pieza(o, geo, tinta(color), { p: [0, h, 0], r: [0, PI / 2, 0], borde: 0 });
}

/** Casa de pueblo. El frente mira a +z (hacia la cámara). */
function casaPueblo({ w, d, color, zocalo, pisos = 1, toldo: rayas = null, letrero = null, azotea = false }, az) {
  const o = new THREE.Group(), h = pisos === 2 ? 4.5 : 2.75, f = d / 2;
  pieza(o, GEO.caja(), tinta(color), { p: [0, h / 2, 0], s: [w, h, d], borde: 0.04 });
  pieza(o, GEO.caja(), tinta(zocalo), { p: [0, 0.32, 0], s: [w + 0.06, 0.64, d + 0.06], borde: 0 });
  pieza(o, GEO.caja(), tinta(CALIZA), { p: [0, 0.67, 0], s: [w + 0.08, 0.06, d + 0.08], borde: 0 });
  for (const l of [-1, 1]) for (let k = 0; k < h / 0.4 - 1; k++) pieza(o, GEO.caja(), tinta(k % 2 ? CALIZA : CANTERA), { p: [l * (w / 2 - (k % 2 ? 0.1 : 0.15)), 0.9 + k * 0.4, f], s: [k % 2 ? 0.24 : 0.34, 0.36, 0.06], borde: 0, sombra: false });
  aplanado(o, w, h, f, color, az);
  const lado = az() < 0.5 ? 1 : -1, hoja = ['#2f6d6a', '#3b5fa8', '#7b3b62', '#3f7a45'][Math.floor(az() * 4)];
  puertaArco(o, [lado * w * 0.24, 0, f + 0.02], { color: az() < 0.5 ? MADERA : hoja });
  ventanal(o, [-lado * w * 0.23, 1.45, f + 0.02], { w: letrero ? 1.15 : 0.8, h: 0.95, hoja }, az);
  if (pisos === 2) {
    pieza(o, GEO.caja(), tinta(CALIZA), { p: [0, 2.66, 0], s: [w + 0.14, 0.14, d + 0.14], borde: 0.02 });
    for (const l of [-1, 1]) ventanal(o, [l * w * 0.24, 3.62, f + 0.02], { w: 0.7, h: 1.05, hoja, balcon: true }, az);
  }
  if (rayas) toldo(o, [0, 2.62, f], w * 0.94, rayas);
  if (letrero) pieza(o, GEO.caja(), rotulo(letrero, { fondo: zocalo }), { p: [0, pisos === 2 ? 2.78 : 2.86, f + (rayas ? 0.24 : 0.08)], s: [Math.min(2.7, w * 0.72), 0.56, 0.08], r: [-0.16, 0, 0], borde: 0.03 });
  if (azotea) {
    // Azotea con pretil, tinaco y ropa tendida.
    for (const [x, z, sx, sz] of [[0, f - 0.08, w + 0.1, 0.2], [0, -f + 0.08, w + 0.1, 0.2], [w / 2 - 0.05, 0, 0.2, d], [-w / 2 + 0.05, 0, 0.2, d]]) { pieza(o, GEO.caja(), tinta(color), { p: [x, h + 0.2, z], s: [sx, 0.4, sz], borde: 0.03 }); pieza(o, GEO.caja(), tinta(CALIZA), { p: [x, h + 0.42, z], s: [sx + 0.08, 0.08, sz + 0.08], borde: 0.015 }); }
    pieza(o, GEO.cilindro(), tinta('#c9683f'), { p: [w * 0.28, h + 0.5, -d * 0.16], s: [0.42, 0.9, 0.42], borde: 0.03 });
    pieza(o, GEO.cilindro(), tinta('#e08a58'), { p: [w * 0.28, h + 0.98, -d * 0.16], s: [0.44, 0.08, 0.44], borde: 0.02 });
    tenderRopa(o, V(-w * 0.42, h + 1.25, 0.1), V(w * 0.12, h + 1.25, -0.2), 4, az);
  } else {
    hastial(o, w, d, h, color);
    tejado(o, w, d, h, az);
    const cx = -lado * w * 0.3;
    pieza(o, GEO.caja(), tinta(color), { p: [cx, h + 0.95, -d * 0.18], s: [0.46, 1.1, 0.46], borde: 0.028 });
    pieza(o, GEO.caja(), tinta(CALIZA), { p: [cx, h + 1.5, -d * 0.18], s: [0.6, 0.12, 0.6], borde: 0.02 });
    o.userData.humo = [cx, h + 1.7, -d * 0.18];
  }
  farolColonial(o, [lado * (w * 0.24 - 0.85), 1.75, f + 0.28], 0.85);
  // Bugambilia que trepa por la esquina y cae del techo.
  if (az() < 0.72) {
    const x = -lado * (w / 2 - 0.1), alto = Math.min(h, 2.6);
    for (let i = 0; i < 4; i++) barra(o, V(x + Math.sin(i) * 0.1, i * alto * 0.25, f + 0.08), V(x + Math.sin(i + 1) * 0.1, (i + 1) * alto * 0.25, f + 0.08), 0.045, tinta('#6d4a36'), { borde: 0 });
    bugambilia(o, [x + lado * 0.35, alto - 0.05, f + 0.16], { ancho: 1.7, alto: 0.7, cae: 1.2, n: 70 }, az);
  }
  for (const l of [-1, 1]) if (az() < 0.6) macetaChica(o, [l * (w / 2 - 0.25), 0, f + 0.42], az);
  return o;
}
function macetaChica(padre, p, az) {
  const o = eje(padre, p);
  pieza(o, GEO.cilindroBajo(), tinta(az() < 0.5 ? '#c5623c' : '#2f5fb0'), { p: [0, 0.16, 0], s: [0.2, 0.32, 0.2], borde: 0.02 });
  pieza(o, GEO.cilindroBajo(), tinta(CALIZA), { p: [0, 0.32, 0], s: [0.23, 0.06, 0.23], borde: 0.012 });
  const t = ['#ff6f9f', '#ffb03a', '#ffffff', '#e23c5f'][Math.floor(az() * 4)];
  for (let i = 0; i < 16; i++) { const a = az() * TAU, r = az() * 0.22; pieza(o, GEO.ico(), tinta(i < 6 ? '#3f8a48' : t), { p: [Math.cos(a) * r, 0.42 + az() * 0.24, Math.sin(a) * r], s: i < 6 ? 0.14 : 0.06, borde: 0, sombra: i < 3 }); }
}
function tenderRopa(o, a, b, n, az) {
  barra(o, a.clone().setY(a.y - 1.25), a, 0.04, tinta(MADERA2)); barra(o, b.clone().setY(b.y - 1.25), b, 0.04, tinta(MADERA2));
  barra(o, a, b, 0.012, tinta(HIERRO), { borde: 0, sombra: false });
  for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, (i + 0.6) / (n + 0.2)), h = 0.45 + az() * 0.25; pieza(o, GEO.caja(), tinta(['#fff6e6', '#e2574c', '#3f8fc4', '#ffc94d', '#8fcf8a'][(i + Math.floor(az() * 5)) % 5]), { p: [p.x, p.y - h / 2 - 0.02, p.z], s: [0.42, h, 0.03], r: [0.06, Math.atan2(-(b.z - a.z), b.x - a.x), 0], borde: 0.012 }); }
}

function alcaldia(az) {
  const o = new THREE.Group(), w = 7, d = 3.4, muro = '#e8927c';
  // Portales abajo, salón arriba y torre del reloj.
  pieza(o, GEO.caja(), tinta('#b9654f'), { p: [0, 1.45, -0.5], s: [w, 2.9, d - 1], borde: 0.04 });
  const arcos = arcada(w, 2.9, 5);
  pieza(o, arcos, tinta(muro), { p: [0, 0, d / 2 - 0.42], borde: 0 });
  for (let i = 0; i < 6; i++) pieza(o, GEO.caja(), tinta(CALIZA), { p: [-w / 2 + (w / 5) * i, 0.85, d / 2 + 0.02], s: [0.32, 1.7, 0.1], borde: 0.015 });
  for (let i = 0; i < 5; i++) {
    const x = -w / 2 + (w / 5) * (i + 0.5);
    for (let k = 0; k < 7; k++) { const a = ((k + 0.5) / 7) * PI, r = (w / 5) * 0.36 + 0.1; pieza(o, GEO.caja(), tinta(k % 2 ? CALIZA : CANTERA), { p: [x + Math.cos(a) * r, 1.22 + Math.sin(a) * r, d / 2 + 0.02], s: [0.2, 0.25, 0.08], r: [0, 0, a], borde: 0, sombra: false }); }
    if (i === 2) puertaArco(o, [x, 0, 0.02], { w: 0.8, h: 1.45 }); else farolColonial(o, [x, 1.4, d / 2 - 0.5], 0.75);
  }
  pieza(o, GEO.caja(), tinta(muro), { p: [0, 3.85, 0], s: [w, 1.9, d], borde: 0.04 });
  pieza(o, GEO.caja(), tinta(CALIZA), { p: [0, 2.92, 0.04], s: [w + 0.2, 0.18, d + 0.2], borde: 0.025 });
  aplanado(o, w, 1.6, d / 2, muro, az);
  for (const x of [-2.65, -1.45, 1.45, 2.65]) ventanal(o, [x, 3.95, d / 2 + 0.02], { w: 0.62, h: 1.05, hoja: '#2f6d6a', balcon: true }, az);
  pieza(o, GEO.caja(), rotulo('Alcaldía', { fondo: '#27508f' }), { p: [0, 3.3, d / 2 + 0.1], s: [1.7, 0.42, 0.08], borde: 0.03 });
  pieza(o, GEO.caja(), tinta(CALIZA), { p: [0, 4.86, 0.02], s: [w + 0.24, 0.2, d + 0.24], borde: 0.025 });
  for (let i = 0; i < 9; i++) if (Math.abs(i - 4) > 1) pieza(o, GEO.esferaBaja(), tinta(CANTERA), { p: [-w / 2 + 0.2 + ((w - 0.4) * i) / 8, 5.1, d / 2 - 0.1], s: [0.13, 0.2, 0.13], borde: 0.015 });
  const t = eje(o, [0, 4.95, 0.35]);
  pieza(t, GEO.caja(), tinta(muro), { p: [0, 0.95, 0], s: [2, 1.9, 1.7], borde: 0.035 });
  pieza(t, GEO.caja(), tinta(CALIZA), { p: [0, 1.92, 0], s: [2.24, 0.16, 1.94], borde: 0.02 });
  pieza(t, GEO.cilindro(), tinta(CALIZA), { p: [0, 1.02, 0.86], s: [0.68, 0.12, 0.68], r: [PI / 2, 0, 0], borde: 0.025 });
  pieza(t, GEO.disco(), new THREE.MeshBasicMaterial({ map: lienzoTextura(256, 256, (c) => {
    c.fillStyle = '#fff7df'; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
    for (let i = 0; i < 12; i++) { c.save(); c.rotate((i / 12) * TAU); c.fillStyle = i % 3 ? '#8c2f3a' : '#27508f'; c.fillRect(-5, -112, 10, i % 3 ? 18 : 30); c.restore(); }
    c.strokeStyle = '#2a1b2e'; c.lineCap = 'round'; c.lineWidth = 13; c.beginPath(); c.moveTo(0, 0); c.lineTo(38, -46); c.stroke(); c.lineWidth = 9; c.beginPath(); c.moveTo(0, 0); c.lineTo(-52, -62); c.stroke();
    c.fillStyle = '#2a1b2e'; c.beginPath(); c.arc(0, 0, 13, 0, TAU); c.fill();
  }), toneMapped: false }), { p: [0, 1.02, 0.93], s: 0.58, borde: 0, sombra: false });
  pieza(t, GEO.conoBajo(), tinta('#2c6f8f'), { p: [0, 2.6, 0], s: [1.6, 1.3, 1.4], r: [0, PI / 4, 0], borde: 0.035 });
  barra(t, V(0, 3.1, 0), V(0, 4.2, 0), 0.03, tinta(HIERRO));
  for (const l of [-1, 1]) bugambilia(o, [l * 3.3, 2.85, d / 2 + 0.16], { ancho: 1.6, alto: 0.6, cae: 1.4, n: 80 }, az);
  // Tablero de avisos.
  const b = eje(o, [4.4, 0, 1.75], [0, -0.25, 0]);
  for (const l of [-1, 1]) barra(b, V(l * 0.6, 0, 0), V(l * 0.6, 1.75, 0), 0.06, tinta(MADERA));
  pieza(b, GEO.caja(), tinta(MADERA2), { p: [0, 1.15, 0], s: [1.35, 0.95, 0.08], borde: 0.022 });
  for (const [x, y, c, g] of [[-0.38, 1.3, '#fff7df', 0.08], [0.02, 1.12, '#ffd98a', -0.06], [0.4, 1.28, '#fff7df', -0.1], [-0.3, 0.92, '#bfe6df', -0.05], [0.4, 0.88, '#ffc3cf', 0.1]]) pieza(b, GEO.caja(), tinta(c), { p: [x, y, 0.05], s: [0.3, 0.34, 0.01], r: [0, 0, g], borde: 0, sombra: false });
  vertiente(eje(b, [0, 1.95, -0.02], [0.5, 0, 0]), 1.7, 0.5, az, { fila: 0.28, tramo: 0.25 });
  return o;
}

function iglesiaPueblo(az) {
  const o = new THREE.Group(), muro = '#fbe3bd', d = 5.6;
  pieza(o, GEO.caja(), tinta('#efcf9f'), { p: [0, 2.1, -0.3], s: [4.2, 4.2, d - 0.6], borde: 0.04 });
  tejado(eje(o, [0, 0, -0.5], [0, PI / 2, 0]), d - 1.2, 4.2, 4.2, az, 0.8);
  // Fachada con remate de volutas.
  const f = new THREE.Shape(); f.moveTo(-1.7, 0); f.lineTo(-1.7, 4); f.quadraticCurveTo(-1.2, 4.05, -1.15, 4.6); f.quadraticCurveTo(-0.95, 5.5, 0, 5.6); f.quadraticCurveTo(0.95, 5.5, 1.15, 4.6); f.quadraticCurveTo(1.2, 4.05, 1.7, 4); f.lineTo(1.7, 0); f.closePath();
  const geo = new THREE.ExtrudeGeometry(f, { depth: 0.4, bevelEnabled: false, curveSegments: 8 }); geo.userData.propia = true;
  pieza(o, geo, tinta(muro), { p: [0, 0, d / 2 - 0.4], borde: 0 });
  puertaArco(o, [0, 0, d / 2 + 0.02], { w: 1.25, h: 1.75, color: '#8a3f2a' });
  pieza(o, GEO.cilindro(), tinta(CALIZA), { p: [0, 3.55, d / 2], s: [0.72, 0.16, 0.72], r: [PI / 2, 0, 0], borde: 0.025 });
  // Vitral con una huella.
  pieza(o, GEO.disco(), toon('#ffffff', { mapa: lienzoTextura(256, 256, (c) => {
    c.translate(128, 128); const t = ['#ff5d8f', '#ffb03a', '#33c0b0', '#3f6fc4', '#8fcf4a', '#ff8a3d'];
    for (let i = 0; i < 12; i++) { c.fillStyle = t[i % 6]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 128, (i / 12) * TAU, ((i + 1) / 12) * TAU); c.fill(); }
    c.strokeStyle = '#3a2430'; c.lineWidth = 7; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos((i / 12) * TAU) * 128, Math.sin((i / 12) * TAU) * 128); c.stroke(); }
    c.fillStyle = '#fff2cf'; c.beginPath(); c.arc(0, 0, 70, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#7a3a2c'; c.beginPath(); c.ellipse(0, 16, 26, 21, 0, 0, TAU); c.fill();
    for (const [x, y] of [[-33, -8], [-12, -30], [12, -30], [33, -8]]) { c.beginPath(); c.ellipse(x, y, 10, 13, 0, 0, TAU); c.fill(); }
  }) }), { p: [0, 3.55, d / 2 + 0.09], s: 0.6, borde: 0, sombra: false });
  const campanas = [];
  for (const l of [-1, 1]) {
    const t = eje(o, [l * 2.2, 0, d / 2 - 0.65]);
    pieza(t, GEO.caja(), tinta(muro), { p: [0, 2.3, 0], s: [1.35, 4.6, 1.35], borde: 0.035 });
    pieza(t, GEO.caja(), tinta('#c96f5b'), { p: [0, 0.35, 0], s: [1.41, 0.7, 1.41], borde: 0 });
    for (const y of [2.4, 4.65]) pieza(t, GEO.caja(), tinta(CANTERA), { p: [0, y, 0], s: [1.56, 0.16, 1.56], borde: 0.02 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) pieza(t, GEO.caja(), tinta(muro), { p: [a * 0.5, 5.3, b * 0.5], s: [0.28, 1.2, 0.28], borde: 0.02 });
    pieza(t, GEO.caja(), tinta(CANTERA), { p: [0, 5.95, 0], s: [1.5, 0.16, 1.5], borde: 0.02 });
    pieza(t, GEO.esfera(), matAzulejo(), { p: [0, 6.02, 0], s: [0.62, 0.72, 0.62], borde: 0.03 });
    pieza(t, GEO.esferaBaja(), tinta('#ffcf5c'), { p: [0, 6.82, 0], s: 0.13, borde: 0.015 });
    campanas.push([l * 2.2, 5.72, d / 2 - 0.65]);
    pieza(t, GEO.caja(), brasa('#ffb457', 0.7), { p: [0, 3.5, 0.68], s: [0.34, 0.8, 0.02], borde: 0, sombra: false });
  }
  pieza(o, GEO.cilindro(), tinta(muro), { p: [0, 5, -1.1], s: [1.25, 0.9, 1.25], borde: 0.03 });
  pieza(o, GEO.esfera(), matAzulejo(), { p: [0, 5.45, -1.1], s: [1.25, 1.2, 1.25], borde: 0.035 });
  pieza(o, GEO.cilindroBajo(), tinta(CALIZA), { p: [0, 6.75, -1.1], s: [0.25, 0.4, 0.25], borde: 0.02 });
  pieza(o, GEO.esferaBaja(), tinta('#ffcf5c'), { p: [0, 7.05, -1.1], s: 0.17, borde: 0.015 });
  bugambilia(o, [-1.35, 4, d / 2 + 0.1], { ancho: 1.2, alto: 0.5, cae: 1.5, n: 60 }, az);
  o.userData.campanas = campanas;
  return o;
}

function kiosco(az) {
  const o = new THREE.Group(), R = 2.15, blanco = tinta('#fdf6e6'), verde = tinta('#1f7f78');
  const octo = GEO.cilindroBajo();
  pieza(o, octo, tinta('#c96f5b'), { p: [0, 0.3, 0], s: [R, 0.6, R], r: [0, PI / 8, 0], borde: 0.04 });
  pieza(o, octo, tinta(CALIZA), { p: [0, 0.62, 0], s: [R + 0.12, 0.1, R + 0.12], r: [0, PI / 8, 0], borde: 0.02 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU, b = ((i + 0.5) / 8) * TAU, c = Math.cos(a) * (R - 0.12), s = Math.sin(a) * (R - 0.12);
    pieza(o, GEO.caja(), matAzulejo(), { p: [Math.cos(b) * R * 0.925, 0.32, Math.sin(b) * R * 0.925], s: [1.5, 0.36, 0.05], r: [0, -b + PI / 2, 0], borde: 0, sombra: false });
    pieza(o, GEO.cilindroBajo(), blanco, { p: [c, 1.65, s], s: [0.075, 2, 0.075], borde: 0.02 });
    for (const y of [0.78, 2.55]) pieza(o, GEO.cilindroBajo(), verde, { p: [c, y, s], s: [0.13, 0.14, 0.13], borde: 0.012 });
    const q = V(Math.cos(a + TAU / 8) * (R - 0.12), 0, Math.sin(a + TAU / 8) * (R - 0.12)), p = V(c, 0, s);
    // Barandal calado, abierto al frente para entrar.
    if (i !== 1 && i !== 2) {
      barra(o, p.clone().setY(1.3), q.clone().setY(1.3), 0.035, verde);
      for (let k = 1; k < 6; k++) { const m = p.clone().lerp(q, k / 6); pieza(o, GEO.cilindroBajo(), blanco, { p: [m.x, 1, m.z], s: [0.018, 0.6, 0.018], borde: 0, sombra: false }); }
    }
    for (let k = 0; k < 6; k++) { const m = p.clone().lerp(q, (k + 0.5) / 6), alto = 0.1 + Math.abs(k - 2.5) * 0.09; pieza(o, GEO.caja(), blanco, { p: [m.x, 2.62 - alto / 2, m.z], s: [0.2, alto, 0.05], r: [0, -b + PI / 2, 0], borde: 0, sombra: false }); }
    // Gajos del techo, con teja y nervio.
    const g = eje(o, [0, 0, 0], [0, -b + PI / 2, 0]), ag = eje(g, [0, 3.95, 0], [0.5, 0, 0]);
    for (let fila = 0; fila < 6; fila++) { const anc = ((fila + 0.6) / 6) * 2.2, n = Math.max(1, Math.round(anc / 0.36)); for (let k = 0; k < n; k++) pieza(ag, GEO.cilindroBajo(), tinta(NOCHE.teja[Math.floor(az() * 4)]), { p: [-anc / 2 + (anc / n) * (k + 0.5), -0.02, 0.24 + fila * 0.44], s: [(anc / n) * 0.52, 0.5, 0.1], r: [PI / 2 - 0.06, 0, 0], borde: 0 }); }
    pieza(ag, GEO.conoBajo(), tinta(NOCHE.teja[2]), { p: [0, -0.09, 1.4], s: [1.18, 2.8, 0.06], r: [-PI / 2, 0, 0], borde: 0.03 });
    barra(o, V(0, 4.02, 0), V(Math.cos(a) * 2.62, 2.66, Math.sin(a) * 2.62), 0.07, tinta('#e08a58'));
  }
  pieza(o, octo, tinta('#8a3f2a'), { p: [0, 2.68, 0], s: [2.45, 0.08, 2.45], r: [0, PI / 8, 0], borde: 0.03 });
  pieza(o, octo, blanco, { p: [0, 4.15, 0], s: [0.42, 0.42, 0.42], borde: 0.02 });
  pieza(o, GEO.esfera(), matAzulejo(), { p: [0, 4.4, 0], s: [0.45, 0.42, 0.45], borde: 0.025 });
  // Veleta de hueso.
  barra(o, V(0, 4.7, 0), V(0, 5.5, 0), 0.03, tinta(HIERRO));
  pieza(o, GEO.cilindroBajo(), tinta('#ffd25a'), { p: [0, 5.35, 0], s: [0.06, 0.6, 0.06], r: [0, 0, PI / 2], borde: 0.015 });
  for (const l of [-1, 1]) for (const k of [-1, 1]) pieza(o, GEO.esferaBaja(), tinta('#ffd25a'), { p: [l * 0.33, 5.35 + k * 0.07, 0], s: 0.1, borde: 0.015 });
  for (let i = 0; i < 3; i++) pieza(o, GEO.caja(), tinta(i % 2 ? CALIZA : CANTERA), { p: [0, 0.1 + i * 0.19, R + 0.42 - i * 0.22], s: [1.5, 0.2, 0.3], borde: 0.02 });
  // Tambor y guitarrón.
  pieza(o, GEO.cilindro(), tinta('#c8443c'), { p: [-0.55, 0.98, 0.35], s: [0.36, 0.52, 0.36], borde: 0.025 });
  pieza(o, GEO.cilindro(), tinta('#fff3d8'), { p: [-0.55, 1.25, 0.35], s: [0.37, 0.05, 0.37], borde: 0.015 });
  const gu = eje(o, [0.65, 1.05, 0.1], [-0.3, -0.3, 0.12]);
  pieza(gu, GEO.esfera(), tinta('#c7803c'), { s: [0.34, 0.36, 0.13], borde: 0.02 }); pieza(gu, GEO.esfera(), tinta('#c7803c'), { p: [0, 0.38, 0], s: [0.25, 0.26, 0.12], borde: 0.02 });
  pieza(gu, GEO.disco(), tinta('#4a2a1c'), { p: [0, 0.12, 0.135], s: 0.1, borde: 0, sombra: false }); pieza(gu, GEO.caja(), tinta(MADERA), { p: [0, 0.95, 0.02], s: [0.08, 0.75, 0.05], borde: 0.012 });
  return o;
}

function puesto(clase, az) {
  const o = new THREE.Group(), colores = { fruta: ['#e2574c', '#fff3df'], flores: ['#e0588c', '#fff3df'], barro: ['#2f7fb0', '#fff3df'] }[clase];
  for (const x of [-1.1, 1.1]) { barra(o, V(x, 0, 0.6), V(x, 1.95, 0.6), 0.05, tinta(MADERA2)); barra(o, V(x, 0, -0.55), V(x, 2.35, -0.55), 0.05, tinta(MADERA2)); }
  const t = eje(o, [0, 2.4, -0.72], [0.3, 0, 0]);
  for (let i = 0; i < 9; i++) { pieza(t, GEO.caja(), tinta(colores[i % 2]), { p: [-1.2 + i * 0.3, 0, 0.78], s: [0.3, 0.05, 1.75], borde: 0 }); pieza(t, GEO.cilindroBajo(), tinta(colores[i % 2]), { p: [-1.2 + i * 0.3, -0.08, 1.64], s: [0.15, 0.04, 0.17], r: [PI / 2 - 0.3, 0, 0], borde: 0, sombra: false }); }
  pieza(t, GEO.caja(), tinta(HIERRO), { p: [0, -0.02, 0.78], s: [2.72, 0.03, 1.78], borde: 0.03 });
  pieza(o, GEO.caja(), tinta(MADERA2), { p: [0, 0.42, 0.1], s: [2.2, 0.84, 1], borde: 0.025 });
  for (let i = 0; i < 7; i++) pieza(o, GEO.caja(), tinta(MADERA), { p: [-0.95 + i * 0.32, 0.42, 0.61], s: [0.03, 0.8, 0.02], borde: 0, sombra: false });
  const m = eje(o, [0, 0.88, 0.12], [0.22, 0, 0]);
  if (clase === 'fruta') [['#ff8a2a', -0.75], ['#e23c3c', -0.02], ['#a6cf3c', 0.72]].forEach(([c, x]) => { pieza(m, GEO.caja(), tinta('#c79a5e'), { p: [x, 0.05, 0], s: [0.66, 0.14, 0.9], borde: 0.018 }); for (let i = 0; i < 20; i++) pieza(m, GEO.esferaBaja(), tinta(c), { p: [x - 0.24 + (i % 4) * 0.16, 0.17 + (i % 3) * 0.02, -0.34 + Math.floor(i / 4) * 0.17], s: 0.09, borde: i % 2 ? 0 : 0.012, sombra: false }); });
  else if (clase === 'flores') for (const [x, z] of [[-0.8, 0.2], [-0.28, 0.25], [0.28, 0.22], [0.8, 0.2], [-0.55, -0.25], [0, -0.25], [0.55, -0.25]]) { pieza(m, GEO.cilindroBajo(), tinta('#9fb8c4'), { p: [x, 0.12, z], s: [0.15, 0.28, 0.15], borde: 0.015 }); const c = ['#ff5d8f', '#ffb03a', '#ffffff', '#e23c5f', '#8fb4ff'][Math.floor(az() * 5)]; for (let i = 0; i < 12; i++) pieza(m, GEO.ico(), tinta(i < 4 ? '#3f8a48' : c), { p: [x + (az() - 0.5) * 0.34, 0.32 + az() * 0.22, z + (az() - 0.5) * 0.3], s: 0.08, borde: 0, sombra: false }); }
  else for (let i = 0; i < 9; i++) { const x = -0.85 + (i % 5) * 0.42, z = i < 5 ? 0.22 : -0.22, s = 0.14 + az() * 0.06; pieza(m, GEO.esferaBaja(), tinta(['#c5623c', '#2f5fb0', '#e3a13c'][i % 3]), { p: [x + (i > 4 ? 0.2 : 0), s + 0.02, z], s: [s, s, s], borde: 0.015 }); pieza(m, GEO.cilindroBajo(), tinta(CALIZA), { p: [x + (i > 4 ? 0.2 : 0), s * 2 + 0.03, z], s: [s * 0.6, 0.06, s * 0.6], borde: 0.01 }); }
  return o;
}

function casaAbuelita(az) {
  const o = new THREE.Group(), w = 5.2, d = 3.8, h = 2.8, muro = '#4fb3a8', f = d / 2;
  pieza(o, GEO.caja(), tinta(muro), { p: [0, h / 2, 0], s: [w, h, d], borde: 0.04 });
  pieza(o, GEO.caja(), tinta('#c94f72'), { p: [0, 0.32, 0], s: [w + 0.06, 0.64, d + 0.06], borde: 0 });
  pieza(o, GEO.caja(), tinta(CALIZA), { p: [0, 0.68, 0], s: [w + 0.08, 0.07, d + 0.08], borde: 0 });
  aplanado(o, w, h, f, muro, az);
  hastial(o, w, d, h, muro, 1.15); tejado(o, w, d, h, az, 1.15);
  puertaArco(o, [0.35, 0, f + 0.02], { w: 1.05, h: 1.7, color: '#c94f72' });
  ventanal(o, [-1.45, 1.5, f + 0.02], { w: 1, h: 1, hoja: '#f2b33d' }, az); ventanal(o, [1.85, 1.5, f + 0.02], { w: 0.7, h: 1, hoja: '#f2b33d' }, az);
  // Porche con bugambilia y piso de barro.
  pieza(o, GEO.caja(), tinta('#c5714c'), { p: [0, 0.07, f + 0.75], s: [w + 0.2, 0.14, 1.5], borde: 0.025 });
  for (const x of [-2.4, -0.75, 1.45, 2.4]) barra(o, V(x, 0.1, f + 1.35), V(x, 2.25, f + 1.35), 0.075, tinta(CALIZA));
  barra(o, V(-2.6, 2.3, f + 1.35), V(2.6, 2.3, f + 1.35), 0.08, tinta(MADERA2));
  for (let i = 0; i < 9; i++) barra(o, V(-2.4 + i * 0.6, 2.62, f), V(-2.4 + i * 0.6, 2.34, f + 1.6), 0.045, tinta(MADERA2), { borde: 0.01 });
  bugambilia(o, [-1.7, 2.62, f + 0.95], { ancho: 2.4, alto: 0.7, cae: 0.9, n: 120 }, az); bugambilia(o, [2, 2.6, f + 0.95], { ancho: 1.7, alto: 0.6, cae: 0.8, n: 80 }, az);
  // Ovillo gigante con agujas sobre el techo: se ve desde lejos quién vive aquí.
  const b = eje(o, [1.35, h + 1.65, 0.1]);
  pieza(b, GEO.esfera(), tinta('#ff8a3d'), { s: 0.66, borde: 0.035 });
  for (let i = 0; i < 7; i++) pieza(b, GEO.toroFino(), tinta(i % 2 ? '#ffb469' : '#e06a24'), { s: [0.665, 0.665, 1.5], r: [i * 0.75, i * 1.2, 0], borde: 0, sombra: false });
  for (const l of [-1, 1]) { barra(b, V(l * 0.95, 1.05, -0.1), V(-l * 0.6, -0.55, 0.1), 0.05, tinta('#e8d6a8')); pieza(b, GEO.esferaBaja(), tinta('#c94f72'), { p: [l * 0.98, 1.09, -0.1], s: 0.12, borde: 0.015 }); }
  const cx = -1.6; pieza(o, GEO.caja(), tinta(CANTERA2), { p: [cx, h + 1.25, -0.7], s: [0.62, 1.7, 0.62], borde: 0.03 }); pieza(o, GEO.caja(), tinta(CALIZA), { p: [cx, h + 2.1, -0.7], s: [0.8, 0.14, 0.8], borde: 0.02 });
  o.userData.humo = [cx, h + 2.35, -0.7];
  // Mecedora con cojín y canasta de estambres.
  const me = eje(o, [-1.5, 0.14, f + 0.85], [0, 0.3, 0]);
  for (const l of [-1, 1]) { pieza(me, GEO.medioToro(), tinta(MADERA), { p: [l * 0.27, 0.42, 0], s: [0.45, 0.42, 0.4], r: [PI, PI / 2, 0], borde: 0.012 }); barra(me, V(l * 0.27, 0.1, -0.2), V(l * 0.27, 1.05, -0.34), 0.035, tinta(MADERA)); barra(me, V(l * 0.27, 0.1, 0.22), V(l * 0.27, 0.62, 0.22), 0.035, tinta(MADERA)); }
  pieza(me, GEO.caja(), tinta('#ff8fb1'), { p: [0, 0.42, 0], s: [0.55, 0.12, 0.5], borde: 0.02 }); pieza(me, GEO.caja(), tinta(MADERA2), { p: [0, 0.82, -0.31], s: [0.5, 0.48, 0.05], r: [-0.12, 0, 0], borde: 0.015 });
  const ca = eje(o, [-0.75, 0.14, f + 0.65]);
  pieza(ca, GEO.cilindro(), tinta('#b07a42'), { p: [0, 0.16, 0], s: [0.27, 0.32, 0.27], borde: 0.02 });
  [['#33c0b0', -0.1, 0.05], ['#ff7fa8', 0.1, 0.08], ['#ffc94d', 0, -0.1], ['#7fa8ff', 0.02, 0.02]].forEach(([c, x, z], i) => pieza(ca, GEO.esferaBaja(), tinta(c), { p: [x, 0.36 + (i === 3 ? 0.1 : 0), z], s: 0.13, borde: 0.014 }));
  for (const x of [1.15, 2.6, -2.7]) macetaChica(o, [x, 0.12, f + 1.25], az);
  // Cerca con la bufanda más larga del pueblo.
  const cerca = (a, z, n) => { for (let i = 0; i <= n; i++) { const p = a.clone().lerp(z, i / n); pieza(o, GEO.caja(), tinta('#fdf6e6'), { p: [p.x, 0.36, p.z], s: [0.14, 0.72, 0.14], borde: 0.018 }); pieza(o, GEO.conoBajo(), tinta('#fdf6e6'), { p: [p.x, 0.79, p.z], s: [0.1, 0.14, 0.1], borde: 0.012 }); } for (const y of [0.28, 0.55]) barra(o, a.clone().setY(y), z.clone().setY(y), 0.035, tinta('#fdf6e6'), { borde: 0.01 }); };
  cerca(V(-6.2, 0, 10.2), V(1.4, 0, 10.2), 12); cerca(V(-6.2, 0, 1.2), V(-6.2, 0, 10.2), 14);
  const tonos = ['#e2574c', '#ffc94d', '#33a8a0', '#ff8fb1', '#5f86d8', '#8fcf4a'];
  for (let i = 0; i < 30; i++) { const x = -5.6 + i * 0.21; pieza(o, GEO.caja(), tinta(tonos[Math.floor(i / 2) % 6]), { p: [x, 0.62 - Math.abs(Math.sin(i * 0.42)) * 0.13, 10.28], s: [0.22, 0.34, 0.05], borde: 0.01 }); }
  return o;
}

function molino(az) {
  const o = new THREE.Group();
  for (let i = 0; i < 6; i++) { const r = 1.35 - i * 0.13; pieza(o, GEO.cilindro(), tinta(i % 2 ? '#fbe9cb' : '#f3d9b0'), { p: [0, 0.4 + i * 0.75, 0], s: [r, 0.77, r], borde: 0.035 }); }
  for (let i = 0; i < 26; i++) { const a = az() * TAU, k = az() * 5, r = 1.35 - Math.floor(k) * 0.13 + 0.005; pieza(o, GEO.caja(), tinta('#d9b48f'), { p: [Math.cos(a) * r, 0.2 + k * 0.75, Math.sin(a) * r], s: [0.3, 0.13, 0.04], r: [0, -a + PI / 2, 0], borde: 0, sombra: false }); }
  puertaArco(o, [0, 0, 1.28], { w: 0.75, h: 1.25 });
  ventanal(o, [0, 2.9, 1.02], { w: 0.45, h: 0.55, hoja: '#3b5fa8', flores: false }, az);
  pieza(o, GEO.conoBajo(), tinta('#b0452f'), { p: [0, 5.2, 0], s: [1.05, 1.2, 1.05], borde: 0.04 });
  return o;
}
function aspasMolino() {
  const o = new THREE.Group();
  pieza(o, GEO.cilindro(), tinta(MADERA), { s: [0.16, 0.3, 0.16], r: [PI / 2, 0, 0], borde: 0.02 });
  for (let i = 0; i < 4; i++) {
    const g = eje(o, [0, 0, 0.08], [0, 0, (i / 4) * TAU]);
    barra(g, V(0, 0, 0), V(0, 2.3, 0), 0.045, tinta(MADERA));
    pieza(g, GEO.caja(), tinta(i % 2 ? '#fff3df' : '#f4b8a6'), { p: [0.27, 1.4, 0], s: [0.46, 1.6, 0.03], r: [0, 0.2, 0], borde: 0.02 });
    for (let k = 0; k < 5; k++) pieza(g, GEO.caja(), tinta(MADERA2), { p: [0.27, 0.68 + k * 0.36, 0.03], s: [0.5, 0.035, 0.03], r: [0, 0.2, 0], borde: 0, sombra: false });
  }
  return fusionar(o);
}

function fuenteTalavera() {
  const o = new THREE.Group(), c = tinta(CALIZA);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; pieza(o, GEO.caja(), matAzulejo(), { p: [Math.cos(a) * 1.36, 0.3, Math.sin(a) * 1.36], s: [0.56, 0.5, 0.16], r: [0, -a + PI / 2, 0], borde: 0.02 }); pieza(o, GEO.caja(), c, { p: [Math.cos(a) * 1.37, 0.6, Math.sin(a) * 1.37], s: [0.6, 0.12, 0.32], r: [0, -a + PI / 2, 0], borde: 0.02 }); }
  pieza(o, GEO.cilindroBajo(), c, { p: [0, 0.8, 0], s: [0.24, 1.2, 0.24], borde: 0.025 });
  pieza(o, GEO.esfera(), matAzulejo(), { p: [0, 1.36, 0], s: [0.78, 0.2, 0.78], borde: 0.03 });
  pieza(o, GEO.cilindroBajo(), c, { p: [0, 1.75, 0], s: [0.13, 0.7, 0.13], borde: 0.02 });
  pieza(o, GEO.esfera(), matAzulejo(), { p: [0, 2.05, 0], s: [0.42, 0.13, 0.42], borde: 0.025 });
  pieza(o, GEO.esferaBaja(), tinta('#ffcf5c'), { p: [0, 2.28, 0], s: [0.12, 0.2, 0.12], borde: 0.015 });
  return o;
}
function pozo(az) {
  const o = new THREE.Group();
  for (let y = 0; y < 3; y++) for (let i = 0; i < 11; i++) { const a = ((i + (y % 2) * 0.5) / 11) * TAU; pieza(o, GEO.caja(), tinta(['#bfa58f', '#a68c7a', '#d0b8a0'][Math.floor(az() * 3)]), { p: [Math.cos(a) * 0.74, 0.14 + y * 0.26, Math.sin(a) * 0.74], s: [0.4, 0.24, 0.28], r: [0, -a + PI / 2, 0], borde: 0.02 }); }
  pieza(o, GEO.disco(), tinta('#2a6f8c'), { p: [0, 0.45, 0], s: 0.66, r: [-PI / 2, 0, 0], borde: 0, sombra: false });
  for (const l of [-1, 1]) barra(o, V(l * 0.78, 0.5, 0), V(l * 0.78, 2, 0), 0.07, tinta(MADERA));
  barra(o, V(-0.85, 1.62, 0), V(0.85, 1.62, 0), 0.07, tinta(MADERA2)); barra(o, V(0.1, 1.6, 0), V(0.1, 1, 0), 0.018, tinta('#e8d6a8'), { borde: 0 });
  pieza(o, GEO.cilindroBajo(), tinta(MADERA2), { p: [0.1, 0.9, 0], s: [0.15, 0.24, 0.15], borde: 0.018 });
  tejado(o, 1.5, 0.9, 1.75, az, 0.42);
  return o;
}
function carreta(az) {
  const o = new THREE.Group();
  pieza(o, GEO.caja(), tinta('#c94f3f'), { p: [0, 0.72, 0], s: [1.9, 0.14, 1.05], borde: 0.025 });
  for (const z of [-0.5, 0.5]) pieza(o, GEO.caja(), tinta('#e0673f'), { p: [0, 0.98, z], s: [1.9, 0.4, 0.07], borde: 0.02 });
  for (const z of [-0.62, 0.62]) { pieza(o, GEO.toro(), tinta('#f2b33d'), { p: [0, 0.55, z], s: [0.5, 0.5, 0.4], borde: 0.02 }); for (let i = 0; i < 4; i++) pieza(o, GEO.caja(), tinta('#27508f'), { p: [0, 0.55, z], s: [0.06, 0.95, 0.06], r: [0, 0, (i / 4) * PI], borde: 0, sombra: false }); pieza(o, GEO.esferaBaja(), tinta('#e2574c'), { p: [0, 0.55, z], s: 0.12, borde: 0.012 }); }
  for (const z of [-0.36, 0.36]) barra(o, V(0.9, 0.7, z), V(2.1, 0.12, z), 0.045, tinta(MADERA));
  for (let i = 0; i < 40; i++) pieza(o, GEO.ico(), tinta(['#ff9420', '#ffb52e', '#e8740c', '#4c8f45'][i % 4]), { p: [(az() - 0.5) * 1.7, 0.95 + az() * 0.4, (az() - 0.5) * 0.85], s: 0.13 + az() * 0.06, borde: i % 4 ? 0 : 0.015, sombra: i % 3 === 0 });
  return o;
}
function huerto(az) {
  const o = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    pieza(o, GEO.caja(), tinta('#6b442f'), { p: [-1.3 + i * 1.3, 0.05, 0], s: [0.8, 0.14, 2.7], borde: 0.02 });
    for (let k = 0; k < 5; k++) {
      const p = eje(o, [-1.3 + i * 1.3, 0.12, -1.05 + k * 0.53]);
      if (i === 0) { for (let q = 0; q < 6; q++) { const a = q * 1.05; pieza(p, GEO.esferaBaja(), tinta(q % 2 ? '#8fcf5a' : '#5da345'), { p: [Math.cos(a) * 0.12, 0.08, Math.sin(a) * 0.12], s: [0.14, 0.1, 0.14], borde: 0 }); } pieza(p, GEO.esferaBaja(), tinta('#c3e58a'), { p: [0, 0.12, 0], s: 0.12, borde: 0.014 }); }
      else if (i === 1) { pieza(p, GEO.esfera(), tinta('#ff8a2a'), { p: [0, 0.14, 0], s: [0.21, 0.16, 0.21], borde: 0.018 }); for (let q = 0; q < 4; q++) pieza(p, GEO.medioToro(), tinta('#d9651a'), { p: [0, 0.14, 0], s: [0.212, 0.162, 0.1], r: [0, (q / 4) * PI, 0], borde: 0, sombra: false }); pieza(p, GEO.cilindroBajo(), tinta('#5d8a3e'), { p: [0, 0.32, 0], s: [0.03, 0.1, 0.03], borde: 0 }); }
      else { barra(p, V(0, 0, 0), V(0, 0.95, 0), 0.02, tinta(MADERA2), { borde: 0 }); for (let q = 0; q < 9; q++) pieza(p, GEO.ico(), tinta(q % 3 ? '#4c8f45' : '#e23c3c'), { p: [(az() - 0.5) * 0.3, 0.15 + q * 0.09, (az() - 0.5) * 0.3], s: q % 3 ? 0.13 : 0.08, borde: 0 }); }
    }
  }
  return o;
}

/** Cristal: prisma de seis caras con punta, planos marcados. */
let geoPrisma = null;
function prisma() {
  if (!geoPrisma) { const g = new THREE.CylinderGeometry(0.78, 1, 1.3, 6, 1, true), p = new THREE.ConeGeometry(0.78, 0.7, 6, 1, true); g.translate(0, 0.65, 0); p.translate(0, 1.65, 0); const a = g.toNonIndexed(), b = p.toNonIndexed(); geoPrisma = new THREE.BufferGeometry(); for (const n of ['position', 'uv']) { const x = a.attributes[n], y = b.attributes[n], u = new Float32Array(x.array.length + y.array.length); u.set(x.array); u.set(y.array, x.array.length); geoPrisma.setAttribute(n, new THREE.BufferAttribute(u, x.itemSize)); } geoPrisma.computeVertexNormals(); }
  return geoPrisma;
}
const TONOS_CRISTAL = [['#7fb8ff', '#b7dcff', '#5f8ff0'], ['#c79bff', '#e6ccff', '#9a6cf0'], ['#8be8e0', '#c8fff4', '#4fb8c8']];
function cristales(tono, az) {
  const o = new THREE.Group(), T = TONOS_CRISTAL[tono % 3];
  const puntas = [[0, 0, 0, 0, 1.15, 0.42], ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU + az(); return [Math.cos(a) * 0.5, Math.sin(a) * 0.5, Math.cos(a) * (0.3 + az() * 0.35), Math.sin(a) * (0.3 + az() * 0.35), 0.4 + az() * 0.5, 0.16 + az() * 0.13]; })];
  puntas.forEach(([x, z, ix, iz, h, r], i) => { const c = T[i % 3], p = pieza(o, prisma(), brasa(c, i ? 0.35 : 0.5), { p: [x, -0.08, z], s: [r, h, r], r: [iz, i, -ix], borde: 0.028 }); pieza(o, prisma(), brasa('#ffffff', 0.5), { p: [p.position.x, -0.05, p.position.z], s: [r * 0.35, h * 0.9, r * 0.35], r: [iz, i, -ix], borde: 0, sombra: false }); });
  for (let i = 0; i < 6; i++) { const a = az() * TAU; pieza(o, GEO.ico(), tinta(['#7d7aa0', '#928fb4', '#66638a'][i % 3]), { p: [Math.cos(a) * 0.75, 0.08, Math.sin(a) * 0.75], s: [0.3, 0.2, 0.26], r: [a, a, 0], borde: 0.022 }); }
  return o;
}

let geoRoca = null;
function piedra(tono, az) {
  const o = new THREE.Group();
  if (!geoRoca) { const r = semilla(8), g = new THREE.DodecahedronGeometry(1, 1), P = g.attributes.position, m = new Map(); for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map((v) => v.toFixed(3)).join(); if (!m.has(k)) m.set(k, 0.82 + r() * 0.3); const s = m.get(k); P.setXYZ(i, P.getX(i) * s, P.getY(i) * s, P.getZ(i) * s); } g.computeVertexNormals(); geoRoca = g; }
  const t = tono ? ['#6f5f86', '#5b4c72', '#857399'] : ['#a59a90', '#8d8279', '#bdb1a4'];
  pieza(o, geoRoca, tinta(t[0]), { p: [0, 0.26, 0], s: [0.62, 0.46, 0.52], r: [0.2, az() * 6, 0], borde: 0.03 });
  pieza(o, geoRoca, tinta(t[1]), { p: [0.48, 0.12, 0.24], s: [0.3, 0.22, 0.28], r: [0, az() * 6, 0], borde: 0.025 });
  pieza(o, geoRoca, tinta(t[2]), { p: [-0.42, 0.09, 0.32], s: 0.17, r: [0, az() * 6, 0], borde: 0.02 });
  for (let i = 0; i < 9; i++) { const a = az() * TAU, r = az() * 0.36; pieza(o, GEO.ico(), tinta(tono ? '#9b6bd0' : i % 2 ? '#7fa84a' : '#63903f'), { p: [Math.cos(a) * r, 0.66 - r * 0.5, Math.sin(a) * r], s: [0.14, 0.05, 0.14], borde: 0, sombra: false }); }
  return o;
}

let geoSombrero = null;
const TONOS_HONGO = [['#e8483c', '#fff1dc', 0], ['#3fc8e0', '#eaffff', 0.7], ['#b562f0', '#f6dcff', 0.75]];
export function hongoLindo(tono, az) {
  const o = new THREE.Group(), [c, p, k] = TONOS_HONGO[tono];
  if (!geoSombrero) geoSombrero = new THREE.LatheGeometry([[0.05, -0.02], [0.24, -0.04], [0.36, 0.0], [0.37, 0.06], [0.3, 0.19], [0.17, 0.29], [0, 0.33]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
  const uno = (x, z, t, g) => {
    const h = eje(o, [x, 0, z], [g, az() * 6, g]);
    pieza(h, GEO.cilindroBajo(), tinta('#fbead0'), { p: [0, 0.2 * t, 0], s: [0.09 * t, 0.42 * t, 0.09 * t], borde: 0.016 });
    pieza(h, GEO.cilindroBajo(), tinta('#e6cfae'), { p: [0, 0.31 * t, 0], s: [0.13 * t, 0.03 * t, 0.13 * t], borde: 0, sombra: false });
    pieza(h, geoSombrero, k ? brasa(c, k) : tinta(c), { p: [0, 0.4 * t, 0], s: t, borde: 0.022 });
    pieza(h, GEO.cilindroBajo(), tinta(p), { p: [0, 0.37 * t, 0], s: [0.3 * t, 0.02 * t, 0.3 * t], borde: 0, sombra: false });
    for (const [a, r, y, s] of [[0.4, 0.2, 0.255, 0.05], [2.4, 0.22, 0.24, 0.042], [4.3, 0.19, 0.262, 0.055], [5.5, 0.29, 0.17, 0.035], [1.4, 0.3, 0.16, 0.04], [0, 0, 0.325, 0.05]]) pieza(h, GEO.ico(), k ? brasa(p, 0.5) : tinta(p), { p: [Math.cos(a) * r * t, (0.4 + y) * t, Math.sin(a) * r * t], s: [s * t, s * 0.5 * t, s * t], borde: 0, sombra: false });
  };
  uno(0, 0, 1, 0.05); uno(0.3, 0.16, 0.55, 0.16); if (az() < 0.6) uno(-0.24, 0.2, 0.42, -0.16);
  return o;
}
function nopal(az) {
  const o = new THREE.Group();
  const penca = (padre, t, n, c) => {
    const p = pieza(padre, GEO.esferaBaja(), tinta(c), { p: [0, t * 0.46, 0], s: [t * 0.36, t * 0.5, t * 0.13], borde: 0.025 });
    for (let i = 0; i < 6; i++) for (const l of [-1, 1]) pieza(padre, GEO.octa(), tinta('#f3f0b8'), { p: [((i % 3) - 1) * t * 0.17, t * (0.3 + Math.floor(i / 3) * 0.28), l * t * 0.115], s: 0.026, borde: 0, sombra: false });
    if (!n) { for (const x of [-0.13, 0.06, 0.2]) pieza(padre, GEO.ico(), tinta(az() < 0.6 ? '#e23c6a' : '#ffb03a'), { p: [x * t, t * 0.94, 0], s: [0.055, 0.09, 0.055], borde: 0.012 }); return p; }
    for (const l of [-1, 1]) penca(eje(padre, [l * t * 0.2, t * 0.78, 0], [0, az() * 0.8, -l * (0.4 + az() * 0.35)]), t * 0.78, n - 1, ['#5fa35a', '#4f9150', '#73b565'][Math.floor(az() * 3)]);
    return p;
  };
  penca(eje(o), 1, 2, '#4f8a4c'); penca(eje(o, [0.4, 0, 0.18], [0, 0.7, -0.35]), 0.7, 1, '#5fa35a');
  return o;
}
function raizGrande() {
  const o = new THREE.Group(), n = 11;
  let a = V(-2.4, -0.2, 0);
  for (let i = 1; i <= n; i++) { const k = i / n, b = V(-2.4 + 4.8 * k, Math.sin(k * PI) * 1.9 - 0.2, Math.sin(k * 7) * 0.25), r = 0.3 - Math.abs(k - 0.4) * 0.22; barra(o, a, b, r, tinta(i % 2 ? '#7d5a45' : '#6b4b3b'), { borde: 0.03 }); pieza(o, GEO.esferaBaja(), tinta('#74533f'), { p: b.toArray(), s: r * 1.02, borde: 0.028 }); if (i % 2) pieza(o, GEO.ico(), tinta('#7fa84a'), { p: [b.x, b.y + r * 0.8, b.z], s: [0.26, 0.09, 0.22], borde: 0, sombra: false }); a = b; }
  return o;
}
function bancaHierro() {
  const o = new THREE.Group(), v = tinta('#1f7f78'), m = tinta('#d99a5a');
  for (let i = 0; i < 4; i++) pieza(o, GEO.caja(), m, { p: [0, 0.5, -0.2 + i * 0.14], s: [1.75, 0.06, 0.11], borde: 0.014 });
  for (let i = 0; i < 3; i++) pieza(o, GEO.caja(), m, { p: [0, 0.72 + i * 0.15, -0.3 - i * 0.03], s: [1.75, 0.11, 0.05], borde: 0.014 });
  for (const x of [-0.8, 0.8]) { barra(o, V(x, 0, 0.22), V(x, 0.5, 0.2), 0.04, v); barra(o, V(x, 0, -0.28), V(x, 1.15, -0.38), 0.04, v); pieza(o, GEO.medioToro(), v, { p: [x, 0.62, -0.02], s: [0.24, 0.2, 0.4], r: [0, PI / 2, 0], borde: 0.01 }); }
  return o;
}
function farolPoste() {
  const o = new THREE.Group(), h = tinta(HIERRO);
  pieza(o, GEO.cilindroBajo(), h, { p: [0, 0.18, 0], s: [0.17, 0.36, 0.17], borde: 0.02 }); pieza(o, GEO.cilindroBajo(), h, { p: [0, 1.3, 0], s: [0.055, 2.2, 0.055], borde: 0.016 });
  pieza(o, GEO.toroFino(), h, { p: [0, 2.05, 0], s: [0.22, 0.12, 0.5], borde: 0 });
  farolColonial(o, [0, 2.55, 0], 1.15);
  return o;
}
function jardinera(az) {
  const o = new THREE.Group();
  pieza(o, GEO.cilindroBajo(), matAzulejo(), { p: [0, 0.22, 0], s: [0.72, 0.44, 0.72], borde: 0.03 }); pieza(o, GEO.cilindroBajo(), tinta(CALIZA), { p: [0, 0.45, 0], s: [0.8, 0.1, 0.8], borde: 0.02 });
  bugambilia(o, [0, 0.55, 0.1], { ancho: 1.3, alto: 0.7, cae: 0.4, n: 60 }, az); bugambilia(o, [0, 0.62, -0.25], { ancho: 1.1, alto: 0.9, cae: 0.1, n: 40 }, az);
  return o;
}
function lagunaOrilla(az) {
  const o = new THREE.Group();
  for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, r = 4.55 + az() * 0.4; if (Math.abs(a) < 0.25 || a > TAU - 0.2) continue; const s = 0.2 + az() * 0.24; pieza(o, GEO.ico(), tinta(['#b9a894', '#9c8c7c', '#d0c0aa'][i % 3]), { p: [Math.cos(a) * r, s * 0.3, Math.sin(a) * r], s: [s * 1.2, s * 0.75, s], r: [a, a * 2, 0], borde: 0.022 }); }
  for (const a of [0.9, 1.3, 2.6, 3.7, 4.1, 5.3]) for (let i = 0; i < 8; i++) { const x = Math.cos(a) * 4.2 + (az() - 0.5) * 0.9, z = Math.sin(a) * 4.2 + (az() - 0.5) * 0.9, h = 0.8 + az() * 0.7; barra(o, V(x, 0, z), V(x + (az() - 0.5) * 0.25, h, z), 0.02, tinta('#6f9a42'), { borde: 0 }); if (i % 2) pieza(o, GEO.cilindroBajo(), tinta('#8a5432'), { p: [x + 0.03, h, z], s: [0.055, 0.28, 0.055], borde: 0.01 }); }
  for (const [x, z, s, f] of [[-1.5, 1.2, 0.5, 1], [-2.1, 0.5, 0.36, 0], [1.4, -1.7, 0.45, 1], [0.7, 2.2, 0.4, 0], [-0.5, -2.6, 0.42, 1], [2.1, 1.2, 0.32, 0]]) { pieza(o, GEO.cilindro(), tinta('#5fae5a'), { p: [x, 0.07, z], s: [s, 0.04, s], borde: 0.014 }); pieza(o, GEO.disco(), tinta('#8fd070'), { p: [x, 0.095, z], s: s * 0.78, r: [-PI / 2, 0, 0], borde: 0, sombra: false }); if (f) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; pieza(o, GEO.octa(), tinta(i % 2 ? '#ffd0e0' : '#ff9cc0'), { p: [x + Math.cos(a) * 0.12, 0.2, z + Math.sin(a) * 0.12], s: [0.1, 0.12, 0.06], r: [0, -a, 0.5], borde: 0, sombra: false }); } }
  // Muellecito de madera.
  const m = eje(o, [4.4, 0, -0.8]);
  for (let i = 0; i < 8; i++) pieza(m, GEO.caja(), tinta(i % 2 ? '#b98552' : '#a56f42'), { p: [0.9 - i * 0.36, 0.3, 0], s: [0.32, 0.09, 1.25], borde: 0.016 });
  for (const x of [0.8, -1.6]) for (const z of [-0.55, 0.55]) { barra(m, V(x, -0.2, z), V(x, 0.72, z), 0.075, tinta(MADERA)); pieza(m, GEO.toro(), tinta('#e8d6a8'), { p: [x, 0.56, z], s: [0.09, 0.09, 0.12], r: [PI / 2, 0, 0], borde: 0 }); }
  return o;
}

/** Arco de piedra viva con raíces y runas. El velo y el enredo se animan. */
export function crearPortalPueblo(tono) {
  const o = new THREE.Group(), q = new THREE.Group(), az = semilla(17);
  const n = 13;
  for (let i = 0; i <= n; i++) { const a = -0.28 + (i / n) * (PI + 0.56), r = 1.75; pieza(q, GEO.caja(), tinta(['#8f8499', '#7a6f88', '#a398ab'][i % 3]), { p: [Math.cos(a) * r, 1.85 + Math.sin(a) * r * 1.06, 0], s: [0.55, 0.5 + (i % 2) * 0.08, 0.6], r: [0, 0, a], borde: 0.03 }); if (i % 2 && i < n) pieza(q, GEO.octa(), brasa(tono, 1.4), { p: [Math.cos(a) * r, 1.85 + Math.sin(a) * r * 1.06, 0.31], s: [0.11, 0.15, 0.04], r: [0, 0, a + PI / 2], borde: 0, sombra: false }); }
  for (const l of [-1, 1]) { pieza(q, GEO.caja(), tinta('#6d6279'), { p: [l * 1.72, 0.35, 0], s: [0.85, 0.75, 0.85], borde: 0.035 }); for (let i = 0; i < 4; i++) { let a = V(l * (1.5 + i * 0.16), -0.05, 0.35 - i * 0.2); for (let k = 1; k < 7; k++) { const b = V(l * (1.95 - k * 0.09 + Math.sin(k + i * 2) * 0.16), k * 0.55, Math.cos(k * 1.1 + i) * 0.38); barra(q, a, b, 0.085 - k * 0.009, tinta('#6b4b3b'), { borde: 0.014 }); a = b; } } }
  for (let i = 0; i < 26; i++) { const a = az() * PI, r = 1.95; pieza(q, GEO.ico(), tinta(i % 3 ? '#5f9a48' : '#8fbf5a'), { p: [Math.cos(a) * r, 1.9 + Math.sin(a) * r * 1.06, (az() - 0.5) * 0.6], s: [0.2, 0.12, 0.2], borde: 0, sombra: false }); }
  for (let i = 0; i < 2; i++) pieza(q, GEO.cilindro(), tinta(i ? '#a398ab' : '#7a6f88'), { p: [0, 0.05 + i * 0.1, 0.2 + (1 - i) * 0.18], s: [1.6 - i * 0.25, 0.1, 0.9 - i * 0.15], borde: 0.025 });
  o.add(fusionar(q));
  const velo = crearVelo();
  velo.scale.set(1.48, 1.68, 1); velo.position.set(0, 1.85, 0); velo.material.uniforms.tono.value.set(tono);
  o.add(velo);
  const enredo = new THREE.Group(), e = new THREE.Group(), hebra = [brasa('#9b4be0', 0.5), brasa('#c78bff', 0.6), brasa('#7a2cc8', 0.4)];
  for (let i = 0; i < 16; i++) { const a = az() * TAU, b = a + PI * (0.7 + az() * 0.6), c = V(Math.cos(a) * 1.5, 1.85 + Math.sin(a) * 1.65, 0.1 + az() * 0.2), d = V(Math.cos(b) * 1.5, 1.85 + Math.sin(b) * 1.65, 0.1 + az() * 0.2); barra(e, c, d, 0.05, hebra[i % 3], { borde: 0.012, sombra: false }); }
  pieza(e, GEO.esfera(), hebra[0], { p: [0, 1.85, 0.3], s: 0.5, borde: 0.03 }); for (let i = 0; i < 6; i++) pieza(e, GEO.toroFino(), hebra[1], { p: [0, 1.85, 0.3], s: 0.505, r: [i, i * 1.3, 0], borde: 0, sombra: false });
  enredo.add(fusionar(e));
  o.add(enredo);
  const luz = charcoDeLuz(tono, 3.4, 0.5); luz.position.set(0, 0.03, 0.8); o.add(luz);
  o.userData = { velo, enredo, luz };
  return o;
}

/** Botón perdido de la Abuelita. */
export function crearBoton(i) {
  const o = new THREE.Group(), c = ['#ff6f9f', '#ffc94d', '#33c0b0', '#7fa8ff'][i % 4], g = eje(o, [0, 0, 0], [PI / 2, 0, 0]);
  pieza(g, GEO.cilindro(), brasa(c, 0.35), { s: [0.27, 0.08, 0.27], borde: 0.025 });
  pieza(g, GEO.toroFino(), tinta('#fff6e6'), { p: [0, 0.045, 0], s: [0.21, 0.21, 0.4], r: [PI / 2, 0, 0], borde: 0, sombra: false });
  for (const x of [-0.07, 0.07]) for (const z of [-0.07, 0.07]) pieza(g, GEO.cilindroBajo(), tinta('#3a2430'), { p: [x, 0.01, z], s: [0.035, 0.09, 0.035], borde: 0, sombra: false });
  return fusionar(o);
}

/** Pato, gallina y mariposa: la vida que no pide nada. */
export function crearAnimalito(tipo, i = 0) {
  const o = new THREE.Group();
  if (tipo === 'mariposa') {
    const c = ['#ff9a3d', '#ffffff', '#7fb8ff', '#ffd25a'][i % 4];
    o.userData.alas = [-1, 1].map((l) => { const a = eje(o); for (const [x, z, s] of [[0.11, -0.05, 0.12], [0.09, 0.09, 0.085]]) pieza(a, GEO.disco(), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }), { p: [l * x, 0, z], s: [s, s * 0.8, 1], r: [-PI / 2, 0, 0], borde: 0, sombra: false }); return a; });
    pieza(o, GEO.esferaBaja(), tinta('#3a2430'), { s: [0.022, 0.022, 0.12], borde: 0, sombra: false });
    return o;
  }
  if (tipo === 'paloma') {
    const g = tinta('#b9bccb'), u = eje(o);
    pieza(u, GEO.esferaBaja(), g, { p: [0, 0.17, 0], s: [0.12, 0.12, 0.2], borde: 0.016 }); pieza(u, GEO.esferaBaja(), tinta('#8f94ab'), { p: [0, 0.32, 0.14], s: 0.085, borde: 0.014 }); pieza(u, GEO.conoBajo(), tinta('#f2b33d'), { p: [0, 0.31, 0.25], s: [0.025, 0.07, 0.025], r: [PI / 2, 0, 0], borde: 0 }); pieza(u, GEO.caja(), tinta('#8f94ab'), { p: [0, 0.19, -0.23], s: [0.1, 0.02, 0.16], borde: 0.01 });
    o.userData.alas = [-1, 1].map((l) => { const a = eje(o, [l * 0.1, 0.22, 0]); pieza(a, GEO.esferaBaja(), tinta('#dfe1ea'), { p: [l * 0.1, 0, -0.03], s: [0.15, 0.02, 0.11], borde: 0.012 }); return a; });
    return o;
  }
  const pato = tipo === 'pato', c = tinta(pato ? (i ? '#fdf6e6' : '#e9d3a8') : ['#fdf6e6', '#c96f3c', '#7a4a3a'][i % 3]);
  pieza(o, GEO.esfera(), c, { p: [0, 0.22, 0], s: [0.21, 0.19, 0.29], borde: 0.02 });
  const cab = eje(o, [0, 0.38, 0.2]); o.userData.cabeza = cab;
  pieza(cab, GEO.esfera(), pato && !i ? tinta('#2f7a5a') : c, { p: [0, 0.12, 0], s: 0.125, borde: 0.018 });
  pieza(cab, pato ? GEO.esferaBaja() : GEO.conoBajo(), tinta('#ff9a2e'), { p: [0, 0.1, 0.15], s: pato ? [0.07, 0.025, 0.09] : [0.035, 0.1, 0.035], r: pato ? [0, 0, 0] : [PI / 2, 0, 0], borde: 0.01 });
  for (const l of [-1, 1]) { pieza(cab, GEO.esferaBaja(), tinta('#1c1016'), { p: [l * 0.09, 0.15, 0.07], s: 0.022, borde: 0, sombra: false }); pieza(o, GEO.esfera(), c, { p: [l * 0.19, 0.24, -0.03], s: [0.05, 0.12, 0.19], borde: 0.015 }); if (!pato) barra(o, V(l * 0.08, 0, 0), V(l * 0.08, 0.1, 0), 0.02, tinta('#ff9a2e'), { borde: 0 }); }
  if (!pato) { for (const z of [-0.04, 0.02, 0.08]) pieza(cab, GEO.esferaBaja(), tinta('#e23c3c'), { p: [0, 0.25, z], s: 0.04, borde: 0.01 }); for (const g of [-0.3, 0, 0.3]) pieza(o, GEO.esferaBaja(), c, { p: [g * 0.2, 0.4, -0.28], s: [0.04, 0.17, 0.07], r: [-0.6, 0, g], borde: 0.012 }); } else pieza(o, GEO.conoBajo(), c, { p: [0, 0.32, -0.28], s: [0.08, 0.14, 0.05], r: [-0.9, 0, 0], borde: 0.012 });
  return o;
}

/** Arma todo lo construido. Devuelve lo quieto (fundido por zonas) y lo que se mueve. */
export function crearConstrucciones(decor) {
  const raiz = new THREE.Group(), celdas = new Map();
  const vivo = { humos: [], faroles: [], agua: [], caldero: null, aspas: null, campanas: [] };
  const LADO = 19;
  const celda = (x, z, alto) => { const k = `${Math.floor((x + 38) / LADO)},${Math.floor((z + 38) / LADO)},${alto ? 1 : 0}`; if (!celdas.has(k)) celdas.set(k, { g: new THREE.Group(), alto }); return celdas.get(k).g; };
  const suelto = (o, d) => { o.position.set(d.x, 0, d.z); o.rotation.y = d.rot || 0; raiz.add(o); return o; };
  decor.forEach((d, i) => {
    const az = semilla(i * 131 + 17);
    let m = null, alto = false;
    switch (d.tipo) {
      case 'casa': m = casaPueblo(d, az); alto = true; break;
      case 'alcaldia': m = alcaldia(az); alto = true; break;
      case 'iglesia': m = iglesiaPueblo(az); alto = true; break;
      case 'kiosco': m = kiosco(az); alto = true; break;
      case 'casaAbuelita': m = casaAbuelita(az); alto = true; break;
      case 'puesto': m = puesto(d.clase, az); alto = true; break;
      case 'molino': { m = molino(az); alto = true; vivo.aspas = suelto(aspasMolino(), d); vivo.aspas.position.set(d.x, 4.3, d.z + 1.15); break; }
      case 'fuente': { m = fuenteTalavera(); for (const [r, y] of [[1.28, 0.5], [0.68, 1.5], [0.36, 2.14]]) { const a = crearAgua(r, r, { onda: 0, hondo: '#3fb3c8', bajo: '#9beadf' }); a.position.set(d.x, y, d.z); raiz.add(a); } vivo.fuente = [d.x, d.z]; break; }
      case 'laguna': { m = lagunaOrilla(az); const a = crearAgua(4.75, 4.75, { semillaAgua: 3, onda: 0.09 }); a.position.set(d.x, 0.045, d.z); raiz.add(a); vivo.laguna = d; break; }
      case 'charco': { const a = crearAgua(d.w, d.d, { hondo: '#4a1f80', bajo: '#a04fe0', espuma: '#e6b8ff', semillaAgua: i, onda: 0.2 }); a.position.set(d.x, 0.04, d.z); a.rotation.z = d.rot; raiz.add(a); break; }
      case 'pozo': m = pozo(az); break;
      case 'carreta': m = carreta(az); break;
      case 'huerto': m = huerto(az); break;
      case 'tendedero': { m = new THREE.Group(); tenderRopa(m, V(-1.8, 1.7, 0), V(1.8, 1.7, 0.2), 6, az); break; }
      case 'jardinera': m = jardinera(az); break;
      case 'banca': m = bancaHierro(); break;
      case 'farol': { m = farolPoste(); const c = charcoDeLuz('#ffb35c', 1.9, 0.22); c.position.set(d.x, 0.025, d.z); raiz.add(c); break; }
      case 'maceta': m = macetaTalavera(i); break;
      case 'cristal': { m = cristales(d.tono, az); alto = d.tam > 1.2; const c = charcoDeLuz(TONOS_CRISTAL[d.tono][0], 2.2 * d.tam, 0.4); c.position.set(d.x, 0.025, d.z); raiz.add(c); break; }
      case 'roca': m = piedra(d.tono, az); break;
      case 'hongo': m = hongoLindo(d.tono, az); if (d.tono && d.tam > 1.2) { const c = charcoDeLuz(TONOS_HONGO[d.tono][0], 1.1 * d.tam, 0.35); c.position.set(d.x, 0.025, d.z); raiz.add(c); } break;
      case 'nopal': m = nopal(az); break;
      case 'maguey': { m = new THREE.Group(); maguey(m, [0, 0, 0], 1.15, az); break; }
      case 'raiz': m = raizGrande(); alto = true; break;
      case 'caldero': vivo.caldero = suelto(caldero(), d); break;
      case 'jaula': suelto(jaula(), d); break;
      default:
    }
    if (!m) return;
    if (m.userData.humo) vivo.humos.push([d.x + m.userData.humo[0], m.userData.humo[1], d.z + m.userData.humo[2]]);
    if (m.userData.campanas) for (const [x, y, z] of m.userData.campanas) {
      const c = eje(raiz, [d.x + x, y, d.z + z]), t = new THREE.Group();
      pieza(t, GEO.cono(), tinta('#e0a030'), { p: [0, -0.28, 0], s: [0.3, 0.5, 0.3], borde: 0.02 }); pieza(t, GEO.esferaBaja(), tinta('#8a5a18'), { p: [0, -0.55, 0], s: 0.08, borde: 0.01 });
      c.add(fusionar(t)); vivo.campanas.push(c);
    }
    m.position.set(d.x, 0, d.z);
    m.rotation.y = d.rot || 0;
    m.scale.setScalar(d.tam || 1);
    celda(d.x, d.z, alto).add(m);
  });
  // Papel picado del kiosco a los faroles de la plaza y a través del Callejón.
  const fiesta = celda(0, 0, true);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; tira(fiesta, V(Math.cos(a) * 2.6, 2.75, Math.sin(a) * 2.6), V(Math.cos(a) * 7.5, 2.95, Math.sin(a) * 7.5), { n: 11, cuelga: 0.35, focos: i % 2 === 1 }); }
  const calle = celda(24, 2, true);
  for (const [a, b, f] of [[19, 20.4, 0], [23.4, 24.4, 1], [27.4, 28.8, 0], [31, 30.6, 1]]) tira(calle, V(a, 3, -2.2), V(b, 3, 7), { n: 17, cuelga: 0.3, focos: !!f });
  const bordeMirilla = conMirilla(new THREE.MeshBasicMaterial({ color: '#3a2420', side: THREE.BackSide }));
  const vistos = new Set();
  for (const { g, alto } of celdas.values()) {
    const f = fusionar(g);
    for (const m of [...f.children]) {
      if (m.userData.esBorde) m.material = alto ? bordeMirilla : m.material;
      else if (alto) { if (m.material.isMeshToonMaterial && !m.material.vertexColors) { m.material = clonarToon(m.material); } if (!vistos.has(m.material)) { conMirilla(m.material); vistos.add(m.material); } }
      raiz.add(m);
    }
  }
  return { raiz, vivo };
}
/** Copia de un material de `toon` con su luz de borde (clone() no la conserva). */
function clonarToon(m) {
  const c = m.clone();
  c.onBeforeCompile = m.onBeforeCompile;
  c.customProgramCacheKey = m.customProgramCacheKey;
  return c;
}
