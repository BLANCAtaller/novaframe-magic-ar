/**
 * Arte del Bosque Hondo: árboles viejísimos con musgo, luz verde y dorada entre
 * las copas, un arroyo con corriente y, al fondo, el Árbol Hueco.
 *
 * Casi todo comparte UN material (`matHondo`): color por vértice, un pliego de
 * dibujos (hojas, agujas, helechos, tejido), musgo que crece solo donde la cara
 * mira hacia arriba, viento y recorte de copas alrededor del héroe. Por eso las
 * piezas se pueden fundir o repetir (InstancedMesh) sin sumar mallas.
 *
 * Atributo `dato` de cada vértice: x = cuánto se mece; y = clase (0 sólido,
 * 0.5 sólido de copa que se desvanece, 1 hoja que se desvanece, 2 dibujo fijo);
 * z = musgo; w = brillo propio.
 */

import * as THREE from 'three';
import { TAU, semilla, clamp } from './datos.js';
import { toon, lienzoTextura } from './modelos.js';
import { VIENTO } from './pueblo-natura.js';

const PI_HONDO = Math.PI, LADO_HONDO = 96, AGUA_HONDO = -0.17;
const SOL_HONDO = [-11, 17, 6.5];
const vHondo = (x, y, z) => new THREE.Vector3(x, y, z);
const pasoHondo = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const colorHondo = (c) => (c.isColor ? c : new THREE.Color(c));
const mezclaHondo = (a, b, k) => colorHondo(a).clone().lerp(colorHondo(b), clamp(k, 0, 1));

/** Tono de cada zona: tiñe piso, pasto y árboles para que cada una tenga su carácter. */
const TONO_HONDO = {
  claro: ['#98c24e', '#fff6c8', 11], penas: ['#5f8aa4', '#c4dcff', 12], colmenar: ['#a5a83c', '#ffe79a', 11.5], arroyo: ['#4f9468', '#e0ffe6', 9],
  cueva: ['#6e7a3c', '#ffdca8', 11], anillo: ['#2f7a6c', '#b4f2e2', 12], hueco: ['#5b8238', '#ffedb0', 13],
};
const BASE_HONDO = '#4d8040';

// ───────────────────────────── Texturas ─────────────────────────────────────

/** Cuatro ruidos suaves que se repiten sin costura (uno por canal). */
function ruidoHondo() {
  const N = 128, d = new Uint8Array(N * N * 4);
  for (let c = 0; c < 4; c++) {
    const suma = new Float32Array(N * N), az = semilla(501 + c * 7);
    for (const [celdas, peso] of [[4, 0.5], [8, 0.28], [16, 0.15], [32, 0.07]]) {
      const g = Float32Array.from({ length: celdas * celdas }, () => az()), t = N / celdas;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const x = i / t, y = j / t, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
        const x1 = (x0 + 1) % celdas, y1 = (y0 + 1) % celdas, a = g[y0 * celdas + x0], b = g[y0 * celdas + x1], e = g[y1 * celdas + x0], f = g[y1 * celdas + x1];
        suma[j * N + i] += peso * (a + (b - a) * u + (e - a) * v + (a - b - e + f) * u * v);
      }
    }
    let lo = 1, hi = 0;
    for (const s of suma) { lo = Math.min(lo, s); hi = Math.max(hi, s); }
    for (let i = 0; i < N * N; i++) d[i * 4 + c] = Math.round((255 * (suma[i] - lo)) / (hi - lo));
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

const CELDA_HONDO = { hoja: 0, aguja: 1, fronda: 2, heno: 3, encino: 4, tejido: 5, telarana: 6, ala: 7, bufanda: 8, runa: 9, luna: 10, blanco: 15 };
/** Pliego de dibujos: 4 × 4 celdas. En gris claro lo que toma color del vértice. */
function pliegoHondo() {
  const T = 1024, t = T / 4, az = semilla(88);
  const gris = (a, b) => { const v = Math.round(255 * (a + az() * (b - a))); return `rgb(${v},${v},${v})`; };
  const hojas = (c, capas, n, largo, gordo, punta) => {
    for (let capa = 0; capa < capas; capa++) for (let i = 0; i < n; i++) {
      const a = az() * TAU, r = Math.sqrt(az()) * t * (0.39 - capa * 0.05), l = t * (largo + az() * largo * 0.45), g = l * gordo;
      c.save(); c.translate(t / 2 + Math.cos(a) * r, t / 2 + Math.sin(a) * r); c.rotate(a + (az() - 0.5) * 1.5);
      c.fillStyle = gris(0.42 + capa * 0.2, 0.62 + capa * 0.18);
      c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(-l * punta, -g * 1.8, l, 0); c.quadraticCurveTo(-l * punta, g * 1.8, -l, 0); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-l * 0.8, 0); c.lineTo(l * 0.8, 0); c.stroke();
      c.restore();
    }
  };
  const PINTA = {
    hoja: (c) => hojas(c, 3, 34, 0.085, 0.5, 0.2),
    encino: (c) => hojas(c, 3, 52, 0.058, 0.72, 0),
    aguja(c) {
      c.lineCap = 'round';
      for (let i = 0; i < 170; i++) {
        const k = az(), x = t * (0.07 + k * 0.82), l = t * 0.38 * (1 - k * 0.7) * (0.65 + az() * 0.4);
        c.strokeStyle = gris(0.45 + k * 0.25, 0.75 + k * 0.25); c.lineWidth = 6.5;
        c.beginPath(); c.moveTo(x, t / 2); c.lineTo(Math.min(t * 0.95, x + l * 0.7), t / 2 + (i % 2 ? 1 : -1) * l); c.stroke();
      }
    },
    fronda(c) {
      c.strokeStyle = gris(0.5, 0.6); c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(t * 0.05, t / 2); c.lineTo(t * 0.95, t / 2); c.stroke();
      for (let i = 0; i < 17; i++) for (const s of [-1, 1]) {
        const k = i / 16, x = t * (0.08 + k * 0.84), l = t * 0.4 * Math.sin(PI_HONDO * Math.pow(0.12 + k * 0.86, 0.8)) + 4;
        c.save(); c.translate(x, t / 2); c.rotate(s * (1.2 - k * 0.45)); c.fillStyle = gris(0.62 + k * 0.2, 0.8 + k * 0.2);
        c.beginPath(); c.moveTo(0, -6.5); c.quadraticCurveTo(l * 0.7, -7.5, l, 0); c.quadraticCurveTo(l * 0.7, 7.5, 0, 6.5); c.fill(); c.restore();
      }
    },
    heno(c) {
      for (let i = 0; i < 9; i++) {
        const x = t * (0.1 + i * 0.1), l = t * (0.5 + az() * 0.42);
        for (let y = 5; y < l; y += 9) for (const s of [-1, 1]) { c.fillStyle = gris(0.55, 1); c.beginPath(); c.ellipse(x + s * 5 * (1.2 - y / l) + Math.sin(y * 0.04 + i) * 6, y + 6, 5.5 * (1.2 - (y / l) * 0.7), 9, -s * 0.5, 0, TAU); c.fill(); }
      }
    },
    tejido(c) { // punto de media en franjas cálidas
      const tonos = ['#c8463a', '#c8463a', '#f0dcb4', '#e39a35', '#e39a35', '#f0dcb4', '#2f8a7c', '#2f8a7c'], n = 8, p = t / n;
      for (let j = 0; j < 16; j++) for (let i = 0; i < n; i++) {
        const y = j * (t / 16), x = i * p, base = tonos[Math.floor(j / 2)];
        c.fillStyle = base; c.fillRect(x, y, p + 1, t / 16 + 1);
        for (const s of [-1, 1]) {
          c.strokeStyle = 'rgba(40,14,20,0.4)'; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + p / 2 + s * p * 0.38, y - 1); c.lineTo(x + p / 2 + s * p * 0.08, y + 15); c.stroke();
          c.strokeStyle = base; c.lineWidth = 8; c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 2.5; c.stroke();
        }
      }
    },
    bufanda(c) { // la misma lana en rojo y crema, para la bufanda del árbol
      for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) {
        const q = t / 12, base = i % 6 < 3 ? '#cf4636' : '#f6e3bb';
        c.fillStyle = base; c.fillRect(i * q, j * q, q + 1, q + 1);
        for (const s of [-1, 1]) { c.strokeStyle = 'rgba(50,14,20,0.34)'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(i * q + q / 2 + s * 7, j * q + 1); c.lineTo(i * q + q / 2 + s * 2, j * q + q - 3); c.stroke(); c.strokeStyle = base; c.lineWidth = 5; c.stroke(); }
      }
    },
    telarana(c) {
      c.strokeStyle = '#f4fff8'; c.lineWidth = 3;
      for (let i = 0; i < 9; i++) { const a = (i / 8) * (PI_HONDO / 2); c.beginPath(); c.moveTo(10, 10); c.lineTo(10 + Math.cos(a) * t * 0.88, 10 + Math.sin(a) * t * 0.88); c.stroke(); }
      for (let r = 1; r < 7; r++) for (let i = 0; i < 8; i++) {
        const a = (i / 8) * (PI_HONDO / 2), b = ((i + 1) / 8) * (PI_HONDO / 2), R = (r / 7) * t * 0.88, m = (a + b) / 2;
        c.beginPath(); c.moveTo(10 + Math.cos(a) * R, 10 + Math.sin(a) * R); c.quadraticCurveTo(10 + Math.cos(m) * R * 0.86, 10 + Math.sin(m) * R * 0.86, 10 + Math.cos(b) * R, 10 + Math.sin(b) * R); c.stroke();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(10 + Math.cos(a) * R, 10 + Math.sin(a) * R, 5, 0, TAU); c.fill();
      }
    },
    ala(c) {
      c.fillStyle = '#5a4030'; c.beginPath(); c.ellipse(t * 0.52, t * 0.34, t * 0.42, t * 0.26, -0.35, 0, TAU); c.ellipse(t * 0.42, t * 0.7, t * 0.3, t * 0.22, 0.5, 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(t * 0.5, t * 0.35, t * 0.34, t * 0.19, -0.35, 0, TAU); c.fill(); c.beginPath(); c.ellipse(t * 0.41, t * 0.69, t * 0.22, t * 0.15, 0.5, 0, TAU); c.fill();
      c.fillStyle = '#5a4030'; c.beginPath(); c.arc(t * 0.66, t * 0.3, t * 0.05, 0, TAU); c.fill();
    },
    runa(c) { // espiral, hongo y aguja de tejer
      c.strokeStyle = '#fff'; c.lineWidth = 11; c.lineCap = c.lineJoin = 'round';
      c.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.36, r = 5 + i * 1.15; c.lineTo(t * 0.5 + Math.cos(a) * r, t * 0.27 + Math.sin(a) * r); } c.stroke();
      c.beginPath(); c.arc(t * 0.26, t * 0.68, t * 0.12, PI_HONDO, 0); c.closePath(); c.moveTo(t * 0.26, t * 0.68); c.lineTo(t * 0.26, t * 0.83); c.stroke();
      c.beginPath(); c.moveTo(t * 0.52, t * 0.88); c.lineTo(t * 0.8, t * 0.56); c.moveTo(t * 0.56, t * 0.58); c.lineTo(t * 0.84, t * 0.86); c.stroke();
    },
    luna(c) {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(t * 0.5, t * 0.5, t * 0.36, 0, TAU); c.fill();
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(t * 0.64, t * 0.42, t * 0.31, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#fff'; for (const [x, y, r] of [[0.7, 0.36, 0.05], [0.82, 0.6, 0.035], [0.6, 0.55, 0.028]]) { c.beginPath(); c.arc(t * x, t * y, t * r, 0, TAU); c.fill(); }
    },
    blanco(c) { c.fillStyle = '#fff'; c.fillRect(0, 0, t, t); },
  };
  const tex = lienzoTextura(T, T, (c) => {
    for (const [k, i] of Object.entries(CELDA_HONDO)) {
      c.save(); c.translate((i % 4) * t, Math.floor(i / 4) * t); c.beginPath(); c.rect(0, 0, t, t); c.clip(); PINTA[k](c); c.restore();
    }
  });
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}
/** Esquina y tamaño de una celda del pliego, con margen para que no se cuele la vecina. */
function uvHondo(k, u, v) {
  const i = CELDA_HONDO[k], m = 0.012;
  return [((i % 4) + m + u * (1 - 2 * m)) / 4, 1 - (Math.floor(i / 4) + 1 - (m + v * (1 - 2 * m))) / 4];
}

const SUELOS_HONDO = {
  pasto(c, w, az, vuelta) {
    c.fillStyle = '#8c8c8c'; c.fillRect(0, 0, w, w); c.lineCap = 'round';
    for (let i = 0; i < 950; i++) {
      const x = az() * w, y = az() * w, l = 9 + az() * 17, a = -PI_HONDO / 2 + (az() - 0.5) * 1.5, v = 92 + Math.floor(az() * 110);
      c.strokeStyle = `rgba(${v},${v},${v},0.6)`; c.lineWidth = 2 + az() * 3;
      vuelta(x, y, l, (X, Y) => { c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); c.stroke(); });
    }
  },
  tierra(c, w, az, vuelta) {
    c.fillStyle = '#8a6240'; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 230; i++) { const x = az() * w, y = az() * w, r = 4 + az() * az() * 26; c.fillStyle = az() < 0.5 ? 'rgba(84,54,36,0.24)' : 'rgba(190,146,96,0.2)'; vuelta(x, y, r * 2, (X, Y) => { c.beginPath(); c.ellipse(X, Y, r * 1.6, r, 0.3, 0, TAU); c.fill(); }); }
    for (let i = 0; i < 60; i++) {
      const x = az() * w, y = az() * w, r = 3 + az() * 8, g = az() * 3, tono = ['#a99a80', '#8d8068', '#b39f7c', '#7d8462'][i % 4];
      vuelta(x, y, r + 6, (X, Y) => { c.fillStyle = 'rgba(44,28,22,0.5)'; c.beginPath(); c.ellipse(X + 1, Y + 3, r, r * 0.75, g, 0, TAU); c.fill(); c.fillStyle = tono; c.beginPath(); c.ellipse(X, Y, r, r * 0.75, g, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,250,220,0.22)'; c.beginPath(); c.ellipse(X - 1, Y - r * 0.25, r * 0.6, r * 0.3, g, 0, TAU); c.fill(); });
    }
    SUELOS_HONDO.regadas(c, w, az, vuelta, 26, 0.75);
  },
  hojas(c, w, az, vuelta) { c.fillStyle = '#4a3420'; c.fillRect(0, 0, w, w); SUELOS_HONDO.regadas(c, w, az, vuelta, 480, 1); },
  regadas(c, w, az, vuelta, n, alfa) {
    const tonos = ['#7a4f28', '#95632c', '#6a4526', '#b5803a', '#5c4a28', '#8a7434', '#a4562c', '#77803a'];
    for (let i = 0; i < n; i++) {
      const x = az() * w, y = az() * w, l = 11 + az() * 11, a = az() * TAU, tono = tonos[Math.floor(az() * 8)];
      vuelta(x, y, l * 1.3, (X, Y) => {
        c.save(); c.translate(X, Y); c.rotate(a); c.globalAlpha = alfa;
        c.fillStyle = 'rgba(24,14,14,0.5)'; c.beginPath(); c.moveTo(-l, 4); c.quadraticCurveTo(0, -l * 0.7 + 4, l, 4); c.quadraticCurveTo(0, l * 0.7 + 4, -l, 4); c.fill();
        c.fillStyle = tono; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, -l * 0.8, l, 0); c.quadraticCurveTo(0, l * 0.8, -l, 0); c.fill();
        c.strokeStyle = 'rgba(255,220,150,0.3)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-l, 0); c.lineTo(l, 0); c.stroke(); c.restore();
      });
    }
  },
};
function sueloHondo(clase) {
  const t = lienzoTextura(512, 512, (c, w) => SUELOS_HONDO[clase](c, w, semilla(clase.length * 37), (x, y, r, dibuja) => {
    for (const ox of x < r ? [0, w] : x > w - r ? [0, -w] : [0]) for (const oy of y < r ? [0, w] : y > w - r ? [0, -w] : [0]) dibuja(x + ox, y + oy);
  }));
  if (clase === 'pasto') t.colorSpace = THREE.NoColorSpace;
  return t;
}

// ───────────────────────────── Medidas del terreno ──────────────────────────

function lejosHondo(linea, x, z) {
  let m = 1e9;
  for (let i = 1; i < linea.length; i++) {
    const [ax, az] = linea[i - 1], vx = linea[i][0] - ax, vz = linea[i][1] - az, k = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1), 0, 1);
    const a = x - ax - vx * k, b = z - az - vz * k;
    m = Math.min(m, a * a + b * b);
  }
  return Math.sqrt(m);
}
/** Todo lo que se necesita saber de un punto: camino, río, claros y tono de la zona. */
function terrenoHondo(mapa) {
  const curva = new THREE.CatmullRomCurve3([[-60, 7], ...mapa.rio.puntos, [60, 4]].map(([x, z]) => vHondo(x, 0, z)), false, 'centripetal');
  const cauce = curva.getSpacedPoints(110).map((p) => [p.x, p.z]);
  const plazas = [[0, 26.6, 3], [0, -20.6, 3.4], [0, -25, 2.6], [25.4, -12.4, 2.7], [21.4, -8.6, 2.8], [-24, -10, 3.6], [19.6, 20.6, 2.4], [-19, 21.4, 2.4]];
  const base = new THREE.Color(BASE_HONDO), aux = new THREE.Color();
  const zonas = mapa.zonas.map((q) => ({ x: q.x, z: q.z, r: TONO_HONDO[q.clave][2], piso: new THREE.Color(TONO_HONDO[q.clave][0]), luz: new THREE.Color(TONO_HONDO[q.clave][1]) }));
  const peso = (q, x, z) => pasoHondo(1, 0.25, Math.hypot(x - q.x, z - q.z) / q.r);
  return {
    curva, cauce,
    camino(x, z) {
      let m = 9;
      if (z > 32) m = Math.abs(x + Math.sin(z * 0.3) * 0.6);
      for (const c of mapa.caminos) m = Math.min(m, lejosHondo(c, x, z));
      for (const [a, b, r] of plazas) m = Math.min(m, Math.max(0, Math.hypot(x - a, z - b) - r + 1.2));
      return m;
    },
    rio: (x, z) => (Math.abs(z - 5.3) > 12 ? 12 : lejosHondo(cauce, x, z)),
    piso(x, z, c = new THREE.Color()) { c.copy(base); for (const q of zonas) c.lerp(q.piso, peso(q, x, z)); return c; },
    luz(x, z, c = new THREE.Color()) { c.set('#ffffff'); for (const q of zonas) c.lerp(aux.copy(q.luz), peso(q, x, z) * 0.85); return c; },
  };
}

