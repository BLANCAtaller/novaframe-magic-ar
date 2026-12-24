/**
 * La plaza de Villa Pug de noche (mundo 1), en 3D.
 *
 * Es la ilustración del autor (public/villa/plaza.webp) llevada al juego:
 * portón con campana, adobe, tejas, faroles, bugambilias, magueyes, talavera
 * y piso de piedra verde azulada. Todo son figuras hechas en código que luego
 * se funden en pocas mallas (ver `fusionar` en modelos.js).
 */

import * as THREE from 'three';
import { ARENA, PUERTA, TAU, semilla } from './datos.js';
import { GEO, toon, plano, pieza, eje, fusionar, lienzoTextura } from './modelos.js';

/** Paleta sacada de la ilustración. */
export const NOCHE = {
  adobe: ['#d98a52', '#c9743f', '#e2a063', '#c96a52'], zocalo: '#8c4a3c', piedra: '#cdb08c', piedraSombra: '#9c7f6c',
  teja: ['#a8492f', '#b9563a', '#8f3b2c', '#c4674a'], madera: '#5a3526', hierro: '#241c2c',
  luz: '#ffb648', bugambilia: ['#d3266e', '#ff4d92', '#a8145a', '#ff7fb4', '#e8357f'], hoja: ['#1f6f63', '#2f8f78', '#185a58'],
  maguey: ['#2b7f86', '#3f9e9a', '#20646f'], jacaranda: ['#8a63d8', '#a884ee', '#6f4bc0'],
};

const tintas = new Map();
/** Un material por color: al fundir solo importa el color. */
export const tinta = (c) => { if (!tintas.has(c)) tintas.set(c, toon(c)); return tintas.get(c); };
const brasas = new Map();
export const brasa = (c, k) => { const id = c + k; if (!brasas.has(id)) brasas.set(id, toon(c, { brillo: k, emisivo: c })); return brasas.get(id); };

let geoTeja = null, geoPetalo = null, geoMaceta = null, matTalavera = null;

function tejaGeo() {
  // Media caña abierta, acostada a lo largo de z.
  if (!geoTeja) { geoTeja = new THREE.CylinderGeometry(1, 0.86, 1, 6, 1, true, -Math.PI / 2, Math.PI); geoTeja.rotateX(-Math.PI / 2); }
  return geoTeja;
}
function petaloGeo() {
  if (!geoPetalo) geoPetalo = new THREE.OctahedronGeometry(1, 0);
  return geoPetalo;
}

/** Vertiente de tejas de `w` × `largo`, que baja hacia +z. */
export function vertiente(padre, w, largo, az, { fila = 0.3, tramo = 0.5 } = {}) {
  const nx = Math.max(2, Math.round(w / fila)), nz = Math.max(1, Math.round(largo / tramo));
  const dx = w / nx, dz = largo / nz;
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    pieza(padre, tejaGeo(), tinta(NOCHE.teja[Math.floor(az() * 4)]), {
      p: [-w / 2 + dx * (i + 0.5), 0.02 + (k % 2) * 0.012, dz * (k + 0.5)], s: [dx * 0.52, dx * 0.42, dz * 1.12], borde: 0, sombra: false,
    });
  }
  pieza(padre, GEO.caja(), tinta(NOCHE.teja[2]), { p: [0, -0.05, largo / 2], s: [w + 0.06, 0.1, largo + 0.04], borde: 0.03 });
}

/** Farol colgante de hierro con su luz. Si `padre` es una pared, cuelga de una escuadra. */
export function farolColonial(padre, p, tam = 1, escuadra = 0) {
  const o = eje(padre, p);
  if (escuadra) {
    pieza(o, GEO.caja(), tinta(NOCHE.hierro), { p: [-escuadra * 0.24 * tam, 0.42 * tam, 0], s: [0.5 * tam, 0.05, 0.05], borde: 0 });
    pieza(o, GEO.caja(), tinta(NOCHE.hierro), { p: [-escuadra * 0.4 * tam, 0.28 * tam, 0], s: [0.3 * tam, 0.035, 0.035], r: [0, 0, escuadra * 0.9], borde: 0 });
  }
  pieza(o, GEO.conoBajo(), tinta(NOCHE.hierro), { p: [0, 0.32 * tam, 0], s: [0.24 * tam, 0.2 * tam, 0.24 * tam], borde: 0.015 });
  pieza(o, GEO.cilindroBajo(), brasa(NOCHE.luz, 1.5), { p: [0, 0.06 * tam, 0], s: [0.15 * tam, 0.34 * tam, 0.15 * tam], borde: 0, sombra: false });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    pieza(o, GEO.caja(), tinta(NOCHE.hierro), { p: [Math.cos(a) * 0.17 * tam, 0.06 * tam, Math.sin(a) * 0.17 * tam], s: [0.025, 0.36 * tam, 0.025], borde: 0, sombra: false });
  }
  pieza(o, GEO.cilindroBajo(), tinta(NOCHE.hierro), { p: [0, -0.14 * tam, 0], s: [0.18 * tam, 0.05, 0.18 * tam], borde: 0 });
  return o;
}

