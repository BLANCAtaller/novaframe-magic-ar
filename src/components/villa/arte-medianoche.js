/**
 * Arte del Valle de Medianoche: noche de luna, neblina y cempasúchil.
 *
 * Casi todo lo quieto se junta en pocas mallas con un solo material («noche»)
 * que sabe de neblina, viento, luz de velas y de hacerse a un lado cuando tapa
 * al héroe. La luz de las ofrendas es fingida: sus posiciones viajan al
 * sombreador del piso y de las plantas. Solo hay una luz real, chiquita, que
 * acompaña al héroe para que siempre se vea.
 *
 * El naranja con orilla de pétalos es SIEMPRE zona segura; los faroles de calaca
 * alumbran en verde azulado para que nadie los confunda.
 */

import * as THREE from 'three';
import { TAU, semilla, clamp } from './datos.js';
import { toon, lienzoTextura } from './modelos.js';

/** Lado del cuadrado que cubren las texturas del piso y el mapa. */
const LADO_MEDIANOCHE = 88;
const RADIO_LUZ_MEDIANOCHE = 3.3;
const NORTE_MEDIANOCHE = -39.5;
const vMedianoche = (x, y, z) => new THREE.Vector3(x, y, z);
const CELDA_MEDIANOCHE = { papel: 1, flor: 4, calavera: 5, retrato: 6, gato: 7, parche: 8, vitral: 9, hoja: 10, encaje: 11, madera: 13, tela: 14, pan: 15 };
const FIESTA_MEDIANOCHE = ['#ff4f86', '#ffb022', '#27c4b2', '#ff6a3a', '#5fd36a', '#ffe08a', '#3f9df0'];

// ───────────────────────────── Geometría cosida ─────────────────────────────

const unidadesMedianoche = new Map();
function unidadMedianoche(k, f) {
  if (!unidadesMedianoche.has(k)) {
    const g = f(); g.computeBoundingBox();
    unidadesMedianoche.set(k, { p: g.attributes.position.array, n: g.attributes.normal.array, u: g.attributes.uv?.array, i: g.index ? Array.from(g.index.array) : Array.from({ length: g.attributes.position.count }, (_, i) => i), y0: g.boundingBox.min.y, y1: g.boundingBox.max.y });
    g.dispose();
  }
  return unidadesMedianoche.get(k);
}

/** Caja con las aristas matadas: se ve tallada y agarra luz en los filos. */
function cajaMedianoche(w, h, d, b) {
  const p = [], n = [], u = [], i = [], H = [w / 2, h / 2, d / 2], id = (sx, sy, sz, e) => ((sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 4 : 0)) * 3 + e;
  for (let q = 0; q < 8; q++) for (let e = 0; e < 3; e++) {
    const s = [q & 1 ? 1 : -1, q & 2 ? 1 : -1, q & 4 ? 1 : -1];
    const c = s.map((v, k) => v * (H[k] - (k === e ? 0 : b)));
    p.push(c[0], c[1] + H[1], c[2]);
    n.push(...s.map((v, k) => (k === e ? v * 0.96 : v * 0.18)));
    u.push(e === 0 ? s[2] * 0.5 + 0.5 : s[0] * 0.5 + 0.5, e === 1 ? s[2] * 0.5 + 0.5 : s[1] * 0.5 + 0.5);
  }
  const cara = (...v) => {
    const P = v.map((k) => [p[k * 3], p[k * 3 + 1] - H[1], p[k * 3 + 2]]);
    const a = [0, 1, 2].map((k) => P[1][k] - P[0][k]), c = [0, 1, 2].map((k) => P[2][k] - P[0][k]);
    const N = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
    const m = [0, 1, 2].map((k) => P.reduce((t, q) => t + q[k], 0));
    const bien = N[0] * m[0] + N[1] * m[1] + N[2] * m[2] > 0;
    if (v.length === 4) i.push(...(bien ? [v[0], v[1], v[2], v[0], v[2], v[3]] : [v[0], v[2], v[1], v[0], v[3], v[2]]));
    else i.push(...(bien ? v : [v[0], v[2], v[1]]));
  };
  for (const s of [-1, 1]) {
    cara(id(s, -1, -1, 0), id(s, 1, -1, 0), id(s, 1, 1, 0), id(s, -1, 1, 0));
    cara(id(-1, s, -1, 1), id(1, s, -1, 1), id(1, s, 1, 1), id(-1, s, 1, 1));
    cara(id(-1, -1, s, 2), id(1, -1, s, 2), id(1, 1, s, 2), id(-1, 1, s, 2));
    for (const t of [-1, 1]) {
      cara(id(s, t, -1, 0), id(s, t, 1, 0), id(s, t, 1, 1), id(s, t, -1, 1));
      cara(id(s, -1, t, 0), id(s, 1, t, 0), id(s, 1, t, 2), id(s, -1, t, 2));
      cara(id(-1, s, t, 1), id(1, s, t, 1), id(1, s, t, 2), id(-1, s, t, 2));
      for (const r of [-1, 1]) cara(id(s, t, r, 0), id(s, t, r, 1), id(s, t, r, 2));
    }
  }
  return { p, n, u, i, y0: 0, y1: h };
}

/**
 * Costurero: junta piezas en una sola geometría. Cada punto lleva su color y un
 * `dato`: [cuánto brilla solo (−1 = contorno), cuánto se mece, turno al prenderse].
 */
function costureroMedianoche() {
  const P = [], N = [], U = [], C = [], D = [], I = [], pila = [], velas = [];
  let M = new THREE.Matrix4(), NM = new THREE.Matrix3();
  const v = vMedianoche(0, 0, 0), n = vMedianoche(0, 0, 0), L = new THREE.Matrix4(), T = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), TN = new THREE.Matrix3(), a = new THREE.Color(), b = new THREE.Color();
  const punto = (p, nn, u, w, r, g, z, l, m, o) => { P.push(p.x, p.y, p.z); N.push(nn.x, nn.y, nn.z); U.push(u, w); C.push(r, g, z); D.push(l, m, o); };
  const enCelda = (c, x, y) => (c ? [((c % 4) + 0.02 + x * 0.96) / 4, 1 - ((c >> 2) + 0.98 - y * 0.96) / 4] : [0.125, 0.875]);
  const S = {
    velas,
    /** Dibuja con otro origen: [x, y, z], giro en y (o los tres) y escala. */
    en(p, r, s, f) {
      pila.push(M); const g = typeof r === 'number' ? [0, r, 0] : r;
      M = M.clone().multiply(new THREE.Matrix4().compose(vMedianoche(...p), q.setFromEuler(e.set(...g)).clone(), typeof s === 'number' ? vMedianoche(s, s, s) : vMedianoche(...s)));
      f(S); M = pila.pop();
    },
    mete(G, { p = [0, 0, 0], s = [1, 1, 1], r = null, c = '#ffffff', c2 = null, celda = 0, lum = 0, mece = 0, orden = 0, borde = 0 } = {}) {
      L.compose(v.set(...p), r ? q.setFromEuler(e.set(...r)) : q.identity(), n.set(...s));
      T.multiplyMatrices(M, L); TN.getNormalMatrix(T);
      a.set(c); if (c2) b.set(c2); else { b.copy(a).multiplyScalar(0.58); b.b = Math.min(1, b.b * 1.18); }
      const base = P.length / 3, nv = G.p.length / 3, alto = G.y1 - G.y0 || 1;
      for (let i = 0; i < nv; i++) {
        const y = G.p[i * 3 + 1], k = clamp((y - G.y0) / alto, 0, 1);
        v.set(G.p[i * 3], y, G.p[i * 3 + 2]).applyMatrix4(T); n.set(G.n[i * 3], G.n[i * 3 + 1], G.n[i * 3 + 2]).applyMatrix3(TN).normalize();
        const [uu, vv] = enCelda(celda, G.u ? G.u[i * 2] : 0, G.u ? G.u[i * 2 + 1] : 0);
        punto(v, n, uu, vv, b.r + (a.r - b.r) * k, b.g + (a.g - b.g) * k, b.b + (a.b - b.b) * k, lum, mece * k, orden);
      }
      for (const i of G.i) I.push(base + i);
      if (borde) {
        const h = P.length / 3;
        for (let i = 0; i < nv; i++) { const o = (base + i) * 3; v.set(P[o] + N[o] * borde, P[o + 1] + N[o + 1] * borde, P[o + 2] + N[o + 2] * borde); n.set(N[o], N[o + 1], N[o + 2]); punto(v, n, 0.125, 0.875, 0.018, 0.022, 0.05, -1, D[o + 1], 0); }
        for (let i = 0; i < G.i.length; i += 3) I.push(h + G.i[i], h + G.i[i + 2], h + G.i[i + 1]);
      }
      return S;
    },
    /** Caja apoyada en p. */
    caja(w, h, d, o = {}) { return S.mete(cajaMedianoche(w, h, d, Math.min(o.b ?? 0.05, w * 0.3, h * 0.3, d * 0.3)), o); },
    /** Cilindro o cono apoyado en p. */
    cil(r0, r1, h, o = {}) { const l = o.lados || 10, k = Math.round((r1 / r0) * 20) / 20; return S.mete(unidadMedianoche(`c${k}|${l}`, () => new THREE.CylinderGeometry(k, 1, 1, l).translate(0, 0.5, 0)), { ...o, s: [r0, h, r0] }); },
    esf(rx, ry, rz, o = {}) { return S.mete(unidadMedianoche(o.fina ? 'e2' : 'e1', () => new THREE.SphereGeometry(1, o.fina ? 16 : 10, o.fina ? 11 : 7)), { ...o, s: [rx, ry, rz] }); },
    aro(r, g, o = {}) { return S.mete(unidadMedianoche(`a${Math.round((g / r) * 50)}`, () => new THREE.TorusGeometry(1, g / r, 5, 24)), { ...o, s: [r, r, r] }); },
    disco(r, o = {}) { return S.mete(unidadMedianoche('d', () => new THREE.CircleGeometry(1, 18)), { ...o, s: [r, r, 1] }); },
    /** Tarjeta con dibujo: centro p, medios lados X e Y. */
    carta(p, X, Y, celda, c, { c2 = c, n: nn = [0, 0.55, 0.83], lum = 0, mAb = 0, mAr = 0, orden = 0, dos = false } = {}) {
      const h = P.length / 3; a.set(c); b.set(c2); NM.getNormalMatrix(M); n.set(...nn).applyMatrix3(NM).normalize();
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        v.set(p[0] + X[0] * x + Y[0] * y, p[1] + X[1] * x + Y[1] * y, p[2] + X[2] * x + Y[2] * y).applyMatrix4(M);
        const [u, w] = enCelda(celda, (x + 1) / 2, (y + 1) / 2), k = y < 0 ? b : a;
        punto(v, n, u, w, k.r, k.g, k.b, lum, y < 0 ? mAb : mAr, orden);
      }
      I.push(h, h + 1, h + 2, h, h + 2, h + 3); if (dos) I.push(h, h + 2, h + 1, h, h + 3, h + 2);
      return S;
    },
    /** Tubo que pasa por varios puntos: ramas, cuerdas, agujas, costuras. */
    tubo(pts, radios, c, { c2 = c, lados = 5, lum = 0, mece = 0, orden = 0, borde = 0 } = {}) {
      const h = P.length / 3, F = pts.length, t = vMedianoche(0, 0, 0), x = vMedianoche(0, 0, 0), y = vMedianoche(0, 0, 0), p = vMedianoche(0, 0, 0);
      a.set(c); b.set(c2); NM.getNormalMatrix(M);
      for (let pasada = 0; pasada < (borde ? 2 : 1); pasada++) for (let j = 0; j < F; j++) {
        const A = pts[Math.max(0, j - 1)], B = pts[Math.min(F - 1, j + 1)], k = j / (F - 1), r = (typeof radios === 'number' ? radios : radios[j]) + pasada * borde;
        t.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(); x.set(0.13, Math.abs(t.y) > 0.9 ? 0 : 1, Math.abs(t.y) > 0.9 ? 1 : 0.07).cross(t).normalize(); y.copy(t).cross(x);
        for (let i = 0; i <= lados; i++) {
          const g = (i / lados) * TAU; n.set(0, 0, 0).addScaledVector(x, Math.cos(g)).addScaledVector(y, Math.sin(g));
          p.set(...pts[j]).addScaledVector(n, r).applyMatrix4(M); n.applyMatrix3(NM).normalize();
          if (pasada) punto(p, n, 0.125, 0.875, 0.018, 0.022, 0.05, -1, mece * k, 0);
          else punto(p, n, 0.125, 0.875, b.r + (a.r - b.r) * k, b.g + (a.g - b.g) * k, b.b + (a.b - b.b) * k, lum, mece * k, orden);
        }
      }
      const w = lados + 1;
      for (let j = 0; j < F - 1; j++) for (let i = 0; i < lados; i++) {
        const o = h + j * w + i; I.push(o, o + 1, o + w, o + 1, o + w + 1, o + w);
        if (borde) { const z = o + F * w; I.push(z, z + w, z + 1, z + 1, z + w, z + w + 1); }
      }
      return S;
    },
    /** Cempasúchil: domo de pétalos rizados que mira hacia `mira`. */
    flor(p, r, c, { c2 = null, mira = [0, 1, 0.25], mece = 0, orden = 0, lum = 0.05 } = {}) {
      const h = P.length / 3, z = vMedianoche(...mira).normalize(), x = vMedianoche(1, 0, 0.01).cross(z).normalize(), y = z.clone().cross(x), p0 = vMedianoche(0, 0, 0);
      a.set(c); if (c2) b.set(c2); else b.copy(a).multiplyScalar(0.5); NM.getNormalMatrix(M);
      const pon = (rr, al, g, k) => {
        p0.set(...p).addScaledVector(z, al * r).addScaledVector(x, Math.cos(g) * rr * r).addScaledVector(y, Math.sin(g) * rr * r).applyMatrix4(M);
        n.copy(z).multiplyScalar(1.05 - rr * 0.6).addScaledVector(x, Math.cos(g) * rr).addScaledVector(y, Math.sin(g) * rr).applyMatrix3(NM).normalize();
        const [u, w] = enCelda(CELDA_MEDIANOCHE.flor, 0.5 + Math.cos(g) * rr * 0.5, 0.5 + Math.sin(g) * rr * 0.5);
        punto(p0, n, u, w, b.r + (a.r - b.r) * k, b.g + (a.g - b.g) * k, b.b + (a.b - b.b) * k, lum, mece, orden);
      };
      pon(0, 0.72, 0, 0.85); for (let i = 0; i < 7; i++) pon(0.6, 0.5, (i / 7) * TAU, 1); for (let i = 0; i < 7; i++) pon(1, -0.1, (i / 7) * TAU, 0.25);
      for (let i = 0; i < 7; i++) { const j = (i + 1) % 7; I.push(h, h + 1 + i, h + 1 + j, h + 1 + i, h + 8 + i, h + 8 + j, h + 1 + i, h + 8 + j, h + 1 + j); }
      return S;
    },
    /** Llama: `tipo` 0 vela, 1 foco, 2 ánima que flota, 3 par de ojos. */
    llama(p, tam = 0.3, { tipo = 0, luz = -1, orden = 0, c = '#ffb14a' } = {}) { v.set(...p).applyMatrix4(M); velas.push({ x: v.x, y: v.y, z: v.z, tam, tipo, luz, orden, c }); return S; },
    vela(p, h = 0.22, { r = 0.045, c = '#fff0cf', orden = 0, luz = -1, tam = 0.3 } = {}) {
      S.cil(r, r * 0.92, h, { p, c, c2: '#c98a55', lados: 6, lum: 0.32, orden });
      return S.llama([p[0], p[1] + h + 0.07, p[2] + 0.02], tam, { luz, orden });
    },
    cuantos: () => P.length / 3,
    cerrar() {
      const g = new THREE.BufferGeometry();
      for (const [k, d, t] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3], ['dato', D, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, t));
      g.setIndex(I); return g;
    },
  };
  return S;
}

// ───────────────────────────── Dibujos ──────────────────────────────────────

