/**
 * Naturaleza del pueblo: árboles, pasto, flores, piso y agua.
 *
 * Los árboles son racimos de hojitas: tarjetas con dibujo de hojas cuya luz se
 * calcula como si cada racimo fuera una bola, así cada uno tiene su lado de sol
 * y su lado de sombra. Todos los dibujos viven en una sola lámina, y por eso un
 * árbol con corteza, hojas y flores se dibuja de un jalón (InstancedMesh). El
 * viento los mueve en la tarjeta de video, por capas: tronco, ramas y hojas.
 */

import * as THREE from 'three';
import { TAU, semilla, clamp } from './datos.js';
import { toon, lienzoTextura } from './modelos.js';
import { ALDEA, CAMINOS_ALDEA, DECOR_ALDEA } from './aldea.js';

/** Reloj del viento y el agua, común a todo el pueblo. */
export const VIENTO = { value: 0 };

// ───────────────────────────── Lámina de dibujos ────────────────────────────

/** Qué dibujo hay en cada casilla de la lámina (4 × 4). */
const CASILLAS = { hoja: 0, hojita: 1, aguja: 2, jacaranda: 3, flamboyan: 4, tira: 5, corteza: 6, liso: 7, pluma: 8, trebol: 9, margarita: 10, papel: 11, camisa: 12, calzon: 13, sabana: 14, calceta: 15 };

/** Dibujos en blanco y grises: el color lo pone cada especie en sus vértices. */
const DIBUJOS_LAMINA = {
  // Manojos de hojas anchas que caen hacia afuera, unos encima de otros.
  hoja(c, w, az, gris) {
    const manojos = [[0.5, 0.24], [0.24, 0.36], [0.77, 0.35], [0.2, 0.66], [0.8, 0.67], [0.5, 0.78], [0.38, 0.5], [0.64, 0.52]];
    for (let capa = 0; capa < 3; capa++) for (const [x, y] of manojos) for (let i = 0; i < 8 - capa * 2; i++) {
      const a = (i / (8 - capa * 2)) * TAU + az() * 0.8 + capa, d = (0.105 - capa * 0.035) * (0.8 + az() * 0.4), L = w * (0.092 - capa * 0.008) * (0.85 + az() * 0.3);
      hojaPintada(c, (x + Math.cos(a) * d) * w, (y - capa * 0.02 + Math.sin(a) * d) * w, a + (az() - 0.5) * 1.1, L, L * 0.6, gris(0.42 + capa * 0.22, 0.56 + capa * 0.22));
    }
  },
  // Hojitas redondas en montoncitos (encino, naranjo).
  hojita(c, w, az, gris) {
    const bolas = [[0.5, 0.5, 0.2], [0.27, 0.35, 0.16], [0.7, 0.28, 0.17], [0.75, 0.62, 0.16], [0.42, 0.76, 0.17], [0.2, 0.6, 0.13], [0.47, 0.2, 0.13]];
    for (let capa = 0; capa < 3; capa++) for (const [x, y, r] of bolas) for (let i = 0; i < 9 - capa * 2; i++) {
      const a = az() * TAU, d = r * (1 - capa * 0.3) * (0.55 + az() * 0.45), L = w * (0.062 + az() * 0.018);
      hojaPintada(c, (x + Math.cos(a) * d - capa * 0.008) * w, (y + Math.sin(a) * d - capa * 0.02) * w, a + (az() - 0.5), L, L * 0.8, gris(0.42 + capa * 0.22, 0.55 + capa * 0.23));
    }
  },
  // Rama de oyamel: nace a la izquierda y se afila a la derecha.
  aguja(c, w, az, gris) {
    c.lineCap = 'round';
    const varita = (x0, y0, a, l, k) => {
      const n = Math.round(l / 5);
      for (let i = 0; i < n; i++) {
        const q = i / n, x = x0 + Math.cos(a) * l * q, y = y0 + Math.sin(a) * l * q, s = w * 0.075 * (1 - q * 0.55);
        for (const e of [-1, 1]) { c.strokeStyle = gris(k + q * 0.16, k + 0.12 + q * 0.2); c.lineWidth = 5.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a + e * 0.8) * s, y + Math.sin(a + e * 0.8) * s); c.stroke(); }
      }
    };
    for (let i = 0; i < 8; i++) for (const e of [-1, 1]) { const q = i / 8; varita(w * (0.03 + q * 0.74), w / 2, e * (0.95 - q * 0.35), w * 0.43 * (1 - q * 0.68) * (0.85 + az() * 0.25), 0.46 + q * 0.16); }
    varita(w * 0.02, w / 2, 0, w * 0.93, 0.66);
  },
  // Trompetitas de jacaranda.
  jacaranda(c, w, az, gris) {
    for (let i = 0; i < 40; i++) {
      const k = i / 40, a = az() * TAU, d = Math.sqrt(az()) * w * (0.41 - k * 0.12), x = w / 2 + Math.cos(a) * d, y = w / 2 + Math.sin(a) * d, t = w * (0.048 + az() * 0.018), g = 0.5 + k * 0.38;
      c.fillStyle = gris(g * 0.72, g * 0.8);
      c.beginPath(); c.ellipse(x - Math.cos(a) * t, y - Math.sin(a) * t, t * 1.4, t * 0.62, a, 0, TAU); c.fill();
      c.fillStyle = gris(g, g + 0.12);
      for (let j = 0; j < 5; j++) { const b = (j / 5) * TAU + a; c.beginPath(); c.arc(x + Math.cos(b) * t * 0.72, y + Math.sin(b) * t * 0.72, t * 0.62, 0, TAU); c.fill(); }
      c.fillStyle = `rgba(40,40,40,0.5)`; c.beginPath(); c.arc(x, y, t * 0.36, 0, TAU); c.fill();
    }
  },
  // Flor de flamboyán: cinco pétalos en cuchara, separados.
  flamboyan(c, w, az, gris) {
    for (let i = 0; i < 24; i++) {
      const k = i / 24, a = az() * TAU, d = Math.sqrt(az()) * w * (0.38 - k * 0.1), x = w / 2 + Math.cos(a) * d, y = w / 2 + Math.sin(a) * d, t = w * (0.085 + az() * 0.025), g = 0.52 + k * 0.36;
      for (let j = 0; j < 5; j++) {
        const b = (j / 5) * TAU + a * 3;
        c.fillStyle = gris(g, g + 0.12); c.beginPath(); c.ellipse(x + Math.cos(b) * t * 0.62, y + Math.sin(b) * t * 0.62, t * 0.52, t * 0.36, b, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(60,60,60,0.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(b) * t * 0.8, y + Math.sin(b) * t * 0.8); c.stroke();
      }
      c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.arc(x, y, t * 0.18, 0, TAU); c.fill();
    }
  },
  // Cortina de sauce: hebras con hojas delgadas, cada una de su largo.
  tira(c, w, az, gris) {
    for (let capa = 0; capa < 2; capa++) for (let i = 0; i < 8; i++) {
      const x0 = w * (0.09 + i * 0.117 + capa * 0.03), largo = w * (0.55 + az() * 0.42);
      for (let y = 0; y < largo; y += 9) {
        const x = x0 + Math.sin(y * 0.022 + i * 1.7) * 7, q = 1 - y / largo;
        for (const l of [-1, 1]) hojaPintada(c, x + l * 6, y + 9, Math.PI / 2 - l * 0.5, 12 + q * 4, 5.2, gris(0.46 + capa * 0.3, 0.62 + capa * 0.36));
      }
    }
  },
  // Corteza con surcos; casa consigo misma por los cuatro lados.
  corteza(c, w, az, gris) {
    c.fillStyle = gris(0.78, 0.78); c.fillRect(0, 0, w, w);
    for (let i = 0; i < 54; i++) {
      const x = az() * w, y = az() * w, l = w * (0.16 + az() * 0.4), g = 3 + az() * 8, o = (az() - 0.5) * 26;
      for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) {
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = g; c.beginPath(); c.moveTo(x + ox + g * 0.8, y + oy); c.quadraticCurveTo(x + ox + o + g * 0.8, y + oy + l / 2, x + ox + g * 0.8, y + oy + l); c.stroke();
        c.strokeStyle = 'rgba(70,70,70,0.75)'; c.lineWidth = g * 0.7; c.beginPath(); c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + ox + o, y + oy + l / 2, x + ox, y + oy + l); c.stroke();
      }
    }
  },
  liso(c, w) { c.fillStyle = '#fff'; c.fillRect(0, 0, w, w); },
  // Frondas de helecho: abanico de tres, desde abajo.
  pluma(c, w, az, gris) {
    for (const [a, l, k] of [[-0.62, 0.78, 0.6], [0.62, 0.78, 0.6], [0, 0.94, 0.82]]) {
      const n = 13;
      for (let i = 1; i <= n; i++) {
        const q = i / n, b = a * (0.55 + q * 0.6), x = w / 2 + Math.sin(b) * l * w * q, y = w * 0.98 - Math.cos(b) * l * w * q, s = w * 0.115 * (1.08 - q) * (0.9 + az() * 0.2) + 3;
        for (const e of [-1, 1]) hojaPintada(c, x + Math.cos(b) * e * s * 0.8, y + Math.sin(b) * e * s * 0.8 - 3, b + (e > 0 ? -0.35 : Math.PI + 0.35), s, s * 0.42, gris(k, k + 0.14));
      }
    }
  },
  // Trébol: hojas redondas en tercias, vistas desde arriba.
  trebol(c, w, az, gris) {
    for (let i = 0; i < 15; i++) {
      const k = i / 15, a = i * 2.4, d = Math.sqrt((15 - i) / 15) * w * 0.36, x = w / 2 + Math.cos(a) * d, y = w / 2 + Math.sin(a) * d, t = w * (0.06 + az() * 0.02);
      for (let j = 0; j < 3; j++) { const b = (j / 3) * TAU + a; c.fillStyle = gris(0.5 + k * 0.34, 0.62 + k * 0.38); c.beginPath(); c.arc(x + Math.cos(b) * t * 0.85, y + Math.sin(b) * t * 0.85, t * 0.78, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 3; c.beginPath(); c.arc(x + Math.cos(b) * t * 0.7, y + Math.sin(b) * t * 0.7, t * 0.42, b - 1, b + 1); c.stroke(); }
    }
  },
  // Una flor de ocho pétalos vista de frente.
  margarita(c, w, az, gris) {
    for (let v = 0; v < 2; v++) for (let i = 0; i < 8; i++) {
      const a = ((i + v * 0.5) / 8) * TAU;
      c.fillStyle = v ? gris(0.9, 1) : gris(0.62, 0.7);
      c.beginPath(); c.ellipse(w / 2 + Math.cos(a) * w * 0.27, w / 2 + Math.sin(a) * w * 0.27, w * 0.2, w * 0.095, a, 0, TAU); c.fill();
      if (v) { c.strokeStyle = 'rgba(90,90,90,0.3)'; c.lineWidth = 3; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * w * 0.14, w / 2 + Math.sin(a) * w * 0.14); c.lineTo(w / 2 + Math.cos(a) * w * 0.36, w / 2 + Math.sin(a) * w * 0.36); c.stroke(); }
    }
  },
  // Papel picado: huella calada, rombos y orilla de picos.
  papel(c, w) {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, w * 0.8);
    for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(w * (0.1 + i * 0.2), w * 0.8, w * 0.1, 0, TAU); c.fill(); }
    c.globalCompositeOperation = 'destination-out';
    const hoyo = (x, y, rx, ry = rx, a = 0) => { c.beginPath(); c.ellipse(x * w, y * w, rx * w, ry * w, a, 0, TAU); c.fill(); };
    hoyo(0.5, 0.52, 0.13, 0.1); for (const [x, y] of [[0.32, 0.4], [0.43, 0.28], [0.57, 0.28], [0.68, 0.4]]) hoyo(x, y, 0.05, 0.068);
    for (const x of [0.12, 0.88]) for (const y of [0.22, 0.45, 0.68]) hoyo(x, y, 0.045, 0.075);
    for (let i = 0; i < 5; i++) hoyo(0.1 + i * 0.2, 0.8, 0.042);
    c.globalCompositeOperation = 'source-over';
  },
  camisa(c, w) {
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(w * 0.3, 4); c.lineTo(w * 0.7, 4); c.lineTo(w * 0.98, w * 0.3); c.lineTo(w * 0.82, w * 0.46); c.lineTo(w * 0.73, w * 0.36); c.lineTo(w * 0.75, w * 0.96); c.lineTo(w * 0.25, w * 0.96); c.lineTo(w * 0.27, w * 0.36); c.lineTo(w * 0.18, w * 0.46); c.lineTo(w * 0.02, w * 0.3); c.closePath(); c.fill();
    c.fillStyle = 'rgba(70,70,70,0.45)'; for (const y of [0.6, 0.72, 0.84]) c.fillRect(w * 0.26, w * y, w * 0.48, w * 0.045);
    c.beginPath(); c.arc(w / 2, 4, w * 0.11, 0, TAU); c.fill();
  },
  calzon(c, w) {
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(w * 0.14, 4); c.lineTo(w * 0.86, 4); c.lineTo(w * 0.94, w * 0.96); c.lineTo(w * 0.58, w * 0.96); c.lineTo(w * 0.5, w * 0.42); c.lineTo(w * 0.42, w * 0.96); c.lineTo(w * 0.06, w * 0.96); c.closePath(); c.fill();
    c.fillStyle = 'rgba(60,60,60,0.4)'; c.fillRect(w * 0.13, 4, w * 0.74, w * 0.1); c.beginPath(); c.arc(w * 0.72, w * 0.68, w * 0.08, 0, TAU); c.fill();
  },
  sabana(c, w) {
    c.fillStyle = '#fff'; c.fillRect(6, 2, w - 12, w * 0.95);
    c.fillStyle = 'rgba(80,80,80,0.35)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(w * (0.16 + i * 0.23 + (j % 2) * 0.08), w * (0.18 + j * 0.22), w * 0.05, 0, TAU); c.fill(); }
    c.fillRect(6, w * 0.88, w - 12, w * 0.03);
  },
  calceta(c, w) {
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.lineWidth = w * 0.2;
    for (const x of [0.2, 0.62]) { c.beginPath(); c.moveTo(w * x, w * 0.1); c.lineTo(w * x, w * 0.66); c.lineTo(w * (x + 0.2), w * 0.8); c.stroke(); }
    c.fillStyle = 'rgba(70,70,70,0.45)'; for (const x of [0.2, 0.62]) for (const y of [0.18, 0.34]) c.fillRect(w * (x - 0.1), w * y, w * 0.2, w * 0.06);
  },
};
/** Una hoja con su mitad clara, su mitad oscura y su nervio. */
function hojaPintada(c, x, y, a, l, g, color) {
  c.save(); c.translate(x, y); c.rotate(a);
  c.fillStyle = color; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(-l * 0.1, -g * 1.75, l, 0); c.quadraticCurveTo(-l * 0.1, g * 1.75, -l, 0); c.fill();
  c.fillStyle = 'rgba(30,30,30,0.17)'; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(-l * 0.1, g * 1.75, l, 0); c.closePath(); c.fill();
  if (l > 12) { c.strokeStyle = 'rgba(255,255,255,0.32)'; c.lineWidth = Math.max(1, l * 0.06); c.beginPath(); c.moveTo(-l * 0.85, 0); c.lineTo(l * 0.7, 0); c.stroke(); }
  c.restore();
}
let laminaLista = null;
/** La lámina completa. Los huecos llevan el tono medio de su dibujo, no negro: así la orilla de las hojas no se ensucia de lejos. */
function laminaPlantas() {
  if (laminaLista) return laminaLista;
  const W = 1024, t = W / 4, lona = document.createElement('canvas');
  lona.width = lona.height = W;
  const c = lona.getContext('2d', { willReadFrequently: true });
  for (const [clave, n] of Object.entries(CASILLAS)) {
    const az = semilla(n * 97 + 11), gris = (a, b) => { const v = Math.round(255 * Math.min(1, a + az() * (b - a))); return `rgb(${v},${v},${v})`; };
    c.save(); c.translate((n % 4) * t, Math.floor(n / 4) * t);
    c.beginPath(); c.rect(0, 0, t, t); c.clip();
    DIBUJOS_LAMINA[clave](c, t, az, gris);
    c.restore();
  }
  const D = c.getImageData(0, 0, W, W).data;
  for (let n = 0; n < 16; n++) {
    const x0 = (n % 4) * t, y0 = Math.floor(n / 4) * t;
    let suma = 0, van = 0;
    const cada = (f) => { for (let y = y0; y < y0 + t; y++) for (let x = x0; x < x0 + t; x++) f((y * W + x) * 4); };
    cada((o) => { if (D[o + 3] > 200) { suma += D[o]; van++; } });
    const tono = Math.min(255, suma / Math.max(1, van));
    cada((o) => { if (D[o + 3] < 90) D[o] = D[o + 1] = D[o + 2] = tono; });
  }
  laminaLista = new THREE.DataTexture(new Uint8Array(D.buffer), W, W, THREE.RGBAFormat);
  laminaLista.colorSpace = THREE.SRGBColorSpace;
  laminaLista.minFilter = THREE.LinearMipmapLinearFilter;
  laminaLista.magFilter = THREE.LinearFilter;
  laminaLista.generateMipmaps = true;
  laminaLista.anisotropy = 4;
  laminaLista.needsUpdate = true;
  return laminaLista;
}
const ORILLA_CASILLA = 0.012;
/** De la casilla `n` y su (u, w) de 0 a 1, a la lámina (los renglones van de arriba abajo). */
const uvLamina = (n, u, w) => [((n % 4) + ORILLA_CASILLA + u * (1 - 2 * ORILLA_CASILLA)) / 4, (Math.floor(n / 4) + ORILLA_CASILLA + (1 - w) * (1 - 2 * ORILLA_CASILLA)) / 4];