/** Mata de bugambilia: hojas atrás y pétalos encima, cayendo hacia +z. */
export function bugambilia(padre, p, { ancho = 1.2, alto = 0.7, cae = 0.5, n = 60 } = {}, az) {
  const o = eje(padre, p);
  for (let i = 0; i < n * 0.45; i++) {
    const a = az() * TAU, r = Math.sqrt(az());
    pieza(o, GEO.ico(), tinta(NOCHE.hoja[Math.floor(az() * 3)]), {
      p: [Math.cos(a) * r * ancho * 0.52, (1 - r * r) * alto * 0.5 - az() * 0.1, Math.sin(a) * r * 0.42], s: [0.13 + az() * 0.1, 0.09, 0.13 + az() * 0.1], r: [az(), az() * 3, 0], borde: i % 3 ? 0 : 0.02,
    });
  }
  for (let i = 0; i < n; i++) {
    const a = az() * TAU, r = Math.sqrt(az());
    const cuelga = az() < 0.45 ? az() * cae : 0;
    const t = 0.07 + az() * 0.065;
    pieza(o, petaloGeo(), tinta(NOCHE.bugambilia[Math.floor(az() * 5)]), {
      p: [Math.cos(a) * r * ancho * 0.56, (1 - r * r) * alto * 0.6 + 0.08 - cuelga, Math.sin(a) * r * 0.44 + (cuelga ? 0.22 : 0)], s: [t, t * 0.6, t], r: [az() * 2, az() * 3, az()], borde: 0, sombra: i % 4 === 0,
    });
  }
  return o;
}

/** Maguey: hojas gruesas en roseta. */
export function maguey(padre, p, tam = 1, az = semilla(9)) {
  const o = eje(padre, p);
  for (let capa = 0; capa < 3; capa++) {
    const n = 9 - capa * 2;
    for (let i = 0; i < n; i++) {
      const giro = eje(o, [0, 0, 0], [0, (i / n) * TAU + capa * 0.5 + az() * 0.2, 0]);
      const hoja = eje(giro, [0, 0, 0], [1.05 - capa * 0.34 + az() * 0.12, 0, 0]);
      const l = (0.95 + capa * 0.12) * tam;
      pieza(hoja, GEO.conoBajo(), tinta(NOCHE.maguey[(i + capa) % 3]), { p: [0, l * 0.5, 0], s: [0.15 * tam, l, 0.07 * tam], borde: 0.018 });
    }
  }
  return o;
}

export function texturaTalavera() {
  return lienzoTextura(256, 128, (c, w, h) => {
    c.fillStyle = '#f4efe2';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#2a4fae';
    c.fillRect(0, 0, w, 14); c.fillRect(0, h - 16, w, 16);
    c.fillStyle = '#e9a53a';
    c.fillRect(0, 17, w, 5); c.fillRect(0, h - 24, w, 5);
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(32 + i * 64, 64);
      for (let k = 0; k < 8; k++) {
        c.rotate(TAU / 8);
        c.fillStyle = k % 2 ? '#2a4fae' : '#4f86d8';
        c.beginPath(); c.ellipse(0, -15, 6, 13, 0, 0, TAU); c.fill();
      }
      c.fillStyle = '#e9a53a';
      c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.fill();
      c.restore();
      c.fillStyle = '#c2452f';
      c.beginPath(); c.arc(64 + i * 64, 64, 5, 0, TAU); c.fill();
    }
  });
}

/** Maceta de talavera con maguey o bugambilia. Radio de choque 1 a escala 1. */
export function macetaTalavera(variante = 0) {
  const o = new THREE.Group();
  if (!geoMaceta) {
    geoMaceta = new THREE.LatheGeometry([[0, 0], [0.55, 0], [0.62, 0.08], [0.86, 0.42], [0.92, 0.66], [0.8, 0.92], [0.74, 1], [0.9, 1.06], [0.9, 1.16], [0.7, 1.16]].map(([x, y]) => new THREE.Vector2(x, y)), 22);
  }
  if (!matTalavera) matTalavera = toon('#ffffff', { mapa: texturaTalavera() });
  const az = semilla(variante * 71 + 5);
  pieza(o, geoMaceta, matTalavera, { borde: 0.05 });
  pieza(o, GEO.disco(), tinta('#4a2c22'), { p: [0, 1.08, 0], s: 0.8, r: [-Math.PI / 2, 0, 0], borde: 0, sombra: false });
  if (variante % 2) maguey(o, [0, 1.05, 0], 1.25, az);
  else {
    bugambilia(o, [0, 1.2, 0], { ancho: 1.9, alto: 1, cae: 0.7, n: 70 }, az);
    bugambilia(o, [0, 1.3, -0.35], { ancho: 1.5, alto: 1.1, cae: 0.2, n: 34 }, az);
  }
  const f = fusionar(o);
  return f;
}

/** Ventana encendida con marco de piedra, reja y repisa. Mira a +z. */
export function ventana(padre, p, w = 0.7, h = 0.9) {
  const o = eje(padre, p);
  pieza(o, GEO.caja(), tinta(NOCHE.piedra), { p: [0, 0, 0], s: [w + 0.22, h + 0.22, 0.1], borde: 0.02 });
  pieza(o, GEO.caja(), brasa('#ff9f3a', 1.5), { p: [0, 0, 0.03], s: [w, h, 0.08], borde: 0, sombra: false });
  for (let i = 1; i < 4; i++) pieza(o, GEO.caja(), tinta(NOCHE.hierro), { p: [-w / 2 + (w * i) / 4, 0, 0.1], s: [0.035, h, 0.03], borde: 0, sombra: false });
  for (const k of [-0.25, 0.2]) pieza(o, GEO.caja(), tinta(NOCHE.hierro), { p: [0, h * k, 0.1], s: [w, 0.035, 0.03], borde: 0, sombra: false });
  pieza(o, GEO.caja(), tinta('#e8e2d2'), { p: [0, -h / 2 - 0.14, 0.12], s: [w + 0.34, 0.1, 0.24], borde: 0.02 });
}