/** Lámina de recortes: 16 dibujos en una sola textura. */
function pintarRecortesMedianoche(c, w) {
  const t = w / 4, az = semilla(1102);
  const celda = (i, f) => { c.save(); c.translate((i % 4) * t, (i >> 2) * t); c.beginPath(); c.rect(0, 0, t, t); c.clip(); c.scale(t / 100, t / 100); f(); c.restore(); };
  const ov = (x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fill(); };
  c.clearRect(0, 0, w, w);
  celda(0, () => { c.fillStyle = '#fff'; c.fillRect(0, 0, 100, 100); });
  // Papel picado: el papel es blanco (lo tiñe cada pieza) y los cortes son hoyos.
  for (let k = 0; k < 3; k++) celda(1 + k, () => {
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(2, 0); c.lineTo(98, 0); c.lineTo(98, 82);
    for (let i = 6; i > 0; i--) c.quadraticCurveTo(2 + (i - 0.5) * 16, 112, 2 + (i - 1) * 16, 82);
    c.fill(); c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 9; i++) { ov(10 + i * 10, 8, 2.6, 2.6); ov(10 + i * 10, 84, 2.8, 4); }
    for (const x of [8, 92]) for (let i = 0; i < 6; i++) ov(x, 20 + i * 11, 2.4, 3.6);
    if (k === 0) { ov(39, 42, 8, 9); ov(61, 42, 8, 9); c.beginPath(); c.moveTo(50, 52); c.lineTo(45, 61); c.lineTo(55, 61); c.fill(); for (let i = 0; i < 5; i++) c.fillRect(34 + i * 7, 66, 4.4, 9); ov(24, 28, 5, 3, 0.6); ov(76, 28, 5, 3, -0.6); }
    else if (k === 1) { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ov(50 + Math.cos(a) * 17, 46 + Math.sin(a) * 17, 9, 4.4, a); } ov(50, 46, 4, 4); for (const [x, y] of [[24, 26], [76, 26], [24, 68], [76, 68]]) ov(x, y, 6, 4, x > 50 ? 0.7 : -0.7); }
    else { ov(50, 38, 11, 9); for (const l of [-1, 1]) { ov(50 + l * 20, 56, 13, 5, l * 0.6); ov(50 + l * 24, 38, 6, 6); } c.fillRect(47, 50, 6, 24); }
    c.globalCompositeOperation = 'source-over';
  });
  celda(4, () => {
    for (let q = 0; q < 6; q++) { const r = 47 - q * 8, m = 17 - q * 2; for (let i = 0; i < m; i++) { const a = (i / m) * TAU + q * 0.4 + az() * 0.1, v = 140 + q * 16 + Math.floor(az() * 34); c.fillStyle = `rgb(${v},${v},${v})`; ov(50 + Math.cos(a) * (r - 7), 50 + Math.sin(a) * (r - 7), 8.6, 6.4, a); c.strokeStyle = 'rgba(40,30,30,0.3)'; c.lineWidth = 0.9; c.stroke(); } }
    c.fillStyle = '#c8c8c8'; ov(50, 50, 7, 7);
  });
  celda(5, () => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, 100, 100); c.fillStyle = '#1d2233';
    ov(32, 46, 13, 14); ov(68, 46, 13, 14); c.beginPath(); c.moveTo(50, 58); c.lineTo(44, 69); c.lineTo(56, 69); c.fill();
    c.fillRect(27, 78, 46, 2.4); for (let i = 0; i < 7; i++) c.fillRect(29 + i * 7, 74, 2, 10);
    c.fillStyle = '#ff4f86'; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; for (const x of [32, 68]) ov(x + Math.cos(a) * 16, 46 + Math.sin(a) * 17, 3, 3); }
    c.fillStyle = '#ffa31f'; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ov(50 + Math.cos(a) * 7, 18 + Math.sin(a) * 7, 4.4, 4.4); }
    c.fillStyle = '#18a898'; ov(50, 18, 4, 4); ov(17, 68, 4, 4); ov(83, 68, 4, 4);
  });
  const marco = (fondo) => { c.fillStyle = '#c98a2c'; c.fillRect(0, 0, 100, 100); c.fillStyle = '#ffd98a'; c.fillRect(5, 5, 90, 3); c.fillRect(5, 5, 3, 90); c.fillStyle = '#6e4214'; c.fillRect(9, 9, 82, 82); c.fillStyle = fondo; c.fillRect(12, 12, 76, 76); };
  celda(6, () => {
    marco('#8a6f58'); c.fillStyle = '#c9ab86'; ov(50, 44, 34, 30);
    c.fillStyle = '#5a3d2e'; ov(27, 38, 9, 15, 0.5); ov(73, 38, 9, 15, -0.5); c.fillStyle = '#ecc795'; ov(50, 46, 25, 23); c.fillStyle = '#47302a'; ov(50, 56, 15, 11); c.fillStyle = '#1c1214'; ov(39, 44, 5, 6); ov(61, 44, 5, 6); ov(50, 51, 5, 3.4); c.fillStyle = '#fff'; ov(40.6, 42, 1.7, 1.7); ov(62.6, 42, 1.7, 1.7);
    c.fillStyle = '#d8628a'; c.beginPath(); c.moveTo(16, 88); c.quadraticCurveTo(24, 66, 50, 74); c.quadraticCurveTo(76, 66, 84, 88); c.fill();
  });
  celda(7, () => {
    marco('#51707a'); c.fillStyle = '#e8e2d4'; for (const l of [-1, 1]) { c.beginPath(); c.moveTo(50 + l * 28, 14); c.lineTo(50 + l * 26, 44); c.lineTo(50 + l * 6, 28); c.fill(); }
    ov(50, 48, 27, 22); c.fillStyle = '#e59a46'; ov(38, 34, 12, 8, 0.4); c.fillStyle = '#1c1214'; ov(39, 47, 4, 6); ov(61, 47, 4, 6); c.fillStyle = '#e8839a'; ov(50, 55, 3, 2); c.fillStyle = '#e8e2d4'; ov(50, 88, 26, 16); c.fillStyle = '#27a898'; c.fillRect(28, 70, 44, 6);
  });
  // Parche: tela tejida con puntadas en la orilla.
  celda(8, () => {
    c.fillStyle = '#bdbdbd'; c.fillRect(0, 0, 100, 100);
    for (let i = 0; i < 50; i++) { c.fillStyle = `rgba(${i % 2 ? 255 : 60},${i % 2 ? 255 : 60},${i % 2 ? 255 : 70},0.13)`; c.fillRect(i * 2, 0, 1, 100); c.fillRect(0, i * 2, 100, 1); }
    for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(40,40,60,0.13)'; ov(az() * 100, az() * 100, 6 + az() * 12, 3 + az() * 8, az() * 3); }
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round';
    for (let i = 0; i < 8; i++) for (const l of [0, 1]) { const x = 7 + i * 12.4; c.beginPath(); c.moveTo(x, l ? 97 : 3); c.lineTo(x + 3, l ? 86 : 14); c.stroke(); c.beginPath(); c.moveTo(l ? 97 : 3, x); c.lineTo(l ? 86 : 14, x + 3); c.stroke(); }
  });
  // Vitral roto: gajos de color, plomo negro y pedazos que faltan.
  celda(9, () => {
    c.fillStyle = '#10131c'; ov(50, 50, 50, 50); const col = ['#2f8fe8', '#19c7b8', '#ffc24a', '#ff6a4a', '#8fe0ff', '#2a62c8'];
    for (let q = 0; q < 3; q++) { const m = [6, 12, 12][q], r0 = [7, 19, 34][q], r1 = [17, 32, 46][q]; for (let i = 0; i < m; i++) { if ((q === 2 && [1, 2, 7].includes(i)) || (q === 1 && [2, 8].includes(i))) continue; const a = (i / m) * TAU + 0.05, z = ((i + 1) / m) * TAU - 0.05; c.fillStyle = col[(i * (q + 2) + q) % 6]; c.beginPath(); c.arc(50, 50, r1, a, z); c.arc(50, 50, r0, z, a, true); c.fill(); } }
    c.fillStyle = '#ffe9a8'; ov(50, 50, 5.4, 5.4);
  });
  celda(10, () => { for (let i = 0; i < 9; i++) for (const l of [-1, 1]) { const y = 92 - i * 9.4, m = 40 * Math.sin((1 - i / 9.5) * 2.3) + 5; const v = 165 + Math.floor(az() * 80); c.fillStyle = `rgb(${v},${v},${v})`; ov(50 + l * m * 0.5, y - m * 0.16, m * 0.52, 4.6, -l * 0.42); } c.fillStyle = '#999'; c.fillRect(48.4, 8, 3.2, 92); });
  celda(11, () => { c.fillStyle = '#fff'; c.fillRect(0, 0, 100, 62); for (let i = 0; i < 5; i++) ov(10 + i * 20, 66, 10, 22); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 5; i++) { ov(10 + i * 20, 68, 4, 7); ov(20 + i * 20, 42, 4, 4); ov(10 + i * 20, 24, 3, 6); } });
  celda(13, () => { for (let i = 0; i < 4; i++) { const v = 175 + i * 14 - (i % 2) * 34; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(0, i * 25, 100, 25); c.fillStyle = 'rgba(20,20,30,0.75)'; c.fillRect(0, i * 25, 100, 2); for (let j = 0; j < 7; j++) { c.strokeStyle = 'rgba(40,35,40,0.28)'; c.lineWidth = 0.8; c.beginPath(); const y = i * 25 + 4 + az() * 18; c.moveTo(0, y); c.bezierCurveTo(30, y + az() * 5, 60, y - az() * 5, 100, y); c.stroke(); } } });
  celda(14, () => { c.strokeStyle = '#dfe8f0'; c.lineWidth = 1.7; for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 98, Math.sin(a) * 98); c.stroke(); } for (let r = 16; r < 98; r += 13) { c.beginPath(); for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; if (i) c.quadraticCurveTo(Math.cos(a - 0.157) * r * 0.86, Math.sin(a - 0.157) * r * 0.86, Math.cos(a) * r, Math.sin(a) * r); else c.moveTo(r, 0); } c.stroke(); } });
  celda(15, () => { c.fillStyle = '#e0913f'; ov(50, 50, 49, 49); c.fillStyle = '#f2b460'; ov(47, 45, 40, 40); c.strokeStyle = '#ffd592'; c.lineWidth = 13; c.lineCap = 'round'; for (const a of [0.78, 2.35]) { c.beginPath(); c.moveTo(50 - Math.cos(a) * 34, 50 - Math.sin(a) * 34); c.lineTo(50 + Math.cos(a) * 34, 50 + Math.sin(a) * 34); c.stroke(); } c.fillStyle = '#ffe6b8'; ov(50, 50, 12, 12); c.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 130; i++) c.fillRect(8 + az() * 84, 8 + az() * 84, 1.6, 1.6); });
}

/** Nubes que se repiten sin costura: neblina, manchas del piso y orillas. */
function nubesMedianoche() {
  const w = 128, az = semilla(77), d = new Uint8Array(w * w * 4), capas = [4, 8, 16, 32].map((n) => ({ n, a: Float32Array.from({ length: n * n * 2 }, () => az()) }));
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) for (let k = 0; k < 2; k++) {
    let s = 0, m = 0, f = 1;
    for (const { n, a } of capas) {
      const x = (i / w) * n, y = (j / w) * n, xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
      const q = (p, z) => a[((z % n) * n + (p % n)) * 2 + k];
      s += f * ((q(xi, yi) * (1 - su) + q(xi + 1, yi) * su) * (1 - sv) + (q(xi, yi + 1) * (1 - su) + q(xi + 1, yi + 1) * su) * sv); m += f; f *= 0.55;
    }
    d[(j * w + i) * 4 + k] = clamp((s / m - 0.5) * 1.7 + 0.5, 0, 1) * 255; d[(j * w + i) * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, w, w, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
const repetirMedianoche = (w, x, y, f) => { for (const a of [0, w, -w]) for (const b of [0, w, -w]) f(x + a, y + b); };
function pintarPastoMedianoche(c, w) {
  const az = semilla(31); c.fillStyle = '#808080'; c.fillRect(0, 0, w, w); c.lineCap = 'round';
  for (let i = 0; i < 1500; i++) { const v = 70 + Math.floor(az() * 130), l = 9 + az() * 20, a = -1.57 + (az() - 0.5) * 1.3; c.strokeStyle = `rgba(${v},${v},${v},0.6)`; c.lineWidth = 1.5 + az() * 2.6; repetirMedianoche(w, az() * w, az() * w, (x, y) => { if (x < -30 || y < -30 || x > w + 30 || y > w + 30) return; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.3, y + Math.sin(a) * l * 0.7, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }); }
}
function pintarPiedraMedianoche(c, w) {
  const az = semilla(52), n = 7, t = w / n; c.fillStyle = '#2b3444'; c.fillRect(0, 0, w, w);
  for (let j = 0; j < n; j++) { const cortes = Array.from({ length: n }, (_, i) => (i + 0.5 * (j % 2) + (az() - 0.5) * 0.5) * t); for (let i = 0; i < n; i++) {
    const x = cortes[i] + 4, y = j * t + 4 + (az() - 0.5) * 5, a = (i < n - 1 ? cortes[i + 1] : cortes[0] + w) - cortes[i] - 9, h = t * (0.8 + az() * 0.1), r = t * (0.24 + az() * 0.12), tono = ['#8c96a8', '#7a879c', '#9aa1ac', '#848a9e', '#a39f9f'][Math.floor(az() * 5)];
    for (const X of [x, x - w, x + w]) { c.fillStyle = '#171d2a'; c.beginPath(); c.roundRect(X + 1, y + 5, a, h, r); c.fill(); c.fillStyle = tono; c.beginPath(); c.roundRect(X, y, a, h, r); c.fill(); c.strokeStyle = 'rgba(214,228,255,0.45)'; c.lineWidth = 3; c.beginPath(); c.moveTo(X + r, y + 3); c.lineTo(X + a - r, y + 3); c.stroke(); c.fillStyle = 'rgba(30,40,60,0.16)'; c.beginPath(); c.ellipse(X + a * 0.6, y + h * 0.62, a * 0.24, h * 0.16, 0.4, 0, TAU); c.fill(); }
  } }
}
/** Pétalos sueltos; la transparencia guarda qué tan pronto aparece cada uno. */
function pintarPetalosMedianoche(c, w) {
  const az = semilla(63); c.clearRect(0, 0, w, w);
  for (let i = 0; i < 620; i++) {
    const a = az() * TAU, l = 7 + az() * 6, p = 0.3 + (i / 620) * 0.7, k = Math.floor(az() * 5);
    repetirMedianoche(w, az() * w, az() * w, (x, y) => { if (x < -16 || y < -16 || x > w + 16 || y > w + 16) return; c.save(); c.translate(x, y); c.rotate(a); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.ellipse(0, 0, l + 1, l * 0.62, 0, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = p; c.fillStyle = ['#ff8a12', '#ffab24', '#f26a0c', '#ffc040', '#ff9718'][k]; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(-l * 0.2, -l * 0.8, l, -l * 0.36); c.lineTo(l * 0.8, 0); c.lineTo(l, l * 0.36); c.quadraticCurveTo(-l * 0.2, l * 0.8, -l, 0); c.fill(); c.restore(); });
  }
}
/** Tapete de aserrín y pétalos: una calavera entre flores. */
function pintarTapeteMedianoche(c, w) {
  const m = w / 2, ov = (x, y, a, b, r, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fill(); }, k = w / 100;
  c.clearRect(0, 0, w, w); ov(m, m, 49 * k, 49 * k, 0, '#e2651a');
  for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; ov(m + Math.cos(a) * 44 * k, m + Math.sin(a) * 44 * k, 5 * k, 3.6 * k, a, i % 2 ? '#ffb62e' : '#e8402a'); }
  ov(m, m, 39 * k, 39 * k, 0, '#154a5c');
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ov(m + Math.cos(a) * 30 * k, m + Math.sin(a) * 30 * k, 8 * k, 3.6 * k, a, '#1d9a90'); ov(m + Math.cos(a + 0.26) * 35 * k, m + Math.sin(a + 0.26) * 35 * k, 2.4 * k, 2.4 * k, 0, '#ffe3a0'); }
  ov(m, m - 4 * k, 21 * k, 19 * k, 0, '#f4ead2'); c.fillStyle = '#f4ead2'; c.beginPath(); c.roundRect(m - 11 * k, m + 8 * k, 22 * k, 13 * k, 4 * k); c.fill();
  for (const l of [-1, 1]) { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; ov(m + l * 8.6 * k + Math.cos(a) * 6.4 * k, m - 3 * k + Math.sin(a) * 6.8 * k, 2 * k, 2 * k, 0, '#e8402a'); } ov(m + l * 8.6 * k, m - 3 * k, 5 * k, 5.6 * k, 0, '#1b2030'); ov(m + l * 8.6 * k, m - 3 * k, 1.7 * k, 1.7 * k, 0, '#ffb62e'); }
  c.fillStyle = '#1b2030'; c.beginPath(); c.moveTo(m, m + 3 * k); c.lineTo(m - 2.6 * k, m + 8 * k); c.lineTo(m + 2.6 * k, m + 8 * k); c.fill();
  for (let i = 0; i < 6; i++) c.fillRect(m - 9 * k + i * 3.4 * k, m + 11 * k, 1 * k, 7 * k); c.fillRect(m - 9.6 * k, m + 14 * k, 19.4 * k, 1 * k);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ov(m + Math.cos(a) * 3 * k, m - 15 * k + Math.sin(a) * 3 * k, 2.2 * k, 2.2 * k, 0, '#ff8a1c'); }
  const az = semilla(8); for (let i = 0; i < 2600; i++) { c.fillStyle = az() < 0.5 ? 'rgba(0,0,0,0.13)' : 'rgba(255,255,255,0.12)'; c.fillRect(az() * w, az() * w, 2, 2); }
}

const trazoMedianoche = (c, px, caminos, ancho, color) => { c.strokeStyle = color; c.lineWidth = ancho; c.lineCap = c.lineJoin = 'round'; for (const m of caminos) { c.beginPath(); m.forEach(([x, z], i) => (i ? c.lineTo(px(x), px(z)) : c.moveTo(px(x), px(z)))); c.stroke(); } };
/** Rojo = qué tan cerca del camino; verde = empedrado; azul = flores. */
function pintarMascaraMedianoche(c, w, mapa) {
  const k = w / LADO_MEDIANOCHE, px = (v) => (v + LADO_MEDIANOCHE / 2) * k;
  c.fillStyle = '#000'; c.fillRect(0, 0, w, w); c.globalCompositeOperation = 'lighten';
  for (let i = 1; i <= 16; i++) trazoMedianoche(c, px, mapa.caminos, (5.2 - i * 0.3) * k, `rgb(${Math.round((i / 16) * 255)},0,0)`);
  const F = mapa.zonas.find((z) => z.segura);
  for (let i = 1; i <= 8; i++) { c.fillStyle = `rgb(0,${i * 31},0)`; c.beginPath(); c.arc(px(F.x), px(F.z), (F.r + 0.5 - i * 0.1) * k, 0, TAU); c.fill(); }
  for (const d of mapa.decor.filter((q) => q.tipo === 'cempasal')) for (let i = 1; i <= 8; i++) { const a = d.w + 2.4 - i * 0.3, b = d.d + 2.4 - i * 0.3; c.fillStyle = `rgb(0,0,${i * 31})`; c.beginPath(); c.ellipse(px(d.x), px(d.z), (a / 2) * k, (b / 2) * k, 0, 0, TAU); c.fill(); }
  c.globalCompositeOperation = 'source-over';
}

const distanciaCaminoMedianoche = (mapa, x, z) => {
  let m = Infinity;
  for (const c of mapa.caminos) for (let i = 1; i < c.length; i++) { const [ax, az] = c[i - 1], vx = c[i][0] - ax, vz = c[i][1] - az, k = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1); m = Math.min(m, Math.hypot(x - ax - vx * k, z - az - vz * k)); }
  return m;
};

// ───────────────────────────── Sombreadores ─────────────────────────────────

const COMUN_MEDIANOCHE = /* glsl */ `
uniform vec3 heroeMn; uniform float tiempoMn; uniform vec4 fuegosMn[6]; uniform sampler2D tLuzMn, tNubeMn;
vec2 uvMn(vec2 p){ return vec2(p.x / ${LADO_MEDIANOCHE.toFixed(1)} + 0.5, 0.5 - p.y / ${LADO_MEDIANOCHE.toFixed(1)}); }`;
const FRAG_COMUN_MEDIANOCHE = /* glsl */ `
float bayerMn(vec2 p){ vec2 a = floor(mod(p, 4.0)); vec2 b = floor(a / 2.0), c = mod(a, 2.0); float q = mod(2.0 * c.x + 3.0 * c.y, 4.0), r = mod(2.0 * b.x + 3.0 * b.y, 4.0); return (4.0 * q + r + 0.5) / 16.0; }
/** Cuánto tapa este punto al héroe: 0 nada, 1 todo. */
float tapaMn(vec3 p){ vec3 h = heroeMn + vec3(0.0, 0.9, 0.0), d = normalize(cameraPosition - h), a = p - h; float s = dot(a, d); return smoothstep(2.3, 1.25, length(a - d * s)) * smoothstep(0.55, 1.3, s) * step(0.4, p.y); }
/** Neblina rastrera: densa a ras de piso, abierta junto al héroe y las luces. */
vec3 nieblaMn(vec3 c, vec3 p, float claro){
  float a = texture2D(tNubeMn, p.xz * 0.026 + vec2(tiempoMn * 0.011, tiempoMn * 0.004)).r, b = texture2D(tNubeMn, p.xz * 0.061 - vec2(tiempoMn * 0.017, -tiempoMn * 0.006)).g;
  float n = smoothstep(0.4, 0.95, a * 0.72 + b * 0.42), d = distance(p.xz, heroeMn.xz);
  float k = n * smoothstep(1.9, 0.0, p.y) * mix(0.1, 0.62, smoothstep(2.0, 7.5, d)) * (1.0 - clamp(claro, 0.0, 0.92));
  return mix(c, vec3(0.075, 0.19, 0.27), k);
}`;