/** Dos imágenes chicas con las distancias y colores del suelo; el sombreador les pone detalle. */
function camposHondo(mapa, T, claros, piedras) {
  const N = 256, a = new Uint8Array(N * N * 4), b = new Uint8Array(N * N * 4), col = new THREE.Color();
  const sombra = new Float32Array(N * N), sol = new Float32Array(N * N), roca = new Float32Array(N * N).fill(2);
  const mancha = (destino, x, z, r, f, junta) => {
    const e = N / LADO_HONDO, i0 = Math.max(0, Math.floor((x - r) * e + N / 2)), i1 = Math.min(N - 1, Math.ceil((x + r) * e + N / 2)), j0 = Math.max(0, Math.floor((z - r) * e + N / 2)), j1 = Math.min(N - 1, Math.ceil((z + r) * e + N / 2));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = j * N + i; destino[q] = junta(destino[q], f(Math.hypot((i + 0.5 - N / 2) / e - x, (j + 0.5 - N / 2) / e - z))); }
  };
  const R = { arbolviejo: 3.4, pinohondo: 2.3, encino: 2.4, arbolhueco: 7, cueva: 4.8, casabuho: 3, penasco: 2, tronco: 2.4, colmena: 1.6, roca: 1.3, tocon: 1.4, hongote: 1.5, piedraruna: 2 };
  for (const d of mapa.decor) { const r = (R[d.tipo] || 0) * (d.tam || 1); if (r) mancha(sombra, d.x, d.z, r, (l) => pasoHondo(1, 0.15, l / r), (p, n) => p + n - p * n); }
  for (const q of claros) mancha(sol, q.x, q.z, q.r * 1.8, (l) => pasoHondo(1, 0.1, l / (q.r * 1.8)), Math.max);
  for (const q of piedras) mancha(roca, q.x, q.z, 2.4, (l) => Math.max(0, l - q.r), Math.min);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const q = j * N + i, o = q * 4, x = ((i + 0.5) / N - 0.5) * LADO_HONDO, z = ((j + 0.5) / N - 0.5) * LADO_HONDO;
    a[o] = Math.min(255, (T.camino(x, z) / 5) * 255); a[o + 1] = Math.min(255, (T.rio(x, z) / 8) * 255); a[o + 2] = sombra[q] * 255; a[o + 3] = (roca[q] / 2) * 255;
    const h = T.piso(x, z, col).getHex();
    b[o] = h >> 16; b[o + 1] = (h >> 8) & 255; b[o + 2] = h & 255; b[o + 3] = sol[q] * 255;
  }
  return [a, b].map((d, k) => {
    const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
    t.magFilter = t.minFilter = THREE.LinearFilter; if (k) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    return t;
  });
}

// ───────────────────────────── Taller de mallas ─────────────────────────────

/** Junta hojas, tubos, piedras y superficies en una sola geometría. */
function costalHondo() {
  const P = [], N = [], U = [], C = [], D = [], G = [], I = [];
  const BL = uvHondo('blanco', 0.5, 0.5), X = vHondo(0, 0, 0), Y = vHondo(0, 0, 0), Z = vHondo(0, 0, 0), M = new THREE.Matrix4(), mn = new THREE.Matrix3();
  let desde = 0;
  const vert = (p, n, uv, c, d, g) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); U.push(uv[0], uv[1]); C.push(c.r, c.g, c.b); D.push(d[0], d[1], d[2], d[3]); G.push(g[0], g[1]); return P.length / 3 - 1; };
  const S = {
    /** Tarjeta con un dibujo del pliego, centrada en `p` y mirando a `mira`; se ilumina como `luz`. */
    hoja(celda, p, mira, ancho, alto, giro, luz, color, { mece = 0, clase = 1, brillo = 0, abajo = null } = {}) {
      Z.copy(mira).normalize(); X.set(0, 1, 0).cross(Z);
      if (X.lengthSq() < 1e-4) X.set(1, 0, 0); else X.normalize();
      X.applyAxisAngle(Z, giro); Y.copy(Z).cross(X);
      const n = luz.clone().normalize(), c1 = colorHondo(color), c0 = abajo ? colorHondo(abajo) : c1, b = P.length / 3;
      for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 1]]) vert(p.clone().addScaledVector(X, (x - 0.5) * ancho).addScaledVector(Y, (y - 0.5) * alto), n, uvHondo(celda, x, y), y ? c1 : c0, [mece, clase, 0, brillo], [0, 0]);
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    },
    /** Superficie de una función (u, v) → punto. Con `cierra`, u da la vuelta completa. */
    malla(nu, nv, f, color, { cierra = true, musgo = 0, brillo = 0, mece = 0, clase = 0, grano = [1, 1], voltea = false, dibujo = null } = {}) {
      const q = [], b = P.length / 3, a1 = vHondo(0, 0, 0), a2 = vHondo(0, 0, 0), n = vHondo(0, 0, 0), val = (h, u, v, p) => (typeof h === 'function' ? h(u, v, p) : h);
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) q.push(f(i / nu, j / nv));
      const en = (i, j) => q[clamp(j, 0, nv) * (nu + 1) + (cierra ? (i + nu) % nu : clamp(i, 0, nu))];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu, v = j / nv, p = q[j * (nu + 1) + i];
        a1.subVectors(en(i + 1, j), en(i - 1, j)); a2.subVectors(en(i, j + 1), en(i, j - 1)); n.crossVectors(a2, a1);
        if (n.lengthSq() < 1e-12) n.set(0, j ? 1 : -1, 0); else n.normalize();
        if (voltea) n.negate();
        vert(p, n, dibujo ? uvHondo(dibujo, i % 2, v) : BL, colorHondo(val(color, u, v, p)), [val(mece, u, v, p), val(clase, u, v, p), val(musgo, u, v, p), val(brillo, u, v, p)], [u * grano[0], v * grano[1]]);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = b + j * (nu + 1) + i, w = o + nu + 1; if (voltea) I.push(o, o + 1, w, o + 1, w + 1, w); else I.push(o, w, o + 1, o + 1, w, w + 1); }
    },
    /** Rama, raíz o liana por varios puntos; `r` es una lista o [inicio, fin]. */
    tubo(pts, r, color, { lados = 6, musgo = 0.8, mece = [0, 0], suave = 0, brillo = 0, clase = 0, claro = null } = {}) {
      const L = suave ? new THREE.CatmullRomCurve3(pts).getPoints(suave) : pts, n = L.length - 1, tan = vHondo(0, 0, 0), q = new THREE.Quaternion(), arriba = vHondo(0, 1, 0), c0 = colorHondo(color), c1 = claro ? colorHondo(claro) : c0;
      let largo = 0; const lar = L.map((p, i) => (largo += i ? p.distanceTo(L[i - 1]) : 0));
      const radio = (k) => (r.length === 2 ? r[0] + (r[1] - r[0]) * k : (() => { const x = k * (r.length - 1), i = Math.min(r.length - 2, Math.floor(x)); return r[i] + (r[i + 1] - r[i]) * (x - i); })());
      const b = P.length / 3, nn = vHondo(0, 0, 0);
      for (let j = 0; j <= n; j++) {
        tan.subVectors(L[Math.min(n, j + 1)], L[Math.max(0, j - 1)]).normalize(); q.setFromUnitVectors(arriba, tan);
        const k = j / n, R = radio(k), c = c0.clone().lerp(c1, k);
        for (let i = 0; i <= lados; i++) { const a = (i / lados) * TAU; nn.set(Math.cos(a), 0, Math.sin(a)).applyQuaternion(q); vert(L[j].clone().addScaledVector(nn, R), nn, BL, c, [mece[0] + (mece[1] - mece[0]) * k, typeof clase === 'function' ? clase(L[j]) : clase, musgo, brillo], [(i / lados) * 3, lar[j] * 0.35]); }
      }
      for (let j = 0; j < n; j++) for (let i = 0; i < lados; i++) { const o = b + j * (lados + 1) + i, w = o + lados + 1; I.push(o, w, o + 1, o + 1, w, w + 1); }
    },
    /** Figura de torno: `perfil` son pares [radio, altura] de abajo arriba. */
    torno(p, perfil, color, o = {}) {
      const n = perfil.length - 1, { s = 1, lados = 12, inclina = [0, 0] } = o;
      S.malla(lados, n, (u, v) => { const [r, y] = perfil[Math.round(v * n)], a = u * TAU; return vHondo(p.x + (Math.cos(a) * r + y * inclina[0]) * s, p.y + y * s, p.z + (Math.sin(a) * r + y * inclina[1]) * s); }, color, o);
    },
    bulto(p, s, color, { detalle = 1, mece = 0, clase = 0, musgo = 0, brillo = 0 } = {}) {
      const g = icoHondo(detalle), b = P.length / 3, c = colorHondo(color);
      for (const d of g.v) vert(vHondo(p.x + d.x * s.x, p.y + d.y * s.y, p.z + d.z * s.z), vHondo(d.x / s.x, d.y / s.y, d.z / s.z).normalize(), BL, c, [mece, clase, musgo, brillo], [d.x, d.y + d.z]);
      for (const i of g.i) I.push(b + i);
    },
    /** Piedra de cortes planos: una bola rebanada por varios planos al azar. */
    piedra(p, s, color, num, { detalle = 3, musgo = 1, rebana = 13, oscuro = 0.62, clase = 0, filo = 0.35, punta = 0 } = {}) {
      const az = semilla(num * 977 + 5), g = icoHondo(detalle), b = P.length / 3, planos = [], c = colorHondo(color), aux = new THREE.Color();
      for (let i = 0; i < rebana; i++) { const h = 1 - (2 * (i + 0.5)) / rebana, a = i * 2.4 + az() * 0.9, r = Math.sqrt(1 - h * h); planos.push([vHondo(Math.cos(a) * r, h + (az() - 0.5) * 0.3, Math.sin(a) * r).normalize(), 0.72 + az() * 0.24]); }
      for (const d of g.v) {
        let m = 1.02, cual = d;
        for (const [n, h] of planos) { const k = d.dot(n); if (k > 0.05 && h / k < m) { m = h / k; cual = n; } }
        const e = 1 - punta * Math.max(0, d.y * m + 0.2), q = vHondo(p.x + d.x * m * s.x * e, p.y + d.y * m * s.y, p.z + d.z * m * s.z * e), n = cual.clone().multiplyScalar(0.8).addScaledVector(d, filo);
        n.set(n.x / s.x, n.y / s.y, n.z / s.z).normalize();
        vert(q, n, BL, aux.copy(c).multiplyScalar(oscuro + (1 - oscuro) * pasoHondo(-0.9, 0.5, d.y)), [0, typeof clase === 'function' ? clase(q) : clase, musgo, 0], [(d.x * 2 + d.z) * s.x * 1.6 + num, (d.y * 2 + d.z) * s.y * 3 + num]);
      }
      for (const i of g.i) I.push(b + i);
    },
    /** Tabla o viga entre dos puntos, con las orillas suavizadas. */
    tabla(a, z, ancho, alto, color, { musgo = 0.4, brillo = 0, gira = 0 } = {}) {
      const c = colorHondo(color), largo = a.distanceTo(z);
      Z.subVectors(z, a).normalize(); X.set(0, 1, 0).cross(Z); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); else X.normalize(); X.applyAxisAngle(Z, gira); Y.copy(Z).cross(X);
      const m = a.clone().add(z).multiplyScalar(0.5), ejes = [X.clone(), Y.clone(), Z.clone()], med = [ancho / 2, alto / 2, largo / 2];
      for (let e = 0; e < 3; e++) for (const l of [-1, 1]) {
        const u = (e + 1) % 3, v = (e + 2) % 3, b = P.length / 3;
        for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const q = m.clone().addScaledVector(ejes[e], l * med[e]).addScaledVector(ejes[u], s * med[u]).addScaledVector(ejes[v], t * med[v]);
          const n = ejes[e].clone().multiplyScalar(l).addScaledVector(ejes[u], s * 0.3).addScaledVector(ejes[v], t * 0.3).normalize();
          vert(q, n, BL, c, [0, 0, musgo, brillo], [(e === 0 ? t : s) * ancho * 2 + m.x * 3.7, (u === 2 ? s : v === 2 ? t : 0) * largo * 0.35 + m.z]);
        }
        if (l > 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3); else I.push(b, b + 2, b + 1, b, b + 3, b + 2);
      }
    },
    /** Cinta con un dibujo a lo largo de varios puntos; `ln` es hacia dónde es ancha. */
    tira(pts, ln, ancho, celda, color, luz, { mece = 1, clase = 2, brillo = 0 } = {}) {
      const b = P.length / 3, n = pts.length - 1, c = colorHondo(color), aux = new THREE.Color();
      pts.forEach((p, j) => { const k = j / n; aux.copy(c).multiplyScalar(0.6 + 0.4 * k); for (const s of [0, 1]) vert(p.clone().addScaledVector(ln, (s - 0.5) * ancho), luz, uvHondo(celda, k, s), aux, [mece * k, clase, 0, brillo], [0, 0]); });
      for (let j = 0; j < n; j++) { const o = b + j * 2; I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    },
    /** Marca el inicio de una pieza y luego la coloca completa. */
    marca() { desde = P.length / 3; },
    coloca(x, z, rot = 0, tam = 1, tinte = null, y = 0) {
      M.makeRotationY(rot).scale(vHondo(tam, tam, tam)).setPosition(x, y, z); mn.getNormalMatrix(M);
      for (let i = desde; i < P.length / 3; i++) {
        X.fromArray(P, i * 3).applyMatrix4(M).toArray(P, i * 3); X.fromArray(N, i * 3).applyMatrix3(mn).normalize().toArray(N, i * 3);
        if (tinte) { C[i * 3] *= tinte.r; C[i * 3 + 1] *= tinte.g; C[i * 3 + 2] *= tinte.b; }
      }
      desde = P.length / 3;
    },
    cerrar() {
      const g = new THREE.BufferGeometry(), at = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
      at('position', P, 3); at('normal', N, 3); at('uv', U, 2); at('color', C, 3); at('dato', D, 4); at('grano', G, 2);
      g.setIndex(I);
      return g;
    },
  };
  return S;
}
const icosHondo = new Map();
/** Bola de triángulos con vértices compartidos. */
function icoHondo(d) {
  if (!icosHondo.has(d)) {
    const p = new THREE.IcosahedronGeometry(1, d).attributes.position, v = [], i = [], ya = new Map();
    for (let k = 0; k < p.count; k++) { const q = vHondo(p.getX(k), p.getY(k), p.getZ(k)), id = [q.x, q.y, q.z].map((n) => Math.round(n * 1000)).join(); if (!ya.has(id)) { ya.set(id, v.length); v.push(q); } i.push(ya.get(id)); }
    icosHondo.set(d, { v, i });
  }
  return icosHondo.get(d);
}