/** Casa de adobe con techo de tejas a dos aguas. El frente mira a +z. */
function casaAdobe({ w = 3.2, h = 2.4, d = 2.8, color = NOCHE.adobe[0], semillaCasa = 1 } = {}) {
  const o = new THREE.Group();
  const az = semilla(semillaCasa * 137 + 3);
  pieza(o, GEO.caja(), tinta(color), { p: [0, h / 2, 0], s: [w, h, d], borde: 0.035 });
  pieza(o, GEO.caja(), tinta(NOCHE.zocalo), { p: [0, 0.22, 0], s: [w + 0.05, 0.44, d + 0.05], borde: 0 });
  // Parches de aplanado caído.
  for (let i = 0; i < 5; i++) {
    pieza(o, GEO.disco(), tinta('#b8734c'), { p: [(az() - 0.5) * w * 0.8, 0.7 + az() * (h - 1), d / 2 + 0.012], s: [0.1 + az() * 0.2, 0.06 + az() * 0.1, 1], borde: 0, sombra: false });
  }
  for (const lado of [0, 1]) {
    const agua = eje(o, [0, h + 0.62, 0], [0, lado * Math.PI, 0]);
    const caida = eje(agua, [0, 0, 0], [0.42, 0, 0]);
    vertiente(caida, w + 0.4, d / 2 + 0.42, az);
  }
  for (const lado of [-1, 1]) {
    // Triángulo de pared bajo el techo.
    pieza(o, GEO.conoBajo(), tinta(color), { p: [lado * (w / 2 - 0.1), h + 0.25, 0], s: [0.1, 0.62, d * 0.48], borde: 0 });
  }
  for (let i = 0; i < Math.round(w / 0.32) + 1; i++) {
    pieza(o, tejaGeo(), tinta(NOCHE.teja[i % 4]), { p: [-w / 2 - 0.1 + i * 0.32, h + 0.66, 0], s: [0.17, 0.13, 0.36], r: [0, Math.PI / 2, 0], borde: 0.02 });
  }
  ventana(o, [-w * 0.27, h * 0.55, d / 2 + 0.02]);
  // Puerta de madera con arco de piedra.
  pieza(o, GEO.caja(), tinta(NOCHE.piedra), { p: [w * 0.25, 0.78, d / 2 + 0.02], s: [0.98, 1.6, 0.1], borde: 0.02 });
  pieza(o, GEO.caja(), tinta(NOCHE.madera), { p: [w * 0.25, 0.72, d / 2 + 0.06], s: [0.74, 1.42, 0.08], borde: 0 });
  pieza(o, GEO.esferaBaja(), brasa('#ffcf6a', 0.6), { p: [w * 0.25 + 0.24, 0.72, d / 2 + 0.13], s: 0.045, borde: 0, sombra: false });
  farolColonial(o, [w * 0.25 - 0.75, h * 0.62, d / 2 + 0.3], 0.9);
  bugambilia(o, [w * 0.42, h + 0.1, d / 2 + 0.18], { ancho: 1.3, alto: 0.7, cae: 1.1, n: 55 }, az);
  // Chimenea.
  pieza(o, GEO.caja(), tinta(NOCHE.piedraSombra), { p: [-w * 0.3, h + 0.85, -d * 0.2], s: [0.36, 0.8, 0.36], borde: 0.025 });
  return o;
}

/** Jacaranda: tronco torcido y copa morada. */
function jacaranda(az, tam = 1) {
  const o = new THREE.Group();
  pieza(o, GEO.cilindroBajo(), tinta('#4b332f'), { p: [0, 0.8 * tam, 0], s: [0.17 * tam, 1.6 * tam, 0.17 * tam], r: [0, 0, 0.1], borde: 0.025 });
  for (let i = 0; i < 70; i++) {
    const a = az() * TAU, r = Math.sqrt(az()), t = (0.14 + az() * 0.17) * tam;
    pieza(o, GEO.ico(), tinta(NOCHE.jacaranda[Math.floor(az() * 3)]), { p: [Math.cos(a) * r * 1.15 * tam, (2 + (1 - r) * 0.8 + az() * 0.2) * tam, Math.sin(a) * r * 1.15 * tam], s: [t, t * 0.75, t], r: [az() * 3, az() * 3, 0], borde: i % 2 ? 0 : 0.035 });
  }
  return o;
}