/** El material «noche»: viento, velas, neblina, silueta a lo lejos y el patrón de puntos. */
function materialMedianoche(U, atlas, ofrenda = false) {
  const m = toon('#ffffff', { mapa: atlas }); m.vertexColors = true; m.alphaTest = 0.4;
  const antes = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => {
    antes(sh); Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      ${COMUN_MEDIANOCHE}
      attribute vec3 dato; varying vec3 vMundoMn, vCalorMn; varying vec2 vDatoMn;
      ${ofrenda ? 'attribute float prende;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        mat4 mT = modelMatrix * instanceMatrix;
      #else
        mat4 mT = modelMatrix;
      #endif
      vec3 mundo = (mT * vec4(transformed, 1.0)).xyz, nMn = normalize(mat3(mT) * objectNormal);
      if (dato.y > 0.0) {
        float ola = sin(tiempoMn * 1.3 + mundo.x * 0.55 + mundo.z * 0.4) + 0.45 * sin(tiempoMn * 3.1 + mundo.x * 2.1 - mundo.z * 1.7);
        vec3 dz = vec3(ola * 0.06, 0.0, cos(tiempoMn * 1.7 + mundo.x * 1.4) * 0.07) * dato.y;
        // Las flores se abren al paso del héroe.
        vec2 lj = mundo.xz - heroeMn.xz; float dj = length(lj);
        dz.xz += lj / max(dj, 0.05) * smoothstep(1.1, 0.15, dj) * 0.32 * min(dato.y, 1.0) * step(mundo.y, 1.3);
        mundo += dz; transformed += (dz * mat3(mT)) / dot(mT[0].xyz, mT[0].xyz);
      }
      vMundoMn = mundo; vDatoMn = vec2(dato.x, 1.0);
      ${ofrenda ? 'vDatoMn.y = smoothstep(dato.z * 0.8, dato.z * 0.8 + 0.2, prende);' : ''}
      vCalorMn = texture2D(tLuzMn, uvMn(mundo.xz)).rgb * smoothstep(7.0, 0.5, mundo.y) * (0.7 + 0.45 * max(nMn.z * 0.6 + nMn.y * 0.6, 0.0));
      for (int i = 0; i < 6; i++) {
        vec3 l = vec3(fuegosMn[i].x - mundo.x, 1.5 - mundo.y, fuegosMn[i].y - mundo.z); float a = smoothstep(6.6, 0.4, length(l.xz));
        vCalorMn += vec3(2.5, 1.0, 0.24) * a * a * fuegosMn[i].z * (0.3 + 0.8 * max(dot(nMn, normalize(l)), 0.0)) * smoothstep(7.0, 1.0, mundo.y);
      }
      ${ofrenda ? 'vCalorMn *= 0.2;' : ''}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      ${COMUN_MEDIANOCHE} varying vec3 vMundoMn, vCalorMn; varying vec2 vDatoMn; ${FRAG_COMUN_MEDIANOCHE}`)
      .replace('#include <map_fragment>', `if (tapaMn(vMundoMn) * 0.9 > bayerMn(gl_FragCoord.xy)) discard;
      #include <map_fragment>`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/NUM_POINT_LIGHTS > 0/g, '0 > 1'))
      .replace('#include <opaque_fragment>', `
      vec3 tinta = diffuseColor.rgb;
      if (vDatoMn.x < -0.5) outgoingLight = tinta * (0.6 + vCalorMn);
      else {
        outgoingLight *= mix(vec3(1.0), vec3(0.75, 0.55, 0.4), clamp(vCalorMn.r, 0.0, 1.0));
        outgoingLight += tinta * vCalorMn * 1.45 + tinta * vDatoMn.x * vDatoMn.y;
        ${ofrenda ? `float gr = dot(tinta, vec3(0.3, 0.59, 0.11)); vec3 ceniza = vec3(0.058, 0.115, 0.125) * (0.35 + gr * 1.2) * (0.6 + dot(outgoingLight, vec3(0.5)));
        outgoingLight = mix(ceniza, outgoingLight * vec3(0.8, 0.62, 0.5) + tinta * vec3(0.34, 0.17, 0.06), vDatoMn.y);` : ''}
      }
      float claroMn = max(max(vCalorMn.r, vCalorMn.g), vDatoMn.x * vDatoMn.y);
      // Fuera de la luz, todo se vuelve silueta azul.
      float lejosMn = smoothstep(6.0, 17.0, distance(vMundoMn.xz, heroeMn.xz)) * (1.0 - clamp(claroMn * 1.6, 0.0, 1.0));
      outgoingLight = mix(outgoingLight, vec3(0.012, 0.035, 0.06) + outgoingLight * 0.3, lejosMn * 0.75);
      outgoingLight = nieblaMn(outgoingLight, vMundoMn, claroMn * 1.2);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `medianoche-${ofrenda}`;
  return m;
}

function pisoMedianoche(U, T) {
  const m = toon('#ffffff', { mapa: T.pasto }), antes = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => {
    antes(sh); Object.assign(sh.uniforms, U, { tMascara: { value: T.mascara }, tPiedra: { value: T.piedra }, tPetalo: { value: T.petalos }, tTapete: { value: T.tapete } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundoMn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMundoMn = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      ${COMUN_MEDIANOCHE} varying vec3 vMundoMn; uniform sampler2D tMascara, tPiedra, tPetalo, tTapete; ${FRAG_COMUN_MEDIANOCHE}
      vec3 brasaMn = vec3(0.0); float fuerzaPetalo = 0.0;`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/NUM_POINT_LIGHTS > 0/g, '0 > 1'))
      .replace('#include <map_fragment>', `
      vec2 q = vMundoMn.xz; vec2 uvq = uvMn(q);
      float dentro = step(abs(uvq.x - 0.5), 0.499) * step(abs(uvq.y - 0.5), 0.499);
      vec3 mas = texture2D(tMascara, uvq).rgb * dentro;
      float h1 = texture2D(map, q * 0.27).r, h2 = texture2D(map, q.yx * 0.075 + 0.3).r, nb = texture2D(tNubeMn, q * 0.05).r, nc = texture2D(tNubeMn, q * 0.13 + 0.4).g;
      // Tierra oscura con manchones de pasto seco azulado.
      vec3 tierra = mix(vec3(0.075, 0.095, 0.13), vec3(0.15, 0.155, 0.17), nc) * (0.62 + h2 * 0.8);
      vec3 pasto = mix(vec3(0.055, 0.19, 0.2), vec3(0.2, 0.33, 0.3), nb) * max(0.12, h1 * 2.7 - 0.45);
      vec3 piso = mix(tierra, pasto, smoothstep(0.32, 0.58, nb + (h1 - 0.5) * 0.7));
      float cam = mas.r + (nc - 0.5) * 0.3 + (h1 - 0.5) * 0.25;
      // Hojarasca y pedruscos sueltos.
      vec4 ho = texture2D(tPetalo, q * 0.19 + 0.23); float kh = smoothstep(0.86, 0.9, ho.a + (nc - 0.5) * 0.3);
      piso = mix(piso, vec3(0.12, 0.13, 0.15) + ho.g * vec3(0.16, 0.2, 0.2), kh * 0.7);
      piso *= 0.72 + 0.6 * smoothstep(0.25, 0.75, nc);
      piso = mix(piso, vec3(0.07, 0.09, 0.115), smoothstep(0.12, 0.3, cam) * 0.7);
      piso = mix(piso, mix(vec3(0.19, 0.225, 0.25), vec3(0.31, 0.32, 0.32), nc) * (0.45 + h1 * 0.55 + h2 * 0.55), smoothstep(0.3, 0.5, cam));
      // Empedrado de la feria, con piedras que faltan en la orilla.
      vec3 pie = texture2D(tPiedra, q * 0.2).rgb; float ke = mas.g + (nc - 0.5) * 0.45;
      piso = mix(piso, pie * 0.25, smoothstep(0.32, 0.45, ke)); piso = mix(piso, pie, smoothstep(0.48, 0.58, ke));
      // Tapetes: uno en la feria y otro, gastado, en el cruce.
      vec2 t1 = (q - vec2(0.0, 25.5)) / 5.4 + 0.5, t2 = (q - vec2(0.0, 2.6)) / 5.2 + 0.5;
      vec4 tp = abs(t1.x - 0.5) < 0.5 && abs(t1.y - 0.5) < 0.5 ? texture2D(tTapete, vec2(t1.x, 1.0 - t1.y)) : vec4(0.0);
      vec4 tq = abs(t2.x - 0.5) < 0.5 && abs(t2.y - 0.5) < 0.5 ? texture2D(tTapete, vec2(t2.x, 1.0 - t2.y)) : vec4(0.0);
      float gasto = smoothstep(0.2, 0.75, h1 * 0.6 + nc * 0.65);
      piso = mix(piso, tp.rgb, tp.a * 0.94); piso = mix(piso, tq.rgb * 0.8, tq.a * gasto * 0.8);
      // Pétalos: marcan los caminos, rodean la feria y alfombran las flores.
      float orillaF = smoothstep(0.55, 0.0, abs(distance(q, vec2(0.0, 25.6)) - 8.2));
      float den = clamp(smoothstep(0.42, 1.0, mas.r + (nb - 0.5) * 0.35) * 0.62 * (1.0 - mas.g * 0.72) + mas.b * 0.62 + orillaF * 0.7 + tq.a * 0.3 * (1.0 - gasto), 0.0, 0.92);
      vec4 pa = texture2D(tPetalo, q * 0.29), pb = texture2D(tPetalo, q.yx * 0.37 + 0.41);
      float ka = smoothstep(1.0 - den, 1.06 - den, pa.a) * step(0.02, den), kb = smoothstep(1.0 - den, 1.06 - den, pb.a) * step(0.02, den);
      piso = mix(piso, piso * 0.45, max(ka, kb) * 0.5); piso = mix(piso, pb.rgb * 0.8, kb); piso = mix(piso, pa.rgb, ka);
      fuerzaPetalo = max(ka, kb);
      // Charcos de luz de las ofrendas: orilla nítida de pétalos = zona segura.
      for (int i = 0; i < 6; i++) {
        vec4 f = fuegosMn[i]; vec2 l = q - f.xy; float d = length(l), R = ${RADIO_LUZ_MEDIANOCHE.toFixed(2)} * (f.z > 0.01 ? 0.25 + 0.75 * min(f.z, 1.0) : 1.0);
        if (d > 8.0) continue;
        float an = atan(l.y, l.x), gajo = abs(fract(an * 5.0930) - 0.5) * 2.0, aro = abs(d - R + 0.09 - 0.05 * gajo);
        float petalo = smoothstep(0.13 - 0.07 * gajo, 0.06 - 0.05 * gajo, aro);
        piso = mix(piso, mix(vec3(0.2, 0.23, 0.26), vec3(1.0, 0.5, 0.08), min(f.z * 2.0, 1.0)), petalo * f.w);
        float pool = smoothstep(R + 0.05, R - 0.12, d) * (0.4 + 0.55 * smoothstep(R, 0.0, d)) + 0.13 * smoothstep(R + 3.0, R, d);
        piso = mix(piso, vec3(dot(piso, vec3(0.3, 0.5, 0.2))) * vec3(1.35, 0.95, 0.72), smoothstep(R, R - 0.3, d) * min(f.z, 1.0) * 0.85);
        brasaMn += vec3(1.45, 0.52, 0.1) * pool * f.z * 1.25 + vec3(1.5, 0.62, 0.1) * petalo * f.z * 0.7;
      }
      diffuseColor.rgb = piso * mix(1.0, 0.5, smoothstep(37.0, 46.0, max(abs(q.x), abs(q.y))));`)
      .replace('#include <opaque_fragment>', `
      vec3 calor = texture2D(tLuzMn, uvq).rgb * dentro + brasaMn;
      float cerca = distance(q, heroeMn.xz);
      // Junto al fuego se apaga el azul de la luna: el charco queda naranja de verdad.
      outgoingLight *= mix(vec3(1.0), vec3(0.62, 0.42, 0.26), clamp(calor.r * 1.1, 0.0, 1.0));
      outgoingLight += diffuseColor.rgb * calor * 1.5 + brasaMn * 0.05 + diffuseColor.rgb * fuerzaPetalo * vec3(0.24, 0.14, 0.05);
      outgoingLight *= 1.0 + 0.3 * smoothstep(4.5, 0.5, cerca);
      float claro = max(calor.r, calor.g);
      outgoingLight *= 1.0 - 0.55 * smoothstep(5.0, 18.0, cerca) * (1.0 - clamp(claro * 1.5, 0.0, 1.0));
      outgoingLight = nieblaMn(outgoingLight, vMundoMn, claro * 1.1);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'piso-medianoche';
  const largo = 100 - NORTE_MEDIANOCHE, malla = new THREE.Mesh(new THREE.PlaneGeometry(190, largo), m);
  malla.rotation.x = -Math.PI / 2; malla.position.z = NORTE_MEDIANOCHE + largo / 2; malla.receiveShadow = true;
  return malla;
}

/** Material suelto: sin luz, con sus propios uniformes y los de la noche. */
const magiaMedianoche = (U, vertexShader, fragmentShader, mas = {}) => new THREE.ShaderMaterial({
  uniforms: { ...U, ...mas.uniforms }, vertexShader: COMUN_MEDIANOCHE + vertexShader, fragmentShader: `${COMUN_MEDIANOCHE}\n${FRAG_COMUN_MEDIANOCHE}\n${fragmentShader}`,
  transparent: mas.transparent ?? true, depthWrite: mas.depthWrite ?? false, blending: mas.blending ?? THREE.AdditiveBlending, side: mas.side ?? THREE.FrontSide,
});
const FIN_FRAG_MEDIANOCHE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

/** Todas las llamas, focos, ánimas y ojos del valle en una sola malla. */
function llamasMedianoche(U, lista) {
  const g = new THREE.InstancedBufferGeometry(), n = lista.length, col = new THREE.Color();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new Float32Array(n * 3), B = new Float32Array(n * 4), C = new Float32Array(n * 4);
  lista.forEach((l, i) => { A.set([l.x, l.y, l.z], i * 3); B.set([l.tam, (i * 2.399) % TAU, l.luz, l.orden], i * 4); col.set(l.c); C.set([col.r, col.g, col.b, l.tipo], i * 4); });
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 3)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 4));
  const m = magiaMedianoche(U, `attribute vec3 aP; attribute vec4 aQ, aC; uniform float prendidasMn[10], calmaMn; varying vec2 vP; varying vec4 vC; varying float vF, vA; varying vec3 vW;
    void main(){ vP = position.xy; vC = aC; vF = aQ.y; vec3 p = aP; float k = 1.0;
      if (aQ.z > -0.5) { float pr = 0.0; int id = int(aQ.z + 0.5); for (int i = 0; i < 10; i++) if (i == id) pr = prendidasMn[i]; k = smoothstep(aQ.w * 0.8, aQ.w * 0.8 + 0.14, pr); k *= 1.0 + 0.7 * smoothstep(0.2, 0.0, abs(pr - aQ.w * 0.8 - 0.1)); }
      float tm = tiempoMn, tipo = aC.w;
      if (tipo > 1.5 && tipo < 2.5) p += vec3(sin(tm * 0.31 + aQ.y) * 1.3, sin(tm * 0.47 + aQ.y * 3.0) * 0.4, cos(tm * 0.27 + aQ.y * 2.0) * 1.3);
      float d = distance(p.xz, heroeMn.xz); vA = 1.0;
      if (tipo > 2.5) vA = smoothstep(5.0, 8.0, d) * smoothstep(0.02, 0.12, abs(sin(tm * 0.33 + aQ.y * 5.0)));
      else if (tipo > 1.5) vA = 0.55 + 0.45 * sin(tm * 0.9 + aQ.y * 7.0);
      else vA = 1.0 - (tipo < 0.5 ? 0.16 : 0.05) * calmaMn * (sin(tm * 9.0 + aQ.y * 11.0) * 0.6 + sin(tm * 14.3 + aQ.y * 5.0) * 0.4);
      vW = p; vec4 mv = viewMatrix * vec4(p, 1.0); mv.xy += position.xy * vec2(1.0, 1.0) * aQ.x * k; mv.z += 0.12; gl_Position = projectionMatrix * mv; if (k < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
  `varying vec2 vP; varying vec4 vC; varying float vF, vA; varying vec3 vW;
    void main(){ float r = length(vP); vec3 c; float t = vC.w;
      if (t < 0.5) { vec2 p = vP * vec2(3.6, 2.2); p.x += sin(tiempoMn * 6.0 + vF + p.y * 2.0) * 0.12 * (p.y + 0.8); float g = p.y + 0.55; float ll = smoothstep(1.0, 0.55, length(vec2(p.x / max(0.12, 0.62 * (1.0 - g * 0.52)), (g - 0.55) * 1.05)));
        c = mix(vC.rgb * vec3(2.4, 1.5, 0.7), vec3(3.2, 2.5, 1.3), smoothstep(0.75, 0.1, length(vec2(p.x * 1.7, g - 0.35)))) * ll + vC.rgb * 0.34 * pow(max(0.0, 1.0 - r), 2.2); }
      else if (t < 1.5) c = mix(vC.rgb, vec3(1.0), 0.5) * 2.4 * smoothstep(0.26, 0.16, r) + vC.rgb * 0.5 * pow(max(0.0, 1.0 - r), 2.4);
      else if (t < 2.5) c = vC.rgb * (1.4 * smoothstep(0.2, 0.05, r) + 0.5 * pow(max(0.0, 1.0 - r), 3.0));
      else { vec2 p = vec2(abs(vP.x) - 0.42, vP.y); c = vC.rgb * (1.7 * smoothstep(0.17, 0.1, length(p * vec2(0.8, 1.0))) * smoothstep(0.02, 0.06, abs(p.x)) + 0.1 * smoothstep(0.55, 0.0, length(p))); }
      gl_FragColor = vec4(c * vA * (1.0 - 0.85 * tapaMn(vW)), 1.0);${FIN_FRAG_MEDIANOCHE}}`);
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6;
  return o;
}

/** Haces suaves sobre las ofrendas: se ven desde muy lejos. */
function hacesMedianoche(U, luces) {
  const P = [], D = [], I = [];
  luces.forEach((l, i) => { const b = P.length / 3; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(l.x + x * (0.85 + y * 1.5), y * 11, l.z - 1.15); D.push(x, y, i); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 3)); g.setIndex(I);
  const m = magiaMedianoche(U, 'attribute vec3 aD; uniform float prendidasMn[10]; varying vec3 vD; varying float vK; void main(){ vD = aD; vK = 0.0; int id = int(aD.z + 0.5); for (int i = 0; i < 10; i++) if (i == id) vK = prendidasMn[i]; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    `varying vec3 vD; varying float vK; void main(){ float x = abs(vD.x), y = vD.y; float n = texture2D(tNubeMn, vec2(vD.x * 0.16 + vD.z * 0.3, y * 0.5 - tiempoMn * 0.03)).r; float a = pow(max(0.0, 1.0 - x), 1.7) * pow(1.0 - y, 1.5) * smoothstep(0.0, 0.1, y) * (0.55 + n * 0.8);
      gl_FragColor = vec4(vec3(1.0, 0.5, 0.16) * a * 0.5 * smoothstep(0.55, 1.0, vK), 1.0);${FIN_FRAG_MEDIANOCHE}}`);
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; return o;
}

/** Cielo al norte, detrás del barranco: luna enorme, estrellas y sierra en silueta. */
function cieloMedianoche(U) {
  const m = magiaMedianoche(U, 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    `varying vec2 vP;
    float sierra(float x, float f, float s){ return texture2D(tNubeMn, vec2(x * f + s, s)).r * 0.7 + texture2D(tNubeMn, vec2(x * f * 3.7 + s, 0.3 + s)).g * 0.3; }
    void main(){ vec2 p = vP; vec2 l = p - vec2(2.5, 0.5); float r = length(l);
      vec3 c = mix(vec3(0.05, 0.17, 0.27), vec3(0.012, 0.04, 0.1), smoothstep(-8.0, 9.0, p.y));
      c += vec3(0.2, 0.42, 0.62) * exp(-max(r - 7.0, 0.0) * 0.2) * 0.62;
      vec2 e = floor(p * 1.7); float az = fract(sin(dot(e, vec2(12.98, 78.23))) * 43758.5); vec2 q = fract(p * 1.7) - 0.5; c += vec3(0.8, 0.95, 1.2) * step(0.86, az) * smoothstep(0.16, 0.02, length(q)) * (0.7 + 0.3 * sin(tiempoMn + az * 90.0));
      // La luna: mares suaves y un conejo apenas insinuado.
      float cr = texture2D(tNubeMn, l * 0.05 + 0.2).r * 0.65 + texture2D(tNubeMn, l * 0.14).g * 0.35;
      vec3 luna = mix(vec3(0.5, 0.74, 0.95), vec3(0.98, 1.1, 1.16), smoothstep(0.32, 0.62, cr)) * (1.0 - 0.3 * smoothstep(3.0, 7.0, r));
      c = mix(c, luna, smoothstep(7.06, 6.94, r));
      float nu = texture2D(tNubeMn, vec2(p.x * 0.018 + tiempoMn * 0.004, p.y * 0.07)).r; c = mix(c, vec3(0.1, 0.25, 0.37), smoothstep(0.55, 0.85, nu) * 0.6);
      float s1 = -7.0 + sierra(p.x, 0.011, 0.13) * 7.5, s2 = -10.5 + sierra(p.x, 0.017, 0.57) * 8.5;
      c = mix(c, vec3(0.05, 0.14, 0.22), smoothstep(0.05, -0.05, p.y - s1)); c = mix(c, vec3(0.02, 0.06, 0.105), smoothstep(0.05, -0.05, p.y - s2));
      c = mix(c, vec3(0.1, 0.25, 0.35), smoothstep(-4.0, -11.0, p.y + nu * 3.0) * 0.8);
      gl_FragColor = vec4(c, 1.0);${FIN_FRAG_MEDIANOCHE}}`, { transparent: false, blending: THREE.NormalBlending, depthWrite: true });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(150, 46), m);
  o.rotation.x = -0.84; o.position.set(0, -6, NORTE_MEDIANOCHE - 9); o.frustumCulled = false; return o;
}

/** Agua quieta: espejo negro con la luna y el reflejo tembloroso de las velitas. */
function aguaMedianoche(U, d, velitas) {
  const pos = Array.from({ length: 9 }, (_, i) => new THREE.Vector3(...(velitas[i] || [999, 999]), 0));
  const m = magiaMedianoche(U, 'varying vec2 vP; varying vec3 vW; void main(){ vP = position.xy; vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    `varying vec2 vP; varying vec3 vW; uniform vec3 velitas[9];
    void main(){ float r = length(vP), a = atan(vP.y, vP.x), bo = ${d.r.toFixed(2)} + sin(a * 3.0 + 1.0) * 0.14 + sin(a * 7.0) * 0.07 - r; if (bo < 0.0) discard;
      vec2 on = vec2(texture2D(tNubeMn, vP * 0.09 + tiempoMn * 0.008).r, texture2D(tNubeMn, vP * 0.09 - tiempoMn * 0.009).g) - 0.5;
      vec2 p = vP + on * vec2(0.24, 0.16); vec2 l = p - vec2(-0.55, 0.35) + (heroeMn.xz - vec2(${d.x.toFixed(1)}, ${d.z.toFixed(1)})) * vec2(-0.05, 0.05); float rl = length(l);
      vec3 c = mix(vec3(0.006, 0.02, 0.036), vec3(0.012, 0.075, 0.1), smoothstep(1.2, 0.0, bo)) + vec3(0.03, 0.13, 0.18) * exp(-rl * 0.65);
      float cr = texture2D(tNubeMn, l * 0.13 + 0.2).r; float corte = smoothstep(0.62, 0.8, sin(l.y * 9.0 + on.x * 14.0 + tiempoMn * 0.5) * 0.5 + 0.5) * smoothstep(0.2, -1.7, l.y);
      c = mix(c, mix(vec3(0.46, 0.72, 0.94), vec3(0.95, 1.08, 1.15), smoothstep(0.35, 0.65, cr)), smoothstep(1.76, 1.68, rl) * (1.0 - corte * 0.75));
      vec2 e = floor(p * 2.2); float az = fract(sin(dot(e, vec2(12.98, 78.23))) * 43758.5); c += vec3(0.5, 0.7, 0.9) * step(0.9, az) * smoothstep(0.12, 0.02, length(fract(p * 2.2) - 0.5)) * step(1.9, rl);
      for (int i = 0; i < 9; i++) { vec2 v = vP - velitas[i].xy; float dv = length(v); c += vec3(1.0, 0.45, 0.1) * (0.55 * exp(-abs(v.x + on.x * 0.3) * 9.0) * smoothstep(-1.5, 0.0, v.y) * step(v.y, 0.1) + 0.1 * exp(-dv * 2.6)); c += vec3(0.1, 0.2, 0.26) * smoothstep(0.03, 0.0, abs(dv - fract(tiempoMn * 0.11 + float(i) * 0.37) * 1.5)) * (1.0 - fract(tiempoMn * 0.11 + float(i) * 0.37)); }
      c += vec3(0.2, 0.42, 0.5) * smoothstep(0.05, 0.0, abs(bo - 0.13 - on.x * 0.2)) * 0.8;
      c = nieblaMn(c, vW, 0.82); gl_FragColor = vec4(c, 1.0);${FIN_FRAG_MEDIANOCHE}}`, { uniforms: { velitas: { value: pos } }, transparent: false, blending: THREE.NormalBlending, depthWrite: true });
  const o = new THREE.Mesh(new THREE.CircleGeometry(d.r + 0.3, 40), m); o.rotation.x = -Math.PI / 2; o.position.set(d.x, 0.04, d.z); return o;
}

/** Mariposas (monarcas: las ánimas que vuelven) y murciélagos. */
function aladosMedianoche(U, lista) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -1, 1, 0, -1, 1, 0, 1, 0, 0, 1, 0, 0, -1, -1, 0, -1, -1, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7]);
  const A = new Float32Array(lista.length * 4), B = new Float32Array(lista.length * 3); lista.forEach((l, i) => { A.set([l.x, l.y, l.z, l.r], i * 4); B.set([l.tam, i * 1.713, l.tipo], i * 3); });
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(B, 3));
  const m = magiaMedianoche(U, `attribute vec4 aP; attribute vec3 aQ; varying vec2 vP; varying float vT, vF;
    vec3 ruta(float t){ float f = aQ.y; return aP.xyz + aP.w * vec3(sin(t + f * 5.0) + 0.4 * sin(t * 2.3 + f), 0.25 * sin(t * 1.9 + f * 2.0), cos(t * 0.83 + f * 3.0) + 0.3 * cos(t * 2.1)); }
    void main(){ vP = position.xz; vT = aQ.z; vF = aQ.y; float v = mix(0.45, 0.4, aQ.z), t = tiempoMn * v; vec3 p = ruta(t), d = ruta(t + 0.05) - p; vec2 f = normalize(d.xz + 1e-4), l = vec2(-f.y, f.x);
      float al = aQ.z > 0.5 ? sin(tiempoMn * 11.0 + vF * 9.0) * 0.6 : 0.35 + sin(tiempoMn * 9.0 + vF * 7.0) * 0.85; float x = position.x * cos(al), y = abs(position.x) * sin(al);
      p += aQ.x * vec3(l.x * x + f.x * position.z, y, l.y * x + f.y * position.z); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  `varying vec2 vP; varying float vT, vF; void main(){ float x = abs(vP.x), y = vP.y; vec3 c;
      if (vT > 0.5) { float s = 0.18 + 0.42 * sin(x * 2.7) - x * 0.1, b = -0.42 * (1.0 - x) + 0.34 * abs(sin(x * 9.4)) * (1.0 - x * 0.6) - 0.05; if (x < 0.13) { s = 0.55; b = -0.6; } if (y > s || y < b) discard; c = vec3(0.012, 0.022, 0.04) + vec3(0.03, 0.07, 0.11) * x; }
      else { float a1 = length((vec2(x, y) - vec2(0.5, 0.34)) * mat2(0.86, 0.5, -0.5, 0.86) / vec2(0.52, 0.4)), a2 = length((vec2(x, y) - vec2(0.36, -0.42)) / vec2(0.36, 0.42)), a = min(a1, a2); if (a > 1.0 && x > 0.05) discard;
        c = mix(vec3(1.5, 0.62, 0.1), vec3(0.03, 0.02, 0.03), max(smoothstep(0.66, 0.8, a), smoothstep(0.06, 0.03, abs(fract(atan(y, x) * 1.6) - 0.5)))); if (fract(vF * 3.1) < 0.3) c = c.brg * vec3(0.5, 1.0, 1.1) + 0.08; c += vec3(0.8) * step(0.84, a) * step(0.5, sin(atan(y, x) * 30.0)); }
      gl_FragColor = vec4(c, 1.0);${FIN_FRAG_MEDIANOCHE}}`, { transparent: false, blending: THREE.NormalBlending, depthWrite: true, side: THREE.DoubleSide });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}

// ───────────────────────────── Piezas del valle ─────────────────────────────

/** Curva colgada entre dos puntos. */
const cuelgaMedianoche = (a, b, h, n) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - 4 * h * k * (1 - k), a[2] + (b[2] - a[2]) * k]; });
/** Tira de papel picado. */
function tiraMedianoche(S, a, b, { n = 9, cuelga = 0.3, w = 0.27, h = 0.31, giro = 0, orden = 0, mece = 1.5, focos = false } = {}) {
  const pts = cuelgaMedianoche(a, b, cuelga, n * 2), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), X = [(dx / l) * w, 0, (dz / l) * w];
  S.tubo(pts.filter((_, i) => i % 2 === 0), 0.014, '#e8d9b8', { lados: 3, orden });
  for (let i = 0; i < n; i++) { const [x, y, z] = pts[i * 2 + 1]; S.carta([x, y - h, z], X, [0, h, 0.05], 1 + ((i + giro) % 3), FIESTA_MEDIANOCHE[(i * 2 + giro) % 7], { mAb: mece, dos: true, lum: 0.12, orden }); if (focos) S.llama([x, y - 0.02, z + 0.05], 0.3, { tipo: 1, c: i % 2 ? '#ffc870' : '#ffe2a6' }); }
}
const craneoMedianoche = (S, p, r, o = {}) => { S.esf(r, r * 0.95, r * 0.92, { p: [p[0], p[1] + r * 0.95, p[2]], c: '#fdf6ea', c2: '#b9b3c4', orden: o.orden, borde: o.borde ?? 0.012 }); return S.carta([p[0], p[1] + r * 0.86, p[2] + r * 0.98], [r * 0.7, 0, 0], [0, r * 0.74, -r * 0.16], CELDA_MEDIANOCHE.calavera, '#ffffff', { orden: o.orden, lum: 0.06 }); };
const panMedianoche = (S, p, r, o = {}) => { S.esf(r, r * 0.55, r, { p: [p[0], p[1] + r * 0.36, p[2]], c: '#e39a48', c2: '#8a4a20', orden: o.orden }); return S.carta([p[0], p[1] + r * 0.93, p[2] + r * 0.12], [r * 0.86, 0, 0], [0, r * 0.12, -r * 0.8], CELDA_MEDIANOCHE.pan, '#ffffff', { orden: o.orden, n: [0, 1, 0.2] }); };