/** Copa: nubes [x, y, z, radio] rodeadas de tarjetas de hojas, con el fondo oscuro. */
function copaHondo(S, az, nubes, { celda = 'hoja', sombra, medio, luz, n = 30, tam = 0.8, aplasta = 0.8, fondo = 0.66, heno = 0 }) {
  const lo = Math.min(...nubes.map((q) => q[1] - q[3])), hi = Math.max(...nubes.map((q) => q[1] + q[3] * aplasta)), centro = vHondo(0, 0, 0);
  nubes.forEach((q) => centro.add(vHondo(q[0], q[1], q[2]))); centro.divideScalar(nubes.length);
  for (const [x, y, z, r] of nubes) {
    S.bulto(vHondo(x, y, z), vHondo(r * fondo, r * fondo * aplasta, r * fondo), sombra, { mece: 0.5, clase: 0.5 });
    const total = Math.round(n * r * 1.7);
    for (let i = 0; i < total; i++) {
      const h = 1 - (2 * (i + 0.5)) / total, a = i * 2.39996 + az() * 0.7, rr = Math.sqrt(1 - h * h), d = vHondo(Math.cos(a) * rr, h, Math.sin(a) * rr);
      if (h < -0.75) continue;
      const p = vHondo(x + d.x * r * 0.9, y + d.y * r * aplasta * 0.9, z + d.z * r * 0.9), k = (p.y - lo) / (hi - lo);
      const c = k < 0.5 ? mezclaHondo(sombra, medio, k * 2 + (az() - 0.5) * 0.35) : mezclaHondo(medio, luz, k * 2 - 1 + (az() - 0.5) * 0.5);
      const L = d.clone().multiplyScalar(0.65).add(p.clone().sub(centro).normalize().multiplyScalar(0.45)).add(vHondo(0, 0.16, 0));
      const t = tam * (0.78 + az() * 0.5);
      S.hoja(celda, p, d.clone().add(vHondo((az() - 0.5) * 0.9, (az() - 0.2) * 0.9, (az() - 0.5) * 0.9)), t, t, az() * TAU, L, c, { mece: 0.6 + k * 0.6 });
    }
    for (let i = 0; i < heno; i++) { const a = az() * TAU, d = vHondo(Math.cos(a), 0, Math.sin(a)), l = 0.8 + az() * 1; S.hoja('heno', vHondo(x + d.x * r * 0.8, y - r * 0.42 - l * 0.4, z + d.z * r * 0.8), d, 0.5, l, 0, d.clone().add(vHondo(0, 0.7, 0)), '#b9c795', { mece: 1.5, abajo: '#7f9a72' }); }
  }
}
/** Raíces que se abren y se meten a la tierra. */
function raicesHondo(S, az, n, radio, largo, color, grueso = 0.3) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + az() * 0.6, l = largo * (0.75 + az() * 0.5), g = (az() - 0.5) * 0.9, d = (k, r) => vHondo(Math.cos(a + g * k) * r, 0, Math.sin(a + g * k) * r);
    S.tubo([d(0, radio * 0.55).setY(radio * 1.5), d(0.2, radio * 1.05).setY(radio * 0.55), d(0.6, radio + l * 0.5).setY(grueso * 0.35), d(1, radio + l).setY(-grueso * 0.5)], [grueso * 1.15, grueso, grueso * 0.7, grueso * 0.2], color, { lados: 6, suave: 6, musgo: 1 });
  }
}
/** Repisas de hongo en un tronco. */
function repisaHondo(S, x, y, z, a, t, color, brillo = 0) {
  S.torno(vHondo(x + Math.cos(a) * t * 0.35, y, z + Math.sin(a) * t * 0.35), [[0.05, -0.12], [0.5, -0.02], [0.52, 0.05], [0.3, 0.17], [0, 0.2]], (u, v) => (v < 0.3 ? '#fff0cf' : color), { s: t, lados: 9, brillo });
}

// ───────────────────────────── Plantas ──────────────────────────────────────

const PLANTAS_HONDO = {
  arbolviejo(S, az, v) {
    const c = v ? '#80664c' : '#8a6a4a', H = 3.6, gira = az() * 6;
    S.malla(14, 9, (u, k) => {
      const a = u * TAU, y = k * H, r = (0.62 - k * 0.2 + 0.55 * Math.pow(1 - k, 5)) * (1 + 0.13 * Math.sin(a * 5 + gira + k * 2.4) + 0.06 * Math.sin(a * 9 - k * 3));
      return vHondo(Math.cos(a + k * 0.5) * r + Math.sin(k * 3) * 0.16, y - 0.05, Math.sin(a + k * 0.5) * r + Math.sin(k * 2.2) * 0.14);
    }, (u, k) => mezclaHondo('#57463a', c, 0.35 + k), { musgo: (u, k) => 1.25 - k * 0.45, clase: (u, k) => (k > 0.6 ? 0.5 : 0), grano: [7, 1.3] });
    raicesHondo(S, az, 7, 0.72, 1.35, c, 0.24);
    const nubes = v ? [[0, 6.5, 0, 1.6], [2, 5.4, 0.5, 1.25], [-1.9, 5.6, 0.7, 1.35], [0.3, 5.2, 1.9, 1.15], [-0.4, 5.6, -1.9, 1.3], [1.5, 6, -1.2, 1.1]] : [[0.3, 6.7, -0.2, 1.5], [-2, 5.3, 0.1, 1.3], [1.8, 5.7, 0.9, 1.25], [-0.6, 5.3, 1.7, 1.15], [0.8, 5.4, -1.9, 1.25], [-1.3, 6.1, -1.3, 1.1]];
    const p0 = vHondo(0.02, H - 0.35, 0.12);
    for (const [x, y, z] of nubes) S.tubo([p0, vHondo(x * 0.35, H + 0.5, z * 0.35), vHondo(x * 0.7, y - 0.8, z * 0.7), vHondo(x * 0.95, y, z * 0.95)], [0.34, 0.07], c, { lados: 6, suave: 5, mece: [0, 0.4], clase: 0.5 });
    copaHondo(S, az, nubes, { sombra: '#14392f', medio: v ? '#2f6b40' : '#3a7440', luz: v ? '#a4bd4c' : '#8fb552', n: 27, tam: 1.02, heno: 3 });
    for (let i = 0; i < 3; i++) { const a = 1.2 + i * 0.5 + v * 2, r = 0.52 - i * 0.03; repisaHondo(S, Math.cos(a) * r, 0.9 + i * 0.42, Math.sin(a) * r, a, 0.5 - i * 0.08, '#e29a4a'); }
  },
  pinohondo(S, az, v) {
    const alto = v ? 8.2 : 7, pisos = v ? 9 : 8, c = '#745a42';
    S.tubo([vHondo(0, -0.1, 0), vHondo(0.05, alto * 0.4, 0.03), vHondo(0, alto * 0.96, 0)], [0.32, 0.2, 0.03], c, { lados: 7, suave: 14, claro: '#8a6d50', clase: (p) => (p.y > 1.9 ? 0.5 : 0) });
    raicesHondo(S, az, 5, 0.3, 0.6, c, 0.13);
    // Ramitas secas abajo: se ve el tronco y se camina con aire.
    for (let i = 0; i < 4; i++) { const a = az() * TAU, y = 1 + i * 0.3; S.tubo([vHondo(0, y, 0), vHondo(Math.cos(a) * 0.65, y + 0.16, Math.sin(a) * 0.65)], [0.045, 0.01], c, { lados: 4 }); }
    for (let i = 0; i < pisos; i++) {
      const k = i / (pisos - 1), y = 2.1 + k * (alto - 2.5), r = Math.pow(1 - k, 0.85) * 1.75 + 0.32, m = Math.round(14 - k * 6);
      S.bulto(vHondo(0, y + 0.08, 0), vHondo(r * 0.36, 0.3 - k * 0.18, r * 0.36), '#1a4a3e', { mece: 0.3, clase: 0.5 });
      for (let j = 0; j < m; j++) {
        const a = (j / m) * TAU + i * 0.5 + az() * 0.3, d = vHondo(Math.cos(a), 0, Math.sin(a)), cae = 0.42 + az() * 0.2, eje = d.clone().multiplyScalar(Math.cos(cae)).setY(-Math.sin(cae)), arriba = d.clone().multiplyScalar(Math.sin(cae)).setY(Math.cos(cae));
        ramaHondo(S, 'aguja', vHondo(0, y + 0.3, 0), eje, arriba, r * (1 + az() * 0.2), 1.12 - k * 0.35, mezclaHondo('#1d5648', '#7fae5c', k * 0.55 + az() * 0.4), d.clone().multiplyScalar(0.8).setY(0.6), 0.4 + k, '#1a4a44');
        if (j % 4 === 0 && i < pisos - 3) S.hoja('heno', vHondo(d.x * r * 0.75, y - r * 0.42 - 0.25, d.z * r * 0.75), d, 0.4, 0.8 + az() * 0.4, 0, d.clone().setY(0.7), '#a9bd92', { mece: 1.4, abajo: '#6f9078' });
      }
    }
    for (let j = 0; j < 4; j++) { const a = (j / 4) * PI_HONDO; ramaHondo(S, 'aguja', vHondo(0, alto - 0.6, 0), vHondo(0, 1, 0), vHondo(Math.cos(a), 0, Math.sin(a)), 0.85, 0.55, '#8fba62', vHondo(0, 1, 0.3), 1.4); }
  },
  encino(S, az, v) {
    const c = '#6b523c', l = v ? 0.5 : -0.45, nubes = v ? [[0.7, 4, 0, 1.25], [1.7, 3.3, 0.5, 0.9], [-0.6, 3.5, 0.3, 1], [0.5, 3.1, 1.1, 0.85], [0.5, 3.4, -1.1, 0.95]] : [[-0.5, 4.2, 0.1, 1.2], [-1.6, 3.4, 0.1, 0.95], [0.6, 3.5, 0.5, 1], [-0.6, 3.1, 1.1, 0.8], [-0.2, 3.5, -1.1, 0.9]];
    S.tubo([vHondo(0, -0.1, 0), vHondo(l * 0.7, 0.9, 0.1), vHondo(-l * 0.2, 1.7, -0.08), vHondo(l * 0.8, 2.7, 0)], [0.42, 0.3, 0.27, 0.2], c, { lados: 8, suave: 8, clase: (p) => (p.y > 1.7 ? 0.5 : 0) });
    raicesHondo(S, az, 5, 0.36, 0.75, c, 0.16);
    for (const [x, y, z] of nubes) S.tubo([vHondo(l * 0.5, 2.25, 0), vHondo(x * 0.6, 2.8, z * 0.6), vHondo(x * 0.92, y, z * 0.92)], [0.19, 0.05], c, { lados: 5, suave: 4, mece: [0, 0.4], clase: 0.5 });
    copaHondo(S, az, nubes, { celda: 'encino', sombra: '#1f4a30', medio: '#5a8a3a', luz: '#d2cc58', n: 32, tam: 0.8, heno: 1 });
  },
  /** Árbol de fondo: pocas caras, solo se ve la copa entre la neblina. */
  fondo(S, az, v) {
    S.tubo([vHondo(0, -0.1, 0), vHondo(0, 4, 0)], [0.34, 0.16], '#3f3a33', { lados: 5 });
    if (v) copaHondo(S, az, [[0, 5.6, 0, 1.7], [1.5, 4.7, 0.5, 1.2], [-1.4, 4.8, 0.2, 1.3], [0, 4.7, -1.3, 1.2], [0, 4.4, 1.4, 1.1]], { sombra: '#15403a', medio: '#2f6a48', luz: '#7fa65a', n: 13, tam: 1.5, fondo: 0.8 });
    else for (let i = 0; i < 6; i++) {
      const k = i / 5, y = 1.8 + k * 5.2, r = (1 - k) * 1.8 + 0.4;
      S.bulto(vHondo(0, y, 0), vHondo(r * 0.38, 0.3, r * 0.38), '#1a4a3e', { clase: 0.5 });
      for (let j = 0; j < 7 - i * 0.6; j++) { const a = (j / (7 - i * 0.6)) * TAU + i * 0.6, d = vHondo(Math.cos(a), 0, Math.sin(a)); ramaHondo(S, 'aguja', vHondo(0, y + 0.35, 0), d.clone().multiplyScalar(0.9).setY(-0.42), d.clone().multiplyScalar(0.42).setY(0.9), r * 1.15, 1.5 - k * 0.6, mezclaHondo('#1f5a4c', '#6d9e5c', k * 0.6 + az() * 0.3), d.clone().setY(0.8), 0.4 + k); }
    }
  },
  helecho(S, az, v) {
    const n = v ? 9 : 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + az() * 0.4, d = vHondo(Math.cos(a), 0, Math.sin(a)), l = 0.62 + az() * 0.3, alza = 0.75 + az() * 0.3;
      const p = vHondo(d.x * 0.03, 0.02, d.z * 0.03), e1 = d.clone().multiplyScalar(Math.cos(alza)).setY(Math.sin(alza)), arr = d.clone().multiplyScalar(-Math.sin(alza)).setY(Math.cos(alza));
      frondaHondo(S, p, e1, arr, l, 0.42, mezclaHondo(v ? '#4f9a4a' : '#3d8a4e', '#b4d468', az() * 0.5), d);
    }
    for (let i = 0; i < 2; i++) { const a = az() * TAU; S.tubo([vHondo(0, 0, 0), vHondo(Math.cos(a) * 0.05, 0.3, Math.sin(a) * 0.05), vHondo(Math.cos(a) * 0.14, 0.42, Math.sin(a) * 0.14), vHondo(Math.cos(a) * 0.17, 0.33, Math.sin(a) * 0.17)], [0.022, 0.03], '#a8cf5c', { lados: 4, suave: 6, musgo: 0, mece: [0, 0.8] }); }
  },
  hongo(S, az, v) {
    const [cop, pie, bri] = [['#e25a34', '#fff0d2', 0], ['#35c9bd', '#e6fff6', 0.75], ['#ff9d3c', '#fff2cf', 0.6]][v];
    for (const [x, z, t, l] of [[0, 0, 1, 0.12], [0.3, 0.13, 0.62, 0.3], [-0.22, 0.2, 0.46, -0.3]]) setaHondo(S, az, vHondo(x, 0, z), t, l, cop, pie, bri, 9);
  },
  roca(S, az) { S.piedra(vHondo(0, 0.38, 0), vHondo(0.86, 0.74, 0.74), '#8b958c', 3); S.piedra(vHondo(0.66, 0.16, 0.34), vHondo(0.42, 0.34, 0.38), '#7a857f', 8, { detalle: 2 }); S.piedra(vHondo(-0.6, 0.1, 0.5), vHondo(0.26, 0.2, 0.24), '#98a196', 12, { detalle: 1 }); az(); },
  penasco(S) {
    const cl = (p) => (p.y > 1.3 ? 0.5 : 0);
    S.piedra(vHondo(0, 1.55, 0), vHondo(0.98, 2.15, 0.86), '#94b4e2', 21, { rebana: 9, detalle: 5, punta: 0.42, filo: 0.06, musgo: 0.55, oscuro: 0.5, clase: cl });
    S.piedra(vHondo(0.72, 0.75, 0.42), vHondo(0.6, 1.15, 0.55), '#7fa2d4', 34, { punta: 0.4, rebana: 9, detalle: 4, filo: 0.06, musgo: 0.6, oscuro: 0.55 });
    S.piedra(vHondo(-0.75, 0.42, 0.3), vHondo(0.5, 0.72, 0.5), '#a6bfe0', 41, { rebana: 9, detalle: 3, filo: 0.08, musgo: 0.8 });
    S.hoja('luna', vHondo(-0.05, 1.95, 0.84), vHondo(0, 0.3, 1), 0.8, 0.8, 0.2, vHondo(0, 0.4, 1), '#d8ecff', { clase: 1, brillo: 0.9 });
    for (const [x, y, z, h, g] of [[0.45, 0, 1.02, 0.62, 0.2], [0.62, 0, 0.98, 0.4, 0.5], [0.26, 0, 1.08, 0.36, -0.25]]) S.malla(5, 2, (u, v) => { const a = u * TAU, r = [0.09, 0.1, 0][Math.round(v * 2)], q = [0, 0.7, 1][Math.round(v * 2)] * h; return vHondo(x + Math.cos(a) * r + q * g, y + q, z + Math.sin(a) * r); }, '#cfe4ff', { brillo: 0.55 });
  },
  tocon(S, az) {
    const c = '#6b523c';
    S.malla(12, 4, (u, k) => { const a = u * TAU, r = (0.5 + 0.22 * Math.pow(1 - k, 3)) * (1 + 0.07 * Math.sin(a * 6)); return vHondo(Math.cos(a) * r, k * 0.62, Math.sin(a) * r); }, (u, k) => mezclaHondo('#43342a', c, k + 0.3), { musgo: 1, grano: [6, 0.5] });
    S.malla(12, 3, (u, k) => { const a = u * TAU, r = (1 - k) * 0.5 * (1 + 0.07 * Math.sin(a * 6)); return vHondo(Math.cos(a) * r, 0.62 + (k > 0 ? 0.015 : 0), Math.sin(a) * r); }, (u, k) => ['#a47a4c', '#d3a868', '#a97e4e', '#e2bd7e'][Math.round(k * 3)], { musgo: 0.25 });
    raicesHondo(S, az, 6, 0.5, 0.45, c, 0.13);
    S.tubo([vHondo(0.35, 0.6, -0.1), vHondo(0.42, 0.95, -0.12)], [0.035, 0.02], '#7fa84a', { lados: 4 });
    S.hoja('hoja', vHondo(0.44, 1.02, -0.12), vHondo(0, 1, 0.5), 0.42, 0.42, 1, vHondo(0, 1, 0), '#b4d35c', { mece: 1, clase: 2 });
    repisaHondo(S, 0.05, 0.28, 0.52, PI_HONDO / 2, 0.32, '#e08a48'); repisaHondo(S, 0.24, 0.42, 0.46, 1.1, 0.24, '#eea55a');
  },
  tronco(S, az) { // tronco caído, hueco, con su jardín encima
    const c = '#6a503a';
    S.malla(14, 12, (u, k) => { const a = u * TAU, r = (0.62 - 0.06 * k) * (1 + 0.06 * Math.sin(a * 5 + k * 4)); return vHondo(-1.75 + k * 3.5, 0.5 + Math.sin(a) * r, Math.cos(a) * r); }, (u) => mezclaHondo('#43352b', c, 0.5 + 0.6 * Math.sin(u * TAU)), { musgo: 1.3, grano: [6, 1.4] });
    for (const [x, l] of [[-1.75, -1], [1.75, 1]]) {
      const r0 = l < 0 ? 0.62 : 0.56;
      S.malla(14, 3, (u, k) => { const a = u * TAU, r = r0 * [1, 0.72, 0.68, 0][Math.round(k * 3)]; return vHondo(x - l * [0, 0, 0.5, 0.5][Math.round(k * 3)], 0.5 + Math.sin(a) * r, Math.cos(a) * r); }, (u, k) => ['#c79a5e', '#a87c4a', '#33241e', '#241814'][Math.round(k * 3)], { voltea: l > 0 });
    }
    S.tubo([vHondo(0.6, 0.9, 0.1), vHondo(0.9, 1.5, 0.2), vHondo(0.8, 1.9, 0.5)], [0.16, 0.05], c, { suave: 4 });
    for (const [x, t] of [[-1, 0.8], [-0.7, 0.5], [0.25, 0.7]]) setaHondo(S, az, vHondo(x, 1.02, 0.12), t, 0.1, '#e8623a', '#fff0d2', 0, 8);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) { const a = j * 1.05 + i, d = vHondo(Math.cos(a), 0, Math.sin(a)); frondaHondo(S, vHondo(-0.35 + i * 0.85, 0.98, -0.1), d.clone().multiplyScalar(0.7).setY(0.7), d.clone().multiplyScalar(-0.7).setY(0.7), 0.4, 0.26, '#6fb052', d); }
    for (let i = 0; i < 4; i++) repisaHondo(S, -1.2 + i * 0.5, 0.35 + (i % 2) * 0.24, 0.56, PI_HONDO / 2, 0.36 - i * 0.04, '#eba452');
  },
  colmena(S, az) { // horqueta vieja con un panal de barro dorado colgando
    const c = '#6b4f38';
    S.tubo([vHondo(-0.15, -0.1, -0.15), vHondo(-0.24, 1.1, -0.15), vHondo(-0.1, 2.3, -0.1), vHondo(0.35, 2.95, 0.12), vHondo(0.95, 2.85, 0.35)], [0.34, 0.25, 0.2, 0.15, 0.06], c, { lados: 8, suave: 12, clase: (p) => (p.y > 0.8 ? 0.5 : 0) });
    S.tubo([vHondo(-0.18, 1.9, -0.12), vHondo(-0.75, 2.6, -0.2), vHondo(-0.95, 3.2, 0)], [0.15, 0.05], c, { suave: 5, clase: 0.5 });
    raicesHondo(S, az, 6, 0.3, 0.6, c, 0.14);
    S.tubo([vHondo(0.62, 2.93, 0.26), vHondo(0.62, 2.45, 0.3)], [0.03, 0.03], '#d9b06a', { lados: 5, musgo: 0, clase: 0.5 });
    const perfil = []; for (let i = 0; i <= 14; i++) { const k = i / 14; perfil.push([Math.sin(PI_HONDO * Math.pow(k, 0.8)) * 0.5 * (i % 2 ? 1.07 : 0.95) + 0.02, k * 1.15]); }
    S.torno(vHondo(0.62, 1.35, 0.3), perfil, (u, v) => (Math.round(v * 14) % 2 ? '#ffcf4a' : '#d98a1e'), { lados: 16, brillo: 0.22, clase: 0.5 });
    S.bulto(vHondo(0.62, 1.72, 0.79), vHondo(0.13, 0.13, 0.05), '#4a2410', { clase: 0.5 }); S.torno(vHondo(0.62, 1.25, 0.3), [[0, 0], [0.05, 0.05], [0.03, 0.22]], '#ffb52e', { lados: 7, brillo: 0.7, clase: 0.5 });
    copaHondo(S, az, [[-0.95, 3.4, 0, 0.62], [0.1, 3.3, -0.2, 0.55]], { celda: 'encino', sombra: '#3b6a2c', medio: '#8fae3e', luz: '#ecd95c', n: 30, tam: 0.6 });
    S.hoja('telarana', vHondo(0.3, 2.55, 0.12), vHondo(0.25, 0.1, 1), 0.6, 0.6, 0, vHondo(0, 0.6, 1), '#ffffff', { clase: 2, brillo: 0.25 });
  },
  mata(S, az) { // pasto: hojas de tres triángulos
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + az(), h = 0.24 + az() * 0.26, d = vHondo(Math.cos(a), 0, Math.sin(a)), l = vHondo(-d.z, 0, d.x).multiplyScalar(0.036), q = 0.06 + az() * 0.07, cae = 0.1 + az() * 0.16;
      S.malla(1, 2, (u, k) => { const j = Math.round(k * 2), e = (u - 0.5) * [2, 1.5, 0][j]; return vHondo(d.x * (q + cae * k * k) + l.x * e, h * [0, 0.6, 1][j], d.z * (q + cae * k * k) + l.z * e); }, (u, k) => mezclaHondo('#8a8a8a', '#ffffff', k), { cierra: false, clase: 2, mece: (u, k) => k * k * 1.6 });
    }
  },
  trebol(S, az) { // matita de hoja redonda pegada al suelo
    for (let i = 0; i < 8; i++) { const a = i * 2.4, r = 0.06 + i * 0.032, h = 0.17 - i * 0.012; S.hoja('encino', vHondo(Math.cos(a) * r, h, Math.sin(a) * r), vHondo(Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5), 0.34, 0.34, az() * 6, vHondo(0, 1, 0), i % 2 ? '#ffffff' : '#cfcfcf', { mece: 0.4, clase: 2 }); }
  },
  flor(S) {
    S.tubo([vHondo(0, 0, 0), vHondo(0.03, 0.3, 0)], [0.014, 0.01], '#5d8a3e', { lados: 3, musgo: 0, mece: [0, 1] });
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU, d = vHondo(Math.cos(a), 0.35, Math.sin(a)); S.malla(2, 1, (u, v) => vHondo(0.03 + d.x * (0.02 + v * 0.13) - d.z * (u - 0.5) * 0.1 * (0.4 + v), 0.31 + v * 0.03, d.z * (0.02 + v * 0.13) + d.x * (u - 0.5) * 0.1 * (0.4 + v)), '#ffffff', { cierra: false, clase: 2, mece: 1, brillo: 0.3 }); }
    S.bulto(vHondo(0.03, 0.33, 0), vHondo(0.042, 0.03, 0.042), '#ffc53d', { detalle: 0, mece: 1 });
  },
};
/** Tarjeta que nace en `p` y corre a lo largo de `eje` (ramas de pino, frondas). */
function ramaHondo(S, celda, p, eje, arriba, largo, ancho, color, luz, mece, abajo = null, clase = 1) {
  const X = vHondo(0, 1, 0).cross(arriba); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); else X.normalize();
  const Y = arriba.clone().cross(X);
  S.hoja(celda, p.clone().addScaledVector(eje, largo / 2), arriba, largo, ancho, Math.atan2(eje.dot(Y), eje.dot(X)), luz, color, { mece, abajo, clase });
}
/** Fronda de helecho: sube y luego se dobla. */
function frondaHondo(S, p, eje, arriba, largo, ancho, color, d) {
  const b = []; const ln = vHondo(-d.z, 0, d.x);
  for (let j = 0; j <= 3; j++) { const k = j / 3; b.push(p.clone().addScaledVector(eje, largo * k).add(vHondo(d.x * k * k * largo * 0.35, -k * k * k * largo * 0.55, d.z * k * k * largo * 0.35))); }
  const luz = arriba.clone().add(vHondo(0, 0.8, 0)).normalize();
  S.tira(b, ln, ancho, 'fronda', color, luz);
}
/** Seta con pie, láminas y lunares. */
function setaHondo(S, az, p, t, l, cop, pie, bri, lados) {
  const inc = [l * 0.5, l * 0.2];
  S.torno(p, [[0.1, -0.03], [0.075, 0.12], [0.065, 0.3], [0.09, 0.42]], (u, v) => mezclaHondo('#d9c39c', pie, v), { s: t, lados: 7, inclina: inc, musgo: 0, mece: 0.05 });
  const q = p.clone().add(vHondo(0.38 * t * inc[0], 0.38 * t, 0.38 * t * inc[1]));
  S.torno(q, [[0.05, 0.03], [0.27, -0.01], [0.33, 0.02], [0.31, 0.12], [0.2, 0.23], [0.09, 0.28], [0, 0.29]], (u, v) => (v < 0.2 ? pie : mezclaHondo(cop, pie, v > 0.8 ? 0.2 : 0)), { s: t, lados, brillo: bri * 0.8 });
  for (let i = 0; i < 6; i++) { const a = i * 2.4 + az(), r = 0.1 + (i % 3) * 0.075; S.bulto(vHondo(q.x + Math.cos(a) * r * t, q.y + (0.285 - r * r * 2.1) * t, q.z + Math.sin(a) * r * t), vHondo(0.036 * t, 0.018 * t, 0.036 * t), pie, { detalle: 0, brillo: bri }); }
}