/** Forma de fachada con remate de volutas, hueco de puerta y nicho de campana. */
function fachadaPorton() {
  const f = new THREE.Shape();
  const m = PUERTA.ancho / 2 + 0.1;
  f.moveTo(-2.9, 0); f.lineTo(-2.9, 2.35);
  f.quadraticCurveTo(-2.5, 2.35, -2.35, 2.62);
  f.quadraticCurveTo(-2.05, 3.05, -1.55, 2.95);
  f.quadraticCurveTo(-1.25, 3.3, -0.98, 3.75);
  f.quadraticCurveTo(-0.7, 4.45, 0, 4.5);
  f.quadraticCurveTo(0.7, 4.45, 0.98, 3.75);
  f.quadraticCurveTo(1.25, 3.3, 1.55, 2.95);
  f.quadraticCurveTo(2.05, 3.05, 2.35, 2.62);
  f.quadraticCurveTo(2.5, 2.35, 2.9, 2.35);
  f.lineTo(2.9, 0); f.lineTo(m, 0); f.lineTo(m, 1.45);
  f.absarc(0, 1.45, m, 0, Math.PI, false);
  f.lineTo(-m, 0);
  const nicho = new THREE.Path();
  nicho.moveTo(-0.42, 2.95); nicho.lineTo(0.42, 2.95); nicho.lineTo(0.42, 3.5);
  nicho.absarc(0, 3.5, 0.42, 0, Math.PI, false);
  f.holes.push(nicho);
  const geo = new THREE.ExtrudeGeometry(f, { depth: 0.5, bevelEnabled: false, curveSegments: 10 });
  geo.userData.propia = true;
  return geo;
}

/** Arcada de los portales: muro con tres arcos. */
export function arcada(w, h, n) {
  const f = new THREE.Shape();
  f.moveTo(-w / 2, 0); f.lineTo(-w / 2, h); f.lineTo(w / 2, h); f.lineTo(w / 2, 0);
  const paso = w / n, r = paso * 0.36;
  for (let i = n - 1; i >= 0; i--) {
    const x = -w / 2 + paso * (i + 0.5);
    f.lineTo(x + r, 0); f.lineTo(x + r, h * 0.42); f.absarc(x, h * 0.42, r, 0, Math.PI, false); f.lineTo(x - r, 0);
  }
  const geo = new THREE.ExtrudeGeometry(f, { depth: 0.42, bevelEnabled: false, curveSegments: 10 });
  geo.userData.propia = true;
  return geo;
}

/** Banca de la Abuelita: piedra labrada, la bufanda a medio tejer, el canasto y sus agujas. */
export function bancaAbuelita() {
  const o = new THREE.Group();
  const p = tinta('#d9c3a2'), ps = tinta('#b0957a');
  pieza(o, GEO.caja(), p, { p: [0, 0.5, 0], s: [1.9, 0.14, 0.62], borde: 0.025 });
  for (const x of [-0.7, 0.7]) pieza(o, GEO.caja(), ps, { p: [x, 0.22, 0], s: [0.24, 0.44, 0.5], borde: 0.02 });
  pieza(o, GEO.cilindro(), p, { p: [0, 0.72, -0.27], s: [0.9, 0.12, 0.52], r: [Math.PI / 2, 0, 0], borde: 0.02 });
  pieza(o, GEO.cilindro(), brasa('#b98cff', 0.35), { p: [0, 0.92, -0.2], s: [0.16, 0.02, 0.16], r: [Math.PI / 2, 0, 0], borde: 0, sombra: false });
  // La bufanda cuelga por el frente, a rayas, con los hilos sueltos.
  const tonos = ['#8a4ad8', '#b98cff', '#33c0b0', '#8a4ad8', '#ffc94d', '#b98cff'];
  tonos.forEach((c, i) => pieza(o, GEO.caja(), tinta(c), { p: [0.32, i < 3 ? 0.6 : 0.52 - (i - 3) * 0.13, i < 3 ? 0.02 + i * 0.13 : 0.34], s: i < 3 ? [0.4, 0.05, 0.14] : [0.4, 0.14, 0.05], borde: 0.012 }));
  for (let i = 0; i < 5; i++) pieza(o, GEO.cilindroBajo(), tinta('#b98cff'), { p: [0.16 + i * 0.08, 0.13, 0.35], s: [0.012, 0.14, 0.012], borde: 0 });
  for (const k of [-1, 1]) pieza(o, GEO.cilindroBajo(), brasa('#e9f1ff', 0.5), { p: [0.32 + k * 0.05, 0.68, 0.05], s: [0.018, 0.5, 0.018], r: [0.2, 0, Math.PI / 2 - k * 0.35], borde: 0.008, sombra: false });
  // Canasto con ovillos.
  pieza(o, GEO.cilindro(), tinta('#b07a42'), { p: [-0.5, 0.68, 0.04], s: [0.24, 0.22, 0.24], borde: 0.02 });
  [['#33c0b0', -0.58, 0.02], ['#ff7fa8', -0.42, 0.1], ['#ffc94d', -0.48, -0.08]].forEach(([c, x, z]) => pieza(o, GEO.esferaBaja(), tinta(c), { p: [x, 0.84, z], s: 0.12, borde: 0.015 }));
  return fusionar(o);
}