const materiales = new Map();
/** Material de plantas y telas: dos caras, recortado, con viento. `fuerza` es cuánto se mece. */
export function matFollaje(fuerza = 1, clave = '') {
  const id = fuerza + clave;
  if (materiales.has(id)) return materiales.get(id);
  const m = toon('#ffffff', { mapa: laminaPlantas() });
  m.vertexColors = true;
  m.side = THREE.DoubleSide;
  m.alphaTest = 0.45;
  // Orillas suaves gratis: las reparte el suavizado de la pantalla.
  m.alphaToCoverage = true;
  const antes = m.onBeforeCompile, cuanto = { value: fuerza };
  m.onBeforeCompile = (sh) => {
    antes(sh);
    sh.uniforms.viento = VIENTO;
    sh.uniforms.fuerzaViento = cuanto;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float viento, fuerzaViento;\nattribute float mece;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec2 rumbo = vec2(0.86, 0.5);
        #ifdef USE_INSTANCING
          vec2 lugar = vec2(instanceMatrix[3].x, instanceMatrix[3].z);
          // El viento sopla igual para todos, aunque cada planta esté girada.
          rumbo = normalize(vec2(dot(instanceMatrix[0].xz, rumbo), dot(instanceMatrix[2].xz, rumbo)));
        #else
          vec2 lugar = position.xz;
        #endif
        // Rachas que cruzan el pueblo de lado a lado.
        float racha = 0.5 + 0.5 * sin(viento * 0.8 - lugar.x * 0.17 - lugar.y * 0.1);
        float alto = max(position.y, 0.0);
        float tronco = alto * alto * 0.0026 * (racha + 0.3 * sin(viento * 1.4 + lugar.x));
        float rama = sin(viento * 1.7 + position.x * 1.3 + position.z * 1.7 + position.y * 0.8 + lugar.y) * (0.35 + 0.65 * racha);
        float hojita = sin(viento * (4.0 + racha * 1.5) + position.x * 8.0 + position.z * 11.0 + position.y * 5.0 + lugar.x * 3.0) * (0.4 + racha);
        transformed.xz += rumbo * (tronco + mece * fuerzaViento * (racha * 0.05 + rama * 0.055 + hojita * 0.014));
        transformed.y += mece * fuerzaViento * (rama * 0.02 + hojita * 0.012);`);
    // La luz de la copa no se voltea en la cara de atrás de la hoja.
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
      .replace('colorBorde * fuerzaBorde *', 'colorBorde * fuerzaBorde * 0.16 *');
  };
  m.customProgramCacheKey = () => 'follaje';
  materiales.set(id, m);
  return m;
}

// ───────────────────────────── Armado de un árbol ───────────────────────────

/** Junta tarjetas y sólidos en una sola geometría con color y vaivén por vértice. */
export function costal() {
  const P = [], N = [], U = [], C = [], W = [], I = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3(), mat = new THREE.Matrix4(), mn = new THREE.Matrix3(), q = new THREE.Quaternion(), col = new THREE.Color();
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), aux = new THREE.Vector3(), arriba = new THREE.Vector3(0, 1, 0);
  const vertice = (p, nn, uv, c, me) => { P.push(p.x, p.y, p.z); N.push(nn.x, nn.y, nn.z); U.push(uv[0], uv[1]); C.push(c.r, c.g, c.b); W.push(me); };
  const LISO = uvLamina(CASILLAS.liso, 0.5, 0.5);
  return {
    /** Tarjeta en `p` que mira a `mira`. `tinte(v, n, col, x, y)` pone luz y color de cada esquina y devuelve su vaivén. */
    tarjeta(p, mira, ancho, alto, giro, dibujo, tinte) {
      const b = P.length / 3, casilla = CASILLAS[dibujo];
      Z.copy(mira).normalize();
      X.copy(arriba).cross(Z);
      if (X.lengthSq() < 1e-4) X.set(1, 0, 0); else X.normalize();
      X.applyAxisAngle(Z, giro);
      Y.copy(Z).cross(X);
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        v.copy(p).addScaledVector(X, (x * ancho) / 2).addScaledVector(Y, (y * alto) / 2);
        const me = tinte(v, n, col, x, y);
        vertice(v, n.normalize(), uvLamina(casilla, (x + 1) / 2, (y + 1) / 2), col, me);
      }
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    },
    /** Tarjeta de un color (o dos: abajo y arriba), iluminada como `luz`. */
    hoja(p, mira, ancho, alto, giro, luz, color, mece, colorAbajo = null, dibujo = 'hoja', meceAbajo = mece) {
      this.tarjeta(p, mira, ancho, alto, giro, dibujo, (_, nn, c, x, y) => { nn.copy(luz); c.set(y < 0 && colorAbajo ? colorAbajo : color); return y < 0 ? meceAbajo : mece; });
    },
    /** Rama o tronco con corteza que adelgaza de `a` a `z`. */
    rama(a, z, ra, rz, color, lados = 7, mece0 = 0, mece1 = 0, colorA = null, dibujo = 'corteza') {
      const b = P.length / 3, casilla = CASILLAS[dibujo];
      aux.subVectors(z, a);
      q.setFromUnitVectors(arriba, aux.clone().normalize());
      const claro = new THREE.Color(color), oscuro = colorA ? new THREE.Color(colorA) : claro.clone().multiplyScalar(0.72);
      for (let k = 0; k <= 1; k++) for (let i = 0; i <= lados; i++) {
        const t = (i / lados) * TAU, r = k ? rz : ra;
        n.set(Math.cos(t), 0.1, Math.sin(t)).applyQuaternion(q).normalize();
        v.copy(k ? z : a).addScaledVector(n, r);
        vertice(v, n, uvLamina(casilla, i / lados, k), k ? claro : oscuro, k ? mece1 : mece0);
      }
      for (let i = 0; i < lados; i++) { const o = b + i, u = o + lados + 1; I.push(o, u, o + 1, o + 1, u, u + 1); }
    },
    /** Hoja de pasto: listón de tres triángulos que se dobla en `p1` y acaba en punta. */
    brizna(p0, p1, p2, ancho, base, punta, me0 = 0, me1 = 1) {
      const b = P.length / 3;
      X.set(-(p2.z - p0.z), 0, p2.x - p0.x);
      if (X.lengthSq() < 1e-6) X.set(1, 0, 0); else X.normalize();
      n.set(p2.x - p0.x, 1.6, p2.z - p0.z).normalize();
      const c0 = new THREE.Color(base), c1 = new THREE.Color(punta), medio = c0.clone().lerp(c1, 0.6);
      for (const [p, k, c, m] of [[p0, 1, c0, me0], [p1, 0.8, medio, (me0 + me1) * 0.42]]) for (const l of [-1, 1]) { v.copy(p).addScaledVector(X, l * ancho * k); vertice(v, n, LISO, c, m); }
      vertice(p2, n, LISO, c1, me1);
      I.push(b, b + 1, b + 3, b, b + 3, b + 2, b + 2, b + 3, b + 4);
    },
    /** Bulto liso de relleno (el fondo oscuro de la copa, una fruta). `abajo` lo sombrea por debajo. */
    bulto(p, s, color, mece = 0, geo = new THREE.IcosahedronGeometry(1, 0), abajo = null) {
      const b = P.length / 3, G = geo.attributes, c0 = new THREE.Color(abajo || color), c1 = new THREE.Color(color);
      mat.compose(p, q.identity(), s);
      mn.getNormalMatrix(mat);
      for (let i = 0; i < G.position.count; i++) {
        col.copy(c0).lerp(c1, clamp(G.position.getY(i) * 0.5 + 0.5, 0, 1));
        v.fromBufferAttribute(G.position, i).applyMatrix4(mat);
        n.fromBufferAttribute(G.position, i).applyMatrix3(mn).normalize();
        vertice(v, n, LISO, col, mece);
      }
      if (geo.index) for (let i = 0; i < geo.index.count; i++) I.push(b + geo.index.getX(i));
      else for (let i = 0; i < G.position.count; i++) I.push(b + i);
    },
    vacio: () => !P.length,
    cerrar() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      g.setAttribute('mece', new THREE.Float32BufferAttribute(W, 1));
      g.setIndex(I);
      return g;
    },
  };
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mezclaColor = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(k, 0, 1));

/** Racimos en rueda: `n` bolas de radio `r` a distancia `R` y altura `y`, sin que salgan parejas. */
function rueda(az, n, R, y, r, fase = 0) {
  return Array.from({ length: n }, (_, i) => { const a = ((i + fase) / n) * TAU + (az() - 0.5) * 0.35, d = R * (0.85 + az() * 0.3); return [Math.cos(a) * d, y + (az() - 0.5) * 0.36, Math.sin(a) * d, r * (0.84 + az() * 0.32)]; });
}

/**
 * Copa hecha de racimos [x, y, z, radio]. Cada racimo tiene su propia luz: claro
 * arriba, oscuro abajo y hacia el centro del árbol; entre uno y otro quedan huecos.
 */
function copa(S, az, nubes, { sombra, medio, luz, dibujo = 'hoja', otro = null, cuantoOtro = 0, colorOtro = null, n = 74, tam = 0.6, aplasta = 0.85, fondo = 0.55, cuelga = 0 }) {
  const yMin = Math.min(...nubes.map((q) => q[1] - q[3] * aplasta)), yMax = Math.max(...nubes.map((q) => q[1] + q[3] * aplasta));
  const centro = V3(0, 0, 0), T = [sombra, medio, luz].map((c) => new THREE.Color(c)), O = colorOtro?.map((c) => new THREE.Color(c));
  nubes.forEach((q) => centro.add(V3(q[0], q[1], q[2])));
  centro.divideScalar(nubes.length);
  const hondo = T[0].clone().multiplyScalar(0.55), dentro = T[0].clone().lerp(T[1], 0.3);
  for (const [x, y, z, r] of nubes) {
    const c0 = V3(x, y, z), total = Math.max(9, Math.round(n * r * r));
    S.bulto(V3(x, y - r * 0.08, z), V3(r * fondo, r * fondo * aplasta, r * fondo), dentro, 0.5, undefined, hondo);
    for (let i = 0; i < total; i++) {
      // Puntos parejos en la esfera (espiral de Fibonacci) con algo de azar.
      const h = 1 - (2 * (i + 0.5)) / total, a = i * 2.39996 + az() * 0.7, rr = Math.sqrt(1 - h * h);
      const d = V3(Math.cos(a) * rr, h, Math.sin(a) * rr), brote = az() < 0.14, lejos = brote ? 1.02 : 0.74 + az() * 0.18;
      const p = V3(x + d.x * r * lejos, y + d.y * r * aplasta * lejos - cuelga * (1 - Math.abs(h)) * r, z + d.z * r * lejos);
      // Lo que quedaría metido en otro racimo no se dibuja.
      if (nubes.some((q) => q[3] && (q[0] !== x || q[2] !== z || q[1] !== y) && Math.hypot(p.x - q[0], (p.y - q[1]) / aplasta, p.z - q[2]) < q[3] * 0.62)) continue;
      const mira = d.clone().add(V3((az() - 0.5) * 0.8, 0.2 + (az() - 0.5) * 0.7, (az() - 0.5) * 0.8));
      const t = tam * (0.78 + az() * 0.42) * (brote ? 0.72 : 1), es = otro && az() < cuantoOtro * (h < 0.1 ? 1.7 : 0.6), tono = (az() - 0.5) * 0.2, K = es && O ? O : T;
      S.tarjeta(p, mira, t, t, az() * TAU, es ? otro : dibujo, (v, nn, col) => {
        const loc = clamp(((v.y - y) / (r * aplasta)) * 0.5 + 0.5, 0, 1), glob = (v.y - yMin) / (yMax - yMin), afuera = Math.min(1, Math.hypot(v.x - centro.x, v.z - centro.z) / 1.4);
        const k = clamp(loc * 0.62 + glob * 0.3 + afuera * 0.16 - 0.08 + tono, 0, 1);
        if (k < 0.5) col.copy(K[0]).lerp(K[1], k * 2); else col.copy(K[1]).lerp(K[2], k * 2 - 1);
        nn.copy(v).sub(c0).divideScalar(r).multiplyScalar(0.8).add(aux1.copy(v).sub(centro).normalize().multiplyScalar(0.35));
        nn.y += 0.16;
        return 0.55 + glob * 0.6;
      });
    }
  }
}
const aux1 = new THREE.Vector3();

/** Tronco con pie ancho, raíces y ramas que llegan a cada racimo. */
function troncoConRamas(S, az, { alto, radio, color, nubes, torcido = 0.25, codo = 0, musgo = null, raices = 5 }) {
  const pasos = 3, pie = mezclaColor(color, musgo || '#2a1c22', musgo ? 0.55 : 0.45), claro = mezclaColor(color, '#ffe2b8', 0.16);
  let p = V3(0, -0.1, 0);
  for (let i = 1; i <= pasos; i++) {
    const z = V3((az() - 0.5) * torcido * i * 0.6, (alto * i) / pasos, (az() - 0.5) * torcido * i * 0.6);
    S.rama(p, z, radio * (i === 1 ? 1.45 : 1.08 - (i - 1) * 0.16), radio * (1.08 - i * 0.16), i === 1 ? color : claro, 7, 0, 0, i === 1 ? pie : color);
    p = z;
  }
  for (let i = 0; i < raices; i++) { const a = ((i + az() * 0.6) / raices) * TAU, l = radio * (2.5 + az() * 1.3); S.rama(V3(Math.cos(a) * l, -0.07, Math.sin(a) * l), V3(Math.cos(a) * radio * 0.4, radio * 2.1, Math.sin(a) * radio * 0.4), radio * 0.2, radio * 0.66, color, 4, 0, 0, pie); }
  for (const [x, y, z, r] of nubes) {
    const fin = V3(x * 0.86, y - r * 0.35, z * 0.86), nace = p.clone().multiplyScalar(0.94);
    if (Math.hypot(x, z) < 0.25) { S.rama(nace, fin, radio * 0.55, radio * 0.2, color, 5, 0, 0.4); continue; }
    if (!codo) { S.rama(nace, fin, radio * 0.42, radio * 0.13, claro, 4, 0, 0.5, color); continue; }
    const m = nace.clone().lerp(fin, 0.5).add(V3(-z * 0.12, codo, x * 0.12));
    S.rama(nace, m, radio * 0.5, radio * 0.32, claro, 5, 0, 0.2, color); S.rama(m, fin, radio * 0.32, radio * 0.12, claro, 4, 0.2, 0.5, color);
  }
}

const ESPECIES = {
  // Fresno: copa alta y ovalada, verde limón al sol.
  fresno: { variantes: 2, armar(S, az, v) {
    const nubes = v ? [[0, 3.95, 0, 0.66], ...rueda(az, 4, 0.62, 3.35, 0.64, 0.4), ...rueda(az, 5, 0.86, 2.6, 0.64), [0.1, 2.2, 0.55, 0.45]]
      : [[0.1, 3.95, 0, 0.66], ...rueda(az, 4, 0.58, 3.45, 0.62), ...rueda(az, 5, 0.74, 2.85, 0.64, 0.5), [-0.4, 2.2, 0.35, 0.48]];
    troncoConRamas(S, az, { alto: 1.9, radio: 0.18, color: '#8d6a4c', nubes: nubes.slice(1) });
    copa(S, az, nubes, { sombra: '#35743c', medio: '#79b645', luz: '#dcec6c' });
  } },
  // Encino: bajo, ancho y chueco, de hojita redonda y verde hondo.
  encino: { variantes: 2, armar(S, az, v) {
    const nubes = v ? [[0, 3, 0, 0.72], ...rueda(az, 4, 0.75, 2.66, 0.68, 0.2), ...rueda(az, 6, 1.3, 2.15, 0.6)]
      : [[0.15, 3.15, 0.1, 0.7], ...rueda(az, 4, 0.7, 2.75, 0.66), ...rueda(az, 5, 1.15, 2.2, 0.66, 0.5)];
    troncoConRamas(S, az, { alto: 1.35, radio: 0.27, color: '#735443', nubes, torcido: 0.6, codo: 0.1, musgo: '#5f7a3a', raices: 6 });
    copa(S, az, nubes, { dibujo: 'hojita', sombra: '#215a45', medio: '#4a9653', luz: '#aed45f', n: 68, tam: 0.66 });
  } },
  // Jacaranda: sombrilla de pisos separados, ramas en horqueta a la vista.
  jacaranda: { variantes: 2, armar(S, az, v) {
    const nubes = v ? [[0, 3.75, 0, 0.66], ...rueda(az, 4, 0.8, 3.45, 0.62, 0.3), ...rueda(az, 5, 1.5, 3, 0.62)]
      : [[0.2, 3.9, 0.1, 0.62], ...rueda(az, 4, 0.85, 3.5, 0.66), ...rueda(az, 4, 1.45, 3.05, 0.68, 0.5)];
    troncoConRamas(S, az, { alto: 1.7, radio: 0.16, color: '#8a6a60', nubes: nubes.slice(1), torcido: 0.7, codo: 0.12, raices: 4 });
    copa(S, az, nubes, { dibujo: 'jacaranda', otro: 'pluma', cuantoOtro: 0.1, colorOtro: ['#3b6a48', '#6d9c55', '#a9c86a'], sombra: '#6156c6', medio: '#9a86f4', luz: '#dccfff', n: 86, aplasta: 0.62, tam: 0.56, fondo: 0.46 });
  } },
  // Flamboyán: sombrilla muy ancha y plana, fuego arriba y helecho abajo.
  flamboyan: { variantes: 1, armar(S, az) {
    const nubes = [[0, 3.2, 0, 0.7], ...rueda(az, 5, 0.95, 3, 0.66, 0.3), ...rueda(az, 7, 1.75, 2.68, 0.56)];
    troncoConRamas(S, az, { alto: 1.5, radio: 0.2, color: '#a3805f', nubes, torcido: 0.5, codo: 0.16 });
    copa(S, az, nubes, { dibujo: 'flamboyan', otro: 'pluma', cuantoOtro: 0.22, colorOtro: ['#2f6238', '#5f9a42', '#a8c95a'], sombra: '#a3262c', medio: '#f0542c', luz: '#ffb648', n: 80, aplasta: 0.5, tam: 0.6, fondo: 0.42 });
  } },
  // Naranjo: bolita tupida con fruta y azahar.
  naranjo: { variantes: 1, armar(S, az) {
    const nubes = [[0, 2.55, 0, 0.66], ...rueda(az, 5, 0.6, 2.05, 0.6)];
    troncoConRamas(S, az, { alto: 1.3, radio: 0.12, color: '#8d6f52', nubes, raices: 4 });
    copa(S, az, nubes, { dibujo: 'hojita', sombra: '#1d5a3c', medio: '#459a45', luz: '#a9d352', n: 84, tam: 0.5 });
    for (let i = 0; i < 17; i++) { const a = i * 2.4, h = 0.8 - (i / 17) * 1.45, rr = Math.sqrt(1 - h * h); S.bulto(V3(Math.cos(a) * rr * 1.14, 2.15 + h * 0.98, Math.sin(a) * rr * 1.14), V3(0.13, 0.125, 0.13), i % 4 ? '#ffa02c' : '#ffc04e', 0.8, undefined, '#e8641a'); }
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + 1, h = 0.7 - (i / 9) * 1.1, rr = Math.sqrt(1 - h * h), d = V3(Math.cos(a) * rr, h, Math.sin(a) * rr); S.hoja(V3(d.x * 1.16, 2.15 + h * 1.02, d.z * 1.16), d, 0.2, 0.2, a, d, '#fffbe8', 0.8, null, 'margarita'); }
  } },
  // Sauce: ramas en arco de las que cuelgan cortinas, con huecos por donde se ve el tronco.
  sauce: { variantes: 1, armar(S, az) {
    S.rama(V3(0, -0.1, 0), V3(0.1, 1.2, 0.05), 0.36, 0.24, '#7d6650', 7, 0, 0, '#4a3c38');
    S.rama(V3(0.1, 1.2, 0.05), V3(-0.05, 2.5, 0), 0.24, 0.16, '#93795e', 7, 0, 0, '#7d6650');
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + az(); S.rama(V3(Math.cos(a) * 0.8, -0.07, Math.sin(a) * 0.8), V3(0, 0.55, 0), 0.05, 0.17, '#7d6650', 4, 0, 0, '#4a3c38'); }
    const T = ['#4a7f3a', '#8fc04a', '#cfe468'].map((c) => new THREE.Color(c));
    const verde = (k, col) => (k < 0.5 ? col.copy(T[0]).lerp(T[1], k * 2) : col.copy(T[1]).lerp(T[2], k * 2 - 1));
    S.bulto(V3(0, 3.05, 0), V3(0.85, 0.5, 0.85), '#4a7a38', 0.4, undefined, '#28502c');
    const ramas = 9;
    for (let i = 0; i < ramas; i++) {
      const a = (i / ramas) * TAU + (az() - 0.5) * 0.3, d = V3(Math.cos(a), 0, Math.sin(a)), R = 1.15 + az() * 0.4, H = 3.45 + az() * 0.3;
      const hom = V3(d.x * R * 0.5, H, d.z * R * 0.5), fin = V3(d.x * R, H - 0.35, d.z * R);
      S.rama(V3(-0.05, 2.45, 0), hom, 0.09, 0.055, '#93795e', 4, 0, 0.3); S.rama(hom, fin, 0.055, 0.02, '#93795e', 3, 0.3, 0.6);
      // Lomo de la rama: hojas acostadas, claras.
      for (let j = 0; j < 6; j++) { const k = j / 5, p = hom.clone().lerp(fin, k * 1.1 - 0.25).add(V3((az() - 0.5) * 0.5, 0.1 - k * 0.05, (az() - 0.5) * 0.5)), m = d.clone().multiplyScalar(0.35 + k * 0.5).add(V3((az() - 0.5) * 0.4, 1, (az() - 0.5) * 0.4)); S.hoja(p, m, 0.66, 0.84, (az() - 0.5) * 0.7, m, verde(0.5 + az() * 0.3, new THREE.Color()), 0.8, verde(0.72 + az() * 0.28, new THREE.Color()), 'tira'); }
      // Cortinas: adentro oscuras y cortas, afuera largas y claras.
      for (let j = 0; j < 6; j++) {
        const k = j / 5, lado = (az() - 0.5) * 0.75, l = 1.2 + k * 0.95 + az() * 0.45, q = R * (0.45 + k * 0.62), tapa = H - 0.02 - k * 0.42;
        const p = V3(d.x * q - d.z * lado, tapa - l / 2, d.z * q + d.x * lado), mira = d.clone().applyAxisAngle(V3(0, 1, 0), lado * 0.7);
        S.tarjeta(p, mira, 0.6 + k * 0.14, l, 0, 'tira', (v, nn, col, x, y) => { nn.copy(mira).add(V3(x * d.z * -0.3, y > 0 ? 0.75 : 0.25, x * d.x * 0.3)); verde(clamp((y > 0 ? 0.5 : 0.28) + k * 0.38 + (az() - 0.5) * 0.1, 0, 1), col); return y > 0 ? 0.6 : 2.1; });
      }
    }
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = Math.sqrt(i / 9) * 0.7, m = V3(Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5); S.hoja(V3(Math.cos(a) * r, 3.74 - r * r * 0.3, Math.sin(a) * r), m, 0.7, 0.9, (az() - 0.5) * 0.6, m, verde(0.62 + az() * 0.2, new THREE.Color()), 0.7, verde(0.85 + az() * 0.15, new THREE.Color()), 'tira'); }
  } },
  // Oyamel: pisos de ramas caídas, oscuros adentro y con la punta clara.
  oyamel: { variantes: 2, armar(S, az, v) {
    const alto = v ? 5.5 : 4.5, pisos = v ? 8 : 7, T = ['#16473a', '#388a5c', '#94c76c'].map((c) => new THREE.Color(c));
    S.rama(V3(0, -0.1, 0), V3(0, 1.1, 0), 0.27, 0.17, '#7d5a43', 7, 0, 0, '#3f3a30'); S.rama(V3(0, 1.1, 0), V3(0, alto * 0.95, 0), 0.17, 0.03, '#5d4334', 5);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + az(); S.rama(V3(Math.cos(a) * 0.52, -0.06, Math.sin(a) * 0.52), V3(0, 0.45, 0), 0.05, 0.14, '#7d5a43', 4, 0, 0, '#3f3a30'); }
    for (let i = 0; i < pisos; i++) {
      const k = i / (pisos - 1), y = 0.98 + Math.pow(k, 0.92) * (alto - 1.4), r = (1 - k) * 1.28 + 0.34, m = Math.round(10 - k * 4);
      S.bulto(V3(0, y + 0.06, 0), V3(r * 0.46, 0.34 - k * 0.18, r * 0.46), '#1b463a', 0.2, undefined, '#0d2a26');
      for (let j = 0; j < m; j++) {
        const a = (j / m) * TAU + i * 0.55 + az() * 0.25, d = V3(Math.cos(a), 0, Math.sin(a)), cae = 0.36 + az() * 0.2 - k * 0.12, l = r * (0.98 + az() * 0.24), claro = 0.12 + k * 0.16 + az() * 0.16;
        // La rama nace en el tronco y baja: la tarjeta mira hacia arriba y afuera.
        const eje = d.clone().multiplyScalar(Math.cos(cae)).add(V3(0, -Math.sin(cae), 0)), sube = d.clone().multiplyScalar(Math.sin(cae)).add(V3(0, Math.cos(cae), 0));
        ramaAguja(S, V3(0, y + 0.26, 0), eje, sube, l, 1.04 - k * 0.3, (dist) => { const q = clamp(dist * 0.78 + claro, 0, 1); return q < 0.5 ? T[0].clone().lerp(T[1], q * 2) : T[1].clone().lerp(T[2], q * 2 - 1); }, d.clone().multiplyScalar(0.8).add(V3(0, 0.62, 0)), 0.25 + k * 0.7);
      }
    }
    for (let j = 0; j < 3; j++) { const a = (j / 3) * Math.PI; ramaAguja(S, V3(0, alto - 0.62, 0), V3(0, 1, 0), V3(Math.cos(a), 0, Math.sin(a)), 0.85, 0.5, (q) => T[1].clone().lerp(T[2], 0.25 + q * 0.75), V3(0, 1, 0.3), 1.1); }
  } },
  // Ahuehuete: el abuelo del bosque; tronco de columnas y heno colgando.
  ahuehuete: { variantes: 1, armar(S, az) {
    const nubes = [[0, 6, 0, 1.05], ...rueda(az, 5, 1.05, 5.4, 1, 0.3), ...rueda(az, 7, 2.05, 4.55, 0.9)];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU, r = 0.52 + az() * 0.1, c = i % 2 ? '#8a6650' : '#755345', R = 1.35 + az() * 0.6;
      S.rama(V3(Math.cos(a) * R, -0.12, Math.sin(a) * R), V3(Math.cos(a) * r, 0.95, Math.sin(a) * r), 0.13, 0.4, c, 6, 0, 0, '#5a6238');
      S.rama(V3(Math.cos(a) * r, 0.9, Math.sin(a) * r), V3(Math.cos(a) * 0.36, 3.7, Math.sin(a) * 0.36), 0.4, 0.26, c, 5, 0, 0, c);
    }
    for (const [x, y, z, r] of nubes) S.rama(V3(x * 0.12, 3.3, z * 0.12), V3(x * 0.84, y - r * 0.35, z * 0.84), 0.3, 0.09, '#8a6650', 5, 0, 0.4);
    copa(S, az, nubes, { otro: 'pluma', cuantoOtro: 0.3, sombra: '#265c45', medio: '#5b954b', luz: '#c6d862', n: 44, tam: 0.86, cuelga: 0.1 });
    for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 1.35 + (i % 5) * 0.3, d = V3(Math.cos(a), 0, Math.sin(a)); S.hoja(V3(d.x * r, 3.45 - az() * 0.25, d.z * r), d, 0.42, 1.05 + az() * 0.7, 0, V3(d.x, 0.6, d.z), '#a3b28e', 0.5, '#d3dcb8', 'tira', 1.9); }
  } },
  seco: { variantes: 1, armar(S, az) {
    const crece = (p, d, l, r, n) => {
      const z = p.clone().addScaledVector(d, l);
      S.rama(p, z, r, r * 0.62, n > 2 ? '#6b5a78' : '#8a7698', n > 1 ? 6 : 4, 0, 0.1, n > 2 ? '#3b2f48' : null);
      if (n === 0) return;
      for (let i = 0; i < (n > 2 ? 3 : 2); i++) { const a = az() * TAU; crece(z, d.clone().multiplyScalar(0.75).add(V3(Math.cos(a) * 0.75, 0.22 + az() * 0.3, Math.sin(a) * 0.75)).normalize(), l * (0.62 + az() * 0.2), r * 0.6, n - 1); }
    };
    crece(V3(0, -0.1, 0), V3(0.12, 1, 0).normalize(), 1.35, 0.27, 3);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; S.rama(V3(Math.cos(a) * 0.9, -0.08, Math.sin(a) * 0.9), V3(0, 0.55, 0), 0.06, 0.18, '#6b5a78', 5, 0, 0, '#3b2f48'); }
    // Hilos del hechizo que cuelgan de las ramas.
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.5 + (i % 3) * 0.35; S.rama(V3(Math.cos(a) * r, 2.5, Math.sin(a) * r), V3(Math.cos(a) * r * 1.1, 1.2 + az() * 0.5, Math.sin(a) * r * 1.1), 0.022, 0.022, '#c05cff', 3, 0.2, 1.8, '#c05cff', 'liso'); }
  } },
};
/** Rama de pino: tarjeta que sale de `p` a lo largo de `eje`. `tono(0 tronco … 1 punta)` da el color. */
function ramaAguja(S, p, eje, sube, largo, ancho, tono, luz, mece) {
  // La tarjeta se acomoda con su x en horizontal; aquí x debe seguir la rama.
  const X = V3(0, 1, 0).cross(sube);
  if (X.lengthSq() < 1e-4) X.set(1, 0, 0); else X.normalize();
  const Y = sube.clone().cross(X);
  const dentro = tono(0), fuera = tono(1);
  S.tarjeta(p.clone().addScaledVector(eje, largo / 2), sube, largo, ancho, Math.atan2(eje.dot(Y), eje.dot(X)), 'aguja', (_, nn, col, x) => { nn.copy(luz); col.copy(x < 0 ? dentro : fuera); return x < 0 ? mece * 0.25 : mece; });
}

const recortables = [];
/** Anota una malla repetida para que solo se dibujen sus copias cercanas a la cámara. */
function recortable(m) {
  recortables.push({ m, mat: m.instanceMatrix.array.slice(), col: m.instanceColor.array.slice(), n: m.count });
  return m;
}
/** Deja solo las plantas que pueden verse desde (x, z). `medio` es el medio ancho visible. */
export function recortarPlantas(x, z, medio) {
  for (const { m, mat, col, n } of recortables) {
    const M = m.instanceMatrix.array, C = m.instanceColor.array;
    let k = 0;
    for (let i = 0; i < n; i++) {
      const dx = mat[i * 16 + 12] - x, dz = mat[i * 16 + 14] - z;
      if (Math.abs(dx) > medio || dz < -38 || dz > 20) continue;
      for (let j = 0; j < 16; j++) M[k * 16 + j] = mat[i * 16 + j];
      for (let j = 0; j < 3; j++) C[k * 3 + j] = col[i * 3 + j];
      k++;
    }
    m.count = k;
    m.visible = k > 0;
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor.needsUpdate = true;
  }
}
/** Olvida las plantas al cerrar el juego. */
export function soltarPlantas() { recortables.length = 0; }

/** Siembra los árboles del pueblo. */
export function crearArbolado(decor, sombras = true, recorta = true) {
  const g = new THREE.Group();
  const o = new THREE.Object3D(), tinte = new THREE.Color(), az = semilla(90210);
  for (const [tipo, E] of Object.entries(ESPECIES)) {
    const todos = decor.filter((d) => d.tipo === tipo);
    for (let v = 0; v < E.variantes; v++) {
      const estos = todos.filter((_, i) => i % E.variantes === v);
      if (!estos.length) continue;
      const S = costal();
      E.armar(S, semilla(tipo.length * 100 + v * 17 + 3), v);
      const m = new THREE.InstancedMesh(S.cerrar(), matFollaje(), estos.length);
      estos.forEach((d, i) => {
        o.position.set(d.x, 0, d.z);
        o.rotation.set(0, d.rot || az() * TAU, 0);
        o.scale.setScalar(d.tam);
        o.scale.y *= 0.92 + az() * 0.18;
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        m.setColorAt(i, tinte.setHSL(0.1 + az() * 0.08, 0.45 * az(), 0.86 + az() * 0.12));
      });
      m.castShadow = sombras;
      m.frustumCulled = false;
      g.add(recorta ? recortable(m) : m);
    }
  }
  return g;
}

// ───────────────────────────── Pasto y flores ───────────────────────────────

function lejosDelCamino(x, z) {
  let m = Infinity;
  for (const c of CAMINOS_ALDEA) for (let i = 0; i < c.length - 1; i++) {
    const [ax, az] = c[i], [bx, bz] = c[i + 1], vx = bx - ax, vz = bz - az;
    const k = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1);
    m = Math.min(m, Math.hypot(x - ax - vx * k, z - az - vz * k));
  }
  return m;
}
const enCalle = (x, z) => x > 14.6 && x < 33.4 && z > -2.5 && z < 6.6;
const enAtrio = (x, z) => Math.abs(x + 17.5) < 3.7 && z > -0.6 && z < 7.6;
/** ¿Es piso duro (plaza, calle, atrio)? Ahí no crece nada. */
const pisoDuro = (x, z) => Math.hypot(x, z) < 9.1 || enCalle(x, z) || enAtrio(x, z);
const enBosque = (x, z) => z < -14 && Math.hypot(x, z + 27) < 24;

/** Malla de plantas repetidas en `lugares` [x, z, tamaño, color]. */
function sembrarMalla(S, lugares, az, fuerza) {
  const m = new THREE.InstancedMesh(S.cerrar(), matFollaje(fuerza), lugares.length), o = new THREE.Object3D(), c = new THREE.Color();
  lugares.forEach(([x, z, t, color], i) => { o.position.set(x, 0, z); o.rotation.y = az() * TAU; o.scale.setScalar(t); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(color)); });
  m.frustumCulled = false;
  m.receiveShadow = true;
  return m;
}

/** Matas de pasto, flores, helechos, tréboles, piedritas y huellas. `cuantas` baja en equipos chicos. */
export function crearPasto(decor, cuantas = 2600) {
  const g = new THREE.Group(), az = semilla(777), c = new THREE.Color();
  const ocupado = decor.filter((d) => d.r > 0 || d.caja || ['huerto', 'charco'].includes(d.tipo));
  const tapado = (x, z, aire = 0.95) => ocupado.some((d) => (d.caja ? Math.abs(d.x - x) < d.caja[0] + 0.1 && Math.abs(d.z - z) < d.caja[1] + 0.1 : Math.hypot(d.x - x, d.z - z) < (d.r || 1) * aire));
  const cabe = (x, z, orilla) => !pisoDuro(x, z) && lejosDelCamino(x, z) > orilla && !tapado(x, z);

  // Dos matas de pasto: una peinada y bajita, otra alta y despeinada.
  const pasto = [[], []];
  let n = 0;
  const pone = (x, z, t) => { const alta = az() < 0.3 ? 1 : 0; pasto[alta].push([x, z, t, `#${colorCampo(x, z, c).offsetHSL((az() - 0.5) * 0.035, 0.03, 0.05 + az() * 0.1).getHexString()}`]); n++; };
  // El pasto se mete en la orilla de los caminos…
  for (const cam of CAMINOS_ALDEA) for (let i = 0; i < cam.length - 1; i++) {
    const [ax, bz] = cam[i], [cx, dz] = cam[i + 1], l = Math.hypot(cx - ax, dz - bz), nx = -(dz - bz) / l, nz = (cx - ax) / l;
    for (let s = 0; s < l; s += 0.42) for (const e of [-1, 1]) { if (az() < 0.35) continue; const k = s / l, d = e * (1.12 + az() * 0.75), x = ax + (cx - ax) * k + nx * d, z = bz + (dz - bz) * k + nz * d; if (cabe(x, z, 1.05)) pone(x, z, 0.62 + az() * 0.5); }
  }
  // …y se junta al pie de casas, árboles y piedras.
  for (const d of ocupado) for (let i = 0; i < (d.caja ? 12 : 4); i++) {
    const a = az() * TAU, r = d.caja ? 0 : (d.r || 0.5) + 0.1 + az() * 0.3, l = Math.floor(az() * 4), u = az() * 2 - 1;
    const x = d.caja ? d.x + (l < 2 ? u * d.caja[0] : (l * 2 - 5) * (d.caja[0] + 0.25)) : d.x + Math.cos(a) * r, z = d.caja ? d.z + (l < 2 ? (l * 2 - 1) * (d.caja[1] + 0.25) : u * d.caja[1]) : d.z + Math.sin(a) * r;
    if (Math.abs(x) < ALDEA.x && Math.abs(z) < ALDEA.z && cabe(x, z, 1.4)) pone(x, z, 0.8 + az() * 0.55);
  }
  for (let i = 0; i < cuantas * 2.2 && n < cuantas; i++) {
    // En manojos: así se lee como pasto que crece y no como ruido.
    const cx = (az() * 2 - 1) * ALDEA.x, cz = (az() * 2 - 1) * ALDEA.z, junto = 1.1 + az() * 1.3;
    for (let k = 0; k < 7; k++) { const x = cx + (az() - 0.5) * junto, z = cz + (az() - 0.5) * junto; if (cabe(x, z, 1.5)) pone(x, z, 0.6 + az() * 0.75); }
  }
  pasto.forEach((lugares, alta) => {
    const S = costal(), hojas = alta ? 9 : 11;
    for (let i = 0; i < hojas; i++) {
      const a = (i / hojas) * TAU + az() * 0.7, d = V3(Math.cos(a), 0, Math.sin(a)), h = alta ? 0.38 + az() * 0.26 : 0.2 + az() * 0.16, abre = alta ? 0.2 + az() * 0.16 : 0.2 + az() * 0.1, nace = 0.02 + az() * 0.09;
      S.brizna(d.clone().multiplyScalar(nace).setY(-0.02), d.clone().multiplyScalar(nace + abre * 0.4).setY(h * 0.66), d.clone().multiplyScalar(nace + abre).setY(h * (0.86 + az() * 0.2)), 0.028 + az() * 0.012, '#8f9a86', '#ffffff', 0, alta ? 2.2 : 1.4);
    }
    g.add(sembrarMalla(S, lugares, az, 1.4));
  });

  // Flores silvestres: margaritas de colores y espigas.
  const F = costal(), E = costal();
  for (const [x, z, h, t] of [[0, 0, 0.34, 0.24], [0.17, 0.1, 0.24, 0.19], [-0.12, 0.15, 0.2, 0.17]]) {
    const p = V3(x * 1.3, h, z * 1.3 + 0.03), m = V3(x * 0.7, 1, z * 0.7 + 0.45);
    F.brizna(V3(x * 0.4, 0, z * 0.4), V3(x, h * 0.6, z), p, 0.014, '#5d8a3e', '#7fae4a', 0, 1.2);
    F.hoja(p, m, t, t, x * 9, m, '#ffffff', 1.2, null, 'margarita');
    F.bulto(p.clone().add(V3(0, 0.012, 0.008)), V3(t * 0.17, t * 0.12, t * 0.17), '#ffd84a', 1.2, new THREE.OctahedronGeometry(1, 0), '#e08a1c');
  }
  for (const [x, z, h] of [[0, 0, 0.5], [0.13, 0.07, 0.38], [-0.1, 0.1, 0.42]]) {
    E.brizna(V3(x * 0.5, 0, z * 0.5), V3(x * 0.8, h * 0.5, z * 0.8), V3(x, h, z), 0.013, '#4f7a38', '#8fae5a', 0, 1.6);
    for (let i = 0; i < 4; i++) { const k = i / 3; E.bulto(V3(x * (0.7 + k * 0.4), h * (0.55 + k * 0.5), z * (0.7 + k * 0.4)), V3(0.052 - k * 0.026, 0.045, 0.052 - k * 0.026), k > 0.6 ? '#ffffff' : '#e8e8e8', 0.8 + k, new THREE.OctahedronGeometry(1, 0), '#9a9a9a'); }
  }
  const flores = [], espigas = [];
  for (let i = 0; i < 100; i++) {
    const cx = (az() * 2 - 1) * 31, cz = -12 + az() * 44, tono = ['#ffffff', '#ff8fb8', '#ffb03a', '#7f9dff', '#ff6f5a'][Math.floor(az() * 5)], alta = az() < 0.35;
    for (let k = 0; k < 7; k++) {
      const x = cx + (az() - 0.5) * 2, z = cz + (az() - 0.5) * 2;
      if (Math.hypot(x - 23, z - 25) < 11 || !cabe(x, z, 1.6)) continue;
      (alta ? espigas : flores).push([x, z, 0.85 + az() * 0.6, tono]);
    }
  }
  g.add(sembrarMalla(F, flores, az, 1.3), sembrarMalla(E, espigas, az, 1.3));

  // Helechos en la sombra del bosque y tréboles en lo abierto.
  const H = costal(), T = costal();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + az() * 0.4, d = V3(Math.cos(a), 0, Math.sin(a)), m = d.clone().multiplyScalar(-0.5 - az() * 0.3).add(V3(0, 0.8, 0)); H.hoja(V3(d.x * 0.3, 0.2, d.z * 0.3), m, 0.5, 0.74, Math.PI, V3(d.x * 0.5, 1, d.z * 0.5), '#4b8a45', 0.1, '#c3e67a', 'pluma', 1.1); }
  for (let i = 0; i < 3; i++) { const a = i * 2.2, d = V3(Math.cos(a) * 0.2, 1, Math.sin(a) * 0.2); T.hoja(V3(Math.cos(a) * 0.2, 0.05 + i * 0.03, Math.sin(a) * 0.2), d, 0.5, 0.5, a, d, '#ffffff', 0.25, '#c4d0b4', 'trebol'); }
  const helechos = [], treboles = [];
  for (let i = 0; i < 1500 && helechos.length < 150; i++) { const x = (az() * 2 - 1) * 32, z = -14 - az() * 19; if (enBosque(x, z) && cabe(x, z, 1.7)) helechos.push([x, z, 0.8 + az() * 0.7, ['#ffffff', '#e2f0c8', '#cfe6d8'][i % 3]]); }
  for (let i = 0; i < 90; i++) {
    const cx = (az() * 2 - 1) * 32, cz = (az() * 2 - 1) * 32;
    for (let k = 0; k < 5; k++) { const x = cx + (az() - 0.5) * 1.5, z = cz + (az() - 0.5) * 1.5; if (cabe(x, z, 1.35)) treboles.push([x, z, 0.7 + az() * 0.6, `#${colorCampo(x, z, c).offsetHSL(0.035, 0.02, -0.02 + az() * 0.05).getHexString()}`]); }
  }
  g.add(sembrarMalla(H, helechos, az, 1), sembrarMalla(T, treboles, az, 1));

  // Piedritas en la orilla del camino.
  const R = costal();
  for (const [x, z, s] of [[0, 0, 0.13], [0.2, 0.08, 0.08], [-0.13, 0.17, 0.06]]) R.bulto(V3(x, s * 0.35, z), V3(s * 1.2, s * 0.75, s), '#ffffff', 0, new THREE.OctahedronGeometry(1, 1), '#8a7a78');
  const piedritas = [];
  for (const cam of CAMINOS_ALDEA) for (let i = 0; i < cam.length - 1; i++) {
    const [ax, bz] = cam[i], [cx, dz] = cam[i + 1], l = Math.hypot(cx - ax, dz - bz), nx = -(dz - bz) / l, nz = (cx - ax) / l;
    for (let s = 1; s < l; s += 1.3) { const k = s / l + az() * 0.04, d = (az() < 0.5 ? -1 : 1) * (1 + az() * 0.55), x = ax + (cx - ax) * k + nx * d, z = bz + (dz - bz) * k + nz * d; if (!pisoDuro(x, z) && !tapado(x, z, 1.1)) piedritas.push([x, z, 0.7 + az() * 0.8, ['#cbb9a4', '#b3a294', '#dccbb2'][i % 3]]); }
  }
  g.add(sembrarMalla(R, piedritas, az, 0));
  g.add(crearHuellas(az));
  for (const x of g.children) recortable(x);
  return g;
}