/** Una ofrenda de tres pisos que mira al sur. `orden` va de abajo hacia arriba. */
function armarOfrendaMedianoche(S, az) {
  const pisos = [[1.95, 0.42, 1.25, 0.05, '#e23a72'], [1.55, 0.38, 0.85, -0.18, '#ff8a1e'], [1.12, 0.36, 0.5, -0.36, '#18a598']]; let y = 0;
  pisos.forEach(([w, h, d, z, c], i) => {
    const o = 0.08 + i * 0.26, f = z + d / 2;
    S.caja(w, h, d, { p: [0, y, z], c, b: 0.03, borde: 0.022, orden: o });
    S.caja(w + 0.07, 0.05, d + 0.07, { p: [0, y + h - 0.03, z], c: '#fff3dc', c2: '#e8d2b0', b: 0.015, orden: o });
    for (let k = 0; k < 5 - i; k++) { const m = 5 - i, a = (w + 0.05) / m; S.carta([(k - (m - 1) / 2) * a, y + h - 0.16, f + 0.05], [a * 0.47, 0, 0], [0, 0.16, -0.01], 1 + ((k + i) % 3), ['#ffe9b0', '#ff5c92', '#ffd24a'][i], { mAb: 0.25, orden: o + 0.02, lum: 0.1 }); }
    const m = 5 - i; for (let k = 0; k < m; k++) { const x = (k - (m - 1) / 2) * (w / m) * 1.02, atras = (k % 2) * 0.12; if (i === 2 && k === 1) continue; S.vela([x, y + h, f - 0.1 - atras], 0.16 + ((k * 7 + i * 3) % 4) * 0.05, { luz: 0, orden: o + 0.04 + k * 0.045, tam: 0.33 }); }
    y += h;
  });
  // Flores en los hombros de cada piso.
  for (const l of [-1, 1]) for (const [x, yy, z, r] of [[0.92, 0.1, 0.62, 0.17], [1.05, 0.08, 0.36, 0.15], [0.86, 0.5, 0.34, 0.16], [0.72, 0.52, 0.42, 0.12], [0.68, 0.88, 0.08, 0.14], [0.95, 0.24, 0.7, 0.1]]) S.flor([l * x, yy, z], r, az() < 0.75 ? '#ff9a1c' : '#ffc23a', { mira: [l * 0.4, 1, 0.8], orden: 0.1 + yy * 0.6 });
  craneoMedianoche(S, [-0.32, 0.42, 0.46], 0.13, { orden: 0.2 }); craneoMedianoche(S, [0.36, 0.8, 0.08], 0.11, { orden: 0.45 }); panMedianoche(S, [0.3, 0.42, 0.46], 0.17, { orden: 0.2 }); panMedianoche(S, [-0.32, 0.8, 0.08], 0.13, { orden: 0.45 });
  // Retrato y arco de cempasúchil.
  S.caja(0.56, 0.68, 0.06, { p: [0, y - 0.02, -0.42], r: [-0.16, 0, 0], c: '#8a5a22', borde: 0.018, orden: 0.72 });
  S.carta([0, y + 0.32, -0.42], [0.27, 0, 0], [0, 0.32, -0.05], CELDA_MEDIANOCHE.retrato, '#ffffff', { lum: 0.22, orden: 0.72 });
  const arco = Array.from({ length: 17 }, (_, i) => { const a = Math.PI * (i / 16); return [Math.cos(a) * 1.04, 0.75 + Math.sin(a) * 1.78, -0.52]; }); arco[0][1] = arco[16][1] = 0;
  S.tubo(arco, 0.055, '#3f7a4a', { lados: 5, orden: 0.6, borde: 0.015 });
  arco.forEach((p, i) => { if (i % 16) S.flor([p[0] * 1.02, p[1], p[2] + 0.06], i % 2 ? 0.15 : 0.18, i % 3 ? '#ff9a1c' : '#ffcf46', { mira: [p[0] * 0.5, 0.7, 0.9], orden: 0.55 + Math.sin(Math.PI * (i / 16)) * 0.4 }); });
  tiraMedianoche(S, [-0.96, 1.75, -0.44], [0.96, 1.75, -0.44], { n: 6, cuelga: 0.06, w: 0.14, h: 0.15, orden: 0.85, mece: 0.5 });
  // Veladoras en el piso, a los lados del charco.
  for (const [x, z, k] of [[-1.25, 0.5, 0], [1.25, 0.5, 1], [-1.42, 0.05, 2], [1.42, 0.05, 3]]) { S.cil(0.085, 0.095, 0.2, { p: [x, 0, z], c: k % 2 ? '#e2455a' : '#2fa89c', lados: 8, lum: 0.4, orden: k * 0.04 }); S.llama([x, 0.27, z], 0.32, { luz: 0, orden: k * 0.04 }); }
}

function puestoMedianoche(S, d, az) {
  const c = ['#e8486f', '#1fa79a', '#f08a24'][d.tono % 3], w = 2.7, y = 0.88;
  S.caja(w, y, 1.15, { p: [0, 0, 0.24], c: '#a5673c', c2: '#4d2f2c', borde: 0.03, celda: CELDA_MEDIANOCHE.madera });
  S.caja(w + 0.12, 0.08, 1.3, { p: [0, y, 0.24], c: '#d69a5a', b: 0.03, borde: 0.02 });
  for (let i = 0; i < 6; i++) S.carta([(i - 2.5) * 0.45, y - 0.2, 0.9], [0.21, 0, 0], [0, 0.22, 0], 1 + (i % 3), FIESTA_MEDIANOCHE[(i + d.tono * 2) % 7], { mAb: 0.5, lum: 0.12 });
  for (const x of [-1, 1]) for (const z of [-0.78, 0.0]) S.cil(0.05, 0.05, z < 0 ? 2.75 : 2.3, { p: [x * 1.28, 0, z], c: '#8a5a3a', lados: 6 });
  // Toldo a rayas con ruedo.
  for (let i = 0; i < 8; i++) { const x = (i - 3.5) * 0.36, k = i % 2 ? '#fff1d8' : c; S.caja(0.36, 0.07, 1.35, { p: [x, 2.42, -0.42], r: [0.36, 0, 0], c: k, c2: k, b: 0.02, borde: 0.02 }); S.carta([x, 2.06, 0.23], [0.18, 0, 0], [0, 0.15, 0], CELDA_MEDIANOCHE.encaje, k, { mAb: 0.4 }); }
  const t = y + 0.08;
  if (d.tono === 0) { for (let i = 0; i < 8; i++) panMedianoche(S, [-1.05 + (i % 4) * 0.5, t, 0.62 - (i >> 2) * 0.42], 0.21); S.cil(0.24, 0.3, 0.2, { p: [1.02, t, 0.36], c: '#c58a4a' }); for (let i = 0; i < 4; i++) S.esf(0.13, 0.12, 0.13, { p: [1.02 + Math.cos(i * 1.6) * 0.13, t + 0.24, 0.36 + Math.sin(i * 1.6) * 0.13], c: '#ff9d2a' }); }
  else if (d.tono === 1) { for (let i = 0; i < 9; i++) craneoMedianoche(S, [-1.08 + (i % 5) * 0.52 + (i > 4 ? 0.26 : 0), t + (i > 4 ? 0.12 : 0), 0.62 - (i > 4 ? 0.42 : 0)], 0.17); S.caja(2.4, 0.12, 0.34, { p: [0, t, 0.2], c: '#ffe2ec', b: 0.02 }); }
  else { for (let i = 0; i < 7; i++) S.vela([-1.1 + i * 0.36, t, 0.62 - (i % 2) * 0.3], 0.2 + (i % 3) * 0.1, { r: 0.07, c: FIESTA_MEDIANOCHE[i % 7], tam: 0.36 }); for (const x of [-0.7, 0.35, 1.08]) { S.cil(0.13, 0.19, 0.26, { p: [x, t, 0.02], c: '#1b8f94' }); for (let i = 0; i < 5; i++) S.flor([x + Math.cos(i * 1.26) * 0.13, t + 0.36, 0.02 + Math.sin(i * 1.26) * 0.13], 0.13, i % 2 ? '#ffa524' : '#ff5a3a', {}); } }
  for (let i = 0; i < 6; i++) S.llama([(i - 2.5) * 0.5, 2.0, 0.32], 0.34, { tipo: 1, c: '#ffc870' });
  for (const [x, z, h] of [[-1.62, 0.35, 0.5], [1.62, 0.2, 0.42]]) { S.caja(0.46, h, 0.46, { p: [x, 0, z], r: [0, az() - 0.5, 0], c: '#9a683e', celda: CELDA_MEDIANOCHE.madera, borde: 0.02 }); for (let i = 0; i < 4; i++) S.flor([x + (i % 2 - 0.5) * 0.24, h + 0.05, z + ((i >> 1) - 0.5) * 0.24], 0.16, '#ff9a1c', {}); }
}