Object.assign(PLANTAS_HONDO, {
  hongote(S, az, v) { // hongo del tamaño de una casa de juguete, con luz bajo el sombrero
    const [cop, orla, pie, luz] = v ? [v === 1 ? '#1f9f9a' : '#e8782c', v === 1 ? '#7df0dc' : '#ffc668', '#e9f2dc', v === 1 ? '#8ffff0' : '#ffd07a'] : ['#e0a24a', '#ffe3a0', '#f2ecd6', '#ffe9a8'];
    S.torno(vHondo(0, 0, 0), [[0.52, -0.05], [0.4, 0.18], [0.29, 0.6], [0.25, 1.2], [0.3, 1.75]], (u, k) => mezclaHondo('#a9a88a', pie, k * 1.3), { lados: 12, musgo: (u, k) => 0.9 - k * 2, inclina: [0.06, 0], grano: [5, 1], clase: (u, k) => (k > 0.7 ? 0.5 : 0) });
    S.torno(vHondo(0.08, 1.18, 0), [[0.29, 0.1], [0.48, 0], [0.44, 0.05], [0.27, 0.2]], orla, { lados: 14, brillo: 0.25, clase: 0.5 });
    const q = vHondo(0.1, 1.62, 0);
    S.torno(q, [[0.26, 0.12], [0.7, 0.03], [1.08, -0.1]], (u, k) => mezclaHondo(luz, orla, k), { lados: 28, brillo: 0.95, voltea: true, clase: 0.5 });
    S.torno(q, [[1.08, -0.1], [1.17, -0.04], [1.15, 0.12], [0.98, 0.4], [0.66, 0.68], [0.32, 0.83], [0, 0.88]], (u, k) => (k < 0.2 ? orla : mezclaHondo(cop, orla, (k - 0.55) * 0.35)), { lados: 24, clase: 0.5, brillo: (u, k) => (k < 0.2 ? 0.7 : 0.22) });
    for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.2 + (i % 4) * 0.25, h = 0.9 - Math.pow(r / 1.17, 2.2) * 0.78, t = 0.13 - (i % 3) * 0.03; S.bulto(vHondo(q.x + Math.cos(a) * r, q.y + h, q.z + Math.sin(a) * r), vHondo(t, t * 0.42, t), orla, { brillo: 0.85, clase: 0.5 }); }
    for (let i = 0; i < 3; i++) { const a = 0.8 + i * 2; setaHondo(S, az, vHondo(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62), 0.6 + (i % 2) * 0.35, 0.15, cop, '#f2f4dc', 0.6, 8); }
  },
  piedraruna(S) {
    S.piedra(vHondo(0, 0.95, 0), vHondo(0.72, 1.3, 0.42), '#7f9590', 71, { rebana: 15, musgo: 1 });
    S.piedra(vHondo(-0.62, 0.18, 0.2), vHondo(0.34, 0.3, 0.3), '#8a9c94', 72, { detalle: 2 }); S.piedra(vHondo(0.6, 0.14, 0.26), vHondo(0.3, 0.24, 0.28), '#74877f', 73, { detalle: 2 });
    S.hoja('runa', vHondo(0, 1, 0.46), vHondo(0, 0.14, 1), 0.95, 1.05, 0, vHondo(0, 0.3, 1), '#7dffe4', { clase: 2, brillo: 1.2 });
  },
});

// ───────────────────────────── Lugares memorables ───────────────────────────

/** Farolito de luciérnagas: jaulita redonda colgada de un hilo. */
function farolHondo(S, p, largo, t = 1) {
  S.tubo([p, p.clone().add(vHondo(0, -largo, 0))], [0.018, 0.018], '#3a2c24', { lados: 3, musgo: 0 });
  const q = p.clone().add(vHondo(0, -largo - 0.34 * t, 0));
  S.torno(q, [[0.05, 0], [0.16, 0.07], [0.18, 0.17], [0.13, 0.28], [0.05, 0.32]], '#ffe27a', { s: t, lados: 9, brillo: 1.15 });
  S.torno(q, [[0.2, 0.27], [0.09, 0.36], [0, 0.4]], '#5a4030', { s: t, lados: 9 }); S.torno(q, [[0, -0.03], [0.1, 0], [0.1, 0.04]], '#5a4030', { s: t, lados: 8 });
}

/** El Árbol Hueco. Frente a +z; la puerta va aparte porque se abre. */
function arbolHuecoHondo(S, az) {
  const H = 9.4, ANCHO = 1.35, ALTO = 3.5, c = '#7a5a3e';
  const arco = (y) => (y < ALTO - ANCHO ? ANCHO : ANCHO * Math.sqrt(Math.max(0, 1 - ((y - ALTO + ANCHO) / ANCHO) ** 2)));
  const radio = (a, y) => { const k = y / H, f = Math.max(0, Math.cos(a * 7 + 0.4)); return (2.25 - k * 0.55 + 1.15 * Math.pow(1 - k, 7) + 0.5 * Math.pow(k, 5)) * (1 + 0.055 * Math.sin(a * 11 + k * 5) + 0.035 * Math.sin(a * 23 - k * 7) + 0.13 * f * Math.pow(1 - k, 4)); };
  const pared = (a, y, r = 1) => vHondo(Math.cos(a) * radio(a, y) * r, y, Math.sin(a) * radio(a, y) * r * 0.92);
  S.malla(132, 48, (u, v) => {
    const a = u * TAU, y = Math.pow(v, 1.15) * H - 0.05, p = pared(a, y), w = arco(y);
    if (p.z > 0 && y < ALTO && Math.abs(p.x) < w) { p.z -= 2.1 * Math.min(1, (w - Math.abs(p.x)) * 5 + 0.35); }
    return p;
  }, (u, v, p) => {
    const dentro = p.y < ALTO && Math.abs(p.x) < arco(p.y) * 0.97 && p.z > 0;
    return dentro ? mezclaHondo('#ff9a35', '#5a2410', p.y / ALTO * 0.9 + Math.abs(p.x) * 0.4) : mezclaHondo('#4a372b', c, 0.35 + v + 0.35 * Math.sin(u * TAU * 11));
  }, { grano: [22, 3.2], musgo: (u, v, p) => (p.y < ALTO && Math.abs(p.x) < arco(p.y) && p.z > 0 ? 0 : 1.35 - v * 0.6), brillo: (u, v, p) => (p.y < ALTO && Math.abs(p.x) < arco(p.y) * 0.97 && p.z > 0 ? 0.75 : 0) });
  S.malla(18, 5, (u, v) => vHondo(Math.cos(u * PI_HONDO) * 1.25 * v, 0.035, 2.75 + Math.sin(u * PI_HONDO) * 1.15 * v), (u, v) => ['#ffd27a', '#c8463a', '#f0dcb4', '#e39a35', '#2f8a7c', '#f0dcb4'][Math.round(v * 5)], { cierra: false, voltea: true, brillo: 0.12 });
  S.malla(6, 3, (u, v) => vHondo((u - 0.5) * 2.6, 0.03, 0.3 + v * 2.6), (u, v) => mezclaHondo('#b85a1c', '#ffb255', v), { cierra: false, voltea: true, brillo: 0.75 });
  for (const [x, y, z] of [[-0.55, 3.2, 1.6], [0.6, 3.1, 1.5], [0.05, 3.5, 1.7]]) farolHondo(S, vHondo(x, y, z), 0.5, 0.9);
  // Marco de raíces trenzadas.
  for (const l of [-1, 1]) for (let i = 0; i < 3; i++) {
    const e = 0.12 + i * 0.17, pts = [];
    for (let k = 0; k <= 9; k++) { const y = (k / 9) * (ALTO + e), w = y < ALTO - ANCHO ? ANCHO + e : Math.sqrt(Math.max(0, (ANCHO + e) ** 2 - (y - ALTO + ANCHO) ** 2)), a = Math.acos(clamp((l * w) / radio(PI_HONDO / 2, y), -0.98, 0.98)); pts.push(vHondo(l * w + Math.sin(k * 1.9 + i * 2) * 0.06, y, pared(a, y).z + 0.08 + 0.06 * Math.cos(k * 1.9 + i * 2))); }
    S.tubo(pts, [0.24 - i * 0.03, 0.15, 0.12], i % 2 ? '#8a6848' : '#6a4d38', { lados: 7, suave: 18, musgo: 1 });
  }
  // Raíces que se abren como brazos; al frente dejan libre la puerta.
  for (let i = 0; i < 13; i++) {
    const a = PI_HONDO / 2 + 0.62 + (i / 12) * (TAU - 1.24), g = Math.sin(a) > 0.2 ? 0.55 : 1, d = (r, q) => vHondo(Math.cos(a + q) * r, 0, Math.sin(a + q) * r * 0.92), t = (az() - 0.5) * 0.5, l = 1.5 + az() * 1.5 * g;
    S.tubo([d(2.3, 0).setY(2.5), d(2.95, 0).setY(1.05), d(3.5 + l * 0.35, t * 0.5).setY(0.5), d(3.5 + l * 0.8, t).setY(0.2), d(3.6 + l, t * 1.3).setY(-0.25)], [0.62, 0.55, 0.42, 0.26, 0.08], '#6d5039', { lados: 8, suave: 11, musgo: 1.2 });
  }
  // La bufanda que alguien le tejió para que no le diera frío.
  const vuelta = (u) => { const a = u * TAU - 0.9; return { a, y: 4.55 + Math.sin(a * 1 + 0.6) * 0.28 }; };
  for (let i = 0; i < 36; i++) S.malla(1, 3, (u, v) => { const { a, y } = vuelta((i + u) / 36), b = y + v * 0.95; return pared(a, b, 1.05 + Math.sin(v * PI_HONDO) * 0.045); }, '#ffffff', { cierra: false, dibujo: 'bufanda', voltea: true, clase: 2 });
  const px = pared(1.02, 4.6, 1.12);
  S.tira([px.clone().add(vHondo(0, 0.45, 0)), px.clone().add(vHondo(0.02, -0.5, 0.2)), px.clone().add(vHondo(0.1, -1.6, 0.42)), px.clone().add(vHondo(0.02, -2.5, 0.6))], vHondo(0.95, 0, -0.35), 0.95, 'bufanda', '#ffffff', vHondo(0.2, 0.4, 1), { mece: 1.2 });
  S.bulto(px.clone().add(vHondo(0, 0.42, 0.08)), vHondo(0.5, 0.56, 0.34), '#d94c3a', { detalle: 2 });
  // Ojos dormidos: dos nudos en la corteza que parecen soñar.
  for (const l of [-1, 1]) { const pts = []; for (let k = 0; k <= 6; k++) { const x = l * 0.85 + (k / 6 - 0.5) * 0.85, y = 6.5 - Math.sin((k / 6) * PI_HONDO) * 0.26; pts.push(vHondo(x, y, pared(Math.acos(clamp(x / radio(PI_HONDO / 2, y), -1, 1)), y).z + 0.05)); } S.tubo(pts, [0.05, 0.12, 0.05], '#33231c', { musgo: 0, lados: 6 }); }
  // Escalera de repisas que brillan.
  for (let i = 0; i < 13; i++) { const a = PI_HONDO / 2 - 0.85 - i * 0.2, y = 0.9 + i * 0.42, p = pared(a, y); repisaHondo(S, p.x, y, p.z, a, 1.0 - i * 0.03, i % 3 ? '#e58a3a' : '#46c9b6', i % 3 ? 0.18 : 0.55); }
  const nubes = [[0, 13.6, -0.8, 2.7], [3.6, 12.6, -0.6, 2.3], [-3.7, 12.4, -0.8, 2.4], [1.9, 12.8, 1.7, 1.9], [-2, 12.9, 1.8, 1.9], [5.6, 11, -1.4, 1.8], [-5.7, 10.8, -1.5, 1.9], [0.6, 11.6, -4, 2.5], [-3, 11.2, -4, 2.1], [3.8, 11.2, -4, 2.1]];
  for (const [x, y, z, r] of nubes) S.tubo([vHondo(x * 0.1, H - 1.4, z * 0.1), vHondo(x * 0.4, H + 0.4, z * 0.4), vHondo(x * 0.75, y - r * 0.8, z * 0.75), vHondo(x * 0.95, y, z * 0.95)], [0.95, 0.6, 0.35, 0.15], '#5f4633', { lados: 7, suave: 8, clase: 0.5, mece: [0, 0.3] });
  copaHondo(S, az, nubes, { sombra: '#1b4a34', medio: '#4f8a3a', luz: '#e0cf58', n: 25, tam: 1.5, heno: 5 });
  for (const [x, y, z, l] of [[-4.4, 9.6, 0.8, 2.2], [4.6, 9.8, 0.6, 1.8], [-3.1, 10.8, 2.2, 3], [3.3, 10.9, 2.1, 3.6], [-5.8, 9.2, -0.4, 1.4], [6, 9.3, -0.2, 2.6]]) farolHondo(S, vHondo(x, y, z), l, 1.7);
}
/** Media cortina tejida de la puerta (se cierra juntando las dos). */
function cortinaHondo(S) {
  S.malla(12, 8, (u, v) => { const y = v * 3.45, w = y < 2.15 ? 1.35 : 1.35 * Math.sqrt(Math.max(0, 1 - ((y - 2.15) / 1.35) ** 2)); return vHondo(u * w, y, Math.sin(u * 15) * 0.07 * (1.2 - v)); }, '#ffffff', { cierra: false, clase: 2, mece: 0 });
}