/** Huellas de perritos y gatitos que van y vienen por los caminos. */
function crearHuellas(az) {
  const huella = lienzoTextura(64, 64, (c) => {
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(32, 42, 13, 10.5, 0, 0, TAU); c.fill();
    for (const [x, y] of [[14, 27], [25, 15], [39, 15], [50, 27]]) { c.beginPath(); c.ellipse(x, y, 5.6, 7.4, (x - 32) * 0.02, 0, TAU); c.fill(); }
  });
  const pasos = [];
  for (const cam of CAMINOS_ALDEA) for (let i = 0; i < cam.length - 1; i++) {
    const [ax, bz] = cam[i], [cx, dz] = cam[i + 1], l = Math.hypot(cx - ax, dz - bz), nx = -(dz - bz) / l, nz = (cx - ax) / l;
    for (let s = 0.5; s < l - 2; s += 3 + az() * 4) {
      // Una caminata corta: pie izquierdo, pie derecho, con su desvío.
      const lado = (az() - 0.5) * 1.3, va = az() < 0.5 ? 1 : -1, n = 5 + Math.floor(az() * 6), tam = 0.21 + az() * 0.09, chueco = (az() - 0.5) * 0.09;
      for (let k = 0; k < n; k++) {
        const q = s + k * 0.36, d = lado + (k % 2 ? 0.1 : -0.1) + chueco * k, x = ax + ((cx - ax) * q) / l + nx * d, z = bz + ((dz - bz) * q) / l + nz * d;
        if (q > l || pisoDuro(x, z) || Math.abs(d) > 0.95) continue;
        pasos.push([x, z, Math.atan2((cx - ax) * va, (dz - bz) * va) + Math.PI + (az() - 0.5) * 0.3, tam]);
      }
    }
  }
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: huella, color: '#6e3d24', transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), pasos.length);
  const o = new THREE.Object3D(), blanco = new THREE.Color('#ffffff');
  pasos.forEach(([x, z, a, t], i) => { o.position.set(x, 0.012, z); o.rotation.y = a; o.scale.setScalar(t); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, blanco); });
  m.frustumCulled = false;
  return m;
}