function arcoPapelMedianoche(S, i) {
  const a = 3.05;
  for (const l of [-1, 1]) {
    S.tubo([[l * a, 0, 0], [l * (a + 0.06), 1.7, 0], [l * a, 3.5, 0]], [0.09, 0.075, 0.06], '#a9804e', { c2: '#6a4b3a', lados: 6, borde: 0.018 });
    for (let k = 0; k < 7; k++) S.flor([l * a + Math.cos(k * 2.4) * 0.13, 0.12 + k * 0.42, 0.06 + Math.sin(k * 2.4) * 0.12], 0.15 + (k % 2) * 0.04, k % 3 ? '#ff981c' : '#ffc640', { mira: [Math.cos(k * 2.4) * 0.6, 0.7, 1] });
    S.flor([l * a, 3.55, 0], 0.3, '#ff8a14', {}); S.vela([l * (a - 0.36), 0, 0.2], 0.22, { r: 0.06 });
  }
  tiraMedianoche(S, [-a, 3.45, 0], [a, 3.45, 0], { n: 9, cuelga: 0.32, w: 0.31, h: 0.34, giro: i * 2, focos: true });
}

function ruedaMedianoche(S) {
  for (const z of [-0.55, 0.55]) for (const l of [-1, 1]) S.tubo([[l * 1.6, 0, z * 1.5], [0, 3.9, z]], [0.11, 0.08], '#d8455f', { c2: '#7a2a44', lados: 6, borde: 0.02 });
  S.caja(3.9, 0.22, 2.2, { p: [0, 0, 0], c: '#a5673c', celda: CELDA_MEDIANOCHE.madera, borde: 0.03 });
  S.mete(unidadMedianoche('c1|10', () => new THREE.CylinderGeometry(1, 1, 1, 10).translate(0, 0.5, 0)), { p: [0, 3.9, -0.68], r: [Math.PI / 2, 0, 0], s: [0.2, 1.36, 0.2], c: '#ffd05a' });
  for (let i = 0; i < 6; i++) S.vela([-1.6 + i * 0.64, 0.22, 0.98], 0.18, { r: 0.06 });
}
function aroRuedaMedianoche(S, R) {
  for (const z of [-0.4, 0.4]) { S.aro(R, 0.06, { p: [0, 0, z], c: '#ffb43a', c2: '#ff6a4a', borde: 0.018 }); S.aro(R * 0.52, 0.04, { p: [0, 0, z], c: '#27c4b2', c2: '#1a7a86' }); }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU, x = Math.cos(a), y = Math.sin(a);
    for (const z of [-0.4, 0.4]) S.tubo([[0, 0, z * 0.5], [x * R, y * R, z]], 0.035, i % 2 ? '#ff5c86' : '#ffe0a0', { lados: 4 });
    S.tubo([[x * R, y * R, -0.42], [x * R, y * R, 0.42]], 0.045, '#8a5a3a', { lados: 5 });
    for (let k = 0; k < 3; k++) { const b = a + (k / 3) * (TAU / 8); S.esf(0.075, 0.075, 0.075, { p: [Math.cos(b) * R, Math.sin(b) * R, 0.5], c: ['#ffdf94', '#ff9a6a', '#8ff0de'][k], c2: '#ffcf7a', lum: 1.5 }); }
  }
  S.flor([0, 0, 0.55], 0.55, '#ff9a1c', { mira: [0, 0, 1], lum: 0.4 });
}
function gondolaMedianoche(S) {
  S.cil(0.42, 0.5, 0.36, { p: [0, -0.92, 0], c: '#ffffff', c2: '#a8a8b8', lados: 10, borde: 0.02 }); S.cil(0.54, 0.04, 0.3, { p: [0, -0.18, 0], c: '#fff0d0', c2: '#ffcf80', lados: 10, borde: 0.02 });
  for (const l of [-1, 1]) S.cil(0.02, 0.02, 0.6, { p: [l * 0.38, -0.7, 0], c: '#ffffff', lados: 4 }); S.esf(0.1, 0.1, 0.1, { p: [0, -0.28, 0.1], c: '#ffdf94', c2: '#ffcf7a', lum: 1.3 });
}

/** Muro de piedras sueltas; `alto(x)` recorta la ruina. */
function muroMedianoche(S, az, { x0, x1, z, alto, eje = 'x', c = ['#86a8ae', '#76969e', '#9ab4b6', '#6a8c94'], hueco = () => false, g = 0.42 }) {
  const h = 0.46; for (let j = 0; j < 14; j++) { let x = x0 - (j % 2) * 0.3; while (x < x1 - 0.05) { const w = 0.55 + az() * 0.4, a = Math.max(x, x0), b = Math.min(x + w, x1), m = (a + b) / 2, y = j * h; x += w; if (b - a < 0.12 || y + h * 0.6 > alto(m) || hueco(m, y + h / 2)) continue; S.caja(b - a - 0.02, h - 0.02, g + az() * 0.08, { p: eje === 'x' ? [m, y, z] : [z, y, m], r: [0, eje === 'x' ? 0 : Math.PI / 2, 0], c: c[Math.floor(az() * 4)], c2: '#3c5c66', b: 0.055 }); } }
}
function capillaMedianoche(S, az) {
  const f = 3, ros = (x, y) => Math.hypot(x, y - 3.35) < 0.98, pta = (x, y) => Math.abs(x) < 0.82 && y < 1.5 + Math.sqrt(Math.max(0, 0.67 - x * x)) * 0.8;
  muroMedianoche(S, az, { x0: -2.6, x1: 2.6, z: f, alto: (x) => (x < -1.2 ? 5.6 - (x + 1.2) * -0.5 : x < 1.2 ? 5.2 : 4.4 - (x - 1.2) * 1.5), hueco: (x, y) => ros(x, y) || pta(x, y) });
  // Espadaña: el arco donde falta la campana.
  for (const x of [-0.72, 0.72]) S.caja(0.4, x < 0 ? 1.5 : 1.15, 0.46, { p: [x, 5, f], c: '#93a4b8', c2: '#5a6c82', b: 0.06 });
  for (let i = 0; i < 5; i++) { const a = Math.PI * (0.98 - i * 0.16); S.caja(0.36, 0.34, 0.46, { p: [Math.cos(a) * 0.78, 6.3 + Math.sin(a) * 0.6, f], r: [0, 0, a - 1.57], c: '#93a4b8', c2: '#5a6c82', b: 0.06 }); }
  S.tubo([[-0.3, 6.75, f], [-0.24, 6.3, f + 0.03], [-0.3, 5.95, f]], 0.025, '#c9b48a', { lados: 4, mece: 1.2 });
  for (const x of [-2.6, 2.6]) muroMedianoche(S, az, { x0: -3.1, x1: 2.75, z: x, eje: 'z', alto: (z) => (x < 0 ? 2.6 + Math.sin(z * 2.1) * 0.8 + z * 0.35 : 1.7 + Math.sin(z * 1.7 + 1) * 0.9), hueco: (z, y) => Math.abs(z + 0.4) < 0.42 && y > 1 && y < 2.4 });
  muroMedianoche(S, az, { x0: -2.6, x1: 2.6, z: -3.1, alto: (x) => 2.4 + Math.cos(x * 1.4) * 0.9 });
  S.aro(1.0, 0.13, { p: [0, 3.35, f + 0.22], c: '#b3c2d2', c2: '#66788e', borde: 0.02 }); S.disco(0.95, { p: [0, 3.35, f + 0.12], celda: CELDA_MEDIANOCHE.vitral, c: '#ffffff', c2: '#ffffff', lum: 1.5 });
  for (let i = 0; i < 7; i++) { const a = Math.PI * (i / 6); S.caja(0.34, 0.3, 0.5, { p: [Math.cos(a) * 0.93, 1.42 + Math.sin(a) * 0.72, f + 0.05], r: [0, 0, a - 1.57], c: '#a9b8c8', c2: '#64758a', b: 0.06 }); }
  S.caja(5.4, 0.12, 6.3, { p: [0, 0, 0], c: '#4b5c70', c2: '#33414f' }); S.caja(2.2, 0.2, 0.5, { p: [0, 0, f + 0.42], c: '#8294a8', borde: 0.02 });
  for (const [x, z, r] of [[-1.3, 1.2, 0.1], [1.4, 0.7, -0.25], [-1.3, -0.4, -0.1], [1.3, -1, 0.5]]) { S.caja(1.5, 0.1, 0.42, { p: [x, 0.42, z], r: [0, r, 0.06], c: '#8a6248', celda: CELDA_MEDIANOCHE.madera, borde: 0.015 }); S.caja(1.5, 0.5, 0.08, { p: [x, 0.5, z + 0.22], r: [0, r, 0.06], c: '#7a553f', celda: CELDA_MEDIANOCHE.madera }); }
  for (const [a, b] of [[[-2.5, 2.7, -1.4], [2.3, 0.2, -0.7]], [[-2.4, 3.1, 1.2], [2.5, 2.3, 1.5]]]) S.tubo([a, b], 0.12, '#6a4c40', { lados: 5, borde: 0.02 });
  S.caja(1.6, 0.8, 0.7, { p: [0, 0.1, -2.4], c: '#8ea0b4' }); for (let i = 0; i < 5; i++) S.vela([-0.6 + i * 0.3, 0.9, -2.35], 0.16 + (i % 2) * 0.1, {});
  // Hiedra y telarañas.
  for (let i = 0; i < 26; i++) { const x = i < 15 ? -2.5 + az() * 1.3 : 1.5 + az() * 1, y = az() * (i < 15 ? 3.6 : 2.4); S.carta([x, y + 0.2, f + 0.3], [0.24, az() * 0.2, 0], [-az() * 0.12, 0.27, -0.05], CELDA_MEDIANOCHE.hoja, ['#3f8a86', '#2c6a70', '#5aa58e'][i % 3], { c2: '#1c4550', mAb: 0.3 }); }
  S.carta([1.9, 1.7, f + 0.28], [-0.5, 0, 0], [0, 0.5, 0], CELDA_MEDIANOCHE.tela, '#cfe0ee', {});
  for (let i = 0; i < 9; i++) { const l = i % 2 ? 1 : -1; S.caja(0.3 + az() * 0.4, 0.2 + az() * 0.2, 0.35, { p: [l * (1.4 + az() * 1.5), 0, f + 0.5 + az() * 0.7], r: [0, az() * 3, 0.1], c: '#8294a8', b: 0.06 }); }
}
function criptaMedianoche(S, az) {
  S.caja(3.5, 0.24, 3.1, { p: [0, 0, 0], c: '#8393a6', borde: 0.02 }); S.caja(2.9, 2.1, 2.5, { p: [0, 0.24, -0.1], c: '#6fb0b4', c2: '#33586c', borde: 0.03, b: 0.06 });
  for (const x of [-1.4, 1.4]) { S.cil(0.2, 0.17, 2.1, { p: [x, 0.24, 1.15], c: '#e9e0cf', c2: '#8a90a0', borde: 0.02 }); S.caja(0.52, 0.16, 0.52, { p: [x, 2.3, 1.15], c: '#f0e6d2' }); }
  S.caja(3.4, 0.24, 3, { p: [0, 2.42, 0], c: '#f0e6d2', c2: '#9aa0ac', borde: 0.02 });
  for (const l of [-1, 1]) S.caja(1.95, 0.16, 3, { p: [l * 0.84, 2.98, 0], r: [0, 0, -l * 0.56], c: '#e2583c', c2: '#8a3028', borde: 0.02 });
  S.mete(unidadMedianoche('fronton', () => new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(-Math.PI / 2)), { p: [0, 2.9, 1.2], s: [1.4, 0.5, 0.3], c: '#e9dcc4', c2: '#e9dcc4' }); S.caja(0.26, 0.16, 3.06, { p: [0, 3.44, 0], c: '#f0e6d2', borde: 0.02 });
  craneoMedianoche(S, [0, 2.72, 1.34], 0.2); S.caja(1.15, 1.7, 0.1, { p: [0, 0.24, 1.14], c: '#1c2836', c2: '#101722' });
  for (let i = 0; i < 6; i++) S.cil(0.03, 0.03, 1.55, { p: [-0.46 + i * 0.184, 0.3, 1.22], c: '#6f8298', lados: 5 }); for (const y of [0.55, 1.5]) S.caja(1.05, 0.06, 0.05, { p: [0, y, 1.23], c: '#6f8298' });
  S.llama([0, 1.05, 1.24], 0.85, { tipo: 2, c: '#3fd0c8' });
  for (const x of [-0.95, 0.95]) { S.cil(0.15, 0.2, 0.3, { p: [x, 0.24, 1.38], c: '#c9603a' }); for (let i = 0; i < 6; i++) S.flor([x + Math.cos(i) * 0.16, 0.66 + (i % 2) * 0.1, 1.4 + Math.sin(i) * 0.13], 0.15, i % 3 ? '#ff981c' : '#fff0dc', {}); S.vela([x * 1.45, 0.24, 1.42], 0.24, { r: 0.06 }); }
  S.cil(0.05, 0.05, 0.62, { p: [0, 3.5, 0.6], c: '#f0e6d2', lados: 5 }); S.caja(0.4, 0.09, 0.09, { p: [0, 3.86, 0.6], c: '#f0e6d2' });
  for (let i = 0; i < 12; i++) S.carta([1.46, 0.5 + az() * 1.7, 0.1 - az() * 1], [0, 0, 0.26], [0, 0.28, 0], CELDA_MEDIANOCHE.hoja, '#3f8a86', { mAb: 0.3, dos: true, n: [1, 0.4, 0.4] });
}
function tumbaMedianoche(S, d, az, i) {
  const c = ['#3aa7c0', '#f07a5a', '#f2c14e', '#e8688e'][d.tono % 4], c2 = ['#1f5f7c', '#8a3c48', '#8a6a3c', '#7c3358'][d.tono % 4];
  S.caja(1.15, 0.2, 0.86, { p: [0, 0, 0], c: '#a8b4c2', borde: 0.02 }); S.caja(1, 0.16, 1.5, { p: [0, 0, 0.72], c, c2, borde: 0.02 }); S.caja(0.78, 0.05, 1.24, { p: [0, 0.16, 0.74], c: '#e9e4da', c2: '#c4c4cc' });
  const forma = i % 3;
  if (forma === 0) { S.caja(0.86, 0.8, 0.24, { p: [0, 0.2, -0.16], c, c2, borde: 0.024 }); S.mete(unidadMedianoche('lapida', () => new THREE.CylinderGeometry(1, 1, 1, 16).rotateX(Math.PI / 2)), { p: [0, 1, -0.16], s: [0.43, 0.43, 0.24], c, c2: c, borde: 0.024 }); }
  else if (forma === 1) { S.caja(0.34, 1.35, 0.22, { p: [0, 0.2, -0.16], c, c2, borde: 0.024 }); S.caja(0.96, 0.3, 0.22, { p: [0, 0.98, -0.16], c, c2: c, borde: 0.024 }); }
  else { S.caja(0.92, 0.74, 0.34, { p: [0, 0.2, -0.16], c, c2, borde: 0.024 }); for (const l of [-1, 1]) S.caja(0.68, 0.1, 0.46, { p: [l * 0.26, 1.06, -0.16], r: [0, 0, -l * 0.7], c: '#f3ead6', borde: 0.02 }); }
  S.carta([0, forma === 1 ? 1.13 : 0.76, 0.03], [0.19, 0, 0], [0, 0.22, 0], i % 2 ? CELDA_MEDIANOCHE.retrato : CELDA_MEDIANOCHE.gato, '#ffffff', { lum: 0.12 });
  for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; S.flor([Math.cos(a) * 0.3, 0.26, 0.78 + Math.sin(a) * 0.42], 0.12 + az() * 0.04, k % 4 ? '#ff981c' : '#ffd05a', {}); }
  for (const l of [-1, 1]) { S.vela([l * 0.42, 0.16, 1.36], 0.16 + az() * 0.14, { r: 0.05 }); S.flor([l * 0.52, 0.3, 0.22], 0.17, '#fff0e0', { c2: '#b0a0b0' }); } if (i % 2) craneoMedianoche(S, [0, 0.2, 1.24], 0.12); else panMedianoche(S, [0, 0.2, 1.22], 0.13);
}
function farolMedianoche(S, l) {
  S.cil(0.2, 0.15, 0.2, { p: [0, 0, 0], c: '#6c7d92', borde: 0.02 }); S.tubo([[0, 0.1, 0], [0.03, 1.3, 0], [0, 2.3, 0], [l * 0.22, 2.68, 0], [l * 0.55, 2.62, 0]], [0.07, 0.055, 0.05, 0.045, 0.03], '#3c4c62', { c2: '#222e40', lados: 6, borde: 0.018 });
  S.tubo([[l * 0.55, 2.62, 0], [l * 0.55, 2.4, 0]], 0.02, '#8ea0b8', { lados: 4 });
  S.esf(0.26, 0.25, 0.25, { p: [l * 0.55, 2.14, 0], c: '#c9fff2', c2: '#4fc4b8', lum: 1.1, fina: true, borde: 0.022 }); S.caja(0.24, 0.16, 0.22, { p: [l * 0.55, 1.8, 0.03], c: '#b6f2e6', c2: '#58c0b4', lum: 0.7, borde: 0.018 });
  for (const x of [-0.095, 0.095]) S.esf(0.068, 0.078, 0.04, { p: [l * 0.55 + x, 2.16, 0.225], c: '#0a2a30', c2: '#0a2a30' }); for (let i = 0; i < 4; i++) S.caja(0.014, 0.1, 0.02, { p: [l * 0.55 - 0.075 + i * 0.05, 1.83, 0.145], c: '#0a2a30' });
  S.cil(0.09, 0.04, 0.08, { p: [l * 0.55, 2.37, 0], c: '#5a7488', lados: 8, borde: 0.018 }); S.llama([l * 0.55, 2.12, 0.1], 0.95, { tipo: 2, c: '#1f8f88' });
}