/** Tira de papel picado (o de foquitos) entre dos puntos, con su curva. */
export function tira(padre, a, b, { cuelga = 0.6, n = 9, focos = false } = {}) {
  const colores = ['#ff4d92', '#ffc94d', '#33c0b0', '#ff8a3d', '#b98cff', '#6fd0ff'];
  const punto = (k) => new THREE.Vector3().lerpVectors(a, b, k).add(new THREE.Vector3(0, -4 * cuelga * k * (1 - k), 0));
  const rumbo = Math.atan2(-(b.z - a.z), b.x - a.x);
  for (let i = 0; i < n; i++) {
    const p = punto((i + 0.5) / n), q0 = punto(i / n), q1 = punto((i + 1) / n);
    const seg = eje(padre, p.toArray(), [0, rumbo, 0]);
    pieza(seg, GEO.caja(), tinta(NOCHE.hierro), { s: [q0.distanceTo(q1), 0.018, 0.018], r: [0, 0, Math.asin((q1.y - q0.y) / q0.distanceTo(q1))], borde: 0, sombra: false });
    if (focos) pieza(seg, GEO.esferaBaja(), brasa('#ffd27a', 2.6), { p: [0, -0.08, 0], s: 0.055, borde: 0, sombra: false });
    else {
      const w = Math.min(0.42, (q0.distanceTo(q1)) * 0.86);
      pieza(seg, GEO.caja(), tinta(colores[i % 6]), { p: [0, -0.2, 0], s: [w, 0.32, 0.015], r: [0.15, 0, 0], borde: 0, sombra: false });
      for (let k = -1; k <= 1; k++) pieza(seg, GEO.conoBajo(), tinta(colores[i % 6]), { p: [k * w * 0.33, -0.41, 0.03], s: [w * 0.17, 0.12, 0.015], r: [Math.PI, 0, 0], borde: 0, sombra: false });
    }
  }
}

/** Iglesia al fondo, con sus dos torres encendidas. */
function iglesia() {
  const o = new THREE.Group();
  const p = tinta('#9c5f6a'), c = tinta('#7f4a62');
  pieza(o, GEO.caja(), p, { p: [0, 1.7, 0], s: [4.4, 3.4, 3], borde: 0.04 });
  pieza(o, GEO.esfera(), c, { p: [0, 3.5, -0.2], s: [1.35, 1.2, 1.35], borde: 0.04 });
  pieza(o, GEO.cilindroBajo(), p, { p: [0, 4.75, -0.2], s: [0.28, 0.5, 0.28], borde: 0.025 });
  pieza(o, GEO.esferaBaja(), brasa('#ffcf6a', 1.4), { p: [0, 5.1, -0.2], s: 0.16, borde: 0.015, sombra: false });
  for (const x of [-2.1, 2.1]) {
    pieza(o, GEO.caja(), p, { p: [x, 2.3, 0.9], s: [1.2, 4.6, 1.2], borde: 0.035 });
    pieza(o, GEO.caja(), brasa('#ff9f3a', 1.6), { p: [x, 3.9, 1.51], s: [0.42, 0.7, 0.03], borde: 0, sombra: false });
    pieza(o, GEO.caja(), c, { p: [x, 4.65, 0.9], s: [1.4, 0.16, 1.4], borde: 0.02 });
    pieza(o, GEO.esfera(), c, { p: [x, 4.75, 0.9], s: [0.6, 0.62, 0.6], borde: 0.03 });
    pieza(o, GEO.esferaBaja(), brasa('#ffcf6a', 1.2), { p: [x, 5.45, 0.9], s: 0.1, borde: 0, sombra: false });
  }
  return o;
}