/** Campo de cempasúchil en surcos. */
export function crearCempasuchil({ x, z, w, d }) {
  const S = costal(), az = semilla(31);
  for (let i = 0; i < 5; i++) { const a = i * 1.26, m = V3(Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6); S.hoja(V3(Math.cos(a) * 0.17, 0.16, Math.sin(a) * 0.17), m, 0.42, 0.42, az() * 6, m, '#6fa845', 0.5, '#2f6636', 'pluma'); }
  for (const [a, r, h, t] of [[0, 0, 0.44, 0.17], [1, 0.19, 0.37, 0.15], [3.1, 0.2, 0.35, 0.145], [5, 0.18, 0.39, 0.13]]) {
    const p = V3(Math.cos(a) * r, h, Math.sin(a) * r);
    // Pompón: bola oscura y dos coronas de pétalos encima.
    S.bulto(p, V3(t, t * 0.66, t), '#f58a16', 1, undefined, '#b8480c');
    for (const [y, q, col] of [[0.3, 2.35, '#ff9f1f'], [0.72, 1.45, '#ffc93d']]) { const m = V3(0, 1, 0.35); S.hoja(p.clone().add(V3(0, t * y, 0.01)), m, t * q, t * q, a + y, m, col, 1, null, 'margarita'); }
  }
  const lug = [];
  for (let i = -w / 2; i <= w / 2; i += 0.52) for (let k = -d / 2; k <= d / 2; k += 0.86) {
    const X = x + i + (az() - 0.5) * 0.14, Z = z + k + (az() - 0.5) * 0.12;
    if (Math.hypot(X + 28, Z - 3) < 0.9) continue; // ahí cayó un ovillo de la misión
    lug.push([X, Z]);
  }
  return instanciar(S.cerrar(), matFollaje(), lug, az, 0.9, 0.35);
}