/** El Taller sin Puerta: una casucha de retazos cuya fachada parece una cara. */
function tallerMedianoche(S, az) {
  const telas = ['#50708a', '#78807c', '#4a7a80', '#9a8c8c', '#5a7074', '#a8a090', '#3f6474', '#8c4c40'];
  S.en([0, 0, 0], [0.0, 0, 0.055], 1, () => {
    S.caja(7.5, 4.1, 5.1, { p: [0, 0, 0], c: '#1a2230', c2: '#0f1520' });
    // Retazos encimados: cada uno chueco y de otra tela.
    const pared = (n, m, w, h, pon) => { for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) * (w / n) - w / 2 + (az() - 0.5) * 0.14, y = j * (h / m) + (az() - 0.5) * 0.08; pon(x, y, (w / n) * (1.06 + az() * 0.12), (h / m) * (1.06 + az() * 0.12), telas[Math.floor(az() * 8)], (az() - 0.5) * 0.2); } };
    pared(7, 4, 7.5, 4.1, (x, y, w, h, c, r) => S.caja(w, h, 0.16, { p: [x, y, 2.58 + az() * 0.07], r: [0, 0, r], c, c2: c, celda: CELDA_MEDIANOCHE.parche, b: 0.05 }));
    for (const l of [-1, 1]) pared(5, 4, 5.1, 4.1, (x, y, w, h, c, r) => S.caja(0.16, h, w, { p: [l * 3.8, y, x], r: [r, 0, 0], c, celda: CELDA_MEDIANOCHE.parche, b: 0.05 }));
    // Techo que se hunde, también de tela.
    for (const l of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const k = (j + 0.5) / 4, y = 4.05 + (1 - k) * 2.1 - Math.sin(k * 3.1) * 0.22; S.caja(1.45 + az() * 0.5, 0.13, 1.1 + az() * 0.4, { p: [(i - 2.5) * 1.38 + (az() - 0.5) * 0.14, y + Math.sin(i * 1.3) * 0.12, l * k * 3.3], r: [l * (0.6 + (az() - 0.5) * 0.12), (az() - 0.5) * 0.34, (az() - 0.5) * 0.22], c: telas[Math.floor(az() * 8)], celda: CELDA_MEDIANOCHE.parche, b: 0.05 }); }
    // Ojos de botón; el derecho cuelga de su hilo.
    const boton = (x, y, r, z, lum) => { S.mete(unidadMedianoche('boton', () => new THREE.CylinderGeometry(1, 1, 1, 22).rotateX(Math.PI / 2)), { p: [x, y, z], s: [r, r, 0.16], c: '#f3e6b4', c2: '#a89a68', lum, borde: 0.03 }); S.aro(r * 0.86, 0.06, { p: [x, y, z + 0.1], c: '#fff6d4', c2: '#8a7c50', lum: lum * 0.6 }); for (const a of [0.78, 2.35, 3.92, 5.5]) S.esf(r * 0.13, r * 0.13, 0.05, { p: [x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3, z + 0.08], c: '#0a0d14', c2: '#0a0d14' }); };
    boton(-1.75, 2.95, 0.72, 2.8, 0.75); for (const a of [0.78, 2.35]) S.tubo([[-1.75 - Math.cos(a) * 0.24, 2.95 - Math.sin(a) * 0.24, 2.93], [-1.75 + Math.cos(a) * 0.24, 2.95 + Math.sin(a) * 0.24, 2.93]], 0.035, '#1a1f2c', { lados: 4 });
    S.tubo([[1.7, 3.5, 2.75], [1.8, 3.0, 2.98], [1.95, 2.55, 3.0]], 0.03, '#ff7fb0', { lados: 4 }); boton(2.0, 2.05, 0.62, 2.9, 0.75); S.esf(0.62, 0.62, 0.05, { p: [1.65, 3.05, 2.7], c: '#080b12', c2: '#080b12', fina: true });
    // La puerta que no hay: una sonrisa cosida de lado a lado.
    const son = Array.from({ length: 21 }, (_, i) => { const x = (i / 20) * 2 - 1; return [x * 2.9, 0.72 + x * x * 0.95 + Math.sin(i * 2.1) * 0.03, 2.82]; });
    S.tubo(son, 0.085, '#0a0d14', { lados: 6 }); son.forEach(([x, y], i) => { S.tubo([[x - 0.06, y - 0.3 - (i % 3) * 0.05, 2.84], [x, y, 2.94], [x + 0.07, y + 0.3 + (i % 2) * 0.06, 2.84]], 0.034, '#e9dcc0', { lados: 4 }); });
    // Tijeras clavadas en el techo.
    S.en([2.6, 5.2, 0.8], [0, 0, -0.35], 1, () => { for (const l of [-1, 1]) { S.tubo([[l * 0.12, -0.8, 0], [0, 0.4, 0], [-l * 0.32, 1.35, 0]], [0.02, 0.12, 0.06], '#b9c8d8', { c2: '#6a7c92', lados: 5, borde: 0.018 }); S.aro(0.3, 0.065, { p: [-l * 0.42, 1.65, 0], c: '#d3455c', c2: '#7c2640', borde: 0.018 }); } S.esf(0.09, 0.09, 0.09, { p: [0, 0.4, 0.08], c: '#ffd05a' }); });
  });
  // Alfileres y agujas enormes, con hilos tensos hasta la casa.
  const agujas = [[-5, 3.6, 0.22, 2.7], [5.1, 3.4, -0.2, 3.1], [-6.6, 1.6, 0.3, 3.4], [6.9, 0.2, -0.28, 2.8], [-3.1, 5.0, 0.12, 2.1], [-8.6, 3.4, -0.2, 2.3], [8.9, 4.4, 0.18, 2.5]];
  agujas.forEach(([x, z, g, h], i) => {
    const ar = [x + g * h * -0.6, h, z];
    S.tubo([[x, -0.1, z], [(x + ar[0]) / 2, h / 2, z], ar], [0.03, 0.075, 0.07], '#dbe8f4', { c2: '#7f93aa', lados: 6, lum: 0.08, borde: 0.016 }); S.aro(0.16, 0.045, { p: [ar[0], h + 0.15, z], c: '#e4eefa', c2: '#93a7bc', borde: 0.014 });
    const col = ['#e6dcc6', '#ff7fb0', '#d23f56'][i % 3], ca = [Math.sign(x) * 3.7, 3.4 + (i % 3) * 0.4, 1.6 - (i % 2) * 1.4]; S.tubo([[ar[0], h + 0.12, z], ca], 0.018, col, { lados: 3, lum: 0.18 });
    S.tubo([[ar[0], h + 0.05, z], [ar[0] + 0.1, h * 0.5, z + 0.12], [x + 0.35, 0.03, z + 0.4], [x + 0.9, 0.03, z + 0.65], [x + 0.6, 0.03, z + 1.1]], 0.02, col, { lados: 3, mece: 0 });
  });
  for (let i = 0; i < 4; i++) S.tubo([[agujas[i][0] - agujas[i][2] * agujas[i][3] * 0.6, agujas[i][3], agujas[i][1]], [agujas[(i + 2) % 4][0] * 0.98, agujas[(i + 2) % 4][3] * 0.7, agujas[(i + 2) % 4][1]]], 0.014, '#cfd8e4', { lados: 3, lum: 0.15 });
}
function bobinaMedianoche(S, d, i) {
  const c = ['#e8402e', '#ff9a90', '#e6dcc6'][i % 3], c2 = ['#8a2018', '#b85048', '#7a7868'][i % 3];
  const armar = () => { for (const y of [0, 1.42]) S.cil(0.8, 0.8, 0.2, { p: [0, y, 0], c: '#b98352', c2: '#6a4836', lados: 18, borde: 0.024 }); S.cil(0.56, 0.56, 1.22, { p: [0, 0.2, 0], c, c2, lados: 18, lum: 0.1 }); for (let k = 0; k < 9; k++) S.aro(0.585, 0.055, { p: [0, 0.28 + k * 0.133, 0], r: [Math.PI / 2 + Math.sin(k * 3) * 0.05, 0, 0], c, c2, lum: 0.12 }); S.cil(0.24, 0.24, 0.02, { p: [0, 1.62, 0], c: '#141a26', c2: '#141a26' }); };
  if (i === 1) S.en([0, 0.8, -0.7], [Math.PI / 2, 0, 0], 1, armar); else armar();
  S.tubo([[0.6, 0.6, 0.2], [1, 0.1, 0.6], [1.5, 0.03, 0.5], [1.9, 0.03, 1], [1.5, 0.03, 1.5], [2.2, 0.03, 1.9]], 0.035, c, { lados: 4 });
  S.tubo([[-0.3, 1.2, 0.5], [-0.5, 2.5, 0.75]], [0.02, 0.05], '#dbe8f4', { lados: 5, lum: 0.08, borde: 0.014 });
}
function maniquiMedianoche(S) {
  const perfil = [[0.02, 0], [0.26, 0.03], [0.31, 0.2], [0.21, 0.5], [0.29, 0.78], [0.27, 0.94], [0.1, 1.05], [0.085, 1.2]].map(([x, y]) => new THREE.Vector2(x, y));
  S.cil(0.035, 0.035, 0.85, { p: [0, 0.05, 0], c: '#7a5a48', lados: 5 }); for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; S.tubo([[0, 0.3, 0], [Math.cos(a) * 0.36, 0.02, Math.sin(a) * 0.36]], 0.03, '#7a5a48', { lados: 4 }); }
  S.mete(unidadMedianoche('torso', () => new THREE.LatheGeometry(perfil, 14)), { p: [0, 0.8, 0], s: [1, 1, 0.78], c: '#ffffff', c2: '#a0a0ac', borde: 0.022 });
  // Cabeza de trapo, lisa: ni ojos ni boca, solo una costura.
  S.esf(0.2, 0.26, 0.21, { p: [0.03, 2.2, 0], r: [0, 0, 0.28], c: '#fffaf0', c2: '#b8b4bc', fina: true, borde: 0.02 });
  S.tubo(Array.from({ length: 7 }, (_, i) => { const a = -0.9 + i * 0.36; return [0.05 - Math.sin(a) * 0.07, 2.2 + Math.sin(a) * 0.255, 0.02 + Math.cos(a) * 0.205]; }), 0.011, '#2a2c3c', { lados: 3 });
  for (let i = 0; i < 5; i++) { const a = -0.7 + i * 0.36, y = 2.2 + Math.sin(a) * 0.255, z = 0.03 + Math.cos(a) * 0.21, x = 0.05 - Math.sin(a) * 0.07; S.tubo([[x - 0.045, y + 0.02, z], [x + 0.045, y - 0.02, z]], 0.01, '#2a2c3c', { lados: 3 }); }
  // Un solo brazo, demasiado largo.
  S.tubo([[0.28, 1.7, 0], [0.45, 1.35, 0.06], [0.42, 0.8, 0.16], [0.46, 0.34, 0.2]], [0.08, 0.055, 0.045, 0.03], '#e8e4dc', { c2: '#a0a0ac', lados: 5, borde: 0.018, mece: 0.25 });
  for (let i = 0; i < 3; i++) S.tubo([[0.46, 0.36, 0.2], [0.4 + i * 0.06, 0.12, 0.24]], [0.02, 0.007], '#e8e4dc', { lados: 3, mece: 0.25 });
  for (let i = 0; i < 5; i++) S.esf(0.022, 0.022, 0.022, { p: [-0.16 + i * 0.07, 1.5 + (i % 2) * 0.12, 0.23], c: ['#ff5c86', '#ffd05a', '#6fe0d4'][i % 3], c2: '#ffffff', lum: 0.4 });
}

const ARBOLES_MEDIANOCHE = 3;
/** Árbol seco: tronco torcido que se abre en garras. */
function arbolMedianoche(S, az, v) {
  const claro = ['#547f88', '#4a7a7c', '#5f8488'][v], osc = ['#1e3e48', '#1c4248', '#24424a'][v];
  const crece = (p, d, l, r, n) => {
    const pts = [[p.x, p.y, p.z]], ra = [r], q = p.clone(), e = d.clone();
    for (let i = 1; i <= 3; i++) { e.add(vMedianoche((az() - 0.5) * 0.55, (az() - 0.42) * 0.34, (az() - 0.5) * 0.55)).normalize(); q.addScaledVector(e, l / 3); pts.push([q.x, q.y, q.z]); ra.push(r * (1 - i * 0.17)); }
    if (n === 0) ra[3] = 0.008;
    S.tubo(pts, ra, claro, { c2: n > 2 ? osc : claro, lados: n > 1 ? 6 : 4, borde: n > 1 ? 0.022 : 0, mece: n < 2 ? 0.16 : 0 });
    if (!n) return;
    const hijos = n > 2 ? 3 : 2, g0 = az() * TAU;
    for (let i = 0; i < hijos; i++) { const g = g0 + (i / hijos) * TAU + az() * 0.7; crece(q.clone(), e.clone().multiplyScalar(0.7).add(vMedianoche(Math.cos(g) * 0.95, 0.28 + az() * 0.25, Math.sin(g) * 0.95)).normalize(), l * (0.64 + az() * 0.16), ra[3] * 0.72, n - 1); }
    if (v === 1 && n < 3) S.carta([q.x, q.y - 0.42, q.z], [0.06, 0, 0.035], [0, 0.44, 0], CELDA_MEDIANOCHE.hoja, '#27494f', { c2: '#3a666a', mAb: 1.6, dos: true, n: [0, 1, 0] });
    if (v === 2 && n < 2) for (let i = 0; i < 2; i++) S.carta([q.x + (az() - 0.5) * 0.4, q.y + az() * 0.2, q.z + (az() - 0.5) * 0.4], [0.07, 0.03, 0], [0.05, 0.14, -0.1], CELDA_MEDIANOCHE.hoja, '#5f9aa0', { c2: '#3a6c7c', mAb: 0.7, dos: true, n: [0, 1, 0.3] });
  };
  crece(vMedianoche(0, -0.1, 0), vMedianoche(v === 2 ? 0.3 : 0.1, 1, 0).normalize(), 1.55, 0.3, 3);
  for (let i = 0; i < 6; i++) { const g = (i / 6) * TAU + az() * 0.5, r = 0.75 + az() * 0.4; S.tubo([[Math.cos(g) * r, -0.05, Math.sin(g) * r], [Math.cos(g + 0.2) * r * 0.5, 0.14, Math.sin(g + 0.2) * r * 0.5], [0, 0.62, 0]], [0.03, 0.09, 0.17], claro, { c2: osc, lados: 5 }); }
  // Hueco en el tronco, como una boca abierta.
  if (v !== 1) S.esf(0.11, 0.2, 0.07, { p: [0.03, 0.8, 0.24], c: '#060a12', c2: '#060a12' });
}
function mataMedianoche(S, az, tono) {
  if (tono === 0) { for (let i = 0; i < 6; i++) { const a = i * 2.4, r = i ? 0.22 + (i % 2) * 0.08 : 0, h = 0.3 + az() * 0.2; S.tubo([[0, 0, 0], [Math.cos(a) * r, h, Math.sin(a) * r]], 0.018, '#4a8a6a', { lados: 3, mece: 0.8 }); S.flor([Math.cos(a) * r, h + 0.04, Math.sin(a) * r], 0.13 + az() * 0.04, i % 3 ? '#ff981c' : '#ffc640', { mece: 0.8, lum: 0.14 }); } }
  else if (tono === 1) for (let i = 0; i < 8; i++) { const a = i * 2.4, r = Math.sqrt(i / 8) * 0.34, h = 0.2 + az() * 0.18; S.flor([Math.cos(a) * r, h, Math.sin(a) * r], 0.1 + az() * 0.04, i % 3 ? '#f2fcf4' : '#a9ecec', { c2: '#6a9ea6', mece: 0.7, lum: 0.02 }); }
  else for (let i = 0; i < 6; i++) { const a = i * 2.4, r = i ? 0.2 : 0, h = 0.36 + az() * 0.2, x = Math.cos(a) * r, z = Math.sin(a) * r; S.tubo([[x * 0.4, 0, z * 0.4], [x, h, z]], 0.02, '#4a7a6a', { lados: 3, mece: 0.8 }); S.esf(0.11, 0.1, 0.06, { p: [x, h + 0.05, z], r: [0, a, 0], c: '#ff4a30', c2: '#a8241a', lum: 0.08, mece: 0.8 }); }
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; S.carta([Math.cos(a) * 0.2, 0.13, Math.sin(a) * 0.2], [-Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12], [Math.cos(a) * 0.17, 0.12, Math.sin(a) * 0.17], CELDA_MEDIANOCHE.hoja, '#4f9a80', { c2: '#28586a', n: [0, 1, 0.2], mAr: 0.4, dos: true }); }
}
function plantaMedianoche(S, az) {
  for (let i = 0; i < 5; i++) { const a = i * 2.4 + 0.4, r = i ? 0.21 : 0.02, h = 0.34 + az() * 0.2; S.flor([Math.cos(a) * r, h, Math.sin(a) * r], 0.14 + az() * 0.05, ['#ff8f14', '#ffae26', '#ff7a10', '#ffc23a', '#ff9a1c'][i], { mece: 0.9, lum: 0.3, c2: '#b8480c' }); }
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6; S.carta([Math.cos(a) * 0.17, 0.17, Math.sin(a) * 0.17], [-Math.sin(a) * 0.15, 0, Math.cos(a) * 0.15], [Math.cos(a) * 0.13, 0.17, Math.sin(a) * 0.13], CELDA_MEDIANOCHE.hoja, '#4a9a74', { c2: '#1f4c58', n: [0, 1, 0.2], mAr: 0.5, dos: true }); }
}
function calabazaMedianoche(S, tallada) {
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; S.esf(0.17, 0.27, 0.17, { p: [Math.cos(a) * 0.2, 0.25, Math.sin(a) * 0.2], c: tallada ? '#f0862a' : '#4f8c80', c2: tallada ? '#7a3424' : '#23485a' }); }
  S.tubo([[0, 0.45, 0], [0.02, 0.58, 0], [0.1, 0.66, 0.02]], [0.06, 0.04, 0.03], '#4f7a5a', { lados: 5 }); S.tubo([[0, 0.5, 0], [0.35, 0.3, 0.3], [0.5, 0.03, 0.55], [0.8, 0.03, 0.5]], 0.02, '#3f6a60', { lados: 3 });
  if (tallada) { for (const x of [-0.11, 0.11]) S.disco(0.055, { p: [x, 0.33, 0.375], r: [-0.2, 0, 0], c: '#ffd27a', c2: '#ffb040', lum: 1.6 }); for (let i = 0; i < 5; i++) S.caja(0.055, 0.07, 0.03, { p: [-0.13 + i * 0.065, 0.15 + Math.abs(i - 2) * 0.02, 0.355], c: '#ffd27a', c2: '#ff9a30', lum: 1.6 }); }
}
function rocaMedianoche(S, az) {
  const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position, f = [az() * 6, az() * 6, az() * 6];
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.17 * Math.sin(x * 5 + f[0]) + 0.13 * Math.sin(y * 6 + f[1]) + 0.17 * Math.sin(z * 5.4 + f[2]); P.setXYZ(i, x * k, Math.max(-0.5, y * k * 0.76), z * k * 0.86); }
  g.computeVertexNormals(); const n = P.array, CN = g.attributes.normal.array, N = new Float32Array(n.length); for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]); for (let e = 0; e < 3; e++) N[i + e] = n[i + e] / l * 0.35 + CN[i + e] * 0.75; }
  S.mete({ p: n, n: N, u: null, i: Array.from({ length: P.count }, (_, i) => i), y0: -0.5, y1: 0.8 }, { p: [0, 0.3, 0], s: [0.72, 0.72, 0.72], c: '#86acb2', c2: '#2a4c56', borde: 0.02 });
  S.esf(0.3, 0.2, 0.26, { p: [0.62, 0.08, 0.4], c: '#7698a0', c2: '#2a4c56' }); for (let i = 0; i < 4; i++) S.carta([-0.5 + i * 0.32, 0.12, 0.66 - Math.abs(i - 1.5) * 0.1], [0.15, 0, 0], [0, 0.18, 0.06], CELDA_MEDIANOCHE.hoja, '#5aa094', { c2: '#28586a', mAr: 0.5 });
}
function pastoMedianoche(S, az) {
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + az(), h = 0.26 + az() * 0.26; S.tubo([[Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05], [Math.cos(a) * 0.12, h * 0.65, Math.sin(a) * 0.12], [Math.cos(a) * 0.28, h, Math.sin(a) * 0.28]], [0.03, 0.022, 0.003], '#ffffff', { c2: '#5a6a78', lados: 2, mece: 1.1 }); }
}