function casaBuhoHondo(S, az) {
  const c = '#6f553f';
  S.malla(28, 14, (u, k) => { const a = u * TAU, r = (1.02 - k * 0.22 + 0.75 * Math.pow(1 - k, 5)) * (1 + 0.07 * Math.sin(a * 7) + 0.03 * Math.sin(a * 15 + k * 5)); return vHondo(Math.cos(a) * r, k * 3 - 0.05, Math.sin(a) * r); }, (u, k) => mezclaHondo('#43342b', c, 0.35 + k), { musgo: 1.1, grano: [10, 1.2] });
  raicesHondo(S, az, 8, 1.15, 0.9, c, 0.26);
  // Cuerpo de tablitas: la casa misma parece un búho.
  const perfil = [[0.75, 2.55], [1.42, 2.72], [1.62, 3.3], [1.6, 3.95], [1.4, 4.6], [1.05, 5.05]];
  S.torno(vHondo(0, 0, 0), perfil, (u, v) => mezclaHondo(Math.round(u * 24) % 2 ? '#b07a48' : '#9a673c', '#d9a562', v * 0.6), { lados: 24, musgo: 0.35, grano: [10, 2] });
  for (let f = 0; f < 3; f++) for (let i = 0; i < 7 - f; i++) { const a = PI_HONDO / 2 + (i - (6 - f) / 2) * 0.17, y = 2.98 + f * 0.2; S.bulto(vHondo(Math.cos(a) * 1.61, y, Math.sin(a) * 1.61), vHondo(0.15, 0.17, 0.07), f % 2 ? '#f1d9a0' : '#e2bd7c'); }
  for (const l of [-1, 1]) {
    const e = vHondo(l * 0.58, 4.02, 1.46), n = vHondo(l * 0.26, 0.04, 1).normalize(), lado = vHondo(0, 1, 0).cross(n).normalize(), alto = n.clone().cross(lado);
    const disco = (r, y, col, br) => S.malla(20, 1, (u, v) => { const a = u * TAU, R = r * (1 - v); return e.clone().addScaledVector(lado, Math.cos(a) * R).addScaledVector(alto, Math.sin(a) * R).addScaledVector(n, y); }, col, { brillo: br });
    disco(0.52, 0.06, '#5a3a26', 0); disco(0.42, 0.1, '#ffd45e', 1.05); disco(0.17, 0.13, '#6a2f12', 0);
    const aro = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * TAU; aro.push(e.clone().addScaledVector(lado, Math.cos(a) * 0.48).addScaledVector(alto, Math.sin(a) * 0.48).addScaledVector(n, 0.09)); } S.tubo(aro, [0.075, 0.075], '#7a4f30', { lados: 6, musgo: 0.6 });
    // Penachos y alas de paja.
    S.torno(vHondo(l * 0.95, 5, 0.35), [[0.42, 0], [0.3, 0.42], [0.12, 0.85], [0, 1.15]], (u, v) => mezclaHondo('#7d5a33', '#e2b260', v), { lados: 9, inclina: [l * 0.42, 0.1] });
    for (let i = 0; i < 4; i++) S.bulto(vHondo(l * (1.56 + i * 0.05), 3.75 - i * 0.24, 0.1 - i * 0.12), vHondo(0.16, 0.42, 0.55 - i * 0.06), i % 2 ? '#8a5f38' : '#a8763f', { musgo: 0.4 });
  }
  S.torno(vHondo(0, 3.5, 1.66), [[0, 0], [0.1, 0.14], [0.19, 0.38], [0, 0.46]], '#ff9f35', { lados: 6, inclina: [0, -0.3] });
  // Techo de hojas con chimenea de rama.
  S.torno(vHondo(0, 4.92, 0), [[1.3, -0.06], [1.75, 0], [1.42, 0.35], [0.95, 0.72], [0.45, 1.05], [0, 1.25]], (u, v) => mezclaHondo('#4f6b34', '#8fa84a', v + 0.2 * Math.sin(u * 50)), { lados: 22, musgo: 1 });
  for (let f = 0; f < 5; f++) for (let i = 0; i < 20 - f * 3; i++) { const a = (i / (20 - f * 3)) * TAU + f * 0.4, R = 1.72 - f * 0.34, d = vHondo(Math.cos(a), 0, Math.sin(a)); S.hoja('hoja', vHondo(d.x * R, 5 + f * 0.27, d.z * R), d.clone().setY(1.1), 0.7, 0.7, az() * 6, d.clone().setY(0.9), mezclaHondo('#54803a', '#c9c552', az() * 0.6 + f * 0.1), { clase: 2, mece: 0.2 }); }
  S.tubo([vHondo(0.62, 5.4, -0.5), vHondo(0.75, 6.3, -0.55)], [0.17, 0.14], '#8a7a68', { lados: 7 });
  // Balcón y escalera de cuerda.
  S.torno(vHondo(0, 0, 0), [[1.3, 2.42], [2.15, 2.5], [2.15, 2.6], [1.3, 2.62]], (u) => (Math.round(u * 26) % 2 ? '#a87848' : '#8f6339'), { lados: 26, musgo: 0.6 });
  for (let i = 0; i < 15; i++) { const a = PI_HONDO / 2 + 0.3 + (i / 14) * (TAU - 0.6), b = PI_HONDO / 2 + 0.3 + ((i + 1) / 14) * (TAU - 0.6), p = (q, y) => vHondo(Math.cos(q) * 2.05, y, Math.sin(q) * 2.05); S.tubo([p(a, 2.55), p(a, 3.15)], [0.05, 0.045], '#7a5234', { lados: 5 }); if (i < 14) S.tubo([p(a, 3.1), p((a + b) / 2, 3.02), p(b, 3.1)], [0.04, 0.04], '#c09058', { lados: 4 }); }
  for (const x of [-0.26, 0.26]) S.tubo([vHondo(x, 2.6, 2.1), vHondo(x, 0.02, 2.35)], [0.03, 0.03], '#d8b87c', { lados: 4, musgo: 0 });
  for (let i = 0; i < 7; i++) S.tabla(vHondo(-0.33, 0.25 + i * 0.34, 2.33 - i * 0.032), vHondo(0.33, 0.25 + i * 0.34, 2.33 - i * 0.032), 0.1, 0.07, '#a87848', { musgo: 0.2 });
  const nubes = [[0.2, 7.1, -1.5, 1.7], [2, 6.4, -1.3, 1.35], [-2, 6.5, -1.2, 1.4], [0.5, 6, -2.6, 1.4]];
  for (const [x, y, z] of nubes) S.tubo([vHondo(x * 0.3, 2.4, -0.7), vHondo(x * 0.75, 4.6, Math.min(-1.7, z)), vHondo(x, y, z)], [0.4, 0.28, 0.1], c, { suave: 6, clase: 0.5, mece: [0, 0.3] });
  copaHondo(S, az, nubes, { sombra: '#24532f', medio: '#5a9040', luz: '#dcd664', n: 27, tam: 1.05, heno: 2 });
  farolHondo(S, vHondo(1.75, 4.55, 1.3), 0.5, 1.4); farolHondo(S, vHondo(-1.75, 4.55, 1.3), 0.7, 1.4);
}

function cuevaHondo(S, az) {
  const W = 1.55, A = 2.75, arco = (y) => (y < A - W ? W : W * Math.sqrt(Math.max(0, 1 - ((y - A + W) / W) ** 2)));
  const dentro = (p) => p.z > -0.2 && p.y < A && Math.abs(p.x) < arco(p.y);
  S.malla(110, 30, (u, v) => {
    const a = u * TAU, k = v * PI_HONDO * 0.5, e = Math.pow(Math.cos(k), 0.55), ca = Math.cos(a), sa = Math.sin(a), q = Math.pow(Math.pow(Math.abs(ca), 3) + Math.pow(Math.abs(sa), 3), -1 / 3);
    const nudo = 1 + 0.06 * Math.sin(a * 5 + v * 7) + 0.045 * Math.sin(a * 13 - v * 11) + 0.03 * Math.sin(a * 23 + v * 17), p = vHondo(ca * q * 4.15 * e * nudo, 4.1 * Math.pow(Math.sin(k), 0.9) * nudo - 0.05, sa * q * 2.55 * e * nudo);
    if (p.z > 0 && p.y < A && Math.abs(p.x) < arco(p.y)) p.z -= 3.2 * Math.min(1, (arco(p.y) - Math.abs(p.x)) * 3 + 0.3);
    return p;
  }, (u, v, p) => (p.y < A - 0.02 && Math.abs(p.x) < arco(p.y) && p.z < 1.7 && Math.sin(u * TAU) > 0.3 ? mezclaHondo('#ff9c3e', '#5a2412', p.y / A * 0.8 + Math.abs(p.x) * 0.25) : mezclaHondo('#5a5a4c', '#8b8a72', 0.4 + v * 0.5 + 0.4 * Math.sin(u * 60 + v * 20))), { grano: [18, 4], musgo: (u, v, p) => (Math.abs(p.x) < arco(p.y) && p.z < 1.7 && Math.sin(u * TAU) > 0.3 && p.y < A ? 0 : 1.35), brillo: (u, v, p) => (Math.abs(p.x) < arco(p.y) && p.z < 1.7 && Math.sin(u * TAU) > 0.3 && p.y < A ? 0.55 : 0) });
  for (let i = 0; i < 15; i++) { const a = -0.25 + (i / 14) * (PI_HONDO + 0.5), r = W + 0.32; S.piedra(vHondo(Math.cos(a) * r, Math.max(0.2, A - W + Math.sin(a) * r), 2.15 - Math.abs(Math.sin(a)) * 0.35), vHondo(0.46, 0.4, 0.5), ['#8f9080', '#a19f8a', '#7c8073'][i % 3], 90 + i, { detalle: 2, musgo: 0.9 }); }
  for (const [x, z, t] of [[-3.7, 1.9, 0.9], [3.8, 1.7, 1], [-4.1, 0.2, 0.8], [2.9, 2.5, 0.55], [-2.8, 2.6, 0.5]]) S.piedra(vHondo(x, t * 0.4, z), vHondo(t, t * 0.8, t * 0.9), '#83897a', 120 + x * 3, { detalle: 2 });
  // Encino viejo encima: sus raíces abrazan la entrada.
  S.tubo([vHondo(-0.6, 3.6, -0.4), vHondo(-0.8, 5, -0.5), vHondo(-0.2, 6.4, -0.7)], [0.75, 0.48, 0.34], '#64492f', { lados: 9, suave: 8 });
  for (const [x, g, f] of [[-2.1, 0.3, 0.05], [-1.7, -0.4, 0.7], [2, 0.5, 0.1], [2.5, -0.3, 0.2], [-0.4, 0.2, 2.25], [3.4, 0.2, 0.3]]) S.tubo([vHondo(-0.6, 4.1, -0.2), vHondo(x * 0.55, 4.1, 0.9), vHondo(x * 0.9, 3.4, 2.05), vHondo(x + g * 0.4, 1.7 + f * 0.6, 2.72), vHondo(x + g, f, 2.85)], [0.4, 0.3, 0.22, 0.16, 0.05], '#80603f', { lados: 7, suave: 12, musgo: 0.55 });
  const nubes = [[-0.2, 7.6, -1, 1.7], [1.6, 6.8, -0.8, 1.3], [-2, 6.9, -0.9, 1.35], [-0.2, 6.6, -2.3, 1.4]];
  for (const [x, y, z] of nubes) S.tubo([vHondo(-0.3, 5.8, -0.6), vHondo(x * 0.8, y - 0.4, z)], [0.28, 0.1], '#64492f', { clase: 0.5, mece: [0, 0.3] });
  copaHondo(S, az, nubes, { celda: 'encino', sombra: '#2f4f2a', medio: '#7a8a38', luz: '#e8c152', n: 28, tam: 1, heno: 2 });
  farolHondo(S, vHondo(-1.2, 3, 2.75), 0.35, 1.5); farolHondo(S, vHondo(1.25, 2.95, 2.75), 0.6, 1.5);
  S.malla(6, 3, (u, v) => vHondo((u - 0.5) * 2.9, 0.03, -0.7 + v * 3), (u, v) => mezclaHondo('#e8741c', '#b0602a', v), { cierra: false, voltea: true, brillo: 0.6 });
  S.bulto(vHondo(-0.2, 0.16, 0.5), vHondo(1.05, 0.24, 0.6), '#5f8f3c', { detalle: 2, musgo: 1 }); S.bulto(vHondo(-0.75, 0.42, 0.4), vHondo(0.36, 0.17, 0.3), '#d9503e', { detalle: 2 });
  S.torno(vHondo(0.95, 0, 1), [[0, 0], [0.22, 0], [0.27, 0.16], [0.22, 0.36], [0, 0.42]], '#ffb52e', { lados: 10, brillo: 0.7 });
  // Tarros de miel y leña: aquí vive alguien.
  for (const [x, z, t] of [[2.35, 3.05, 1], [2.75, 3.2, 0.8], [2.5, 3.45, 0.62]]) { S.torno(vHondo(x, 0, z), [[0, 0], [0.22, 0], [0.27, 0.16], [0.22, 0.36], [0.17, 0.4]], '#e8a02c', { s: t, lados: 10, brillo: 0.3 }); S.torno(vHondo(x, 0.38 * t, z), [[0.21, 0], [0.22, 0.05], [0, 0.12]], '#f4e4bc', { s: t, lados: 10 }); }
  for (let i = 0; i < 6; i++) { const y = 0.14 + (i > 2 ? 0.24 : 0) + (i > 4 ? 0.24 : 0), z = 3 + (i % 3) * 0.26 + (i > 2 ? 0.13 : 0) - (i > 4 ? 0.4 : 0); S.tubo([vHondo(-3.1, y, z), vHondo(-2.1, y, z)], [0.13, 0.13], '#a5764a', { lados: 7, musgo: 0.2 }); S.bulto(vHondo(-2.1, y, z), vHondo(0.03, 0.12, 0.12), '#d8ad6c'); }
}