/** Milpa: maíz alto por donde se puede caminar. */
export function crearMilpa({ x, z, w, d }) {
  const S = costal(), az = semilla(52);
  S.rama(V3(0, 0, 0), V3(0.03, 1.75, 0), 0.042, 0.022, '#a3bd55', 5, 0, 1.2, '#5f7a35', 'liso');
  for (let i = 0; i < 10; i++) {
    const a = i * 2.5, y = 0.25 + i * 0.145, d1 = V3(Math.cos(a), 0, Math.sin(a)), l = 0.85 + az() * 0.3;
    S.brizna(d1.clone().multiplyScalar(0.02).setY(y), d1.clone().multiplyScalar(0.3 * l).setY(y + 0.26), d1.clone().multiplyScalar(0.66 * l).setY(y - 0.02), 0.062, '#55833a', '#b9d765', y * 0.5, y * 1.2 + 0.3);
  }
  for (const [a, y] of [[0.6, 0.95], [3.4, 1.12]]) { S.bulto(V3(Math.cos(a) * 0.09, y, Math.sin(a) * 0.09), V3(0.065, 0.17, 0.065), '#ffd75a', 0.8, undefined, '#8fae4a'); S.brizna(V3(Math.cos(a) * 0.09, y + 0.14, Math.sin(a) * 0.09), V3(Math.cos(a) * 0.12, y + 0.22, Math.sin(a) * 0.12), V3(Math.cos(a) * 0.2, y + 0.18, Math.sin(a) * 0.2), 0.03, '#b8602a', '#e8a050', 0.8, 1.4); }
  for (let i = 0; i < 5; i++) { const a = i * 1.26; S.brizna(V3(0.03, 1.7, 0), V3(0.03 + Math.cos(a) * 0.05, 1.92, Math.sin(a) * 0.05), V3(Math.cos(a) * 0.17, 2.05, Math.sin(a) * 0.17), 0.016, '#c79a48', '#f3d98a', 1.3, 2); }
  const lug = [];
  for (let i = -w / 2; i <= w / 2; i += 0.72) for (let k = -d / 2; k <= d / 2; k += 0.95) lug.push([x + i + (az() - 0.5) * 0.2, z + k + (az() - 0.5) * 0.16]);
  return instanciar(S.cerrar(), matFollaje(), lug, az, 0.9, 0.3);
}
function instanciar(geo, material, lugares, az, base, azar) {
  const m = new THREE.InstancedMesh(geo, material, lugares.length), o = new THREE.Object3D(), c = new THREE.Color();
  lugares.forEach(([x, z], i) => { o.position.set(x, 0, z); o.rotation.y = az() * TAU; o.scale.setScalar(base + az() * azar); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setScalar(0.86 + az() * 0.14)); });
  m.castShadow = true;
  m.receiveShadow = true;
  m.frustumCulled = false;
  return recortable(m);
}

// ───────────────────────────── Piso ─────────────────────────────────────────

/** Lado del dibujo del piso: el pueblo más un margen. */
export const LADO_PISO = (ALDEA.x + 8) * 2;

const TINTE_CAMPO = [
  ['plaza', 0, 2, 15, '#a9bd5c'], ['casa', -18, 15, 11, '#a4cf5e'], ['cempa', -28, 4, 9, '#c7b552'], ['callejon', 24, 3, 12, '#c9b768'],
  ['bosque', 0, -27, 15, '#4c7f4a'], ['bosque2', -14, -30, 11, '#4a7a48'], ['bosque3', 13, -30, 9, '#4d8155'], ['raices', -26, -20, 12, '#7c8246'], ['cristal', 25, -25, 12, '#8aa2b4'],
  ['guarida', 23, 25, 13, '#6f5a86'], ['laguna', -4, 23, 9, '#8dc46a'], ['milpa', 10, 28, 6, '#a99c52'],
];
const base0 = new THREE.Color('#93b957'), aux0 = new THREE.Color();
/** Color del campo en un punto: el mismo para el piso y para las matas de pasto. */
function colorCampo(x, z, salida) {
  salida.copy(base0);
  for (const [, cx, cz, r, col] of TINTE_CAMPO) {
    const k = clamp(1.25 - Math.hypot(x - cx, z - cz) / r, 0, 1);
    if (k > 0) salida.lerp(aux0.set(col), k * k * (3 - 2 * k));
  }
  return salida;
}