// ───────────────────────────── Montaje ──────────────────────────────────────

/** Arma toda la tierra. Ver el contrato en docs/PLAN_TIERRAS.md. */
export function montarMedianoche(mapa) {
  const raiz = new THREE.Group(), texturas = [], LUCES = mapa.luces, DE = (t) => mapa.decor.filter((d) => d.tipo === t);
  const tex = (w, f, orilla = false) => { const t = lienzoTextura(w, w, (c, a) => f(c, a, mapa)); if (orilla) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; texturas.push(t); return t; };
  const atlas = tex(1024, pintarRecortesMedianoche, true), nubes = nubesMedianoche(); texturas.push(nubes);
  const pasto = tex(512, pintarPastoMedianoche); pasto.colorSpace = THREE.NoColorSpace;
  const mascara = tex(1024, pintarMascaraMedianoche, true); mascara.colorSpace = THREE.NoColorSpace;
  // Luces fijas (feria, faroles, tumbas…): se pintan en una textura que leen el piso y todo lo demás.
  const F = mapa.zonas.find((z) => z.segura), fijas = [[F.x, F.z, 11, '#c87428'], [F.x, F.z, 11, '#6a3410']];
  const U = {
    heroeMn: { value: vMedianoche(...[mapa.inicio[0], 0, mapa.inicio[1]]) }, tiempoMn: { value: 0 }, calmaMn: { value: 1 },
    fuegosMn: { value: Array.from({ length: 6 }, () => new THREE.Vector4(999, 999, 0, 0)) }, prendidasMn: { value: new Array(10).fill(0) }, tLuzMn: { value: null }, tNubeMn: { value: nubes },
  };
  const mat = materialMedianoche(U, atlas), matO = materialMedianoche(U, atlas, true), velas = [], recortes = [], O = new THREE.Object3D(), tinte = new THREE.Color();

  // Lo quieto, por celdas: cada una se dibuja solo si se ve.
  const celdas = new Map(), LADO = 14, celda = (x, z) => { const k = `${Math.floor((x + 42) / LADO)},${Math.floor((z + 42) / LADO)}`; if (!celdas.has(k)) celdas.set(k, costureroMedianoche()); return celdas.get(k); };
  const pon = (d, f) => { const S = celda(d.x, d.z); S.en([d.x, 0, d.z], d.rot || 0, d.tam || 1, () => f(S, semilla(Math.round(d.x * 91 + d.z * 37) + 4001), d)); };
  DE('puestoferia').forEach((d) => { pon(d, (S, az) => puestoMedianoche(S, d, az)); fijas.push([d.x, d.z + 1, 4, '#c47a34']); });
  DE('papelpicado').forEach((d, i) => { pon(d, (S) => arcoPapelMedianoche(S, i)); for (const l of [-1, 1]) fijas.push([d.x + l * 2.7, d.z + 0.2, 2, '#7a4418']); });
  DE('capilla').forEach((d) => { pon(d, capillaMedianoche); fijas.push([d.x, d.z + 4.4, 3, '#1f6a8c'], [d.x - 0.8, d.z + 5.4, 1.8, '#1c8c84'], [d.x + 0.9, d.z + 5.2, 1.5, '#a87a24'], [d.x, d.z - 1.6, 3, '#8c5a20']); });
  DE('cripta').forEach((d) => { pon(d, criptaMedianoche); fijas.push([d.x, d.z + 2, 2.6, '#1c6a68'], [d.x - 1.3, d.z + 1.6, 1.6, '#7a4418'], [d.x + 1.3, d.z + 1.6, 1.6, '#7a4418']); });
  DE('tumba').forEach((d, i) => { pon(d, (S, az) => tumbaMedianoche(S, d, az, i)); fijas.push([d.x, d.z + 1.2, 1.9, '#80481a']); });
  // Lápidas a ras de piso, tapetes de flores y grupos de velas: llenan el panteón sin estorbar.
  const ZP = mapa.zonas.find((z) => z.clave === 'panteon'), azL = semilla(2718), rasas = [], estorba = (x, z, m) => mapa.decor.some((d) => !d.orilla && d.r !== 0 && (d.caja ? Math.abs(d.x - x) < d.caja[0] + m && z - d.z < d.caja[1] + m + 1.1 && d.z - z < d.caja[1] + m : Math.hypot(d.x - x, d.z - z) < d.r + m)) || LUCES.some((l) => Math.hypot(l.x - x, l.z - z) < 4) || [...Object.values(mapa.objetos).flat(), ...mapa.botones, ...mapa.sitios].some((o) => Math.hypot(o.x - x, o.z - z) < 1.2);
  for (let i = 0; i < 900 && rasas.length < 40; i++) {
    const x = ZP.x + (azL() - 0.5) * 21, z = ZP.z + (azL() - 0.5) * 19; if (x < -34.5 || distanciaCaminoMedianoche(mapa, x, z) < 2.3 || estorba(x, z, 0.9) || rasas.some((q) => Math.hypot(q[0] - x, (q[1] - z) * 0.8) < 1.9)) continue;
    const n = rasas.push([x, z]), S = celda(x, z), c = ['#3aa7c0', '#f07a5a', '#f2c14e', '#e8688e', '#7fb8a4'][n % 5];
    if (n % 3) S.en([x, 0, z], (azL() - 0.5) * 0.35, 1, () => {
      S.caja(0.95, 0.1, 1.5, { p: [0, 0, 0], c, borde: 0.018 }); S.caja(0.76, 0.05, 1.3, { p: [0, 0.09, 0], c: '#c3ccd6', c2: '#93a0b0' }); S.caja(0.34, 0.03, 0.05, { p: [0, 0.135, -0.36], c: '#5a6878' }); S.caja(0.05, 0.03, 0.34, { p: [0, 0.135, -0.32], c: '#5a6878' });
      for (let k = 0; k < 7; k++) S.flor([-0.36 + k * 0.12, 0.19 + (k % 2) * 0.04, 0.42 + Math.sin(k * 2) * 0.1], 0.1 + azL() * 0.04, k % 3 ? '#ff981c' : '#fff0dc', {}); if (n % 2) { S.vela([0.3, 0.14, 0.12], 0.14, {}); S.vela([-0.28, 0.14, 0.05], 0.2, {}); }
    }); else { for (let k = 0; k < 6; k++) S.vela([x + Math.cos(k * 2.4) * 0.12 * k, 0, z + Math.sin(k * 2.4) * 0.1 * k], 0.12 + azL() * 0.2, { r: 0.05, c: k % 3 ? '#fff0cf' : c }); for (let k = 0; k < 9; k++) S.flor([x + Math.cos(k * 0.7) * 0.72, 0.09, z + Math.sin(k * 0.7) * 0.6], 0.13 + azL() * 0.05, k % 3 ? '#ff8f14' : '#ffc23a', {}); }
    if (n % 3 === 0 || n % 2) fijas.push([x, z + 0.2, 1.5, '#6e3c14']);
  }
  DE('farolcalaca').forEach((d) => { pon(d, (S) => farolMedianoche(S, d.x > 0 ? -1 : 1)); fijas.push([d.x - Math.sign(d.x) * 0.5, d.z + 0.2, 2.7, '#1f7f80']); });
  DE('taller').forEach((d) => { pon(d, tallerMedianoche); fijas.push([d.x, d.z + 4, 9, '#4a5a3a'], [d.x - 1.7, d.z + 4, 2.6, '#7c7a44'], [d.x + 2, d.z + 4, 2.4, '#7c7a44']); });
  DE('bobina').forEach((d, i) => pon(d, (S) => bobinaMedianoche(S, d, i)));
  DE('rueda').forEach((d) => { pon(d, ruedaMedianoche); fijas.push([d.x, d.z, 4.4, '#9a5a30']); });
  DE('altar').forEach((d) => fijas.push([d.x, d.z + 1, 3.6, '#d07a28']));
  // Cordeles con retratos entre faroles vecinos, junto al Cruce de los Recuerdos.
  const FA = DE('farolcalaca'); for (let i = 0; i < FA.length; i++) for (let j = i + 1; j < FA.length; j++) {
    const a = FA[i], b = FA[j], l = Math.hypot(a.x - b.x, a.z - b.z); if (l > 8.2 || a.x * b.x < 0) continue;
    const S = celda((a.x + b.x) / 2, (a.z + b.z) / 2), P = cuelgaMedianoche([a.x, 2.35, a.z], [b.x, 2.35, b.z], 0.4, 12), X = [((b.x - a.x) / l) * 0.2 * Math.sign(b.x - a.x), 0, ((b.z - a.z) / l) * 0.2 * Math.sign(b.x - a.x)];
    S.tubo(P, 0.013, '#c9d4e0', { lados: 3 }); for (let k = 1; k < 12; k++) { const [x, y, z] = P[k]; if (k % 3 === 0) S.llama([x, y - 0.05, z], 0.3, { tipo: 1, c: '#7ae0d4' }); else S.carta([x, y - 0.26, z], X, [0, 0.24, 0], [6, 7, 1, 2][k % 4], k % 4 < 2 ? '#ffffff' : FIESTA_MEDIANOCHE[k % 7], { mAb: 0.7, dos: true, lum: 0.16 }); }
  }
  // Focos colgados sobre la feria, de puesto a puesto.
  const Pu = DE('puestoferia'); if (Pu.length > 2) for (const [a, b] of [[[Pu[0].x + 1.2, 2.75, Pu[0].z - 0.7], [Pu[2].x - 1.2, 2.75, Pu[2].z - 0.7]], [[Pu[1].x + 1.2, 2.75, Pu[1].z - 0.7], [6.8, 3.4, 30.4]]]) {
    for (let q = 0; q < 2; q++) { const m = [(a[0] + b[0]) / 2, 4.1, (a[2] + b[2]) / 2], P = cuelgaMedianoche(q ? m : a, q ? b : m, 0.45, 10), S = celda(P[5][0], P[5][2]); S.tubo(P, 0.013, '#3a4252', { lados: 3 }); for (let k = 1; k < 10; k++) S.llama([P[k][0], P[k][1] - 0.08, P[k][2]], 0.36, { tipo: 1, c: ['#ffc870', '#ff9a6a', '#ffe6b0'][k % 3] }); }
  }
  for (let x = -46, az = semilla(66); x < 46; x += 0.75) { const t = 0.5 + az() * 0.75; celda(x, NORTE_MEDIANOCHE + 0.2).esf(t * 1.1, t * (0.7 + az() * 0.6), t * 0.8, { p: [x, 0, NORTE_MEDIANOCHE + 0.1 + az() * 0.5], r: [0, az() * 3, (az() - 0.5) * 0.5], c: '#56708a', c2: '#101e2e' }); }
  // Laguna: orilla de piedras, juncos, lirios y velitas en barquitos de papel.
  const velitas = [], lagunas = DE('laguna');
  lagunas.forEach((d) => {
    const S = celda(d.x, d.z), az = semilla(88);
    for (let i = 0; i < 34; i++) { const a = (i / 34) * TAU + az() * 0.1, r = d.r + 0.22 + az() * 0.22, t = 0.2 + az() * 0.2; S.esf(t * 1.25, t * 0.75, t, { p: [d.x + Math.cos(a) * r, 0.03, d.z + Math.sin(a) * r], r: [0, -a, 0], c: ['#8ba2b8', '#728aa2', '#a3b4c4'][i % 3], c2: '#31455a', borde: 0.016 }); }
    for (let i = 0; i < 26; i++) { const a = 3.5 + az() * 2.4 + (i % 4 === 0 ? 2.4 : 0), r = d.r - 0.1 + az() * 0.35, x = d.x + Math.cos(a) * r, z = d.z + Math.sin(a) * r, h = 0.9 + az() * 0.9; S.tubo([[x, 0, z], [x + 0.05, h * 0.6, z], [x + (az() - 0.5) * 0.4, h, z + 0.1]], [0.03, 0.022, 0.006], '#5fa098', { c2: '#1f4a58', lados: 3, mece: 1.3 }); if (i % 3 === 0) S.cil(0.05, 0.05, 0.28, { p: [x + 0.05, h * 0.62, z], c: '#8a5a48', lados: 6, mece: 0.9 }); }
    for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 1.9 + (i % 5) * 0.55, x = d.x + Math.cos(a) * r, z = d.z + Math.sin(a) * r, t = 0.28 + az() * 0.2; S.mete(unidadMedianoche('lirio', () => new THREE.CircleGeometry(1, 14, 0.35, 5.6).rotateX(-Math.PI / 2)), { p: [x, 0.075, z], r: [0, az() * 6, 0], s: [t, 1, t], c: '#4fa58c', c2: '#2f7a78' }); if (i % 3 === 0) for (let k = 0; k < 8; k++) { const b = k * 0.785; S.tubo([[x, 0.09, z], [x + Math.cos(b) * 0.12, 0.2, z + Math.sin(b) * 0.12], [x + Math.cos(b) * 0.17, 0.3, z + Math.sin(b) * 0.17]], [0.03, 0.05, 0.004], '#fff6fa', { c2: '#f08aa8', lados: 4, lum: 0.12 }); } }
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + 0.8, r = 1.3 + Math.sqrt(i / 9) * 2.7, x = Math.cos(a) * r, z = Math.sin(a) * r; velitas.push([x, -z]); S.en([d.x + x, 0.05, d.z + z], i, 1, () => { S.cil(0.13, 0.21, 0.13, { c: FIESTA_MEDIANOCHE[i % 7], lados: 6, lum: 0.35 }); S.vela([0, 0.06, 0], 0.16, { tam: 0.36 }); }); }
    raiz.add(aguaMedianoche(U, d, velitas)); fijas.push([d.x, d.z, 6.4, '#5a3818']);
  });
  // Flores del Mar de Cempasúchil: tupidas en los campos y ralas alrededor.
  const campos = DE('cempasal'), plantas = [], ocupa = mapa.decor.filter((d) => (d.r > 0 || d.caja) && !d.orilla), azP = semilla(4401);
  const libre = (x, z, m) => !ocupa.some((d) => (d.caja ? Math.abs(d.x - x) < d.caja[0] + m && Math.abs(d.z - z) < d.caja[1] + m : Math.hypot(d.x - x, d.z - z) < d.r + m));
  const enCampo = (x, z) => campos.some((d) => ((d.x - x) / (d.w / 2 + 0.25)) ** 2 + ((d.z - z) / (d.d / 2 + 0.25)) ** 2 < 1.25);
  const ZC = mapa.zonas.find((z) => z.clave === 'cempasal'), quietos = [...Object.values(mapa.objetos).flat(), ...mapa.botones, ...mapa.sitios];
  for (let x = ZC.x - 11; x < 35.4; x += 0.42) for (let z = ZC.z - 9; z < ZC.z + 11; z += 0.42) {
    const px = x + (azP() - 0.5) * 0.3, pz = z + (azP() - 0.5) * 0.3, c = enCampo(px, pz), dz = Math.hypot(px - ZC.x, pz - ZC.z), man = Math.sin(px * 1.1 + 1) + Math.sin(pz * 1.3 + px * 0.4);
    if (!c && (dz > 11 || man < -0.15 || azP() < 0.2)) continue; if (azP() < 0.1 || distanciaCaminoMedianoche(mapa, px, pz) < 1.45 || !libre(px, pz, 0.35) || LUCES.some((l) => Math.hypot(l.x - px, l.z - pz) < 3.5) || quietos.some((o) => Math.hypot(o.x - px, o.z - pz) < 0.8)) continue;
    plantas.push({ x: px, z: pz, rot: azP() * TAU, tam: (c ? 1.05 : 0.8) + azP() * 0.4 });
  }
  campos.forEach((d) => fijas.push([d.x, d.z, Math.max(d.w, d.d) * 0.95, '#5c3008']));
  DE('calabaza').forEach((d) => { if (d.tono === 0) fijas.push([d.x, d.z + 0.5, 1.3, '#6a3a10']); });

  /** Siembra una pieza repetida que se recorta por cercanía. */
  const sembrar = (lista, armar, { sombra = false, claro = 1, vario = 0.12, mira = false, m = mat } = {}) => {
    if (!lista.length) return null;
    const S = costureroMedianoche(); armar(S, semilla(lista.length * 7 + 11)); const I = new THREE.InstancedMesh(S.cerrar(), m, lista.length), az = semilla(lista.length + 5);
    lista.forEach((d, i) => { O.position.set(d.x, 0, d.z); O.rotation.set(0, mira ? (Math.sin(d.rot || 0)) * 0.7 : d.rot || 0, 0); O.scale.setScalar(d.tam || 1); O.updateMatrix(); I.setMatrixAt(i, O.matrix); I.setColorAt(i, d.color ? tinte.set(d.color) : tinte.setRGB(claro - az() * vario, claro - az() * vario, claro - az() * vario * 0.6)); S.velas.forEach((v) => { const p = vMedianoche(v.x, v.y, v.z).applyMatrix4(O.matrix); velas.push({ ...v, x: p.x, y: p.y, z: p.z }); }); });
    I.castShadow = sombra; I.receiveShadow = true; I.frustumCulled = false; raiz.add(I); recortes.push({ m: I, mat: I.instanceMatrix.array.slice(), col: I.instanceColor.array.slice(), n: lista.length }); return I;
  };
  const arboles = DE('arbolseco'), azT = semilla(733), fuera = [];
  // Más bosque muerto detrás de la orilla: que nunca se vea el fin del mundo.
  for (let i = 0; i < 130; i++) { const l = i % 3, k = azT() * 92 - 46, r = 40 + azT() * 7; const [x, z] = l === 0 ? [-r, k] : l === 1 ? [r, k] : [k, r + 2]; if (z < NORTE_MEDIANOCHE + 1) continue; fuera.push({ x, z, tam: 1.3 + azT() * 0.8, rot: azT() * TAU, color: '#7f8ea0' }); }
  for (let v = 0; v < ARBOLES_MEDIANOCHE; v++) sembrar([...arboles, ...fuera].filter((_, i) => i % ARBOLES_MEDIANOCHE === v), (S, az) => arbolMedianoche(S, semilla(300 + v * 77 + Math.floor(az() * 3)), v), { sombra: true });
  for (let v = 0; v < 2; v++) sembrar(DE('roca').filter((_, i) => i % 2 === v), (S) => rocaMedianoche(S, semilla(41 + v * 9)), { sombra: true });
  sembrar(DE('calabaza').filter((d) => d.tono === 0), (S) => calabazaMedianoche(S, true), { mira: true, sombra: true }); sembrar(DE('calabaza').filter((d) => d.tono !== 0), (S) => calabazaMedianoche(S, false), { sombra: true });
  for (let t = 0; t < 3; t++) sembrar(DE('matadeflor').filter((d) => d.tono % 3 === t).map((d) => ({ ...d, tam: (d.tam || 1) * 1.15 })), (S, az) => mataMedianoche(S, az, t));
  sembrar(plantas, plantaMedianoche, { vario: 0.2 });
  const matas = [], azG = semilla(919);
  for (let i = 0; i < 9000 && matas.length < 4200; i++) {
    const cx = azG() * 84 - 42, cz = azG() * 80 - 38.5;
    for (let k = 0; k < 4; k++) { const x = cx + (azG() - 0.5) * 1.8, z = cz + (azG() - 0.5) * 1.8; if (z < NORTE_MEDIANOCHE + 0.6 || Math.hypot(x - F.x, z - F.z) < F.r + 0.5 || distanciaCaminoMedianoche(mapa, x, z) < 1.5 || !libre(x, z, 0.1) || enCampo(x, z)) continue; matas.push({ x, z, rot: azG() * TAU, tam: 0.75 + azG() * 0.8, color: ['#5a9aa0', '#77a8a0', '#4a8294', '#8f9f92'][Math.floor(azG() * 4)] }); }
  }
  sembrar(matas, pastoMedianoche);

  // Ofrendas: una sola malla repetida; cada copia sabe qué tan prendida va. La última es el altar de la feria.
  const SO = costureroMedianoche(); armarOfrendaMedianoche(SO, semilla(606)); const lugares = [...DE('ofrenda'), ...DE('altar').map((d) => ({ ...d, id: -1, tam: 1.45 }))];
  const gO = SO.cerrar(), prende = new THREE.InstancedBufferAttribute(new Float32Array(lugares.length), 1); prende.setUsage(THREE.DynamicDrawUsage); gO.setAttribute('prende', prende);
  const ofrendas = new THREE.InstancedMesh(gO, matO, lugares.length);
  lugares.forEach((d, i) => { O.position.set(d.x, 0, d.z); O.rotation.set(0, 0, 0); O.scale.setScalar(d.tam || 1); O.updateMatrix(); ofrendas.setMatrixAt(i, O.matrix); if (d.id < 0) prende.array[i] = 1; SO.velas.forEach((v) => { const p = vMedianoche(v.x, v.y, v.z).applyMatrix4(O.matrix); velas.push({ ...v, x: p.x, y: p.y, z: p.z, tam: v.tam * (d.tam || 1), luz: d.id }); }); });
  ofrendas.castShadow = ofrendas.receiveShadow = true; ofrendas.frustumCulled = false; raiz.add(ofrendas);

  // Maniquíes: voltean despacito hacia quien pasa.
  const LM = DE('maniqui').map((d) => ({ ...d, g: d.rot || 0, color: ['#c9c2bc', '#a9b6c4', '#c2a8a4'][(d.tono || 0) % 3] })); const maniquies = LM.length ? sembrar(LM, maniquiMedianoche, { sombra: true }) : null; if (maniquies) recortes.pop();
  // Rueda de la fortuna.
  const DR = DE('rueda')[0], RR = 3.05; let aro = null, gondolas = null;
  if (DR) {
    const S = costureroMedianoche(); aroRuedaMedianoche(S, RR); aro = new THREE.Mesh(S.cerrar(), mat); aro.position.set(DR.x, 3.9, DR.z); aro.castShadow = true; raiz.add(aro);
    const G = costureroMedianoche(); gondolaMedianoche(G); gondolas = new THREE.InstancedMesh(G.cerrar(), mat, 8); for (let i = 0; i < 8; i++) gondolas.setColorAt(i, tinte.set(FIESTA_MEDIANOCHE[i % 7])); gondolas.castShadow = true; gondolas.frustumCulled = false; raiz.add(gondolas);
  }
  for (const S of celdas.values()) { velas.push(...S.velas); if (!S.cuantos()) continue; const m = new THREE.Mesh(S.cerrar(), mat); m.castShadow = m.receiveShadow = true; raiz.add(m); }

  // Ánimas que flotan y ojos que miran desde el bosque.
  const azA = semilla(515);
  for (let i = 0; i < 70; i++) { const x = azA() * 68 - 34, z = azA() * 56 - 35; velas.push({ x, y: 0.8 + azA() * 1.8, z, tam: 0.3 + azA() * 0.25, tipo: 2, luz: -1, orden: 0, c: i % 4 ? '#3fc8c0' : '#ffb14a' }); }
  for (const d of arboles.filter((q) => q.orilla && q.z < 16)) if (azA() < 0.5) velas.push({ x: d.x * 0.97, y: 0.55 + azA() * 1.2, z: d.z + 0.4, tam: 0.34 + azA() * 0.14, tipo: 3, luz: -1, orden: 0, c: '#ffe9a0' });
  const alados = []; for (let i = 0; i < 46; i++) { const en = i < 20 ? [ZC.x, ZC.z, 8] : i < 32 ? [F.x, F.z - 2, 7] : [azA() * 60 - 30, azA() * 50 - 30, 1]; alados.push({ x: en[0] + (azA() - 0.5) * 2 * en[2], y: 1 + azA() * 1.3, z: en[1] + (azA() - 0.5) * 2 * en[2], r: 0.9 + azA(), tam: 0.17 + azA() * 0.07, tipo: 0 }); }
  for (let i = 0; i < 16; i++) alados.push({ x: azA() * 60 - 30, y: 4.5 + azA() * 1.6, z: azA() * 48 - 34, r: 4 + azA() * 4, tam: 0.42 + azA() * 0.2, tipo: 1 });

  const luzT = tex(512, (c, w) => { const k = w / LADO_MEDIANOCHE; c.fillStyle = '#000'; c.fillRect(0, 0, w, w); c.globalCompositeOperation = 'lighter'; for (const [x, z, r, col] of fijas) { const X = (x + LADO_MEDIANOCHE / 2) * k, Z = (z + LADO_MEDIANOCHE / 2) * k, g = c.createRadialGradient(X, Z, 0, X, Z, r * k); const q = tinte.set(col).clone().convertLinearToSRGB(), rgb = (f) => `rgb(${Math.round(q.r * 255 * f)},${Math.round(q.g * 255 * f)},${Math.round(q.b * 255 * f)})`; g.addColorStop(0, rgb(1)); g.addColorStop(0.35, rgb(0.72)); g.addColorStop(0.7, rgb(0.26)); g.addColorStop(1, rgb(0)); c.fillStyle = g; c.fillRect(X - r * k, Z - r * k, 2 * r * k, 2 * r * k); } }, true); luzT.colorSpace = THREE.NoColorSpace; U.tLuzMn.value = luzT;
  raiz.add(pisoMedianoche(U, { pasto, mascara, piedra: tex(512, pintarPiedraMedianoche), petalos: tex(512, pintarPetalosMedianoche), tapete: tex(512, pintarTapeteMedianoche, true) }));
  const cielo = cieloMedianoche(U); raiz.add(cielo, llamasMedianoche(U, velas), hacesMedianoche(U, LUCES), aladosMedianoche(U, alados));

  // La única luz real: acompaña al héroe, azul de luna o naranja de vela.
  const compa = new THREE.PointLight('#a8d0ff', 9, 9, 1.4), fria = new THREE.Color('#a8d0ff'), calida = new THREE.Color('#ffb060'); compa.position.set(mapa.inicio[0], 3, mapa.inicio[1] + 2); raiz.add(compa);
  const van = new Map(LUCES.map((l) => [l.id, 0])); let primera = true, humo = 0, chispa = 0;

  function avanzar(dt, t, ctx) {
    const hx = ctx.heroe?.x ?? ctx.x, hz = ctx.heroe?.z ?? ctx.z, calma = !!ctx.calma;
    U.tiempoMn.value = calma ? t * 0.5 : t; U.calmaMn.value = calma ? 0 : 1; U.heroeMn.value.set(hx, 0, hz);
    let cambio = primera, calor = 0;
    for (const l of LUCES) {
      const si = ctx.encendida?.(l.id) ? 1 : 0, a = van.get(l.id), b = primera ? si : clamp(a + (si ? dt / 2.2 : -dt / 0.8), 0, 1);
      if (a !== b) { van.set(l.id, b); cambio = true; } U.prendidasMn.value[l.id] = b;
      calor = Math.max(calor, b * clamp(1.4 - Math.hypot(l.x - hx, l.z - hz) / 5, 0, 1));
    }
    primera = false;
    if (cambio) { lugares.forEach((d, i) => { if (d.id >= 0) prende.array[i] = van.get(d.id); }); prende.needsUpdate = true; }
    // Al sombreador solo viajan las seis ofrendas más cercanas a lo que se ve.
    const cerca = LUCES.map((l) => ({ l, d: Math.hypot((l.x - hx) * 1.25, l.z - hz + 3) })).sort((a, b) => a.d - b.d);
    U.fuegosMn.value.forEach((f, i) => { const q = cerca[i]; if (!q) { f.set(999, 999, 0, 0); return; } const p = van.get(q.l.id), k = p * p * (3 - 2 * p); f.set(q.l.x, q.l.z, k * (calma ? 1 : 1 + 0.035 * Math.sin(t * 7 + q.l.id * 2) + 0.025 * Math.sin(t * 11.3 + q.l.id)), k > 0 ? 1 : 0.55); });
    const feria = clamp(1.5 - Math.hypot(F.x - hx, F.z - hz) / (F.r * 0.85), 0, 1); calor = Math.max(calor, feria * 0.8);
    compa.position.set(hx + 0.6, 2.6, hz + 2.3); compa.color.copy(fria).lerp(calida, calor); compa.intensity = 9 + calor * 3;
    cielo.position.x = (ctx.x ?? hx) * 0.8;
    const vuelta = U.tiempoMn.value * 0.16;
    if (aro) { aro.rotation.z = vuelta; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + vuelta; O.position.set(DR.x + Math.cos(a) * RR, 3.9 + Math.sin(a) * RR, DR.z); O.rotation.set(0, 0, calma ? 0 : Math.sin(t * 1.1 + i) * 0.07); O.scale.setScalar(1); O.updateMatrix(); gondolas.setMatrixAt(i, O.matrix); } gondolas.instanceMatrix.needsUpdate = true; }
    if (maniquies && hz < -8) {
      LM.forEach((d, i) => { const q = Math.atan2(hx - d.x, hz - d.z), e = Math.atan2(Math.sin(q - d.g), Math.cos(q - d.g)); d.g += clamp(e, -0.5 * dt, 0.5 * dt); O.position.set(d.x, 0, d.z); O.rotation.set(0, d.g, 0); O.scale.setScalar(d.tam || 1); O.updateMatrix(); maniquies.setMatrixAt(i, O.matrix); }); maniquies.instanceMatrix.needsUpdate = true;
    }
    humo -= dt; chispa -= dt;
    if (humo <= 0 && ctx.polvo) { humo = calma ? 0.8 : 0.4; for (const { l, d } of cerca.slice(0, 3)) if (d < 16 && van.get(l.id) < 0.05) ctx.polvo.emitir(l.x + (Math.random() - 0.5) * 0.7, 1.1, l.z - 1.1, { n: 1, vel: 0.1, vy: 0.55, vida: 2.2, tam: 0.42, colores: ['#54697c', '#6d8294'], gravedad: -0.12, arrastre: 0.4 }); }
    if (chispa <= 0 && ctx.brillo) { chispa = calma ? 0.7 : 0.22; for (const { l, d } of cerca.slice(0, 3)) if (d < 16 && van.get(l.id) > 0.3) ctx.brillo.emitir(l.x + (Math.random() - 0.5) * 1.6, 0.9 + Math.random(), l.z - 0.9, { n: 1, vel: 0.25, vy: 0.9, vida: 1.7, tam: 0.13, colores: ['#ffb040', '#ff8420', '#ffe08a'], gravedad: -0.3, arrastre: 0.5 }); }
  }

  /** Copia al frente solo lo que puede verse cerca de (x, z). */
  function recortar(x, z, medio) {
    // Con la pantalla acostada la cámara está más cerca y se ve menos fondo.
    const norte = medio > 23 ? -26 : -31, sur = medio > 23 ? 15 : 21;
    for (const { m, mat: A, col, n } of recortes) {
      const M = m.instanceMatrix.array, C = m.instanceColor.array; let k = 0;
      for (let i = 0; i < n; i++) { const dx = A[i * 16 + 12] - x, dz = A[i * 16 + 14] - z; if (Math.abs(dx) > medio || dz < norte || dz > sur) continue; for (let j = 0; j < 16; j++) M[k * 16 + j] = A[i * 16 + j]; for (let j = 0; j < 3; j++) C[k * 3 + j] = col[i * 3 + j]; k++; }
      m.count = k; m.visible = k > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    }
  }
  function soltar() { raiz.traverse((n) => { if (n.isMesh) { n.geometry.dispose(); n.material.dispose(); n.dispose?.(); } }); texturas.forEach((q) => q.dispose()); unidadesMedianoche.clear(); }

  return {
    raiz, avanzar, recortar, soltar,
    luz: { aire: '#1c4560', cielo: '#5fb0cc', suelo: '#1d4a54', ambiente: 1.05, sol: '#a4d8f6', solFuerza: 1.9, solDir: [-9, 17, -5], borde: '#8fd0ff', bordeFuerza: 0.4, neblina: [8, 44] },
  };
}