let texCharco = null;
/** Charco de luz tibia sobre el piso. */
export function charcoDeLuz(color, r, alfa = 0.55) {
  if (!texCharco) {
    texCharco = lienzoTextura(128, 128, (c, w) => {
      const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, w, w);
    });
  }
  const m = new THREE.Mesh(GEO.disco(), new THREE.MeshBasicMaterial({ map: texCharco, color, transparent: true, opacity: alfa, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2;
  m.scale.setScalar(r);
  m.renderOrder = 1;
  return m;
}

/** Piso de piedra verde azulada con un rosetón de talavera y pétalos caídos. */
export function pintarPisoPlaza(c, W, H) {
  const az = semilla(4021);
  c.fillStyle = '#244a48';
  c.fillRect(0, 0, W, H);
  const fila = W / 22;
  const tonos = ['#4a8a7c', '#549684', '#417c70', '#5fa38d', '#478579', '#50907a'];
  for (let y = -fila; y < H + fila; y += fila) {
    let x = -az() * fila * 2;
    while (x < W + fila) {
      const w = fila * (1.3 + az() * 1.5);
      const x0 = x + 2.5, y0 = y + 2.5 + (az() - 0.5) * 3, w0 = w - 5, h0 = fila - 5 + (az() - 0.5) * 3;
      c.fillStyle = tonos[Math.floor(az() * tonos.length)];
      c.beginPath(); c.roundRect(x0, y0, w0, h0, 9 + az() * 6); c.fill();
      // Canto iluminado arriba y sombra abajo: la piedra se ve abultada.
      c.strokeStyle = 'rgba(190,235,215,0.22)'; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(x0 + 9, y0 + 2); c.lineTo(x0 + w0 - 10, y0 + 2); c.stroke();
      c.strokeStyle = 'rgba(8,24,30,0.35)';
      c.beginPath(); c.moveTo(x0 + 9, y0 + h0 - 1.5); c.lineTo(x0 + w0 - 9, y0 + h0 - 1.5); c.stroke();
      if (az() < 0.35) { c.fillStyle = 'rgba(210,245,225,0.08)'; c.beginPath(); c.ellipse(x0 + w0 * az(), y0 + h0 * 0.5, 14, 6, az() * 3, 0, TAU); c.fill(); }
      if (az() < 0.13) { c.strokeStyle = 'rgba(12,34,38,0.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0 + w0 * 0.4, y0 + 3); c.lineTo(x0 + w0 * 0.55, y0 + h0 * 0.5); c.lineTo(x0 + w0 * 0.48, y0 + h0 - 3); c.stroke(); }
      x += w;
    }
  }
  // Rosetón de talavera al centro.
  c.save();
  c.translate(W / 2, H / 2);
  const R = W * 0.155;
  const anillo = (r, color) => { c.fillStyle = color; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); };
  c.globalAlpha = 0.92;
  anillo(R * 1.06, '#173236'); anillo(R, '#cfc6b0'); anillo(R * 0.93, '#264a96'); anillo(R * 0.88, '#d8cfba');
  for (let i = 0; i < 16; i++) {
    c.rotate(TAU / 16);
    c.fillStyle = i % 2 ? '#264a96' : '#c98a34';
    c.beginPath(); c.moveTo(0, -R * 0.84); c.quadraticCurveTo(R * 0.12, -R * 0.64, 0, -R * 0.48); c.quadraticCurveTo(-R * 0.12, -R * 0.64, 0, -R * 0.84); c.fill();
  }
  anillo(R * 0.44, '#264a96'); anillo(R * 0.4, '#d8cfba');
  // Una huellita de pug en medio: es la plaza de Villa Pug.
  c.fillStyle = '#a8432f';
  c.beginPath(); c.ellipse(0, R * 0.08, R * 0.15, R * 0.12, 0, 0, TAU); c.fill();
  for (const [x, y] of [[-0.19, -0.04], [-0.07, -0.17], [0.07, -0.17], [0.19, -0.04]]) { c.beginPath(); c.ellipse(x * R, y * R, R * 0.055, R * 0.075, x, 0, TAU); c.fill(); }
  c.restore();
  // Juntas gastadas por encima del rosetón.
  c.globalAlpha = 0.35;
  for (let i = 0; i < 60; i++) {
    const a = az() * TAU, r = Math.sqrt(az()) * R;
    c.fillStyle = '#2f5a58';
    c.fillRect(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r, 2 + az() * 10, 2);
  }
  c.globalAlpha = 1;
  // Pétalos, más cerca de las orillas.
  for (let i = 0; i < 260; i++) {
    const orilla = az() < 0.8;
    const lado = az() < 0.5;
    const x = orilla ? (lado ? az() * az() * W * 0.24 : W - az() * az() * W * 0.24) : az() * W;
    c.save();
    c.translate(x, az() * H); c.rotate(az() * TAU);
    c.fillStyle = NOCHE.bugambilia[Math.floor(az() * 5)];
    c.globalAlpha = 0.85;
    c.beginPath(); c.ellipse(0, 0, 6, 3.4, 0, 0, TAU); c.ellipse(4, 4, 5, 3, 1, 0, TAU); c.fill();
    c.restore();
  }
  // Las orillas se oscurecen: la vista se va al centro, donde se juega.
  const v = c.createRadialGradient(W / 2, H / 2, H * 0.22, W / 2, H / 2, H * 0.62);
  v.addColorStop(0, 'rgba(12,16,40,0)'); v.addColorStop(1, 'rgba(12,14,40,0.42)');
  c.fillStyle = v;
  c.fillRect(0, 0, W, H);
}

/** Empedrado de las calles de alrededor (se repite). */
export function texturaCalle() {
  const t = lienzoTextura(256, 256, (c, w) => {
    const az = semilla(77);
    c.fillStyle = '#22303f';
    c.fillRect(0, 0, w, w);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) {
      c.fillStyle = ['#35545c', '#3c5f66', '#2f4b54', '#40656a'][Math.floor(az() * 4)];
      c.beginPath(); c.roundRect(x * 43 + (y % 2) * 21 - 20 + 2, y * 32 + 2, 38, 27, 9); c.fill();
      if (x === 0 && y % 2) { c.beginPath(); c.roundRect(6 * 43 + 1 - 20 + 2, y * 32 + 2, 38, 27, 9); c.fill(); }
    }
  });
  t.repeat.set(24, 28);
  return t;
}

/**
 * Arma los muros y todo lo que rodea la arena.
 * @returns {{ estatico: THREE.Group, luces: number[][] }} `luces` son los
 *   lugares donde la escena pone sus luces de farol: [x, y, z].
 */
export function crearPlaza() {
  const o = new THREE.Group();
  const az = semilla(2027);
  const X = ARENA.x, Z = ARENA.z;

  // ── Norte: portón con campana, portales y la pared de la banca ──
  const porton = eje(o, [0, 0, -Z - 0.55]);
  pieza(porton, fachadaPorton(), tinta('#cf6a55'), { borde: 0 });
  // Arco y remate de piedra.
  const nArco = 13;
  for (let i = 0; i < nArco; i++) {
    const a = ((i + 0.5) / nArco) * Math.PI, r = PUERTA.ancho / 2 + 0.3;
    pieza(porton, GEO.caja(), tinta(i % 2 ? NOCHE.piedra : '#e0c8a4'), { p: [Math.cos(a) * r, 1.45 + Math.sin(a) * r, 0.5], s: [0.4, 0.36, 0.16], r: [0, 0, a], borde: 0.015 });
  }
  for (const l of [-1, 1]) {
    for (let k = 0; k < 4; k++) pieza(porton, GEO.caja(), tinta(k % 2 ? NOCHE.piedra : '#e0c8a4'), { p: [l * (PUERTA.ancho / 2 + 0.3), 0.18 + k * 0.36, 0.5], s: [0.42, 0.34, 0.16], borde: 0.015 });
    farolColonial(porton, [l * 2.05, 1.75, 0.72], 1.15);
    pieza(porton, GEO.esferaBaja(), tinta(NOCHE.piedra), { p: [l * 2.75, 2.55, 0.25], s: [0.2, 0.26, 0.2], borde: 0.02 });
    bugambilia(porton, [l * 2.7, 2.3, 0.42], { ancho: 1.7, alto: 0.9, cae: 1.3, n: 90 }, az);
  }
  // Cornisa blanca siguiendo las volutas.
  const voluta = [[-2.9, 2.38], [-2.4, 2.55], [-2.05, 2.92], [-1.55, 2.98], [-1.22, 3.35], [-0.95, 3.85], [-0.6, 4.35], [0, 4.54], [0.6, 4.35], [0.95, 3.85], [1.22, 3.35], [1.55, 2.98], [2.05, 2.92], [2.4, 2.55], [2.9, 2.38]];
  for (let i = 1; i < voluta.length; i++) {
    const [x0, y0] = voluta[i - 1], [x1, y1] = voluta[i];
    pieza(porton, GEO.caja(), tinta('#f0dcc0'), { p: [(x0 + x1) / 2, (y0 + y1) / 2, 0.25], s: [Math.hypot(x1 - x0, y1 - y0) + 0.07, 0.13, 0.66], r: [0, 0, Math.atan2(y1 - y0, x1 - x0)], borde: 0.018 });
  }
  // Campana.
  pieza(porton, GEO.cono(), brasa('#e0a030', 0.35), { p: [0, 3.36, 0.25], s: [0.25, 0.46, 0.25], borde: 0.02 });
  pieza(porton, GEO.esferaBaja(), tinta('#8a5a18'), { p: [0, 3.1, 0.25], s: 0.08, borde: 0.01 });

  // Portales (izquierda) con cuarto encendido detrás.
  const anchoLado = X + 0.5 - 2.9;
  const izq = eje(o, [-2.9 - anchoLado / 2, 0, -Z - 0.55]);
  pieza(izq, arcada(anchoLado, 2.3, 2), tinta('#d9925a'), { borde: 0 });
  pieza(izq, GEO.caja(), tinta('#8a4a34'), { p: [0, 1.1, -1], s: [anchoLado, 2.2, 0.1], borde: 0 });
  pieza(izq, GEO.caja(), brasa('#ff9f3a', 0.9), { p: [0, 0.95, -0.93], s: [anchoLado * 0.86, 1.3, 0.03], borde: 0, sombra: false });
  vertiente(eje(izq, [0, 2.62, -0.5], [0.3, 0, 0]), anchoLado + 0.2, 1.3, az);
  for (const x of [-0.9, 0.9]) farolColonial(izq, [x, 1.15, -0.1], 0.7);
  maguey(izq, [-anchoLado / 2 + 0.3, 0, 0.75], 0.8, az);

  // Pared de la banca (derecha).
  const der = eje(o, [2.9 + anchoLado / 2, 0, -Z - 0.55]);
  pieza(der, GEO.caja(), tinta('#c96a52'), { p: [0, 1.05, 0.21], s: [anchoLado, 2.1, 0.42], borde: 0.03 });
  pieza(der, GEO.caja(), tinta(NOCHE.zocalo), { p: [0, 0.2, 0.23], s: [anchoLado, 0.4, 0.46], borde: 0 });
  vertiente(eje(der, [0, 2.3, 0], [0.3, 0, 0]), anchoLado + 0.1, 0.62, az);
  ventana(der, [0.95, 1.3, 0.43], 0.62, 0.72);
  bugambilia(der, [-0.9, 2.05, 0.4], { ancho: 1.9, alto: 0.7, cae: 0.6, n: 80 }, az);

  // ── Costados: barda baja de adobe con tejas, pilares, faroles y bugambilia ──
  const alto = 0.95;
  for (const l of [-1, 1]) {
    const xb = l * (X + 0.28);
    pieza(o, GEO.caja(), tinta(l < 0 ? '#d48a55' : '#cc7a4c'), { p: [xb, alto / 2, 0], s: [0.5, alto, Z * 2 + 0.6], borde: 0.03 });
    pieza(o, GEO.caja(), tinta(NOCHE.zocalo), { p: [xb, 0.14, 0], s: [0.56, 0.28, Z * 2 + 0.6], borde: 0 });
    for (const lado of [-1, 1]) vertiente(eje(eje(o, [xb, alto + 0.17, 0], [0, (lado * Math.PI) / 2, 0]), [0, 0, 0], [0.42, 0, 0]), Z * 2 + 0.6, 0.38, az, { fila: 0.34, tramo: 0.38 });
    const tramos = Math.round((Z * 2 - 7.1) / 4.7), paso = (Z * 2 - 7.1) / tramos;
    for (let i = 0; i <= tramos; i++) {
      const z = -Z + 2.6 + i * paso;
      pieza(o, GEO.caja(), tinta('#e0a066'), { p: [xb, 0.72, z], s: [0.66, 1.44, 0.66], borde: 0.03 });
      pieza(o, GEO.caja(), tinta(NOCHE.piedra), { p: [xb, 1.48, z], s: [0.8, 0.12, 0.8], borde: 0.02 });
      farolColonial(o, [xb, 1.74, z], 1.1);
    }
    for (let i = 0; i < tramos; i++) bugambilia(eje(o, [xb - l * 0.12, alto + 0.05, -Z + 4.9 + i * paso], [0, -l * Math.PI / 2, 0]), [0, 0, 0], { ancho: 2.1, alto: 0.75, cae: 0.75, n: 95 }, az);
  }

  // ── Sur: bardita, magueyes y piedras en las esquinas, como en la ilustración ──
  pieza(o, GEO.caja(), tinta('#c9784a'), { p: [0, 0.2, Z + 0.28], s: [X * 2 + 1, 0.4, 0.44], borde: 0.03 });
  vertiente(eje(o, [0, 0.52, Z + 0.1], [0.3, 0, 0]), X * 2 + 1.1, 0.46, az, { fila: 0.34, tramo: 0.46 });
  for (const l of [-1, 1]) {
    maguey(o, [l * (X + 0.4), 0.1, Z + 1.3], 1.7, az);
    maguey(o, [l * (X - 1.6), 0, Z + 1.7], 1.15, az);
    for (let i = 0; i < 5; i++) {
      const t = 0.35 + az() * 0.4;
      pieza(o, GEO.ico(), tinta(['#6a5a78', '#7d6a86', '#584a68'][i % 3]), { p: [l * (X - 0.2 - i * 0.75), t * 0.4, Z + 1 + az() * 0.9], s: [t, t * 0.75, t], r: [az() * 3, az() * 3, 0], borde: 0.03 });
    }
  }

  // ── Alrededor: casas, jacarandas, la iglesia y las tiras de fiesta ──
  const casas = [];
  for (const l of [-1, 1]) for (let i = 0, z = -Z + 4 - (l > 0 ? 0.3 : 0); z < Z - 0.6; z += 5.1, i++) casas.push([l, z, [2.7, 2.2, 2.6, 2.3][(i + (l > 0 ? 3 : 0)) % 4]]);
  casas.forEach(([l, z, h], i) => {
    const c = casaAdobe({ w: 3.4 + az() * 0.7, h, d: 2.8, color: NOCHE.adobe[i % 4], semillaCasa: i + 1 });
    c.position.set(l * (X + 4.1 + az() * 0.5), 0, z);
    c.rotation.y = -l * (Math.PI / 2 - 0.28);
    o.add(c);
  });
  const arboles = [[-1, Z + 1.6], [1, Z + 1.4]];
  for (let z = -Z + 6.4, l = -1; z < Z - 2; z += 5.2, l = -l) arboles.push([l, z]);
  arboles.forEach(([l, z], i) => {
    const j = jacaranda(az, 0.95 + az() * 0.3);
    j.position.set(l * (X + 2 + (i % 2) * 0.5 + (z > Z ? -1.5 : 0)), 0, z);
    o.add(j);
  });
  const ig = iglesia();
  ig.position.set(0, 0, -Z - 8.5);
  o.add(ig);
  for (const l of [-1, 1]) {
    const c = casaAdobe({ w: 3.8, h: 2.3, d: 2.6, color: NOCHE.adobe[(l + 3) % 4], semillaCasa: 20 + l });
    c.position.set(l * 5.6, 0, -Z - 4.6);
    o.add(c);
    const j = jacaranda(az, 1.2);
    j.position.set(l * 9.4, 0, -Z - 3);
    o.add(j);
  }
  // Papel picado y foquitos: enmarcan el portón, nunca cruzan donde se juega.
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (const l of [-1, 1]) {
    tira(o, V(l * 2.5, 2.85, -Z), V(l * (X + 0.3), 2.5, -Z + 0.1), { n: 8, cuelga: 0.35 });
    tira(o, V(l * (X + 0.3), 2.3, -Z + 2.6), V(l * (X + 3.2), 3.1, -Z + 1), { n: 7, cuelga: 0.4, focos: true });
    tira(o, V(l * (X + 0.3), 2.2, 2.8), V(l * (X + 3), 3, 1.2), { n: 7, cuelga: 0.4 });
  }
  tira(o, V(-5.4, 3.4, -Z - 4), V(5.4, 3.4, -Z - 4), { n: 20, cuelga: 0.7, focos: true });

  // Pétalos sueltos sobre la calle.
  for (let i = 0; i < 90; i++) {
    const l = az() < 0.5 ? -1 : 1;
    pieza(o, petaloGeo(), tinta(NOCHE.bugambilia[i % 5]), { p: [l * (X + 0.9 + az() * 2), 0.03, (az() * 2 - 1) * Z], s: [0.08, 0.015, 0.06], r: [0, az() * 3, 0], borde: 0, sombra: false });
  }

  const estatico = fusionar(o);
  // La banca va aparte: es la protagonista del mundo y brilla un poco.
  const b = bancaAbuelita();
  b.position.set(X - 2.05, 0, -Z + 0.42);
  b.scale.setScalar(1.15);
  estatico.add(b);
  for (const l of [-1, 1]) {
    for (let i = 0; i <= Math.round((Z * 2 - 7.1) / 4.7); i++) { const c = charcoDeLuz('#ff9a3c', 2.6, 0.3); c.position.set(l * (X - 0.5), 0.015, -Z + 2.6 + i * 4.75); estatico.add(c); }
    const c = charcoDeLuz('#ff9a3c', 2.8, 0.4); c.position.set(l * 2, 0.017, -Z + 0.6); estatico.add(c);
  }
  return {
    estatico,
    luces: [[-X + 1, 2.7, -Z + 2.6], [X - 1, 2.7, -Z + 2.6], [-X + 1, 2.7, 4.9], [X - 1, 2.7, 4.9]],
  };
}