/** Dibujo general del piso, visto desde arriba. Sirve también para el mapa. */
export function pintarPisoPueblo(c, w, paraMapa = false) {
  const k = w / LADO_PISO, px = (v) => (v + LADO_PISO / 2) * k, az = semilla(7);
  // Colores del campo en una imagen chica que luego se suaviza al ampliarla.
  const N = 84, chico = document.createElement('canvas');
  chico.width = chico.height = N;
  const cc = chico.getContext('2d'), im = cc.createImageData(N, N), col = new THREE.Color();
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    colorCampo(((i + 0.5) / N) * LADO_PISO - LADO_PISO / 2, ((j + 0.5) / N) * LADO_PISO - LADO_PISO / 2, col);
    col.offsetHSL(0, 0, (az() - 0.5) * 0.035);
    const h = col.getHex(), o = (j * N + i) * 4;
    im.data[o] = h >> 16; im.data[o + 1] = (h >> 8) & 255; im.data[o + 2] = h & 255; im.data[o + 3] = 255;
  }
  cc.putImageData(im, 0, 0);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(chico, 0, 0, w, w);
  if (!paraMapa) return;
  // Para el mapa: caminos, plaza, agua y casas.
  c.lineCap = c.lineJoin = 'round';
  trazarCaminos(c, px, 3 * k, '#a8794a'); trazarCaminos(c, px, 2.2 * k, '#efd29c');
  c.fillStyle = '#efd29c'; c.fillRect(px(15), px(-2.2), 18 * k, 8.4 * k);
  c.fillStyle = '#e3b98a'; c.beginPath(); c.arc(px(0), px(0), 9 * k, 0, TAU); c.fill();
  c.strokeStyle = '#a8794a'; c.lineWidth = 0.5 * k; c.stroke();
}
function trazarCaminos(c, px, ancho, estilo) {
  c.strokeStyle = estilo; c.lineWidth = ancho;
  for (const cam of CAMINOS_ALDEA) { c.beginPath(); cam.forEach(([x, z], i) => (i ? c.lineTo(px(x), px(z)) : c.moveTo(px(x), px(z)))); c.stroke(); }
}

const HOJARASCA = { jacaranda: '#a797f2', flamboyan: '#f2673a', fresno: '#cdbb52', encino: '#a5743a', oyamel: '#87592f', ahuehuete: '#a8703a', naranjo: '#fff1d0', sauce: '#c6d068', seco: '#6d4f88' };
const CLAROS_TIERRA = [[-15, 12.5, 2.6], [0, -27, 3], [-24, -21, 3], [25, -25, 3], [22, 26, 3], [9, -12, 2.6], [1.2, 22.6, 1.8], [-1, 11.6, 4], [-29.6, -4.6, 2], [-19, 16, 3.4]];
/**
 * Qué hay en cada punto del piso, calculado y no pintado: así las orillas salen
 * suaves en cualquier navegador. Devuelve dos texturas:
 *   `mascara`: empedrado, tierra (0.5 = orilla), hojas caídas y humedad.
 *   `suelo`: color de lo que cayó de los árboles y sombra de contacto.
 */
function datosDelPiso() {
  const N = 512, A = new Uint8Array(N * N * 4), sue = new Float32Array(N * N * 4), hojas = new Float32Array(N * N), agua = new Float32Array(N * N);
  const donde = (i) => ((i + 0.5) / N - 0.5) * LADO_PISO, cual = (v) => (v / LADO_PISO + 0.5) * N - 0.5;
  const caja = (x, z, cx, cz, a, b) => { const dx = Math.abs(x - cx) - a, dz = Math.abs(z - cz) - b; return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz); };
  const cafe = new THREE.Color('#8a5c33'), col = new THREE.Color();
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = donde(i), z = donde(j), o = (j * N + i) * 4;
    let d = lejosDelCamino(x, z) - 1.32;
    for (const [a, b, r] of CLAROS_TIERRA) d = Math.min(d, Math.hypot(x - a, z - b) - r);
    A[o + 1] = 255 * clamp(0.5 - d / 2.4, 0, 1);
    A[o] = 255 * clamp(0.5 - Math.min(caja(x, z, 24, 2, 9.2, 4.4), caja(x, z, -17.5, 3.5, 3.5, 4)) / 2.4, 0, 1);
    for (const [a, b, r] of [[0, -27, 13], [-15, -29, 9], [15, -29, 8], [-27, -20, 9]]) hojas[j * N + i] = Math.max(hojas[j * N + i], 0.62 * clamp(1.5 - (1.5 * Math.hypot(x - a, z - b)) / r, 0, 1));
    sue[o] = cafe.r; sue[o + 1] = cafe.g; sue[o + 2] = cafe.b;
  }
  /** Recorre los puntos a menos de `r` de (x, z). */
  const manchar = (x, z, rx, rz, f) => { for (let j = Math.max(0, Math.floor(cual(z - rz))); j <= Math.min(N - 1, cual(z + rz)); j++) for (let i = Math.max(0, Math.floor(cual(x - rx))); i <= Math.min(N - 1, cual(x + rx)); i++) f(j * N + i, donde(i) - x, donde(j) - z); };
  for (const d of DECOR_ALDEA) {
    if (d.caja) manchar(d.x, d.z, d.caja[0] + 1.3, d.caja[1] + 1.3, (q, a, b) => { const l = Math.max(0, caja(a, b, 0, 0, d.caja[0], d.caja[1])); sue[q * 4 + 3] = Math.max(sue[q * 4 + 3], Math.pow(clamp(1 - l / 1.2, 0, 1), 1.6) * 0.85); });
    else if (d.r > 0 && d.tipo !== 'laguna') { const R = d.r + 0.75; manchar(d.x, d.z, R, R, (q, a, b) => { sue[q * 4 + 3] = Math.max(sue[q * 4 + 3], Math.pow(clamp((R - Math.hypot(a, b)) / 0.85, 0, 1), 1.4) * 0.72); }); }
    if (HOJARASCA[d.tipo]) {
      const R = (d.tipo === 'ahuehuete' ? 3.6 : d.tipo === 'flamboyan' || d.tipo === 'jacaranda' ? 2.7 : 1.9) * d.tam; col.set(HOJARASCA[d.tipo]);
      manchar(d.x, d.z, R, R, (q, a, b) => { const k = clamp(1.25 - (Math.hypot(a, b) / R) * 1.25, 0, 1); if (!k) return; hojas[q] = Math.max(hojas[q], k * 0.72); for (let e = 0; e < 3; e++) sue[q * 4 + e] += ([col.r, col.g, col.b][e] - sue[q * 4 + e]) * Math.min(1, k * 2.4); });
    }
    const H = d.tipo === 'laguna' ? [4.75, 4.75, 2.3] : d.tipo === 'charco' ? [d.w, d.d, 1.5] : d.tipo === 'fuente' ? [1.4, 1.4, 1.1] : d.tipo === 'pozo' ? [0.9, 0.9, 1.2] : null;
    if (H) { const m = Math.max(H[0], H[1]) + H[2]; manchar(d.x, d.z, m, m, (q, a, b) => { const cs = Math.cos(d.rot || 0), sn = Math.sin(d.rot || 0), u = a * cs - b * sn, v = a * sn + b * cs, l = (Math.hypot(u / H[0], v / H[1]) - 1) * Math.min(H[0], H[1]); agua[q] = Math.max(agua[q], clamp(1 - l / H[2], 0, 1)); }); }
  }
  const B = new Uint8Array(N * N * 4);
  for (let q = 0; q < N * N; q++) {
    A[q * 4 + 2] = 255 * hojas[q]; A[q * 4 + 3] = 255 * agua[q];
    col.setRGB(sue[q * 4], sue[q * 4 + 1], sue[q * 4 + 2]);
    const h = col.getHex(); B[q * 4] = h >> 16; B[q * 4 + 1] = (h >> 8) & 255; B[q * 4 + 2] = h & 255; B[q * 4 + 3] = 255 * sue[q * 4 + 3];
  }
  const tex = (D, espacio) => { const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.colorSpace = espacio; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  return { mascara: tex(A, THREE.NoColorSpace), suelo: tex(B, THREE.SRGBColorSpace) };
}

/** Pinta `f` nueve veces para que el dibujo case consigo mismo por las orillas. */
const enMosaico = (c, w, x, y, r, f) => { for (const ox of [-w, 0, w]) for (const oy of [-w, 0, w]) if (x + ox > -r && x + ox < w + r && y + oy > -r && y + oy < w + r) { c.save(); c.translate(x + ox, y + oy); f(); c.restore(); } };