// ───────────────────────────── Mapa ─────────────────────────────────────────

/** Mapa visto desde arriba, para la esquina y el diario. */
export function pintarMapaMedianoche(c, w, mapa) {
  const L = (mapa.lado.x + 8) * 2, k = w / L, px = (v) => (v + L / 2) * k, az = semilla(12);
  const punto = (x, z, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(px(x), px(z), r * k, 0, TAU); c.fill(); };
  const halo = (x, z, r, a, b) => { const g = c.createRadialGradient(px(x), px(z), 0, px(x), px(z), r * k); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.beginPath(); c.arc(px(x), px(z), r * k, 0, TAU); c.fill(); };
  c.fillStyle = '#1d4a5c'; c.fillRect(0, 0, w, w);
  for (let i = 0; i < 160; i++) halo(az() * L - L / 2, az() * L - L / 2, 3 + az() * 6, az() < 0.5 ? 'rgba(66,128,132,0.35)' : 'rgba(18,42,66,0.4)', 'rgba(0,0,0,0)');
  const de = (t) => mapa.decor.filter((d) => d.tipo === t), F = mapa.zonas.find((z) => z.segura);
  halo(F.x, F.z, 13, 'rgba(255,170,70,0.75)', 'rgba(255,150,50,0)'); punto(F.x, F.z, F.r, '#a58a7c'); c.strokeStyle = '#ff9a24'; c.lineWidth = 0.6 * k; c.stroke();
  trazoMedianoche(c, px, mapa.caminos, 3 * k, '#132c40'); trazoMedianoche(c, px, mapa.caminos, 2.2 * k, '#8b7a72'); c.setLineDash([0.5 * k, 0.9 * k]); trazoMedianoche(c, px, mapa.caminos, 0.8 * k, '#ff9a24'); c.setLineDash([]);
  for (const d of de('cempasal')) { c.fillStyle = '#d96a10'; c.beginPath(); c.ellipse(px(d.x), px(d.z), (d.w / 2 + 0.6) * k, (d.d / 2 + 0.6) * k, 0, 0, TAU); c.fill(); for (let i = 0; i < d.w * d.d * 3; i++) punto(d.x + (az() - 0.5) * d.w, d.z + (az() - 0.5) * d.d, 0.24, az() < 0.5 ? '#ffb02e' : '#ff8c1a'); }
  for (const d of de('laguna')) { punto(d.x, d.z, d.r + 0.6, '#8ba6b8'); punto(d.x, d.z, d.r, '#0b2436'); punto(d.x - 0.5, d.z - 0.3, 1.7, '#cfeaff'); }
  for (const d of de('arbolseco')) { punto(d.x + 0.25, d.z + 0.35, 1.1 * d.tam, 'rgba(8,20,32,0.4)'); c.strokeStyle = '#93abb8'; c.lineWidth = 0.22 * k; for (let i = 0; i < 6; i++) { const a = i * 1.047 + d.rot; c.beginPath(); c.moveTo(px(d.x), px(d.z)); c.lineTo(px(d.x + Math.cos(a) * d.tam), px(d.z + Math.sin(a) * d.tam)); c.stroke(); } }
  for (const d of de('roca')) punto(d.x, d.z, 0.7 * d.tam, '#8ba0b2');
  for (const d of de('matadeflor')) punto(d.x, d.z, 0.35, ['#ff9a24', '#e8f0ff', '#f0506a'][d.tono % 3]);
  const caja = (d, a, b, col, tapa) => { c.fillStyle = 'rgba(6,14,26,0.5)'; c.fillRect(px(d.x - a) + 0.3 * k, px(d.z - b) + 0.4 * k, a * 2 * k, b * 2 * k); c.fillStyle = col; c.fillRect(px(d.x - a), px(d.z - b), a * 2 * k, b * 2 * k); c.fillStyle = tapa; c.fillRect(px(d.x - a), px(d.z - b), a * 2 * k, b * 1.2 * k); };
  for (const d of de('tumba')) caja(d, 0.7, 0.8, ['#3aa7c0', '#f07a5a', '#f2c14e', '#e8688e'][d.tono % 4], '#e9e4da');
  for (const d of de('capilla')) { caja(d, ...d.caja, '#a9b8c8', '#4b5c70'); punto(d.x, d.z + d.caja[1] * 0.7, 0.9, '#3fc8e0'); }
  for (const d of de('cripta')) caja(d, ...d.caja, '#6fb0b4', '#d8546a'); for (const d of de('puestoferia')) caja(d, 1.5, 1, '#fff1d8', ['#e8486f', '#1fa79a', '#f08a24'][d.tono % 3]);
  for (const d of de('taller')) { caja(d, ...d.caja, '#4e4a5e', '#27384a'); punto(d.x - 1.7, d.z + 1.6, 0.7, '#f3e6b4'); punto(d.x + 1.8, d.z + 2, 0.6, '#f3e6b4'); }
  for (const d of de('rueda')) { punto(d.x, d.z, 2.1, '#ffd05a'); punto(d.x, d.z, 1.6, '#d8455f'); punto(d.x, d.z, 0.6, '#ffe8b0'); }
  for (const d of de('farolcalaca')) { halo(d.x, d.z, 1.8, 'rgba(90,240,220,0.6)', 'rgba(90,240,220,0)'); punto(d.x, d.z, 0.35, '#d6fff6'); }
  // Las ofrendas: aro del tamaño real de su luz.
  for (const l of mapa.luces) { halo(l.x, l.z, RADIO_LUZ_MEDIANOCHE, 'rgba(255,180,80,0.5)', 'rgba(255,150,40,0.12)'); c.strokeStyle = '#ffb648'; c.lineWidth = 0.28 * k; c.beginPath(); c.arc(px(l.x), px(l.z), RADIO_LUZ_MEDIANOCHE * k, 0, TAU); c.stroke(); punto(l.x, l.z - 0.6, 0.8, '#fff0c4'); }
  for (let i = 0; i < 26; i++) halo(az() * L - L / 2, az() * 60 - 40, 4 + az() * 5, 'rgba(140,196,214,0.13)', 'rgba(140,196,214,0)');
}