function puenteHondo(S, az) {
  const L = 2.85, tonos = ['#a87a4c', '#96683e', '#b88a58', '#8a6040'];
  for (const x of [-1.5, 0, 1.5]) S.tubo([vHondo(x, -0.2, -L), vHondo(x, -0.2, L)], [0.13, 0.13], '#5a4230', { lados: 6 });
  for (let i = 0; i < 17; i++) { const z = -L + 0.17 + i * ((L * 2 - 0.34) / 16), g = (az() - 0.5) * 0.05; S.tabla(vHondo(-1.88 - az() * 0.1, -0.035 + az() * 0.02, z + g), vHondo(1.88 + az() * 0.1, -0.035 + az() * 0.02, z - g), 0.3, 0.09, tonos[Math.floor(az() * 4)], { musgo: 0.28 }); }
  for (const l of [-1, 1]) {
    const x = l * 2.02, pasa = [];
    for (let i = 0; i < 5; i++) { const z = -L + 0.15 + i * ((L * 2 - 0.3) / 4), h = 0.95 + Math.sin((i / 4) * PI_HONDO) * 0.22; S.tubo([vHondo(x, -0.55, z), vHondo(x, h + 0.06, z)], [0.12, 0.1], '#6e4d32', { lados: 7 }); S.bulto(vHondo(x, h + 0.1, z), vHondo(0.13, 0.1, 0.13), '#8f6a44', { musgo: 1 }); pasa.push(vHondo(x, h - 0.06, z)); }
    S.tubo(pasa, [0.085, 0.085], '#a87a4c', { lados: 7, suave: 10 }); S.tubo(pasa.map((p) => p.clone().setY(p.y * 0.52)), [0.055, 0.055], '#8a6040', { lados: 6, suave: 8 });
    for (let i = 0; i < 7; i++) { const z = -L * 0.8 + i * 0.75; S.hoja('hoja', vHondo(x + l * 0.08, 0.72 + az() * 0.3, z), vHondo(l * 0.6, 0.8, 0.5), 0.42, 0.42, az() * 6, vHondo(l * 0.3, 1, 0.2), i % 2 ? '#7fb84e' : '#5a9a48', { clase: 2, mece: 0.4 }); }
  }
  for (const [x, z] of [[-2.02, L + 0.02], [2.02, -L - 0.02], [2.02, L + 0.02], [-2.02, -L - 0.02]]) { S.tubo([vHondo(x, 0, z), vHondo(x, 1.75, z), vHondo(x * 0.86, 1.9, z)], [0.08, 0.05], '#6e4d32', { lados: 6 }); farolHondo(S, vHondo(x * 0.86, 1.9, z), 0.14, 1.15); }
}
/** Nido de tecolotitos sobre un tocón bajito. */
function nidoHondo(S, az) {
  S.torno(vHondo(0, 0, 0), [[0.42, -0.02], [0.34, 0.1], [0.32, 0.34], [0, 0.35]], '#6b523c', { lados: 11, musgo: 1 });
  for (let i = 0; i < 16; i++) { const a = i * 0.8, p = (q, r) => vHondo(Math.cos(q) * r, 0.36 + (i % 4) * 0.045, Math.sin(q) * r); S.tubo([p(a, 0.37), p(a + 0.5, 0.42), p(a + 1, 0.36)], [0.03, 0.03], ['#a07a4a', '#7d5c38', '#c49a5c'][i % 3], { lados: 4, musgo: 0 }); }
  for (const [x, z, c, t] of [[-0.17, 0.02, '#c9a274', 1], [0.17, 0.05, '#b08860', 0.92], [0.01, -0.16, '#dcbc90', 0.86]]) { S.bulto(vHondo(x, 0.56, z), vHondo(0.16 * t, 0.19 * t, 0.15 * t), c, { detalle: 2 }); for (const l of [-1, 1]) { S.bulto(vHondo(x + l * 0.058, 0.61, z + 0.125 * t), vHondo(0.052, 0.052, 0.025), '#fff4d8'); S.tubo([vHondo(x + l * 0.088, 0.6, z + 0.152 * t), vHondo(x + l * 0.03, 0.6, z + 0.156 * t)], [0.01, 0.01], '#2a1a18', { lados: 3 }); } S.bulto(vHondo(x, 0.57, z + 0.15 * t), vHondo(0.02, 0.03, 0.02), '#ff9f35', { detalle: 0 }); }
  az();
}

// ───────────────────────────── Sombreadores ─────────────────────────────────

const RECORTE_HONDO = /* glsl */ `
float puntosHondo(vec2 p) { vec2 q = mod(floor(p), 4.0); vec2 a = mod(q, 2.0), b = floor(q * 0.5);
  return (4.0 * mod(2.0 * a.x + 3.0 * a.y, 4.0) + mod(2.0 * b.x + 3.0 * b.y, 4.0) + 0.5) / 16.0; }
// 0 = tapa al héroe, 1 = se ve completo.
float despejeHondo(vec3 p, vec3 h) { vec3 c = h + vec3(0.0, 0.9, 0.0) - cameraPosition, q = p - cameraPosition; float l = length(c); c /= l; float k = dot(q, c);
  return max(smoothstep(2.3, 4.3, length(q - c * k)), smoothstep(l - 2.4, l - 1.0, k)); }`;

/** Materiales y uniformes de esta tierra. */
function materialesHondo(X) {
  const receta = (sh, borde) => {
    Object.assign(sh.uniforms, { viento: VIENTO, tRuido: { value: X.ruido }, heroe: X.heroe });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        uniform float viento; attribute vec4 dato; attribute vec2 grano; varying vec4 vDato; varying vec2 vGrano; varying vec3 vMundo; varying vec3 vNM;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vDato = dato; vGrano = grano;
        mat4 mm = modelMatrix;
        #ifdef USE_INSTANCING
          mm = modelMatrix * instanceMatrix;
        #endif
        vec2 lugar = mm[3].xz;
        float ola = sin(viento * 1.3 + lugar.x * 0.4 + lugar.y * 0.3) * (0.6 + 0.4 * sin(viento * 0.6 + lugar.x * 0.11));
        float hojita = sin(viento * 4.2 + position.x * 6.0 + position.z * 8.0 + lugar.x) * 0.32;
        transformed += dato.x * vec3((ola + hojita) * 0.085, hojita * 0.03, (ola * 0.5 - hojita) * 0.07);
        ${borde ? 'transformed += normal * 0.032 / max(0.3, length(mm[0].xyz));' : ''}
        vMundo = (mm * vec4(transformed, 1.0)).xyz; vNM = normalize(mat3(mm) * normal);`);
    if (borde) sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nif (dato.y > 0.75) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);');
  };
  const planta = toon('#ffffff', { mapa: X.pliego });
  planta.vertexColors = true; planta.side = THREE.DoubleSide; planta.alphaTest = 0.4;
  const antes = planta.onBeforeCompile;
  planta.onBeforeCompile = (sh) => {
    antes(sh); receta(sh, false);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D tRuido; uniform vec3 heroe; varying vec4 vDato; varying vec2 vGrano; varying vec3 vMundo; varying vec3 vNM;\n${RECORTE_HONDO}`)
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
        if (vDato.y > 0.25 && vDato.y < 1.5 && despejeHondo(vMundo, heroe) < puntosHondo(gl_FragCoord.xy)) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (vDato.y < 0.25) {
          vec4 veta = texture2D(tRuido, vGrano * vec2(0.5, 0.22)), r = texture2D(tRuido, vMundo.xz * 0.19 + vMundo.y * 0.13);
          diffuseColor.rgb *= 0.62 + 0.72 * mix(veta.r, veta.g * veta.b * 1.6, 0.45);
          if (!gl_FrontFacing) diffuseColor.rgb *= vec3(0.3, 0.22, 0.18);
          float m = (gl_FrontFacing ? 1.0 : 0.0) * smoothstep(0.52, 0.72, vNM.y * 0.62 + r.g * 0.62 - 0.1) * clamp(vDato.z, 0.0, 1.0);
          m = max(m, smoothstep(0.62, 0.74, r.r) * clamp(vDato.z - 0.6, 0.0, 1.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.075, 0.19, 0.035), vec3(0.27, 0.4, 0.07), clamp(r.b * 0.5 + (texture2D(tRuido, vMundo.xz * 1.1 + vMundo.y).a - 0.25) * 0.8, 0.0, 1.0)), m);
        }`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vDato.w;')
      .replace('colorBorde * fuerzaBorde *', 'colorBorde * fuerzaBorde * (vDato.y > 0.25 ? 0.1 : 0.55) *');
  };
  planta.customProgramCacheKey = () => 'planta-hondo';
  const borde = new THREE.MeshBasicMaterial({ color: '#1d1a17', side: THREE.BackSide });
  borde.customProgramCacheKey = () => 'borde-hondo';
  borde.onBeforeCompile = (sh) => {
    receta(sh, true);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 heroe; varying vec4 vDato; varying vec3 vMundo;\n${RECORTE_HONDO}`)
      .replace('#include <map_fragment>', 'if (vDato.y > 0.25 && despejeHondo(vMundo, heroe) < 0.98) discard;');
  };

  const piso = toon('#ffffff', { mapa: X.pasto });
  const antesPiso = piso.onBeforeCompile;
  piso.onBeforeCompile = (sh) => {
    antesPiso(sh);
    Object.assign(sh.uniforms, { viento: VIENTO, tRuido: { value: X.ruido }, tCampo: { value: X.campo }, tTono: { value: X.tono }, tPasto: { value: X.pasto }, tTierra: { value: X.tierra }, tHojas: { value: X.hojas } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPiso;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPiso = position.xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPiso; uniform float viento; uniform sampler2D tRuido, tCampo, tTono, tPasto, tTierra, tHojas;')
      .replace('#include <map_fragment>', `
        vec2 uvC = vPiso / ${LADO_HONDO.toFixed(1)} + 0.5;
        vec4 cam = texture2D(tCampo, uvC), ton = texture2D(tTono, uvC);
        vec4 r1 = texture2D(tRuido, vPiso * 0.043), r2 = texture2D(tRuido, vPiso * 0.21);
        float g1 = texture2D(tPasto, vPiso * 0.27).r, g2 = texture2D(tPasto, vPiso.yx * 0.09 + 0.3).r, g = g1 * 0.7 + g2 * 0.3;
        float dc = cam.r * 5.0 + (r1.r - 0.5) * 1.1 + (r2.g - 0.5) * 0.9 + (g1 - 0.5) * 0.35;
        float dr = cam.g * 8.0 + (r2.r - 0.5) * 0.9;
        vec3 piso = ton.rgb * (0.12 + g * 1.55) * mix(0.84, 1.16, r1.g);
        // Colchones de musgo.
        float mus = smoothstep(0.56, 0.66, r1.b * 0.7 + r2.b * 0.35 + cam.b * 0.1);
        piso = mix(piso, mix(vec3(0.045, 0.15, 0.04), vec3(0.3, 0.44, 0.075), r2.a * 0.75 + g1 * 0.25) * (0.6 + 0.4 * ton.rgb / max(0.05, ton.g)), mus * 0.72);
        vec3 hojas = texture2D(tHojas, vPiso * 0.3).rgb;
        float kh = smoothstep(0.5, 0.62, cam.b * 0.62 + r1.a * 0.5 + (r2.g - 0.5) * 0.35);
        piso = mix(piso, hojas * mix(vec3(1.0), ton.rgb * 3.4, 0.35), kh * 0.78);
        vec3 tierra = texture2D(tTierra, vPiso * 0.23).rgb * vec3(0.76, 0.88, 1.04) * mix(vec3(1.0), ton.rgb / max(0.02, dot(ton.rgb, vec3(0.3, 0.6, 0.1))), 0.28);
        piso = mix(piso, tierra * vec3(0.4, 0.42, 0.36), smoothstep(1.75, 1.42, dc) * 0.85);
        piso = mix(piso, tierra * mix(0.92, 1.35, r2.b), smoothstep(1.42, 1.12, dc));
        // Orilla del arroyo: lodo húmedo y guijarros.
        vec3 lodo = mix(tierra * vec3(0.42, 0.42, 0.38), vec3(0.42, 0.37, 0.24) * (0.55 + g2), smoothstep(0.55, 0.7, r2.a));
        piso = mix(piso, lodo, smoothstep(3.25, 2.6, dr));
        piso = mix(piso, vec3(0.03, 0.075, 0.06), smoothstep(2.2, 1.7, dr));
        // Luz que se cuela entre las copas: manchas doradas sobre sombra azul verdosa.
        float cl = texture2D(tRuido, vPiso * 0.075 + vec2(sin(viento * 0.25), cos(viento * 0.21)) * 0.006).g * 0.62 + texture2D(tRuido, vPiso * 0.19 - vec2(viento * 0.003, 0.0)).r * 0.38;
        cl = smoothstep(0.42, 0.6, cl + ton.a * 0.3 - cam.b * 0.16);
        piso *= mix(vec3(0.6, 0.8, 0.8), vec3(1.22, 1.14, 0.86), cl) * (1.0 - cam.b * 0.18) * (1.0 + ton.a * vec3(0.5, 0.42, 0.12));
        diffuseColor.rgb *= piso;`);
  };
  piso.customProgramCacheKey = () => 'piso-hondo';
  return { planta, borde, piso };
}

const NIEBLA_HONDO = () => ({ fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 100 } });