/** Tres dibujos en gris en una textura: pinceladas de pasto, hojas caídas y ruido suave. */
function texturaDetalle() {
  const w = 512, capas = [];
  const lona = document.createElement('canvas'); lona.width = lona.height = w;
  const c = lona.getContext('2d', { willReadFrequently: true }), az = semilla(455);
  c.fillStyle = '#969696'; c.fillRect(0, 0, w, w); c.lineCap = 'round';
  for (let i = 0; i < 1700; i++) {
    const l = 9 + az() * 17, a = -Math.PI / 2 + (az() - 0.5) * 1.2, v = 104 + Math.floor(az() * 104), g = 1.6 + az() * 2.8;
    enMosaico(c, w, az() * w, az() * w, 30, () => { c.strokeStyle = `rgba(${v},${v},${v},0.55)`; c.lineWidth = g; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a) * l * 0.4, Math.sin(a) * l * 0.7, Math.cos(a) * l, Math.sin(a) * l); c.stroke(); });
  }
  capas.push(c.getImageData(0, 0, w, w).data);
  // Cada hoja trae su «turno»: las más claras aparecen primero, así la misma textura sirve ralas o amontonadas.
  c.fillStyle = '#000'; c.fillRect(0, 0, w, w);
  for (let i = 0; i < 300; i++) {
    const v = Math.round(60 + (i / 300) * 195), l = 9 + az() * 8, a = az() * TAU;
    enMosaico(c, w, az() * w, az() * w, 20, () => { c.rotate(a); c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, -l * 0.95, l, 0); c.quadraticCurveTo(0, l * 0.95, -l, 0); c.fill(); });
  }
  capas.push(c.getImageData(0, 0, w, w).data);
  const D = new Uint8Array(w * w * 4), malla = [[4, 0.5], [8, 0.3], [16, 0.2]].map(([n, k]) => ({ n, k, v: Array.from({ length: n * n }, () => az()) }));
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
    let s = 0;
    for (const { n, k, v } of malla) { const x = (i / w) * n, y = (j / w) * n, a = Math.floor(x), b = Math.floor(y), u = (x - a) ** 2 * (3 - 2 * (x - a)), t = (y - b) ** 2 * (3 - 2 * (y - b)), q = (p, r) => v[(r % n) * n + (p % n)]; s += k * ((q(a, b) * (1 - u) + q(a + 1, b) * u) * (1 - t) + (q(a, b + 1) * (1 - u) + q(a + 1, b + 1) * u) * t); }
    const o = (j * w + i) * 4;
    D[o] = capas[0][o]; D[o + 1] = capas[1][o]; D[o + 2] = 255 * clamp((s - 0.5) * 1.5 + 0.5, 0, 1); D[o + 3] = 255;
  }
  const t = new THREE.DataTexture(D, w, w, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

/** Una piedra de adoquín con su luz, su sombra y sus lunares. Dibuja centrada en el origen. */
function adoquin(c, a, h, r, tono, az) {
  c.fillStyle = 'rgba(70,40,40,0.55)'; c.beginPath(); c.roundRect(-a / 2 + 1, -h / 2 + 3, a, h, r); c.fill();
  c.fillStyle = tono; c.beginPath(); c.roundRect(-a / 2, -h / 2, a, h, r); c.fill();
  c.save(); c.clip();
  c.fillStyle = 'rgba(120,70,60,0.2)'; c.fillRect(-a / 2, h * 0.24, a, h * 0.3);
  for (let q = 0; q < 5; q++) { c.fillStyle = az() < 0.5 ? 'rgba(110,70,60,0.16)' : 'rgba(255,248,232,0.24)'; c.beginPath(); c.ellipse((az() - 0.5) * a, (az() - 0.5) * h, a * (0.04 + az() * 0.13), h * (0.04 + az() * 0.1), az() * 3, 0, TAU); c.fill(); }
  if (az() < 0.12) { c.strokeStyle = 'rgba(80,46,40,0.4)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo((az() - 0.5) * a, -h / 2); c.lineTo((az() - 0.5) * a * 0.4, 0); c.lineTo((az() - 0.5) * a, h / 2); c.stroke(); }
  c.restore();
  c.strokeStyle = 'rgba(255,246,226,0.55)'; c.lineWidth = Math.max(1.4, h * 0.06); c.beginPath(); c.moveTo(-a / 2 + r, -h / 2 + 2); c.lineTo(a / 2 - r, -h / 2 + 2); c.stroke();
}
const TONOS_ADOQUIN = ['#e3bf98', '#d7ab84', '#ecccA6', '#c99a7c', '#dfb591', '#e8c9ab', '#cfae98', '#d99f7c', '#c4a48e', '#efd6b4'];
/** Azulejo de talavera centrado en el origen, de lado `t`. */
function azulejo(c, t, i) {
  const [fondo, flor, ojo] = [['#f4efe2', '#2a4fae', '#e9a53a'], ['#2f56b0', '#f4efe2', '#ffc94d'], ['#f4efe2', '#c8492f', '#2a4fae'], ['#e9a53a', '#f4efe2', '#2a4fae']][i % 4];
  c.fillStyle = 'rgba(60,34,36,0.6)'; c.fillRect(-t / 2, -t / 2, t, t);
  const m = t * 0.94; c.fillStyle = fondo; c.fillRect(-m / 2, -m / 2, m, m);
  c.fillStyle = flor;
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo((x * m) / 2, (y * m) / 2); c.arc((x * m) / 2, (y * m) / 2, m * 0.2, 0, TAU); c.fill(); }
  c.save(); c.beginPath(); c.rect(-m / 2, -m / 2, m, m); c.clip();
  for (let k = 0; k < 8; k++) { c.rotate(TAU / 8); c.beginPath(); c.ellipse(0, -m * 0.22, m * 0.07, m * 0.16, 0, 0, TAU); c.fill(); }
  c.restore();
  c.fillStyle = ojo; c.beginPath(); c.arc(0, 0, m * 0.1, 0, TAU); c.fill();
}

/** Lado del dibujo de la plaza, en metros. */
const LADO_PLAZA = 19.4;
/** La plaza: ruedas de adoquín, cenefas de talavera, cuatro medallones y la orilla que se come el pasto. */
function pintarPlaza(c, w) {
  const az = semilla(1810), k = w / LADO_PLAZA;
  c.clearRect(0, 0, w, w);
  c.translate(w / 2, w / 2);
  c.fillStyle = '#94694f'; c.beginPath(); c.arc(0, 0, 8.55 * k, 0, TAU); c.fill();
  const rueda1 = (r, alto, f) => { const n = f.n; for (let i = 0; i < n; i++) { c.save(); c.rotate(((i + (f.fase || 0)) / n) * TAU); c.translate(0, -r * k); f.pinta((TAU * r * k) / n, alto * k, i); c.restore(); } };
  const cenefa = (r, t, n) => rueda1(r, t, { n, pinta: (a, h, i) => { c.scale(a / h, 1); azulejo(c, h, i % 2 ? 1 : i % 4 ? 0 : 2); } });
  const filete = (r, tono, g = 0.13) => rueda1(r, g, { n: Math.round(r * 9), pinta: (a, h) => adoquin(c, a * 0.95, h, h * 0.3, tono, az) });
  let radio = 0.5;
  // Ruedas de piedra: cada una con su paso y su desfase; en la orilla faltan piedras.
  const ruedas = [];
  while (radio < 9.3) { ruedas.push(radio); radio += 0.485; }
  for (const r of ruedas) {
    const n = Math.max(6, Math.round((TAU * r) / 0.66)), veta = Math.floor(az() * 3);
    rueda1(r, 0.44, { n, fase: az(), pinta: (a, h) => {
      if (r > 8.2 && az() < (r - 8.1) * 0.62) return;
      const tono = TONOS_ADOQUIN[Math.floor(az() * 7 + veta)];
      c.rotate((az() - 0.5) * 0.05); adoquin(c, a * (0.88 + az() * 0.06), h * (0.9 + az() * 0.06), h * (0.24 + az() * 0.14), tono, az);
    } });
  }
  for (const [r, t, n] of [[2.95, 0.5, 38], [6.72, 0.46, 92]]) { filete(r - t * 0.66, '#b5563c'); cenefa(r, t, n); filete(r + t * 0.66, '#b5563c'); }
  // Cuatro medallones en los pasos, con la huella del pueblo.
  for (let i = 0; i < 4; i++) {
    c.save(); c.rotate((i * TAU) / 4); c.translate(0, 4.8 * k); c.rotate((-i * TAU) / 4);
    const R = 1.12 * k, disco = (r, t) => { c.fillStyle = t; c.beginPath(); c.arc(0, 0, r * R, 0, TAU); c.fill(); };
    disco(1.06, 'rgba(70,40,40,0.6)'); disco(1.02, '#b5563c'); disco(0.94, '#f4efe2'); disco(0.88, '#2a4fae'); disco(0.8, '#f4efe2');
    for (let j = 0; j < 16; j++) { c.save(); c.rotate((j / 16) * TAU); c.fillStyle = j % 2 ? '#e9a53a' : '#2f6fc4'; c.beginPath(); c.moveTo(0, -R * 0.78); c.quadraticCurveTo(R * 0.13, -R * 0.6, 0, -R * 0.44); c.quadraticCurveTo(-R * 0.13, -R * 0.6, 0, -R * 0.78); c.fill(); c.restore(); }
    disco(0.42, '#c8492f'); disco(0.37, '#fbf0d6');
    c.fillStyle = '#8a3b2c'; c.beginPath(); c.ellipse(0, R * 0.09, R * 0.14, R * 0.115, 0, 0, TAU); c.fill();
    for (const [x, y] of [[-0.19, -0.03], [-0.07, -0.16], [0.07, -0.16], [0.19, -0.03]]) { c.beginPath(); c.ellipse(x * R, y * R, R * 0.052, R * 0.072, x, 0, TAU); c.fill(); }
    c.restore();
  }
}

const TEJIDO = {
  // Empedrado de la calle: hiladas de piedras de distinto largo.
  piedra(c, w, az) {
    c.fillStyle = '#94694f'; c.fillRect(0, 0, w, w);
    const n = 8, t = w / n;
    for (let j = 0; j < n; j++) {
      const partes = Array.from({ length: 7 }, () => 0.75 + az() * 0.6), suma = partes.reduce((a, b) => a + b, 0);
      let x = az() * t;
      for (const p of partes) {
        const a = (p / suma) * w, cx = x + a / 2, h = t * (0.86 + az() * 0.07), tono = TONOS_ADOQUIN[Math.floor(az() * 10)], y = (j + 0.5) * t + (az() - 0.5) * 3, s = semilla(Math.floor(az() * 1e6)), giro = (az() - 0.5) * 0.04, r = t * (0.22 + az() * 0.12);
        for (const ox of [0, -w]) if (cx + ox + a / 2 > 0 && cx + ox - a / 2 < w) { c.save(); c.translate(cx + ox, y); c.rotate(giro); adoquin(c, a * 0.92, h, r, tono, ox ? semilla(5) : s); c.restore(); }
        x += a;
      }
    }
    // Pasto y musgo en algunas juntas.
    for (let i = 0; i < 60; i++) { const y = Math.round(az() * n) * t; c.fillStyle = ['rgba(116,138,62,0.75)', 'rgba(142,160,78,0.7)'][i % 2]; enMosaico(c, w, az() * w, y, 14, () => { c.beginPath(); c.ellipse(0, 0, 4 + (i % 5) * 2, 2.6, 0, 0, TAU); c.fill(); }); }
  },
  tierra(c, w, az) {
    c.fillStyle = '#d3a26c'; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 300; i++) {
      const r = 3 + az() * az() * 30, t = az() < 0.5 ? 'rgba(170,114,72,0.17)' : 'rgba(246,212,160,0.22)';
      enMosaico(c, w, az() * w, az() * w, 60, () => { c.fillStyle = t; c.beginPath(); c.ellipse(0, 0, r * 1.7, r, 0.3, 0, TAU); c.fill(); });
    }
    for (let i = 0; i < 130; i++) { const l = 6 + az() * 16, a = az() * 3; enMosaico(c, w, az() * w, az() * w, 24, () => { c.rotate(a); c.strokeStyle = 'rgba(140,88,56,0.2)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, l * 0.3, l, 0); c.stroke(); }); }
    for (let i = 0; i < 74; i++) {
      const r = 2 + az() * az() * 9, t = ['#ecccA0', '#c08f68', '#dcb48c', '#b9a08c'][i % 4];
      enMosaico(c, w, az() * w, az() * w, 14, () => { c.fillStyle = 'rgba(100,58,42,0.42)'; c.beginPath(); c.ellipse(1.5, 2.6, r, r * 0.78, 0, 0, TAU); c.fill(); c.fillStyle = t; c.beginPath(); c.ellipse(0, 0, r, r * 0.76, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,246,226,0.45)'; c.beginPath(); c.ellipse(-r * 0.25, -r * 0.3, r * 0.4, r * 0.22, 0, 0, TAU); c.fill(); });
    }
  },
};
function tejido(clase) {
  const t = lienzoTextura(512, 512, (c, w) => TEJIDO[clase](c, w, semilla(clase.length * 91)));
  t.anisotropy = 8;
  return t;
}

/** El piso completo: campo, empedrado, plaza, tierra, hojas caídas y humedad, con orillas irregulares. */
export function crearPiso() {
  const color = lienzoTextura(256, 256, (c, w) => pintarPisoPueblo(c, w));
  const plaza = lienzoTextura(1024, 1024, pintarPlaza);
  const { mascara, suelo } = datosDelPiso();
  for (const t of [color, plaza]) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  plaza.anisotropy = 8;
  const m = toon('#ffffff', { mapa: color });
  const antes = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => {
    antes(sh);
    Object.assign(sh.uniforms, { viento: VIENTO, tMascara: { value: mascara }, tSuelo: { value: suelo }, tPlaza: { value: plaza }, tDetalle: { value: texturaDetalle() }, tPiedra: { value: tejido('piedra') }, tTierra: { value: tejido('tierra') } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPiso;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPiso = (modelMatrix * vec4(position, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPiso;\nuniform float viento;\nuniform sampler2D tMascara, tSuelo, tPlaza, tDetalle, tPiedra, tTierra;')
      .replace('#include <map_fragment>', `
        vec2 uvP = clamp(vPiso / ${LADO_PISO.toFixed(1)} + 0.5, 0.0, 1.0);
        vec4 det = texture2D(tDetalle, vPiso * 0.31);
        vec4 det2 = texture2D(tDetalle, vPiso.yx * 0.083 + 0.37);
        float mancha = texture2D(tDetalle, vPiso * 0.037 + 0.61).b;
        // Las orillas se tuercen con el ruido: nada acaba en línea recta.
        vec4 mas = texture2D(tMascara, uvP + (vec2(det2.b, texture2D(tDetalle, vPiso * 0.083).b) - 0.5) * 0.017);
        vec4 caido = texture2D(tSuelo, uvP);
        float grano = det.r * 0.68 + det2.r * 0.32;
        // Pasto: parches más secos y más tiernos, y tréboles en los tiernos.
        vec3 piso = texture2D(map, vec2(uvP.x, 1.0 - uvP.y)).rgb * (0.5 + grano * 0.8);
        piso *= mix(vec3(0.78, 0.92, 0.80), vec3(1.20, 1.08, 0.84), smoothstep(0.3, 0.72, mancha));
        float trebol = texture2D(tDetalle, vPiso.yx * 0.62).g * smoothstep(0.56, 0.4, mancha) * (1.0 - mas.b);
        piso *= 1.0 + (smoothstep(0.55, 0.6, trebol) - 0.35 * smoothstep(0.3, 0.5, trebol)) * 0.26;
        // Tierra: orilla húmeda y oscura donde el pasto se asoma; al centro, clara de tanto pisarla.
        vec3 tierra = texture2D(tTierra, vPiso * 0.21).rgb;
        tierra *= mix(0.86, 1.1, smoothstep(0.5, 0.95, mas.g + (det2.b - 0.5) * 0.3)) * (0.9 + 0.2 * mancha);
        float kt = mas.g + (det.r - 0.6) * 0.42 + (det.b - 0.5) * 0.14;
        piso *= 1.0 - 0.3 * smoothstep(0.32, 0.46, kt);
        piso = mix(piso, tierra * vec3(0.7, 0.64, 0.6), smoothstep(0.45, 0.49, kt));
        piso = mix(piso, tierra, smoothstep(0.5, 0.62, kt));
        // Hojas y pétalos caídos: más juntos al pie de su árbol.
        float densidad = mas.b * (1.0 - 0.55 * smoothstep(0.5, 0.7, kt));
        piso = mix(piso, piso * vec3(0.72, 0.62, 0.52), densidad * 0.75);
        for (int i = 0; i < 2; i++) {
          float hoja = texture2D(tDetalle, i == 0 ? vPiso * 0.24 : vPiso.yx * 0.33 + 0.43).g;
          float sale = smoothstep(1.0 - densidad, 1.02 - densidad, hoja);
          piso = mix(piso, caido.rgb * (0.62 + 0.66 * fract(hoja * 6.3)), sale * 0.9);
        }
        // Calle y atrio.
        vec3 piedra = texture2D(tPiedra, vPiso * 0.24).rgb * mix(vec3(0.86, 0.88, 0.94), vec3(1.1, 1.04, 0.97), smoothstep(0.3, 0.7, det2.b));
        float kp = mas.r + (det.r - 0.6) * 0.2;
        piso = mix(piso, piso * 0.6, smoothstep(0.38, 0.47, kp));
        piso = mix(piso, piedra, smoothstep(0.48, 0.52, kp));
        // Plaza.
        vec4 plaza = texture2D(tPlaza, vec2(vPiso.x, -vPiso.y) / ${LADO_PLAZA.toFixed(1)} + 0.5);
        plaza.rgb *= mix(vec3(0.9, 0.91, 0.96), vec3(1.07, 1.03, 0.98), smoothstep(0.3, 0.7, det2.b));
        piso = mix(piso, plaza.rgb, smoothstep(0.3, 0.7, plaza.a));
        // Junto al agua todo se oscurece y se asoma la arena mojada.
        float moja = mas.a + (det.b - 0.5) * 0.22;
        piso = mix(piso, vec3(0.50, 0.36, 0.20) * (0.55 + 0.7 * det.r), smoothstep(0.62, 0.8, moja) * (1.0 - smoothstep(0.4, 0.6, mas.r)) * (1.0 - plaza.a));
        piso *= mix(vec3(1.0), vec3(0.66, 0.72, 0.8), smoothstep(0.25, 0.85, moja));
        // Bajo el bosque, manchas de sol que se cuelan entre las ramas.
        float sol = smoothstep(0.6, 0.7, texture2D(tDetalle, vPiso * 0.115 + vec2(sin(viento * 0.35), cos(viento * 0.27)) * 0.012).b) * smoothstep(0.2, 0.5, mas.b);
        piso *= 1.0 + vec3(0.75, 0.6, 0.25) * sol;
        // Sombra de contacto al pie de casas, troncos y piedras.
        diffuseColor.rgb *= piso * mix(vec3(1.0), vec3(0.42, 0.36, 0.5), caido.a);`);
  };
  m.customProgramCacheKey = () => 'piso-pueblo';
  const malla = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), m);
  malla.rotation.x = -Math.PI / 2;
  malla.receiveShadow = true;
  return malla;
}

// ───────────────────────────── Agua ─────────────────────────────────────────

/** Agua de caricatura: color por profundidad, red de sol, cielo reflejado, espuma en la orilla y, si se piden, `peces`. */
export function crearAgua(rx, rz, { hondo = '#1f7f9c', bajo = '#63d0c4', espuma = '#f1fff6', onda = 0.13, semillaAgua = 1, peces = 0 } = {}) {
  const az = semilla(semillaAgua * 13), n = 48, f = new THREE.Shape();
  const fases = [az() * 6, az() * 6];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU, r = 1 + Math.sin(a * 3 + fases[0]) * onda * 0.5 + Math.sin(a * 5 + fases[1]) * onda * 0.3;
    if (i) f.lineTo(Math.cos(a) * r, Math.sin(a) * r); else f.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ShapeGeometry(f, 8);
  const m = new THREE.ShaderMaterial({
    defines: { PECES: peces },
    uniforms: { viento: VIENTO, hondo: { value: new THREE.Color(hondo) }, bajo: { value: new THREE.Color(bajo) }, espuma: { value: new THREE.Color(espuma) }, onda: { value: onda }, fases: { value: new THREE.Vector2(...fases) }, medida: { value: new THREE.Vector2(rx, rz) } },
    vertexShader: 'varying vec2 vP; varying vec3 vVe; void main(){ vP = position.xy; vec4 w = modelMatrix * vec4(position, 1.0); vVe = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `
      uniform float viento, onda; uniform vec3 hondo, bajo, espuma; uniform vec2 fases, medida; varying vec2 vP; varying vec3 vVe;
      // Celdas redondeadas: la red de luz que hace el sol en el agua.
      float celdas(vec2 p){ vec2 i = floor(p), f = fract(p); float d = 1.0, d2 = 1.0; for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){ vec2 g = vec2(x,y); vec2 o = fract(sin(vec2(dot(i+g,vec2(127.1,311.7)),dot(i+g,vec2(269.5,183.3))))*43758.5); o = 0.5 + 0.42*sin(viento*0.8 + 6.283*o); float q = length(g+o-f); if (q < d) { d2 = d; d = q; } else if (q < d2) d2 = q; } return d2 - d; }
      void main(){
        float a = atan(vP.y, vP.x);
        float orilla = 1.0 + (sin(a*3.0+fases.x)*onda*0.5 + sin(a*5.0+fases.y)*onda*0.3) * smoothstep(0.2, 0.75, length(vP));
        float d = (orilla - length(vP)) * min(medida.x, medida.y);
        vec2 q = vP * medida;
        vec2 meneo = vec2(sin(q.y*2.1 + viento*1.1), cos(q.x*1.8 - viento*0.9));
        vec3 c = mix(bajo, hondo, smoothstep(0.1, 2.4, d + meneo.x*0.12));
        // Fondo: la orilla baja deja ver la arena.
        c = mix(c, mix(bajo, vec3(0.75, 0.62, 0.36), 0.42), smoothstep(0.75, 0.15, d));
        #if PECES > 0
        // Pececitos: nadan en óvalos, con la cola que colea. Primero su sombra en el fondo.
        for (int i = 0; i < PECES; i++) {
          float k = float(i), r = 1.1 + 0.42 * k, s = mod(k, 2.0) < 0.5 ? 1.0 : -1.0, w = s * (0.34 - 0.03 * k), t = viento * w + k * 2.3;
          vec2 centro = vec2(cos(t) * r, sin(t) * r * 0.72) + 0.4 * vec2(sin(k * 5.0), cos(k * 3.0)), rumbo = normalize(vec2(-sin(t), cos(t) * 0.72) * s);
          for (int sombra = 1; sombra >= 0; sombra--) {
            vec2 e = q - centro - (sombra == 1 ? vec2(0.12, -0.2) : vec2(0.0));
            vec2 u = vec2(dot(e, rumbo), dot(e, vec2(-rumbo.y, rumbo.x)));
            u.y += sin(u.x * 7.0 + viento * 7.0 + k) * 0.045 * smoothstep(0.15, -0.35, u.x);
            float cuerpo = length(vec2(u.x / 0.27, u.y / 0.1)) - 1.0;
            float cola = max(abs(u.y) - 0.1 * smoothstep(-0.16, -0.42, u.x), max(u.x + 0.18, -0.42 - u.x)) * 8.0;
            float pez = smoothstep(0.12, -0.05, min(cuerpo, cola));
            vec3 piel = mod(k, 3.0) < 0.5 ? vec3(1.0, 0.33, 0.06) : mod(k, 3.0) < 1.5 ? vec3(1.0, 0.92, 0.8) : vec3(1.0, 0.62, 0.12);
            piel = mix(piel, vec3(1.0, 0.28, 0.05), smoothstep(0.02, -0.02, length(u - vec2(0.05, 0.02)) - 0.07) * step(0.5, mod(k, 3.0)));
            c = sombra == 1 ? mix(c, hondo * 0.45, pez * 0.5) : mix(c, piel, pez * 0.86);
          }
        }
        #endif
        float red = smoothstep(0.075, 0.0, celdas(q*0.95 + 0.25*sin(q.yx*2.3 + viento*0.6))) * (0.45 + 0.55*sin(q.x*0.9 + q.y*1.3 + viento*0.5));
        c = mix(c, mix(bajo, espuma, 0.55), clamp(red, 0.0, 1.0) * 0.5);
        // Cielo dorado reflejado en franjas que se mecen, y chispas de sol.
        float raso = 1.0 - normalize(vVe).y;
        float franja = smoothstep(0.35, 1.0, sin(q.y*5.2 + meneo.x*0.8 + sin(q.x*1.3 + viento*0.4)*1.6)) * smoothstep(-0.1, 0.9, sin(q.x*0.8 + q.y*0.55 + viento*0.17));
        c = mix(c, mix(espuma, vec3(1.0, 0.84, 0.6), 0.6), franja * (0.12 + raso * 0.45) * smoothstep(0.3, 1.2, d));
        vec2 g = floor(q * 3.2); float suerte = fract(sin(dot(g, vec2(41.3, 289.1))) * 43758.5);
        c += espuma * smoothstep(0.985, 1.0, sin(viento * 1.6 + suerte * 40.0)) * step(0.72, suerte) * smoothstep(0.34, 0.05, length(fract(q * 3.2) - 0.5)) * 0.8 * smoothstep(0.3, 0.8, d);
        float borde = smoothstep(0.15, 0.1, d + sin(a*22.0 + viento*1.3)*0.035 + sin(a*47.0 - viento)*0.02) + smoothstep(0.045, 0.0, abs(d - 0.36 - sin(viento*0.9 + a*2.0)*0.09)) * 0.5;
        c = mix(c, espuma, clamp(borde, 0.0, 1.0));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const o = new THREE.Mesh(geo, m);
  o.scale.set(rx, rz, 1);
  o.rotation.x = -Math.PI / 2;
  return o;
}

/** Velo de los portales: remolino de luz. */
export function crearVelo() {
  const m = new THREE.ShaderMaterial({
    uniforms: { viento: VIENTO, abierto: { value: 1 }, tono: { value: new THREE.Color('#9b4be0') } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float viento, abierto; uniform vec3 tono; varying vec2 vP;
      void main(){ float r = length(vP), a = atan(vP.y, vP.x);
        float b = sin(a*3.0 + r*9.0 - viento*2.6)*0.5+0.5, b2 = sin(a*5.0 - r*13.0 + viento*1.7)*0.5+0.5;
        float hilo = smoothstep(0.72, 0.95, b) + smoothstep(0.8, 0.98, b2)*0.6;
        vec3 c = mix(tono*0.28, tono, smoothstep(1.0, 0.1, r)) + hilo*mix(vec3(0.35,0.55,0.95), vec3(1.0,0.75,1.0), b2)*1.1 + smoothstep(0.35, 0.0, r)*vec3(1.2,1.0,1.4);
        gl_FragColor = vec4(mix(tono*0.12, c, abierto), smoothstep(1.0, 0.94, r)*mix(0.75, 0.95, abierto));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(new THREE.CircleGeometry(1, 48), m);
}

/** Cerros que cierran el horizonte, con laderas de pasto y arbolitos lejanos pintados. */
export function crearCerros() {
  const az = semilla(404), P = [], C = [], U = [], I = [], c = new THREE.Color(), media = new THREE.SphereGeometry(1, 18, 7, 0, TAU, 0, Math.PI * 0.5), G = media.attributes.position;
  for (const [r, tono, n, alto] of [[50, '#6fa564', 26, 7], [64, '#86b3a6', 22, 13]]) for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + az() * 0.1, h = alto * (0.6 + az() * 0.7), sx = 8 + az() * 5, sz = 8 + az() * 5, X = Math.cos(a) * r, Z = Math.sin(a) * r, b = P.length / 3, propio = mezclaColor(tono, '#d2cf88', az() * 0.35), fase = az() * 9;
    for (let k = 0; k < G.count; k++) {
      const x = G.getX(k), y = G.getY(k), z = G.getZ(k), q = 1 + 0.07 * Math.sin(x * 5 + fase) * Math.cos(z * 4 + fase);
      P.push(X + x * sx * q, -1.5 + y * h * q, Z + z * sz * q); U.push((X + x * sx) * 0.11, (Z + z * sz) * 0.11 + y * h * 0.1);
      c.copy(propio).multiplyScalar(0.74 + y * 0.34); C.push(c.r, c.g, c.b);
    }
    for (let k = 0; k < media.index.count; k++) I.push(b + media.index.getX(k));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setIndex(I); geo.computeVertexNormals();
  const mat = toon('#ffffff', { mapa: lienzoTextura(256, 256, (l, w) => {
    const q = semilla(88); l.fillStyle = '#d6d6d6'; l.fillRect(0, 0, w, w);
    for (let i = 0; i < 260; i++) { const v = 170 + Math.floor(q() * 85), e = 5 + q() * 9; enMosaico(l, w, q() * w, q() * w, 16, () => { l.strokeStyle = `rgba(${v},${v},${v},0.6)`; l.lineWidth = 3; l.lineCap = 'round'; l.beginPath(); l.moveTo(0, 0); l.lineTo(e * 0.3, -e); l.stroke(); }); }
    for (let i = 0; i < 26; i++) { const e = 7 + q() * 7; enMosaico(l, w, q() * w, q() * w, 30, () => { l.fillStyle = 'rgba(70,90,90,0.45)'; l.beginPath(); l.ellipse(3, 4, e * 1.1, e * 0.8, 0, 0, TAU); l.fill(); l.fillStyle = '#9db09a'; l.beginPath(); l.arc(0, 0, e, 0, TAU); l.fill(); l.fillStyle = '#c3d3b2'; l.beginPath(); l.arc(-e * 0.25, -e * 0.3, e * 0.55, 0, TAU); l.fill(); }); }
  }) });
  mat.vertexColors = true;
  const m = new THREE.Mesh(geo, mat), g = new THREE.Group();
  m.frustumCulled = false;
  g.add(m);
  return g;
}

/** Mapa del pueblo visto desde arriba: minimapa y mapa grande del diario. */
export function dibujarMapaPueblo(c, w) {
  pintarPisoPueblo(c, w, true);
  const k = w / LADO_PISO, px = (v) => (v + LADO_PISO / 2) * k;
  const punto = (x, z, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(px(x), px(z), r * k, 0, TAU); c.fill(); };
  const COPAS = { oyamel: '#2f6a48', encino: '#3f7a45', fresno: '#5b9440', jacaranda: '#9a92e6', flamboyan: '#e8663a', naranjo: '#4f9a42', sauce: '#8ab54c', ahuehuete: '#4a6f3c', seco: '#5a4a6c', nopal: '#5fa35a' };
  for (const d of DECOR_ALDEA) {
    if (d.tipo === 'laguna') { punto(d.x, d.z, d.r + 0.4, '#e8d9a8'); punto(d.x, d.z, d.r, '#3fa9bd'); }
    else if (d.tipo === 'charco') punto(d.x, d.z, d.d, '#8a4dd0');
    else if (d.tipo === 'cempasuchil') { c.fillStyle = '#f59a25'; c.fillRect(px(d.x - d.w / 2), px(d.z - d.d / 2), d.w * k, d.d * k); }
    else if (d.tipo === 'milpa') { c.fillStyle = '#a8bf4a'; c.fillRect(px(d.x - d.w / 2), px(d.z - d.d / 2), d.w * k, d.d * k); }
    else if (d.tipo === 'cristal') punto(d.x, d.z, 0.9 * d.tam, '#cfe0ff');
    else if (COPAS[d.tipo]) { punto(d.x + 0.2, d.z + 0.3, 1.15 * d.tam, 'rgba(30,40,40,0.35)'); punto(d.x, d.z, 1.1 * d.tam, COPAS[d.tipo]); }
  }
  for (const d of DECOR_ALDEA) {
    if (d.caja) {
      const [a, b] = d.caja, col = { casa: d.color, alcaldia: '#e8927c', iglesia: '#fbe3bd', casaAbuelita: '#4fb3a8', puesto: '#e2574c' }[d.tipo] || '#c96f4a';
      c.fillStyle = 'rgba(40,24,30,0.45)'; c.fillRect(px(d.x - a) + k * 0.3, px(d.z - b) + k * 0.4, a * 2 * k, b * 2 * k);
      c.fillStyle = d.tipo === 'iglesia' || d.tipo === 'puesto' ? col : '#c96f4a'; c.fillRect(px(d.x - a), px(d.z - b), a * 2 * k, b * 1.2 * k);
      c.fillStyle = col; c.fillRect(px(d.x - a), px(d.z + b * 0.2), a * 2 * k, b * 0.8 * k);
    } else if (d.tipo === 'kiosco') { punto(0, 0, 2.6, '#8a3f2a'); punto(0, 0, 2.2, '#d9703f'); punto(0, 0, 0.6, '#fdf6e6'); }
    else if (d.tipo === 'molino') { punto(d.x, d.z, 1.4, '#fbe9cb'); punto(d.x, d.z, 0.8, '#b0452f'); }
    else if (d.tipo === 'fuente') { punto(d.x, d.z, 1.4, '#fdf6e6'); punto(d.x, d.z, 1.1, '#3fb3c8'); }
  }
}