/** Arroyo: una cinta que sigue el cauce, con corriente, espuma y reflejos. */
function arroyoHondo(T, X, puentes) {
  const n = 200, W = 2.7, P = [], U = [], I = [], largo = T.curva.getLength();
  for (let i = 0; i <= n; i++) {
    const p = T.curva.getPointAt(i / n), t = T.curva.getTangentAt(i / n);
    for (const l of [-1, 1]) { P.push(p.x - t.z * l * W, AGUA_HONDO, p.z + t.x * l * W); U.push((i / n) * largo, l * W); }
    if (i < n) { const o = i * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({
    fog: true, side: THREE.DoubleSide,
    uniforms: { viento: VIENTO, tRuido: { value: X.ruido }, tCampo: { value: X.campo }, puentes: { value: puentes.map((p) => new THREE.Vector2(p.x, p.z)) }, ...NIEBLA_HONDO() },
    vertexShader: `varying vec2 vU; varying vec3 vP;
      #include <fog_pars_vertex>
      void main() { vU = uv; vP = position; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float viento; uniform sampler2D tRuido, tCampo; uniform vec2 puentes[3]; varying vec2 vU; varying vec3 vP;
      #include <fog_pars_fragment>
      void main() {
        float t = viento, r0 = texture2D(tRuido, vP.xz * 0.21).r;
        float lado = abs(vU.y) + sin(vP.x * 1.3 + vP.z * 0.7) * 0.13 + sin(vP.x * 2.9 - vP.z * 1.3) * 0.08 + (r0 - 0.5) * 0.1, medio = 1.0 - smoothstep(0.4, 1.9, lado);
        float roca = texture2D(tCampo, vP.xz / ${LADO_HONDO.toFixed(1)} + 0.5).a * 2.0;
        vec2 q = vec2(vU.x, vU.y + sin(vU.x * 0.5) * 0.25);
        vec4 a = texture2D(tRuido, vec2(q.x * 0.055 - t * 0.075, q.y * 0.24)), b = texture2D(tRuido, vec2(q.x * 0.11 - t * 0.13, q.y * 0.4 + a.r * 0.18));
        vec3 c = mix(vec3(0.1, 0.36, 0.3), vec3(0.012, 0.115, 0.125), medio);
        c = mix(c, vec3(0.045, 0.3, 0.27), smoothstep(0.42, 0.75, a.g));
        // Hilos claros estirados por la corriente.
        float hilo = smoothstep(0.035, 0.0, abs(b.g - 0.5)) * smoothstep(0.42, 0.7, a.b) + smoothstep(0.03, 0.0, abs(b.b - 0.55)) * smoothstep(0.5, 0.7, a.r) * 0.7;
        c = mix(c, vec3(0.5, 0.86, 0.72), clamp(hilo, 0.0, 1.0) * 0.62);
        float destello = smoothstep(0.71, 0.8, b.a * 0.6 + a.a * 0.45); c += vec3(0.75, 0.7, 0.38) * destello * 0.6;
        float esp = smoothstep(1.82, 1.9, lado + (b.r - 0.5) * 0.28) + smoothstep(0.42, 0.2, roca + (b.g - 0.5) * 0.5) * 0.95 + smoothstep(0.1, 0.0, abs(roca - 0.75 - 0.15 * sin(t * 1.6 + r0 * 9.0))) * 0.4 * smoothstep(0.45, 0.6, b.r);
        c = mix(c, vec3(0.8, 0.95, 0.84), clamp(esp, 0.0, 1.0) * 0.85);
        for (int i = 0; i < 3; i++) { vec2 d = abs(vP.xz - puentes[i] - vec2(0.45, 0.0)); c *= 1.0 - 0.6 * smoothstep(2.6, 2.1, d.x) * step(d.y, 4.0); }
        c *= mix(vec3(0.72, 0.85, 0.85), vec3(1.15, 1.1, 0.9), smoothstep(0.4, 0.62, texture2D(tRuido, vP.xz * 0.075).g));
        gl_FragColor = vec4(c * 1.15, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}

/** Rayos de sol entre las copas. */
function rayosHondo(X, claros) {
  const g = new THREE.InstancedBufferGeometry(), base = [], tinte = [];
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  claros.forEach((q, i) => { base.push(q.x, q.z, q.r, i * 1.7); tinte.push(q.c.r, q.c.g, q.c.b); });
  g.setAttribute('base', new THREE.InstancedBufferAttribute(new Float32Array(base), 4)); g.setAttribute('tinte', new THREE.InstancedBufferAttribute(new Float32Array(tinte), 3));
  g.instanceCount = claros.length;
  const dir = vHondo(...SOL_HONDO).normalize();
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { viento: VIENTO, tRuido: { value: X.ruido }, dir: { value: dir }, heroe: X.heroe, fuerza: X.rayo },
    vertexShader: `attribute vec4 base; attribute vec3 tinte; uniform vec3 dir; varying vec2 vR; varying vec4 vT; varying vec3 vMundo;
      void main() { vec3 p = vec3(base.x, 0.0, base.y) + dir * position.y * 11.0; vec3 l = normalize(cross(dir, cameraPosition - p));
        p += l * position.x * base.z * mix(1.0, 0.72, position.y); vR = position.xy; vT = vec4(tinte, base.w); vMundo = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float viento, fuerza; uniform vec3 heroe; uniform sampler2D tRuido; varying vec2 vR; varying vec4 vT; varying vec3 vMundo;
      ${RECORTE_HONDO}
      void main() { float n = texture2D(tRuido, vec2(vR.x * 0.16 + vT.w, viento * 0.012 + vT.w * 0.3)).r, h = texture2D(tRuido, vec2(vR.x * 0.42 + vT.w * 0.7, viento * 0.02)).g;
        float a = smoothstep(1.0, 0.35, abs(vR.x)) * smoothstep(0.38, 0.8, n * 0.5 + h * 0.6) * smoothstep(0.0, 0.3, vR.y) * pow(1.0 - vR.y, 0.9);
        gl_FragColor = vec4(vT.rgb * a * fuerza * mix(0.12, 1.0, despejeHondo(vMundo, heroe)), 1.0); }`,
  });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; return o;
}

/** Neblina baja que corre sobre el arroyo y entre los troncos. */
function brumaHondo(X) {
  const g = new THREE.PlaneGeometry(150, 150); g.rotateX(-PI_HONDO / 2); g.translate(0, 0.5, 0);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { viento: VIENTO, tRuido: { value: X.ruido }, tCampo: { value: X.campo }, heroe: X.heroe },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float viento; uniform vec3 heroe; uniform sampler2D tRuido, tCampo; varying vec2 vP;
      void main() { vec4 cam = texture2D(tCampo, vP / ${LADO_HONDO.toFixed(1)} + 0.5);
        float n = texture2D(tRuido, vP * 0.022 + vec2(viento * 0.004, viento * 0.0015)).r * 0.6 + texture2D(tRuido, vP * 0.05 - vec2(viento * 0.007, 0.0)).g * 0.4;
        float orilla = max(smoothstep(30.0, 44.0, max(abs(vP.x), abs(vP.y))), smoothstep(0.75, 0.1, cam.g) * 0.42);
        float a = smoothstep(0.42, 0.85, n + orilla * 0.35) * (0.3 + orilla * 0.55) * smoothstep(1.5, 6.5, length(vP - heroe.xz)) * smoothstep(0.1, 0.4, cam.r + orilla * 0.3);
        gl_FragColor = vec4(mix(vec3(0.33, 0.58, 0.5), vec3(0.72, 0.8, 0.5), n), a * 0.32);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const o = new THREE.Mesh(g, m); o.renderOrder = 4; o.frustumCulled = false; return o;
}

/** Polen dorado y luciérnagas: una sola nube de puntos que acompaña al héroe. */
function motasHondo(X, n = 230) {
  const az = semilla(64), P = [], K = [];
  for (let i = 0; i < n; i++) { P.push(az() * 44, 0.35 + Math.pow(az(), 1.5) * 5.5, az() * 52); K.push(i % 3 ? 0 : 1, az() * TAU, 0.6 + az() * 0.9); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('clase', new THREE.Float32BufferAttribute(K, 3));
  const alto = { value: 800 };
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { viento: VIENTO, heroe: X.heroe, alto, calma: X.calma },
    vertexShader: `attribute vec3 clase; uniform float viento, alto, calma; uniform vec3 heroe; varying vec4 vC;
      void main() { vec3 p = position; float t = viento, f = clase.y; vec2 caja = vec2(44.0, 52.0);
        p.xz += vec2(sin(t * 0.23 + f) * 1.4 + t * 0.12 * (1.0 - clase.x), cos(t * 0.19 + f * 2.0) * 1.4); p.y += sin(t * 0.6 + f * 3.0) * 0.35;
        vec2 o = heroe.xz - caja * vec2(0.5, 0.62); p.xz = o + mod(p.xz - o, caja);
        float late = mix(0.55 + 0.45 * sin(t * 0.8 + f * 5.0), mix(smoothstep(0.05, 0.9, sin(t * 1.5 + f * 7.0)), 0.7, calma), clase.x);
        vC = vec4(mix(vec3(1.0, 0.85, 0.42) * 0.55, vec3(0.85, 1.25, 0.28) * 1.5, clase.x), late);
        vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(alto * projectionMatrix[1][1] * mix(0.07, 0.24, clase.x) * clase.z / -mv.z, 2.0, 40.0); }`,
    fragmentShader: `varying vec4 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d); gl_FragColor = vec4(vC.rgb * (a * a * 0.6 + smoothstep(0.35, 0.1, d)) * vC.a, 1.0); }`,
  });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 8;
  const v = new THREE.Vector2(); o.onBeforeRender = (r) => { alto.value = (r.getRenderTarget()?.height || r.getDrawingBufferSize(v).y) * 0.5; };
  return o;
}

/** Piso con cauce hundido: renglones apretados junto al arroyo y anchos lejos. */
function sueloMallaHondo(T) {
  const xs = [], zs = [], P = [], N = [], U = [], I = [];
  for (let x = -100; x < -44; x += 14) xs.push(x); for (let x = -44; x <= 44; x += 0.8) xs.push(x); for (let x = 58; x <= 100; x += 14) xs.push(x);
  for (let z = -110; z < -1.5; z += 9) zs.push(z); for (let z = -1.5; z <= 12; z += 0.3) zs.push(z); for (let z = 20; z <= 100; z += 10) zs.push(z);
  for (const z of zs) for (const x of xs) {
    const cerca = z > -1.4 && z < 11.9, y = cerca ? -0.55 * pasoHondo(2.35, 1.35, T.rio(x, z) + Math.sin(x * 1.3 + z * 0.7) * 0.13 + Math.sin(x * 2.9 - z * 1.3) * 0.08) : 0;
    P.push(x, y, z); N.push(0, 1, 0); U.push(0, 0);
  }
  const w = xs.length;
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < w - 1; i++) { const o = j * w + i; I.push(o, o + w, o + 1, o + 1, o + w, o + w + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return g;
}

// ───────────────────────────── Montaje ──────────────────────────────────────

const VARIANTES_HONDO = { arbolviejo: 2, pinohondo: 2, encino: 2, helecho: 2, hongo: 3, hongote: 3 };
const CON_BORDE_HONDO = new Set(['hongo', 'roca', 'penasco', 'tocon', 'tronco', 'colmena', 'hongote', 'piedraruna']);

export function montarHondo(mapa) {
  const raiz = new THREE.Group(), T = terrenoHondo(mapa), az = semilla(4242), propias = [];
  const lista = mapa.decor.filter((d) => d.tipo !== 'choque');
  const firmes = lista.filter((d) => d.r > 0 || d.caja).concat([{ x: 6.2, z: 25.4, r: 0.6 }]);
  const ocupado = (x, z, aire) => firmes.some((d) => (d.caja ? Math.abs(d.x - x) < d.caja[0] + aire && Math.abs(d.z - z) < d.caja[1] + aire : Math.hypot(d.x - x, d.z - z) < d.r * 1.05 + aire));

  // Claros donde entra el sol: lejos de troncos.
  const claros = [[1.6, 25.4, 2.4], [3.4, -18.6, 2.4], [24.4, 21.4, 2.6], [-24.4, 21, 2.4], [-24, -10.4, 2.6], [20.6, -8, 2.2], [1, 11.4, 2]].map(([x, z, r]) => ({ x, z, r }));
  for (let i = 0; i < 900 && claros.length < 44; i++) { const x = (az() * 2 - 1) * 35, z = (az() * 2 - 1) * 35, r = 1.1 + az() * 1.3; if (!ocupado(x, z, 1.5) && Math.hypot(x - 25.4, z + 14) > 6 && Math.hypot(x, z + 26) > 5.5 && claros.every((q) => Math.hypot(q.x - x, q.z - z) > 6.5)) claros.push({ x, z, r }); }
  for (const q of claros) q.c = T.luz(q.x, q.z).multiply(new THREE.Color(1, 0.76, 0.34));
  // Piedras del arroyo.
  const piedras = [];
  for (let i = 0; i < 74; i++) {
    const u = 0.17 + az() * 0.66, p = T.curva.getPointAt(u), t = T.curva.getTangentAt(u), orilla = i % 3 > 0, l = (orilla ? 2.05 + az() * 0.55 : az() * 1.3) * (az() < 0.5 ? -1 : 1), x = p.x - t.z * l, z = p.z + t.x * l;
    if (mapa.rio.puentes.some((b) => Math.abs(b.x - x) < 2.9) || piedras.some((q) => Math.hypot(q.x - x, q.z - z) < 0.75)) continue;
    piedras.push({ x, z, r: orilla ? 0.24 : 0.34, tam: orilla ? 0.22 + az() * 0.22 : 0.36 + az() * 0.24, rot: az() * TAU, y: orilla ? -0.06 : -0.26 });
  }

  const X = { ruido: ruidoHondo(), pliego: pliegoHondo(), pasto: sueloHondo('pasto'), tierra: sueloHondo('tierra'), hojas: sueloHondo('hojas'), heroe: { value: vHondo(0, 0, 0) }, rayo: { value: 0.6 }, calma: { value: 0 } };
  [X.campo, X.tono] = camposHondo(mapa, T, claros, piedras);
  const mat = materialesHondo(X);
  const piso = new THREE.Mesh(sueloMallaHondo(T), mat.piso); piso.receiveShadow = true; piso.frustumCulled = false; raiz.add(piso);
  raiz.add(arroyoHondo(T, X, mapa.rio.puentes));

  // ── Plantas repetidas ──
  const recortables = [], O = new THREE.Object3D(), tinte = new THREE.Color();
  const molde = (tipo, v) => { const S = costalHondo(); PLANTAS_HONDO[tipo](S, semilla(tipo.length * 100 + v * 31 + 7), v); return S.cerrar(); };
  const sembrar = (geo, lugares, { sombra = true, borde = false, aire = 0, color = (q, c) => T.luz(q.x, q.z, c).multiplyScalar(0.86 + az() * 0.16), estira = 0 } = {}) => {
    if (!lugares.length) return;
    const m = new THREE.InstancedMesh(geo, mat.planta, lugares.length);
    lugares.forEach((q, i) => {
      O.position.set(q.x, q.y || 0, q.z); O.rotation.set(0, q.tipo === 'penasco' ? Math.sin(q.rot) * 0.45 : q.rot || 0, 0); O.scale.setScalar(q.tam || 1); O.scale.y *= 1 + (az() - 0.5) * estira; O.updateMatrix();
      m.setMatrixAt(i, O.matrix); m.setColorAt(i, color(q, tinte));
    });
    m.castShadow = sombra; m.receiveShadow = true; m.frustumCulled = false; raiz.add(m);
    let b = null;
    if (borde) { b = new THREE.InstancedMesh(geo, mat.borde, 1); b.instanceMatrix = m.instanceMatrix; b.frustumCulled = false; raiz.add(b); }
    recortables.push({ m, b, mat: m.instanceMatrix.array.slice(), col: m.instanceColor.array.slice(), n: lugares.length, aire });
  };
  const fijas = lista.filter((d) => !['casabuho', 'cueva', 'arbolhueco'].includes(d.tipo));
  for (const tipo of new Set(fijas.map((d) => d.tipo))) {
    const V = VARIANTES_HONDO[tipo] || 1, todos = fijas.filter((d) => d.tipo === tipo && !d.orilla);
    for (let v = 0; v < V; v++) sembrar(molde(tipo, v), todos.filter((d, i) => (tipo.startsWith('hongo') ? d.tono % 3 : i % V) === v), { borde: CON_BORDE_HONDO.has(tipo), aire: /arbol|pino|encino/.test(tipo) ? 3 : 1, estira: /arbol|pino|encino/.test(tipo) ? 0.2 : 0 });
  }
  // Horizonte: la cerca de la tierra y varias filas más que se pierden en la neblina.
  const lejos = [[], []];
  for (const d of lista) if (d.orilla) lejos[d.tipo === 'arbolviejo' ? 1 : 0].push({ ...d, tam: d.tam * (d.z > 34 ? 0.72 : 1) });
  for (let i = 0; i < 2600; i++) {
    const x = (az() * 2 - 1) * 62, z = -66 + az() * 122, m = Math.max(Math.abs(x), Math.abs(z)); if (m < 40.5 || Math.abs(z - 5.4) < 3 || (z > 38 && Math.abs(x) < 3) || az() > 0.36) continue;
    lejos[az() < 0.35 ? 1 : 0].push({ x, z, tam: (z > 34 ? 0.75 : 1.05) + az() * 0.55, rot: az() * TAU });
  }
  lejos.forEach((l, v) => sembrar(molde('fondo', v), l, { aire: 3, estira: 0.3, color: (q, c) => c.set('#ffffff').multiplyScalar(0.72 + az() * 0.22) }));
  sembrar(molde('roca', 0), piedras, { borde: true, aire: 1, color: (q, c) => c.setScalar(0.85 + az() * 0.15) });

  // Pasto, matitas, flores y helechos extra, en manojos.
  const pasto = [], trebol = [], flores = [], frondas = [];
  // Las distancias ya están en la imagen del suelo: se leen de ahí, que es mucho más rápido.
  const DC = X.campo.image.data, DT = X.tono.image.data, NC = X.campo.image.width, lleno = new Uint8Array(NC * NC);
  const cual = (x, z) => clamp(Math.floor((z / LADO_HONDO + 0.5) * NC), 0, NC - 1) * NC + clamp(Math.floor((x / LADO_HONDO + 0.5) * NC), 0, NC - 1), caminoEn = (x, z) => (DC[cual(x, z) * 4] / 255) * 5, rioEn = (x, z) => (DC[cual(x, z) * 4 + 1] / 255) * 8;
  for (const d of firmes) { const a = d.caja ? d.caja[0] : d.r, b = d.caja ? d.caja[1] : d.r, e = LADO_HONDO / NC; for (let x = -a; x <= a; x += e) for (let z = -b; z <= b; z += e) if (d.caja || x * x + z * z <= a * a) lleno[cual(d.x + x, d.z + z)] = 1; }
  const densidad = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.43 + Math.sin(z * 0.31) * 2) * Math.cos(z * 0.39 + Math.sin(x * 0.27) * 1.7);
  for (let i = 0; i < 9500; i++) {
    const cx = (az() * 2 - 1) * 42, cz = -41 + az() * 88, den = densidad(cx, cz);
    if (az() > 0.45 + den * 0.8) continue;
    const florido = Math.max(1 - Math.hypot(cx + 24, cz - 21) / 11, (1 - Math.hypot(cx, cz - 26) / 10) * 0.75, 0.05), amarillo = Math.hypot(cx + 24, cz - 21) < 12;
    for (let k = 0; k < 4; k++) {
      const x = cx + (az() - 0.5) * 1.5, z = cz + (az() - 0.5) * 1.5, c = caminoEn(x, z), r = rioEn(x, z);
      if (c < 1.35 + az() * 0.5 || r < 2.75 || lleno[cual(x, z)]) continue;
      const q = { x, z, rot: az() * TAU };
      if (az() < florido * 0.42) flores.push({ ...q, tam: 0.95 + az() * 0.7, c: amarillo ? ['#ffd23f', '#ffe98a', '#ffb02e'][k % 3] : ['#ffffff', '#ffe7a0', '#a9d4ff', '#ff9d8a'][Math.floor(az() * 4)] });
      else if (az() < 0.2) trebol.push({ ...q, tam: 0.8 + az() * 0.9 });
      else pasto.push({ ...q, tam: (0.7 + az() * 0.75) * (c > 2.6 ? 1.2 : 0.9) });
    }
    if (i % 16 === 0 && caminoEn(cx, cz) > 2.2 && rioEn(cx, cz) > 3 && !lleno[cual(cx, cz)]) frondas.push({ x: cx, z: cz, rot: az() * TAU, tam: 0.8 + az() * 0.7 });
  }
  const campo = (f) => (q, c) => c.setRGB(DT[cual(q.x, q.z) * 4] / 255, DT[cual(q.x, q.z) * 4 + 1] / 255, DT[cual(q.x, q.z) * 4 + 2] / 255, THREE.SRGBColorSpace).offsetHSL((az() - 0.5) * 0.04, 0.16, f + az() * 0.1);
  const mata = molde('mata', 0); { const q = mata.attributes.normal; for (let i = 0; i < q.count; i++) q.setXYZ(i, 0, 1, 0); }
  sembrar(mata, pasto, { sombra: false, aire: -2, color: campo(0.05) });
  sembrar(molde('trebol', 0), trebol, { sombra: false, aire: -2, color: campo(0.02) });
  sembrar(molde('flor', 0), flores, { sombra: false, aire: -2, color: (q, c) => c.set(q.c) });
  sembrar(molde('helecho', 1), frondas, { sombra: false, aire: -1 });

  // ── Lugares únicos ──
  const pon = (S, sombra = true, borde = true) => {
    const g = S.cerrar(), m = new THREE.Mesh(g, mat.planta); m.castShadow = sombra; m.receiveShadow = true; raiz.add(m); propias.push(g);
    if (borde) raiz.add(new THREE.Mesh(g, mat.borde));
    return m;
  };
  for (const [tipo, f, giro] of [['casabuho', casaBuhoHondo, -0.32], ['cueva', cuevaHondo, 0], ['arbolhueco', arbolHuecoHondo, 0]]) {
    const d = lista.find((q) => q.tipo === tipo); if (!d) continue;
    const S = costalHondo(); S.marca(); f(S, semilla(tipo.length * 53)); S.coloca(d.x, d.z, giro, 1, T.luz(d.x, d.z)); pon(S);
  }
  for (const [i, p] of mapa.rio.puentes.entries()) { const S = costalHondo(); S.marca(); puenteHondo(S, semilla(i + 40)); S.coloca(p.x, p.z, p.rot || 0); pon(S); }
  { const S = costalHondo(); S.marca(); nidoHondo(S, semilla(5)); S.coloca(6.2, 25.4, -0.5); pon(S); }
  // Nenúfares.
  const nenu = costalHondo();
  for (let i = 0; i < 30; i++) {
    const u = 0.2 + az() * 0.6, p = T.curva.getPointAt(u), t = T.curva.getTangentAt(u), l = (0.75 + az() * 0.7) * (i % 2 ? 1 : -1), x = p.x - t.z * l, z = p.z + t.x * l, r = 0.2 + az() * 0.2;
    if (mapa.rio.puentes.some((b) => Math.abs(b.x - x) < 2.6) || piedras.some((q) => Math.hypot(q.x - x, q.z - z) < 0.75)) continue;
    nenu.malla(11, 1, (a, v) => { const q = 0.35 + a * (TAU - 0.7) + i, R = r * (1 - v); return vHondo(x + Math.cos(q) * R, AGUA_HONDO + 0.03 + v * -0.012, z + Math.sin(q) * R); }, (a, v) => (v ? '#8fce6a' : '#3f8f52'), { cierra: false });
    if (i % 3 === 0) for (let k = 0; k < 12; k++) { const a = k * 1.05 + (k > 5 ? 0.5 : 0), e = k > 5 ? 0.9 : 0.4; nenu.bulto(vHondo(x + Math.cos(a) * 0.09, AGUA_HONDO + 0.1 + e * 0.06, z + Math.sin(a) * 0.09), vHondo(0.055, 0.07, 0.055), k > 5 ? '#ffffff' : '#ffc2cf', { detalle: 0, brillo: 0.15 }); }
  }
  pon(nenu, false, false);
  // Puerta tejida: dos medias cortinas.
  const hueco = lista.find((q) => q.tipo === 'arbolhueco'), Sc = costalHondo(); cortinaHondo(Sc); const gc = Sc.cerrar(); propias.push(gc);
  // El tejido se repite tres veces a lo ancho de la puerta completa.
  { const p = gc.attributes.position, uv = gc.attributes.uv; for (let i = 0; i < p.count; i++) { const [a, b] = uvHondo('tejido', clamp(p.getX(i) / 1.35, 0, 1), clamp(p.getY(i) / 3.45, 0, 1)); uv.setXY(i, a, b); } }
  const cortinas = [-1, 1].map((l) => { const m = new THREE.Mesh(gc, mat.planta); m.position.set(hueco.x + l * 1.36, 0.02, hueco.z + 2.55); m.scale.x = -l; m.receiveShadow = true; raiz.add(m); return m; });

  // ── Aire ──
  raiz.add(rayosHondo(X, claros), brumaHondo(X), motasHondo(X));
  // Mariposas y abejas.
  const Sa = costalHondo(); Sa.malla(1, 1, (u, v) => vHondo(u * 0.24, 0, (0.5 - v) * 0.3), '#ffffff', { cierra: false, clase: 2, brillo: 0.35 });
  const ga = Sa.cerrar(); { const uv = ga.attributes.uv, p = ga.attributes.position; for (let i = 0; i < 4; i++) { const [a, b] = uvHondo('ala', p.getX(i) / 0.24, 0.5 - p.getZ(i) / 0.3); uv.setXY(i, a, b); ga.attributes.normal.setXYZ(i, 0, 1, 0); } }
  const NM = 11, alas = new THREE.InstancedMesh(ga, mat.planta, NM * 2); alas.frustumCulled = false; alas.setColorAt(0, tinte.set('#fff')); raiz.add(alas);
  const vuelo = Array.from({ length: NM }, (_, i) => { const q = [[2, 24], [-3, 27], [-22, 21], [-26, 23], [-18, 19], [3, 10], [-5, 9], [-12, 16], [10, 21], [4, -18], [-4, -20]][i]; for (const l of [0, 1]) alas.setColorAt(i * 2 + l, tinte.set(['#ffb03a', '#7fd4ff', '#fff2a8', '#ff8a5c'][i % 4])); return { x: q[0], z: q[1], f: az() * 9 }; });
  const Sb = costalHondo(); Sb.bulto(vHondo(0, 0, 0), vHondo(0.055, 0.055, 0.085), '#ffc928', { detalle: 1, brillo: 0.3 }); Sb.bulto(vHondo(0, 0, -0.03), vHondo(0.058, 0.058, 0.02), '#3a2418'); Sb.bulto(vHondo(0, 0, 0.065), vHondo(0.04, 0.04, 0.035), '#3a2418'); for (const l of [-1, 1]) Sb.bulto(vHondo(l * 0.08, 0.06, 0), vHondo(0.07, 0.01, 0.04), '#f4ffff', { detalle: 0, brillo: 0.4 });
  const colmenas = lista.filter((d) => d.tipo === 'colmena').map((d) => ({ x: d.x + (0.62 * Math.cos(d.rot) + 0.3 * Math.sin(d.rot)) * d.tam, z: d.z + (0.3 * Math.cos(d.rot) - 0.62 * Math.sin(d.rot)) * d.tam }));
  const NA = 28, abejas = new THREE.InstancedMesh(Sb.cerrar(), mat.planta, NA); abejas.frustumCulled = false; for (let i = 0; i < NA; i++) abejas.setColorAt(i, tinte.set('#fff')); raiz.add(abejas);

  let reloj = 0, abre = -1;
  function avanzar(dt, t, ctx) {
    const h = ctx.heroe || ctx; X.heroe.value.set(h.x ?? ctx.x, 0, h.z ?? ctx.z); X.calma.value = ctx.calma ? 1 : 0;
    X.rayo.value = 0.6 + (ctx.calma ? 0 : 0.06 * Math.sin(t * 0.5));
    // La puerta se aparta cuando Doña Vela resuelve el tejido.
    const meta = ctx.fin || (ctx.mision ?? 0) >= 6 ? 1 : 0; abre = abre < 0 ? meta : abre + (meta - abre) * Math.min(1, dt * 1.6);
    cortinas.forEach((m, i) => { m.scale.x = (i ? -1 : 1) * (1 - abre * 0.56 + (ctx.calma ? 0 : Math.sin(t * 1.1 + i) * 0.012)); });
    const cerca = (x, z) => Math.abs(x - ctx.x) < 26 && Math.abs(z - ctx.z) < 30;
    let k = 0;
    vuelo.forEach((q) => {
      const x = q.x + Math.sin(t * 0.31 + q.f) * 2.2 + Math.sin(t * 0.9 + q.f * 3) * 0.5, z = q.z + Math.cos(t * 0.27 + q.f * 2) * 1.8, y = 0.95 + Math.sin(t * 1.3 + q.f) * 0.35, giro = t * 0.35 + q.f, al = 0.25 + Math.abs(Math.sin(t * 9 + q.f)) * 1.05;
      for (const l of [0, 1]) { O.position.set(x, y, z); O.scale.set(cerca(x, z) ? 1.5 : 0, 1.5, 1.5); O.rotation.set(0, giro + (l ? PI_HONDO : 0), al, 'YXZ'); O.updateMatrix(); alas.setMatrixAt(k++, O.matrix); }
    });
    alas.instanceMatrix.needsUpdate = true;
    if (colmenas.length && cerca(-24, 21)) {
      abejas.visible = true;
      for (let i = 0; i < NA; i++) { const c = colmenas[i % colmenas.length], f = i * 1.9, r = 0.8 + (i % 5) * 0.35, a = t * (1.1 + (i % 3) * 0.35) * (i % 2 ? 1 : -1) + f; O.position.set(c.x + Math.cos(a) * r, 1.6 + Math.sin(t * 2.3 + f) * 0.5, c.z + Math.sin(a) * r); O.rotation.set(0, i % 2 ? -a : PI_HONDO - a, 0, 'XYZ'); O.scale.setScalar(1.25); O.updateMatrix(); abejas.setMatrixAt(i, O.matrix); }
      abejas.instanceMatrix.needsUpdate = true;
    } else abejas.visible = false;
    reloj += dt;
    if (reloj > 0.35) { // esporas del Anillo y brasitas de luz en el Árbol Hueco
      reloj = 0;
      if (ctx.brillo && ctx.zona === 'anillo') { const a = az() * TAU; ctx.brillo.emitir(-24 + Math.cos(a) * 6, 1.4, -10 + Math.sin(a) * 6, { n: 2, vel: 0.3, vy: 0.5, vida: 3, tam: 0.14, colores: ['#7dffe4', '#ffc668'], gravedad: -0.05 }); }
      if (ctx.brillo && ctx.zona === 'hueco') ctx.brillo.emitir((az() - 0.5) * 2, 0.6, -25, { n: 1, vel: 0.4, vy: 0.6, vida: 3, tam: 0.12, colores: ['#ffd27a'], gravedad: -0.05 });
      if (ctx.polvo && ctx.zona === 'arroyo') ctx.polvo.emitir(ctx.x + (az() - 0.5) * 12, 0.05, 5 + (az() - 0.5) * 2, { n: 1, vel: 0.3, vy: 0.4, vida: 1.6, tam: 0.3, colores: ['#cfeee0'], gravedad: 0.1 });
    }
  }
  function recortar(x, z, medio) {
    // En pantallas altas la cámara está más lejos y ve más hacia el norte.
    const d = medio < 22.6 ? 46 : 32, ancho = medio - 5;
    for (const { m, b, mat: M0, col, n, aire } of recortables) {
      const M = m.instanceMatrix.array, C = m.instanceColor.array, lado = ancho + aire, norte = -(d * 0.55 + 4.5 + aire), sur = d * 0.35 + 5 + aire * 2;
      let k = 0;
      for (let i = 0; i < n; i++) {
        const dx = M0[i * 16 + 12] - x, dz = M0[i * 16 + 14] - z; if (dx > lado || dx < -lado || dz < norte || dz > sur) continue;
        for (let j = 0; j < 16; j++) M[k * 16 + j] = M0[i * 16 + j];
        C[k * 3] = col[i * 3]; C[k * 3 + 1] = col[i * 3 + 1]; C[k * 3 + 2] = col[i * 3 + 2]; k++;
      }
      m.count = k; m.visible = k > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
      if (b) { b.count = k; b.visible = k > 0; }
    }
  }
  function soltar() {
    const vistos = new Set();
    raiz.traverse((o) => { if (o.geometry) vistos.add(o.geometry); if (o.material) vistos.add(o.material); if (o.isInstancedMesh) vistos.add(o); });
    for (const t of [X.ruido, X.pliego, X.pasto, X.tierra, X.hojas, X.campo, X.tono]) vistos.add(t);
    vistos.forEach((q) => q.dispose()); recortables.length = 0;
  }
  const luz = { aire: '#7fae94', cielo: '#c4e6c0', suelo: '#4d8076', ambiente: 1.75, sol: '#ffe6a4', solFuerza: 2.9, solDir: SOL_HONDO, borde: '#f0f7b0', bordeFuerza: 0.4, neblina: [5, 46] };
  return { raiz, luz, avanzar, recortar, soltar };
}

// ───────────────────────────── Mapa ─────────────────────────────────────────

/** Mapa ilustrado visto desde arriba. */
export function pintarMapaHondo(c, w, mapa) {
  const lado = (mapa.lado.x + 8) * 2, k = w / lado, px = (v) => (v + lado / 2) * k, az = semilla(12), T = terrenoHondo(mapa);
  const N = 60, chico = document.createElement('canvas'), col = new THREE.Color(); chico.width = chico.height = N;
  const cc = chico.getContext('2d');
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { T.piso(((i + 0.5) / N - 0.5) * lado, ((j + 0.5) / N - 0.5) * lado, col).offsetHSL(0, 0, (az() - 0.5) * 0.03); cc.fillStyle = `#${col.getHexString()}`; cc.fillRect(i, j, 1, 1); }
  c.save(); c.imageSmoothingEnabled = true; c.drawImage(chico, 0, 0, w, w); c.lineCap = c.lineJoin = 'round';
  const linea = (pts, ancho, estilo) => { c.strokeStyle = estilo; c.lineWidth = ancho * k; c.beginPath(); pts.forEach(([x, z], i) => (i ? c.lineTo(px(x), px(z)) : c.moveTo(px(x), px(z)))); c.stroke(); };
  const punto = (x, z, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(px(x), px(z), r * k, 0, TAU); c.fill(); };
  for (const [a, e] of [[3.4, '#4a3524'], [2.5, '#b98c58']]) for (const q of mapa.caminos) linea(q, a, e);
  for (const [a, e] of [[5.6, '#4b3d28'], [4.5, '#d9f0d8'], [3.9, '#1f8a86'], [1.6, '#4fc0ac']]) linea(T.cauce, a, e);
  for (const p of mapa.rio.puentes) { c.fillStyle = '#5a3a24'; c.fillRect(px(p.x - 2.3), px(p.z - 3), 4.6 * k, 6 * k); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#c99860' : '#b5834e'; c.fillRect(px(p.x - 2), px(p.z - 2.8 + i * 0.94), 4 * k, 0.8 * k); } }
  const COPA = { arbolviejo: ['#1d4c35', '#3f7d42', 2.3], pinohondo: ['#153f37', '#2f6d50', 1.5], encino: ['#4a742f', '#9aae48', 1.6] };
  for (const d of mapa.decor) if (COPA[d.tipo]) { const [a, b, r] = COPA[d.tipo], t = r * d.tam; punto(d.x + 0.4, d.z + 0.6, t, 'rgba(10,30,30,0.4)'); punto(d.x, d.z, t, a); punto(d.x - t * 0.2, d.z - t * 0.22, t * 0.66, b); }
  for (const d of mapa.decor) {
    if (d.tipo === 'roca') punto(d.x, d.z, 0.7, '#9aa59c');
    else if (d.tipo === 'penasco') { punto(d.x + 0.4, d.z + 0.5, 1.3 * d.tam, 'rgba(10,20,40,0.45)'); punto(d.x, d.z, 1.2 * d.tam, '#6f88aa'); punto(d.x - 0.3, d.z - 0.3, 0.7 * d.tam, '#c9dcf4'); }
    else if (d.tipo === 'hongote') { const o = d.tono % 3 === 1 ? ['#1f9f9a', '#a5fff0'] : ['#e8782c', '#ffe0a0']; punto(d.x, d.z, 1.15 * d.tam, o[0]); punto(d.x, d.z, 0.4 * d.tam, o[1]); }
    else if (d.tipo === 'piedraruna') { punto(d.x, d.z, 1.2, '#72867f'); punto(d.x, d.z, 0.5, '#8ffff0'); }
    else if (d.tipo === 'colmena') { punto(d.x, d.z, 1.1, '#8a5a1e'); punto(d.x, d.z, 0.85, '#ffc93f'); punto(d.x, d.z, 0.3, '#5a3010'); }
    else if (d.tipo === 'casabuho') { punto(d.x + 0.4, d.z + 0.6, 2.7, 'rgba(10,30,30,0.45)'); punto(d.x, d.z, 2.5, '#a8743f'); for (const l of [-1, 1]) { punto(d.x + l * 0.95, d.z - 0.2, 0.9, '#5a3420'); punto(d.x + l * 0.95, d.z - 0.2, 0.7, '#ffd95e'); punto(d.x + l * 0.95, d.z - 0.2, 0.28, '#3a1a10'); } punto(d.x, d.z + 0.8, 0.35, '#ff9f35'); }
    else if (d.tipo === 'cueva') { punto(d.x, d.z, 4, '#5d6350'); punto(d.x - 0.6, d.z - 0.6, 3.1, '#8b9276'); punto(d.x, d.z + 1.5, 1.7, '#2a1712'); punto(d.x, d.z + 1.9, 0.9, '#f09a3c'); }
    else if (d.tipo === 'arbolhueco') { punto(d.x + 0.6, d.z + 0.9, 6.4, 'rgba(8,24,24,0.5)'); for (let i = 0; i < 9; i++) punto(d.x + Math.cos(i * 0.7) * 3.9, d.z + Math.sin(i * 0.7) * 3.2, 2.5, i % 2 ? '#4f8a3a' : '#3f7436'); punto(d.x - 0.6, d.z - 0.6, 3.6, '#8aa845'); punto(d.x, d.z + 3.8, 1.7, '#5a3a26'); punto(d.x, d.z + 4, 1.1, '#ffc562'); }
  }
  const v = c.createRadialGradient(w / 2, w / 2, w * 0.36, w / 2, w / 2, w * 0.74); v.addColorStop(0, 'rgba(8,28,26,0)'); v.addColorStop(1, 'rgba(8,28,26,0.62)'); c.fillStyle = v; c.fillRect(0, 0, w, w);
  c.restore();
}
