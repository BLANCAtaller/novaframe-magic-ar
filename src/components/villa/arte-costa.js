/**
 * Costa Caracola: todo el arte de la playa (contrato en docs/PLAN_TIERRAS.md).
 *
 * - El piso y el mar son una sola malla: el sombreador sabe a qué distancia queda
 *   la orilla y pinta arena, arena mojada, espuma, olas y fondo. El mar baja un
 *   poco para que el muelle quede en alto.
 * - Lo quieto (faro, barco, casitas…) se escribe con `tallerCosta`, que junta las
 *   piezas en pocas mallas por zona, con su contorno.
 * - Palmeras, mangles, pasto y huellas se repiten (InstancedMesh) y se recortan
 *   por cercanía. Lo que quede entre la cámara y Matías se vuelve puntitos.
 */

import * as THREE from 'three';
import { TAU, semilla, clamp, lerp } from './datos.js';
import { toon, lienzoTextura } from './modelos.js';
import { VIENTO } from './pueblo-natura.js';

/** Dónde está Matías: las copas que lo tapan se desvanecen. */
const HEROE_COSTA = { value: new THREE.Vector3(0, 0.8, 0) };
const suaveCosta = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const v3Costa = (x, y, z) => new THREE.Vector3(x, y, z);

// ───────────────────────────── Materiales ───────────────────────────────────

/** Viento, puntitos frente al héroe y tono de agua para lo sumergido. */
function vestirCosta(m, clave, { hoja = false, ala = false } = {}) {
  const antes = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    antes.call(m, sh, r);
    sh.uniforms.viento = VIENTO;
    sh.uniforms.heroeCosta = HEROE_COSTA;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float viento;\nattribute vec2 mece;\nvarying vec3 vCosta;\nvarying float vAgua;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 lugar = vec2(instanceMatrix[3].x, instanceMatrix[3].z);
        #else
          vec2 lugar = position.xz * 0.35;
        #endif
        vAgua = mece.y;
        ${ala ? 'transformed.y += sin(viento * 6.5 + lugar.x) * abs(position.x) * mece.x * (0.65 + 0.35 * sin(viento * 0.7 + lugar.y));' : `
        float ola = sin(viento * 1.5 + lugar.x * 0.5 + lugar.y * 0.4) * (0.6 + 0.4 * sin(viento * 0.6 + lugar.x * 0.12));
        float hojita = sin(viento * 4.4 + position.x * 5.0 + position.z * 7.0 + lugar.x) * 0.35;
        transformed.x += mece.x * (ola + hojita) * 0.08;
        transformed.z += mece.x * (ola * 0.5 - hojita) * 0.06;
        transformed.y += mece.x * hojita * 0.05;`}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 mundoCosta = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          mundoCosta = instanceMatrix * mundoCosta;
        #endif
        vCosta = (modelMatrix * mundoCosta).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 heroeCosta;\nvarying vec3 vCosta;\nvarying float vAgua;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        vec3 haciaCam = cameraPosition - heroeCosta;
        float largoCam = length(haciaCam);
        float sobre = dot(vCosta - heroeCosta, haciaCam) / largoCam;
        float junto = length(vCosta - heroeCosta - haciaCam / largoCam * sobre);
        float tapa = smoothstep(2.9, 1.7, junto) * smoothstep(1.3, 2.4, sobre);
        if (tapa > 0.01 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) < tapa * 0.86) discard;`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.42, 0.46), vAgua);');
    if (hoja) sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
      .replace('colorBorde * fuerzaBorde *', 'colorBorde * fuerzaBorde * 0.15 *');
  };
  m.customProgramCacheKey = () => `costa-${clave}`;
  return m;
}

function materialesCosta() {
  const hoja = vestirCosta(toon('#ffffff'), 'hoja', { hoja: true }); hoja.vertexColors = true; hoja.side = THREE.DoubleSide;
  const ala = vestirCosta(toon('#ffffff'), 'ala', { hoja: true, ala: true }); ala.vertexColors = true; ala.side = THREE.DoubleSide;
  const borde = vestirCosta(new THREE.MeshBasicMaterial({ color: '#3a2426', side: THREE.BackSide }), 'borde');
  return { hoja, ala, borde };
}

// ───────────────────────────── Taller de piezas ─────────────────────────────

const basesCosta = new Map();
const recetasCosta = {
  caja: () => new THREE.BoxGeometry(1, 1, 1),
  cil: () => new THREE.CylinderGeometry(1, 1, 1, 10),
  cil6: () => new THREE.CylinderGeometry(1, 1, 1, 6),
  cilG: () => new THREE.CylinderGeometry(1, 1, 1, 20),
  cono: () => new THREE.ConeGeometry(1, 1, 10),
  cono5: () => new THREE.ConeGeometry(1, 1, 5),
  esf: () => new THREE.SphereGeometry(1, 12, 8),
  esfG: () => new THREE.SphereGeometry(1, 20, 14),
  ico: () => new THREE.IcosahedronGeometry(1, 0),
  octa: () => new THREE.OctahedronGeometry(1, 0),
  toro: () => new THREE.TorusGeometry(1, 0.2, 6, 18),
  piedra: () => {
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.16 * Math.sin(x * 4.1 + z * 2.3) + 0.12 * Math.sin(y * 5 + x * 3 + 1);
      p.setXYZ(i, x * k, y * k, z * k);
    }
    g.computeVertexNormals();
    return g;
  },
};
/** Figura base en arreglos simples, con su caja. */
function baseCosta(k) {
  if (!basesCosta.has(k)) {
    const g = recetasCosta[k](), n = g.attributes.position.count;
    g.computeBoundingBox();
    basesCosta.set(k, { p: g.attributes.position.array, n: g.attributes.normal.array, i: g.index ? Array.from(g.index.array) : Array.from({ length: n }, (_, i) => i), lo: g.boundingBox.min.toArray(), hi: g.boundingBox.max.toArray() });
    g.dispose();
  }
  return basesCosta.get(k);
}
const coloresCosta = new Map();
const rgbCosta = (c) => {
  if (typeof c !== 'string') return c;
  if (!coloresCosta.has(c)) { const k = new THREE.Color(c); coloresCosta.set(c, [k.r, k.g, k.b]); }
  return coloresCosta.get(c);
};
const mezclaCosta = (a, b, k) => { const A = rgbCosta(a), B = rgbCosta(b); return [lerp(A[0], B[0], k), lerp(A[1], B[1], k), lerp(A[2], B[2], k)]; };

/**
 * Escribe piezas en dos bolsas: la figura y su contorno. Opciones comunes:
 * `b` contorno, `me` vaivén (número o [abajo, arriba]), `ag` cuánto está bajo el agua.
 */
function tallerCosta() {
  const P = [], N = [], C = [], E = [], I = [], BP = [], BN = [], BE = [], BI = [];
  let M = new THREE.Matrix4();
  const pila = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), pv = v3Costa(), sv = v3Costa(), mn = new THREE.Matrix3();
  const T = {
    P, I, BI,
    /** Trabaja dentro de un lugar movido, girado y escalado. */
    en(p, r, s, f) {
      pila.push(M);
      M = M.clone().multiply(m.compose(pv.fromArray(p), q.setFromEuler(eu.set(r[0], r[1], r[2])), sv.setScalar(s)));
      f(); M = pila.pop();
      return T;
    },
    poner(clave, c, { p = [0, 0, 0], s = 1, r = null, giro = null, b = 0.022, me = 0, ag = 0 } = {}) {
      const B = baseCosta(clave), S = typeof s === 'number' ? [s, s, s] : s, base = P.length / 3, nv = B.p.length / 3;
      const c0 = Array.isArray(c) && typeof c[0] !== 'number' ? rgbCosta(c[0]) : rgbCosta(c).map((v) => v * 0.86), c1 = Array.isArray(c) && typeof c[0] !== 'number' ? rgbCosta(c[1]) : rgbCosta(c);
      const me0 = Array.isArray(me) ? me[0] : me, me1 = Array.isArray(me) ? me[1] : me, alto = B.hi[1] - B.lo[1] || 1;
      if (giro) q.copy(giro); else if (r) q.setFromEuler(eu.set(r[0], r[1], r[2])); else q.identity();
      const t = new THREE.Matrix4().compose(pv.fromArray(p), q, sv.fromArray(S)).premultiply(M), e = t.elements, nn = mn.getNormalMatrix(t).elements;
      for (let i = 0; i < nv; i++) {
        const x = B.p[i * 3], y = B.p[i * 3 + 1], z = B.p[i * 3 + 2], a = B.n[i * 3], d = B.n[i * 3 + 1], f = B.n[i * 3 + 2], k = (y - B.lo[1]) / alto;
        P.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
        const nx = nn[0] * a + nn[3] * d + nn[6] * f, ny = nn[1] * a + nn[4] * d + nn[7] * f, nz = nn[2] * a + nn[5] * d + nn[8] * f, l = Math.hypot(nx, ny, nz) || 1;
        N.push(nx / l, ny / l, nz / l);
        C.push(lerp(c0[0], c1[0], k), lerp(c0[1], c1[1], k), lerp(c0[2], c1[2], k));
        E.push(lerp(me0, me1, k), ag);
      }
      for (const i of B.i) I.push(base + i);
      if (b > 0) {
        const bb = BP.length / 3, g = [0, 1, 2].map((j) => 1 + b / Math.max(0.02, Math.abs(S[j]) * (B.hi[j] - B.lo[j]) * 0.5));
        for (let i = 0; i < nv; i++) {
          const x = B.p[i * 3] * g[0], y = B.p[i * 3 + 1] * g[1], z = B.p[i * 3 + 2] * g[2], k = (B.p[i * 3 + 1] - B.lo[1]) / alto;
          BP.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
          BN.push(0, 1, 0); BE.push(lerp(me0, me1, k), 0);
        }
        for (const i of B.i) BI.push(bb + i);
      }
      return T;
    },
    caja: (p, s, c, o) => T.poner('caja', c, { p, s, ...o }),
    cil: (p, r, h, c, o) => T.poner('cil', c, { p, s: [r, h, r], ...o }),
    esf: (p, s, c, o) => T.poner('esf', c, { p, s, ...o }),
    /** Palo recto entre dos puntos. */
    palo(a, z, r, c, o = {}) {
      const d = v3Costa(z[0] - a[0], z[1] - a[1], z[2] - a[2]), l = d.length();
      return T.poner(o.base || 'cil6', c, { ...o, p: [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2, (a[2] + z[2]) / 2], s: [r, l, r], giro: new THREE.Quaternion().setFromUnitVectors(v3Costa(0, 1, 0), d.normalize()) });
    },
    /**
     * Superficie f(u, v) → [x, y, z] con u, v de 0 a 1. El frente mira hacia du × dv.
     * `col(u, v, i, j)` da el color de cada cuadro; `liso` lo da por vértice.
     */
    rejilla(nu, nv, f, col, { b = 0.022, me = null, ag = 0, volteo = false, liso = false, luz = null } = {}) {
      const w = nu + 1, X = [], F = new Float32Array(w * (nv + 1) * 3), t = M.elements;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const [x, y, z] = f(i / nu, j / nv);
        X.push(t[0] * x + t[4] * y + t[8] * z + t[12], t[1] * x + t[5] * y + t[9] * z + t[13], t[2] * x + t[6] * y + t[10] * z + t[14]);
      }
      const caras = [];
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        const a = j * w + i, bb = a + 1, c = a + w, d = c + 1;
        for (const [k0, k1, k2] of volteo ? [[a, c, bb], [bb, c, d]] : [[a, bb, c], [bb, d, c]]) {
          const ux = X[k1 * 3] - X[k0 * 3], uy = X[k1 * 3 + 1] - X[k0 * 3 + 1], uz = X[k1 * 3 + 2] - X[k0 * 3 + 2], vx = X[k2 * 3] - X[k0 * 3], vy = X[k2 * 3 + 1] - X[k0 * 3 + 1], vz = X[k2 * 3 + 2] - X[k0 * 3 + 2];
          const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          for (const k of [k0, k1, k2]) { F[k * 3] += nx; F[k * 3 + 1] += ny; F[k * 3 + 2] += nz; }
          caras.push([k0, k1, k2]);
        }
      }
      // Costura: si la superficie se cierra en u, las dos orillas comparten normal.
      for (let j = 0; j <= nv; j++) {
        const a = j * w * 3, z = a + nu * 3;
        if (Math.hypot(X[a] - X[z], X[a + 1] - X[z + 1], X[a + 2] - X[z + 2]) < 1e-4) for (let k = 0; k < 3; k++) F[a + k] = F[z + k] = F[a + k] + F[z + k];
      }
      for (let k = 0; k < F.length; k += 3) { const l = Math.hypot(F[k], F[k + 1], F[k + 2]) || 1; F[k] /= l; F[k + 1] /= l; F[k + 2] /= l; }
      const mete = (k, c) => {
        P.push(X[k * 3], X[k * 3 + 1], X[k * 3 + 2]);
        if (luz) N.push(luz[0], luz[1], luz[2]); else N.push(F[k * 3], F[k * 3 + 1], F[k * 3 + 2]);
        C.push(c[0], c[1], c[2]); E.push(me ? me((k % w) / nu, Math.floor(k / w) / nv) : 0, ag);
      };
      if (liso) {
        const base = P.length / 3;
        for (let k = 0; k < X.length / 3; k++) mete(k, rgbCosta(col((k % w) / nu, Math.floor(k / w) / nv)));
        for (const c of caras) I.push(base + c[0], base + c[1], base + c[2]);
      } else for (let j = 0, n = 0; j < nv; j++) for (let i = 0; i < nu; i++, n += 2) {
        const base = P.length / 3, a = j * w + i, c = rgbCosta(col((i + 0.5) / nu, (j + 0.5) / nv, i, j));
        for (const k of [a, a + 1, a + w, a + w + 1]) mete(k, c);
        const loc = (k) => base + (k === a ? 0 : k === a + 1 ? 1 : k === a + w ? 2 : 3);
        for (const cc of [caras[n], caras[n + 1]]) I.push(loc(cc[0]), loc(cc[1]), loc(cc[2]));
      }
      if (b > 0) {
        const bb = BP.length / 3;
        for (let k = 0; k < X.length / 3; k++) { BP.push(X[k * 3] + F[k * 3] * b, X[k * 3 + 1] + F[k * 3 + 1] * b, X[k * 3 + 2] + F[k * 3 + 2] * b); BN.push(0, 1, 0); BE.push(me ? me((k % w) / nu, Math.floor(k / w) / nv) : 0, 0); }
        for (const c of caras) BI.push(bb + c[0], bb + c[1], bb + c[2]);
      }
      return T;
    },
    /** Pieza torneada: `perfil` son pares [radio, altura] de abajo arriba. */
    torno(perfil, n, col, o = {}) {
      const L = perfil.length - 1;
      return T.rejilla(n, L, (u, v) => { const [r, y] = perfil[Math.round(v * L)], a = -u * TAU + (o.gira || 0) * v; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, col, o);
    },
    /** Tubo curvo por varios puntos: troncos, raíces, sogas. */
    tubo(pts, radio, c, { lados = 6, me = 0, ...o } = {}) {
      const Q = pts.map((p) => v3Costa(...p)), L = Q.length - 1, aros = [];
      const X = v3Costa(), Y = v3Costa(), D = v3Costa();
      Q.forEach((p, i) => {
        D.subVectors(Q[Math.min(L, i + 1)], Q[Math.max(0, i - 1)]).normalize();
        if (!i) { X.set(1, 0, 0); if (Math.abs(D.x) > 0.8) X.set(0, 0, 1); }
        X.addScaledVector(D, -X.dot(D)).normalize(); Y.crossVectors(D, X);
        const k = i / L, r = Array.isArray(radio) ? lerp(radio[0], radio[1], k) : typeof radio === 'function' ? radio(k) : radio;
        aros.push({ p, X: X.clone(), Y: Y.clone(), r });
      });
      const par = Array.isArray(c) && typeof c[0] !== 'number';
      return T.rejilla(lados, L, (u, v) => { const A = aros[Math.round(v * L)], a = u * TAU, x = Math.cos(a) * A.r, y = Math.sin(a) * A.r; return [A.p.x + A.X.x * x + A.Y.x * y, A.p.y + A.X.y * x + A.Y.y * y, A.p.z + A.X.z * x + A.Y.z * y]; },
        typeof c === 'function' ? c : (u, v) => (par ? mezclaCosta(c[0], c[1], v) : c), { liso: typeof c !== 'function', me: (u, v) => (Array.isArray(me) ? lerp(me[0], me[1], v) : me), ...o });
    },
    /** Hojita plana de dos caras: base, dos lados y punta. */
    hoja(a, z, ancho, luz, c0, c1, me = 0, lado = null, redonda = false) {
      const b = P.length / 3, dx = z[0] - a[0], dy = z[1] - a[1], dz = z[2] - a[2], t = M.elements;
      let sx = lado ? lado[0] : -dz, sy = lado ? lado[1] : 0, sz = lado ? lado[2] : dx;
      const l = (Math.hypot(sx, sy, sz) || 1) / ancho; sx /= l; sy /= l; sz /= l;
      const A = rgbCosta(c0), Z = rgbCosta(c1), ll = Math.hypot(...luz) || 1;
      const nx = (t[0] * luz[0] + t[4] * luz[1] + t[8] * luz[2]) / ll, ny = (t[1] * luz[0] + t[5] * luz[1] + t[9] * luz[2]) / ll, nz = (t[2] * luz[0] + t[6] * luz[1] + t[10] * luz[2]) / ll, nl = Math.hypot(nx, ny, nz) || 1;
      for (const [k, s, c, mm] of redonda ? [[0, 0, A, 0.7], [0.3, 0.5, mezclaCosta(A, Z, 0.35), 0.8], [0.3, -0.5, mezclaCosta(A, Z, 0.25), 0.8], [0.76, 0.42, mezclaCosta(A, Z, 0.8), 1], [0.76, -0.42, mezclaCosta(A, Z, 0.7), 1], [1, 0, Z, 1.1]] : [[0, 0, A, 0.6], [0.45, 0.5, mezclaCosta(A, Z, 0.45), 0.85], [0.45, -0.5, mezclaCosta(A, Z, 0.35), 0.85], [1, 0, Z, 1.15]]) {
        const x = a[0] + dx * k + sx * s, y = a[1] + dy * k + sy * s, w = a[2] + dz * k + sz * s;
        P.push(t[0] * x + t[4] * y + t[8] * w + t[12], t[1] * x + t[5] * y + t[9] * w + t[13], t[2] * x + t[6] * y + t[10] * w + t[14]);
        N.push(nx / nl, ny / nl, nz / nl); C.push(c[0], c[1], c[2]); E.push(me * mm, 0);
      }
      I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      if (redonda) I.push(b + 2, b + 3, b + 4, b + 3, b + 5, b + 4);
      return T;
    },
    geo(borde = false) {
      const g = new THREE.BufferGeometry(), [p, n, e, i] = borde ? [BP, BN, BE, BI] : [P, N, E, I];
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      g.setAttribute('mece', new THREE.Float32BufferAttribute(e, 2));
      if (!borde) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      g.setIndex(p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(i, 1) : new THREE.Uint16BufferAttribute(i, 1));
      return g;
    },
  };
  return T;
}

// ───────────────────────────── Medidas del terreno ──────────────────────────

/** El terreno se mide en un cuadro de este lado, centrado en el origen. */
const LADO_CAMPO_COSTA = 108, N_CAMPO_COSTA = 256;

/** Ruido suave que se repite cada `per` celdas. */
function ruidoCosta(numero) {
  const az = semilla(numero), T = new Float32Array(4096);
  for (let i = 0; i < 4096; i++) T[i] = az();
  return (x, y, per = 64) => {
    const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b);
    const h = (p, q) => T[((((p % per) + per) % per) * 71 + (((q % per) + per) % per) * 331) & 4095];
    return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), w);
  };
}

/** Distancias a la orilla, a las pozas y a los caminos; cuánto lodo hay. */
function medirCosta(mapa) {
  const N = N_CAMPO_COSTA, S = LADO_CAMPO_COSTA, D = new Float32Array(N * N * 4), ruido = ruidoCosta(77);
  const paso = 0.5, x0 = -S / 2 - 4, linea = [];
  for (let x = x0; x <= S / 2 + 4; x += paso) linea.push(mapa.orilla(x));
  const pozas = mapa.decor.filter((d) => d.tipo === 'poza' || d.tipo === 'charca');
  const tramos = [];
  for (const c of mapa.caminos) for (let i = 1; i < c.length; i++) tramos.push([...c[i - 1], ...c[i]]);
  const manglar = mapa.zonas.find((z) => z.clave === 'manglar') || { x: -24, z: 22 };
  const mar = (x, z) => {
    const oz = mapa.orilla(x), dz = z - oz, M = Math.abs(dz);
    let m = M * M;
    for (let i = Math.max(0, Math.floor((x - M - x0) / paso)), e = Math.min(linea.length - 1, Math.ceil((x + M - x0) / paso)); i <= e; i++) { const a = x0 + i * paso - x, b = linea[i] - z, q = a * a + b * b; if (q < m) m = q; }
    return Math.sign(dz) * Math.sqrt(m);
  };
  for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) {
    const x = (i / (N - 1) - 0.5) * S, z = (j / (N - 1) - 0.5) * S;
    D[o] = mar(x, z);
    let q = -4, verdor = 0;
    for (const p of pozas) {
      const dx = x - p.x, dz = z - p.z, w = p.w * p.tam, d = p.d * p.tam;
      if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue;
      const c = Math.cos(p.rot), s = Math.sin(p.rot), a = dx * c - dz * s, b = dx * s + dz * c, r = Math.hypot(a / w, b / d), an = Math.atan2(b / d, a / w);
      if (p.tipo === 'charca') verdor = Math.max(verdor, suaveCosta(1.9, 1.15, r));
      q = Math.max(q, (1 + Math.sin(an * 3 + p.x) * 0.09 + Math.sin(an * 5 + p.z) * 0.05 - r) * Math.min(w, d));
    }
    D[o + 1] = q;
    let c = 99;
    for (const [ax, az, bx, bz] of tramos) { const vx = bx - ax, vz = bz - az, k = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1); c = Math.min(c, Math.hypot(x - ax - vx * k, z - az - vz * k)); }
    D[o + 2] = c;
    const r = Math.hypot((x - manglar.x + 1) * (x < manglar.x ? 0.5 : 1), (z - manglar.z - 2) * (z > manglar.z ? 0.6 : 1.05));
    D[o + 3] = Math.max(verdor, 1 - suaveCosta(8, 11.5, r + (ruido(x * 0.4 + 40, z * 0.4 + 40) - 0.5) * 4));
  }
  const lee = (canal) => (x, z) => {
    const a = clamp((x / S + 0.5) * (N - 1), 0, N - 1.001), b = clamp((z / S + 0.5) * (N - 1), 0, N - 1.001), i = Math.floor(a), j = Math.floor(b), u = a - i, w = b - j, k = (j * N + i) * 4 + canal;
    return lerp(lerp(D[k], D[k + 4], u), lerp(D[k + N * 4], D[k + N * 4 + 4], u), w);
  };
  return { D, mar: lee(0), poza: lee(1), camino: lee(2), lodo: lee(3) };
}
/** Altura del suelo: el mar baja y afuera del mapa la arena sube en lomas. */
function alturaCosta(d, x, z, lado) {
  const y = -1.05 * suaveCosta(0.2, 7, -d);
  const fuera = Math.max(0, Math.abs(x) - lado.x - 3, z - lado.z - 3);
  return y + (d > 0 ? suaveCosta(0, 9, fuera) * suaveCosta(0, 10, d) * (2.1 + Math.sin(x * 0.31 + z * 0.17) * 0.7) : 0);
}

/** Color de la arena en un punto: dorada, rosada, lodo y dunas con cresta. */
function pintorCosta(campo, mapa) {
  const ruido = ruidoCosta(5150), oro = rgbCosta('#eebd72'), rosa = rgbCosta('#f0ac8e'), clara = rgbCosta('#fbdc9e'), lodo = rgbCosta('#7a5c3c'), musgo = rgbCosta('#7d8440'), verde = rgbCosta('#b3a94c'), piedra = rgbCosta('#c9a283'), humeda = rgbCosta('#d99c66');
  const Z = Object.fromEntries(mapa.zonas.map((z) => [z.clave, z])), L = mapa.lado, sale = [0, 0, 0];
  const hacia = (c, k) => { for (let i = 0; i < 3; i++) sale[i] += (c[i] - sale[i]) * k; };
  return (x, z) => {
    const n = ruido(x * 0.085 + 9, z * 0.085 + 9), n2 = ruido(x * 0.33 + 3, z * 0.33 + 30), d = campo.mar(x, z), lo = campo.lodo(x, z), ca = campo.camino(x, z);
    sale[0] = oro[0]; sale[1] = oro[1]; sale[2] = oro[2];
    hacia(rosa, suaveCosta(0.42, 0.75, n) * 0.75);
    hacia(clara, suaveCosta(0.5, 0.2, n + (n2 - 0.5) * 0.3) * 0.7);
    // Verdor entre la arena, sobre todo en las orillas del mapa.
    const orilla = Math.max(Math.abs(x) - L.x + 6, z - L.z + 5) / 9;
    hacia(verde, clamp(orilla + (n2 - 0.5) * 0.7, 0, 1) * 0.75);
    hacia(verde, suaveCosta(0.7, 0.86, ruido(x * 0.17 + 70, z * 0.17 + 7)) * suaveCosta(4, 9, d) * 0.55);
    if (Z.caleta) hacia(humeda, suaveCosta(11, 5, Math.hypot(x - Z.caleta.x, z - Z.caleta.z)) * 0.4);
    if (Z.pozas) hacia(piedra, suaveCosta(10, 5, Math.hypot(x - Z.pozas.x, (z - Z.pozas.z) * 0.9) + (n2 - 0.5) * 5) * 0.8);
    // Dunas: loma con luz, cresta marcada y sombra fresca del otro lado.
    const du = Z.dunas ? Math.max(suaveCosta(17, 10, Math.hypot(x - Z.dunas.x, z - Z.dunas.z)), 0.3 * suaveCosta(3, 8, d) * suaveCosta(1.5, 4, ca)) * (1 - lo) : 0;
    if (du > 0.01) {
      const u = (x * 0.86 + z * 0.36) * 0.21 + 0.55 * Math.sin(z * 0.24 + 1) + 0.28 * Math.sin(z * 0.47 + x * 0.12), f = u - Math.floor(u);
      const luz = f < 0.7 ? 0.86 + 0.4 * suaveCosta(0.1, 0.7, f) ** 1.6 : lerp(0.44, 0.86, suaveCosta(0.7, 1.04, f));
      const k = lerp(1, luz, du);
      if (f > 0.6) hacia(clara, du * suaveCosta(0.6, 0.69, f) * suaveCosta(0.74, 0.7, f) * 0.3);
      sale[0] *= k; sale[1] *= k * lerp(1, 0.985, du); sale[2] *= f > 0.7 ? lerp(1, Math.min(1, luz * 1.2), du) : k;
    }
    hacia(clara, suaveCosta(1.7, 0.7, ca) * 0.35 * (1 - lo));
    if (lo > 0) { hacia(lodo, lo * 0.96); hacia(musgo, lo * suaveCosta(0.45, 0.72, n2) * suaveCosta(1, 2.4, ca) * 0.65); }
    return sale;
  };
}

// ───────────────────────────── Piso y mar ───────────────────────────────────

/** Mosaico de detalle: R grano, G ondas del viento, B nubes suaves, A red de luz del agua. */
function detalleCosta() {
  const N = 256, D = new Uint8Array(N * N * 4), r = ruidoCosta(31), az = semilla(404), celda = [];
  for (let i = 0; i < 64; i++) celda.push([az(), az()]);
  for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) {
    const u = i / N, v = j / N;
    const fb = r(u * 4, v * 4, 4) * 0.5 + r(u * 8, v * 8, 8) * 0.27 + r(u * 16, v * 16, 16) * 0.15 + r(u * 32, v * 32, 32) * 0.08;
    D[o] = 255 * clamp(0.5 + (r(u * 64, v * 64, 64) - 0.5) * 0.55 + (az() - 0.5) * 0.4, 0, 1);
    const f = v * 7 + 0.42 * Math.sin(TAU * u) + 0.2 * Math.sin(TAU * (2 * u + v)) + fb * 1.5, s = f - Math.floor(f);
    D[o + 1] = 255 * (s < 0.68 ? suaveCosta(0, 0.68, s) : 1 - suaveCosta(0.68, 1, s));
    D[o + 2] = 255 * clamp((fb - 0.2) * 1.65, 0, 1);
    let d1 = 9, d2 = 9;
    const cx = u * 8, cy = v * 8, ci = Math.floor(cx), cj = Math.floor(cy);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const c = celda[((cj + b + 8) % 8) * 8 + ((ci + a + 8) % 8)], q = Math.hypot(ci + a + c[0] - cx, cj + b + c[1] - cy); if (q < d1) { d2 = d1; d1 = q; } else if (q < d2) d2 = q; }
    D[o + 3] = 255 * (1 - suaveCosta(0, 0.34, d2 - d1));
  }
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat);
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
  return t;
}

const SUELO_COSTA = /* glsl */ `
  vec2 P = vCosta.xz;
  vec2 dX = dFdx(P), dY = dFdy(P);
  vec2 uvC = clamp(P / LADO + 0.5, 0.002, 0.998);
  vec4 F = texture2D(tCampo, uvC);
  float d = P.y < -46.0 ? -40.0 : F.r;
  vec4 nube = DET(P, 0.031);
  vec4 fino = DET(P.yx + 3.7, 0.21);
  // Cada siete segundos llega una ola: sube rápido y se retira despacio.
  float teta = viento * 0.14 + nube.b * 0.9 + P.x * 0.012;
  float f = fract(teta);
  float sube = f < 0.32 ? smoothstep(0.0, 0.32, f) : 1.0 - smoothstep(0.32, 1.0, f);
  float mordida = (fino.b - 0.5) * 1.1;
  float tope = 1.25 + mordida, filo = -0.7 + sube * 1.95 + mordida;
  float k = filo - d;
  float mar = smoothstep(0.0, 0.05, k);
  float esPoza = smoothstep(0.0, 0.05, F.g + (fino.b - 0.5) * 0.2);
  float agua = max(mar, esPoza);
  vec3 col = vec3(0.0), brilla = vec3(0.0);
  vec3 vista = normalize(cameraPosition - vCosta);
  if (agua < 1.0) {
    vec3 arena = texture2D(tColor, uvC).rgb;
    float seco = smoothstep(-0.2, 2.2, d - tope);
    float suelto = seco * (1.0 - F.a) * smoothstep(1.0, 2.0, F.b + (fino.b - 0.5) * 0.9);
    vec2 pw = P * 0.36 + vec2(nube.b * 0.5, fino.b * 0.05);
    float onda = textureGrad(tDet, pw, dX * 0.36, dY * 0.36).g - textureGrad(tDet, pw + vec2(0.012, -0.028), dX * 0.36, dY * 0.36).g;
    arena *= 1.0 + clamp(onda, -0.45, 0.3) * 0.42 * suelto * smoothstep(0.3, 0.7, nube.b + 0.05);
    float g = DET(P, 0.47).r;
    arena *= 0.86 + g * 0.28;
    // Camino pisado: orilla suave y hoyitos.
    float pisado = (1.0 - smoothstep(0.7, 1.5, F.b + (fino.b - 0.5) * 1.1)) * (1.0 - F.a * 0.4) * seco;
    float hoyo = DET(P, 0.16).b;
    arena = mix(arena, arena * (0.93 + 0.13 * hoyo) * vec3(1.03, 1.0, 0.95), pisado);
    arena *= 1.0 - 0.16 * (smoothstep(1.05, 1.4, F.b + (fino.b - 0.5) * 1.1) - smoothstep(1.4, 1.95, F.b + (fino.b - 0.5) * 1.1)) * seco;
    // Lodo del manglar: hojarasca y manchas de sol entre las copas.
    if (F.a > 0.01) {
      float hojas = DET(P.yx, 0.36).a;
      vec3 l = arena * (0.72 + 0.5 * fino.r) * mix(vec3(1.0), vec3(1.25, 1.0, 0.6), smoothstep(0.55, 0.9, hojas) * 0.7);
      float sol1 = smoothstep(0.6, 0.72, DET(P + vec2(sin(viento * 0.3), cos(viento * 0.23)) * 0.25, 0.085).b);
      l *= mix(0.78, 1.0, sol1); l += vec3(0.30, 0.25, 0.08) * sol1;
      arena = mix(arena, l, F.a);
    }
    // Arena mojada: oscura, lisa y con reflejo del cielo cuando la ola se va.
    float mojada = 1.0 - smoothstep(tope - 0.15, tope + 0.35, d);
    mojada = max(mojada, smoothstep(-0.55, -0.12, F.g));
    vec3 oscura = arena * vec3(0.62, 0.56, 0.56);
    float pelicula = (1.0 - smoothstep(tope - 0.5, tope, d)) * smoothstep(0.3, 0.45, f) * (1.0 - smoothstep(0.75, 1.0, f) * 0.7);
    oscura = mix(oscura, vec3(0.62, 0.82, 0.86), pelicula * 0.42);
    arena = mix(arena, oscura, mojada);
    // Encaje de espuma que deja la ola en su punto más alto.
    float linea = smoothstep(0.2, 0.02, abs(d - tope + 0.06)) * smoothstep(0.35, 0.6, DET(P, 0.33).a + 0.25);
    arena = mix(arena, vec3(1.0, 0.98, 0.93), linea * smoothstep(0.28, 0.34, f) * (1.0 - smoothstep(0.55, 0.98, f)) * 0.85);
    col = arena;
  }
  if (agua > 0.0) {
    float esMar = step(esPoza, mar);
    float hondura = max(0.0, esMar > 0.5 ? k : F.g * 2.4);
    float verde = (1.0 - esMar) * smoothstep(0.35, 0.6, F.a);
    vec2 bamboleo = vec2(sin(P.y * 2.1 + viento * 1.3), cos(P.x * 1.9 + viento * 1.1)) * 0.06;
    vec2 Pf = P - vista.xz / vista.y * min(hondura * 0.22, 1.6) + bamboleo;
    vec4 t1 = textureGrad(tDet, Pf * 0.13, dX * 0.13, dY * 0.13);
    vec3 fondo = mix(vec3(0.93, 0.72, 0.42), vec3(0.99, 0.86, 0.62), t1.b);
    // Manchones de pasto marino y piedra en el fondo.
    float arrecife = smoothstep(0.56, 0.7, textureGrad(tDet, Pf * 0.041 + 0.3, dX * 0.041, dY * 0.041).b) * smoothstep(1.6, 3.4, hondura) * esMar;
    fondo = mix(fondo, vec3(0.10, 0.36, 0.30) * (0.7 + t1.r * 0.6), arrecife * 0.85);
    float c1 = textureGrad(tDet, Pf * 0.13 + viento * vec2(0.012, 0.009), dX * 0.16, dY * 0.16).a;
    float c2 = textureGrad(tDet, Pf.yx * 0.19 - viento * vec2(0.010, 0.013), dX * 0.19, dY * 0.19).a;
    float red = min(c1, c2);
    if (esMar < 0.5) fondo *= vec3(0.62, 0.66, 0.60);
    fondo *= 1.0 + smoothstep(0.12, 0.6, red) * exp(-hondura * 0.12) * mix(0.55, 0.85, esMar);
    vec3 tono = mix(vec3(0.36, 0.90, 0.80), vec3(0.03, 0.62, 0.66), smoothstep(0.4, 4.5, hondura));
    tono = mix(tono, vec3(0.012, 0.36, 0.58), smoothstep(3.0, 9.5, hondura + (nube.b - 0.5) * 3.0));
    tono = mix(tono, vec3(0.010, 0.17, 0.42), smoothstep(8.0, 21.0, hondura + (nube.b - 0.5) * 6.0));
    if (esMar < 0.5) tono = mix(mix(vec3(0.12, 0.70, 0.68), vec3(0.01, 0.34, 0.48), smoothstep(0.2, 2.4, hondura)), mix(vec3(0.30, 0.50, 0.20), vec3(0.05, 0.24, 0.14), smoothstep(0.2, 2.2, hondura)), verde);
    vec3 a = mix(fondo * mix(vec3(1.0), tono * 1.25, 0.35), tono, 1.0 - exp(-hondura * mix(mix(0.62, 0.34, esMar), 0.9, verde)));
    // Piel del agua: destellos alargados y reflejo claro.
    float piel = DET(P + vec2(viento * 0.25, viento * 0.12), 0.09).a * DET(P.yx * vec2(1.0, 1.6) - viento * 0.2, 0.07).a;
    a += vec3(0.30, 0.42, 0.42) * smoothstep(0.10, 0.5, piel) * smoothstep(1.0, 6.0, hondura) * mix(0.24, 0.10, smoothstep(5.0, 14.0, hondura));
    if (esMar > 0.5) {
      // Crestas que avanzan hacia la playa y revientan cerca.
      float c = fract(d / 5.6 - teta); c = (c < 0.5 ? c : c - 1.0) * 5.6;
      float fuerza = smoothstep(17.0, 6.0, k) * smoothstep(0.3, 1.4, k);
      float rota = DET(P + vec2(0.0, viento * 0.3), 0.17).a;
      a = mix(a, a * 0.80, smoothstep(1.2, 0.1, c) * step(0.0, c) * fuerza * 0.8);
      a = mix(a, vec3(0.45, 0.95, 0.86), smoothstep(-1.6, 0.0, c) * step(c, 0.0) * fuerza * 0.34);
      float cresta = smoothstep(0.14, 0.02, c) * smoothstep(-0.32 - 0.9 * smoothstep(9.0, 1.5, k), 0.0, c + (rota - 0.4) * 0.5);
      cresta *= fuerza * smoothstep(0.25, 0.55, nube.b * 0.7 + fino.b * 0.5 + 0.25 * smoothstep(9.0, 2.0, k));
      a = mix(a, vec3(1.0, 1.0, 0.97), clamp(cresta, 0.0, 1.0) * 0.95);
      // Encaje en la orilla.
      float encaje = smoothstep(0.72 - 0.4 * smoothstep(1.3, 0.1, k), 1.0, rota + 0.1) * smoothstep(2.2, 0.3, k);
      a = mix(a, vec3(1.0, 1.0, 0.97), max(encaje * 0.85, smoothstep(0.26, 0.12, k)));
    } else {
      float aro = sin(length(fract(P * 0.4) - 0.5) * 26.0 - viento * 2.4) * smoothstep(0.4, 0.1, length(fract(P * 0.4) - 0.5));
      a += vec3(0.05, 0.08, 0.06) * smoothstep(0.55, 1.0, aro);
      a = mix(a, mix(vec3(0.85, 1.0, 0.95), vec3(0.62, 0.74, 0.32), verde), smoothstep(0.09, 0.03, F.g) * 0.6);
      float lama = smoothstep(0.62, 0.68, fino.b + 0.2 * smoothstep(0.7, 0.1, F.g)) * verde;
      a = mix(a, vec3(0.42, 0.58, 0.16) * (0.75 + fino.r * 0.5), lama * 0.9);
    }
    // Brillos de sol: estrellitas que prenden y apagan.
    vec2 cel = floor(P * 1.15), en = fract(P * 1.15) - 0.5;
    float azar = fract(sin(dot(cel, vec2(127.1, 311.7))) * 43758.5);
    float prende = pow(max(0.0, sin(viento * (0.9 + azar * 1.4) + azar * 60.0)), 14.0) * step(0.66, azar);
    vec2 ab = abs(en + (azar - 0.5) * 0.3);
    float astro = smoothstep(0.30, 0.0, ab.x + ab.y * 6.0) + smoothstep(0.30, 0.0, ab.y + ab.x * 6.0);
    brilla = vec3(1.5, 1.45, 1.2) * astro * prende * smoothstep(1.2, 4.0, hondura) * (1.0 - verde);
    col = mix(col, a, agua);
    brilla *= agua;
  }
  // Sombras de nubes que pasan.
  float sombraNube = smoothstep(0.62, 0.8, DET(P + vec2(viento * 0.5, viento * 0.16), 0.0105).b);
  col *= mix(vec3(1.0), vec3(0.74, 0.82, 0.90), sombraNube * 0.8);
  diffuseColor.rgb = col;`;

/** Una sola malla para toda la arena y todo el mar. */
function pisoCosta(campo, mapa, propias) {
  const N = N_CAMPO_COSTA, medio = new Uint16Array(N * N * 4), aMedio = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < medio.length; i++) medio[i] = aMedio(campo.D[i]);
  const tCampo = new THREE.DataTexture(medio, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  tCampo.minFilter = tCampo.magFilter = THREE.LinearFilter; tCampo.needsUpdate = true;
  const K = 384, bytes = new Uint8ClampedArray(K * K * 4), pinta = pintorCosta(campo, mapa), aSRGB = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  for (let j = 0, o = 0; j < K; j++) for (let i = 0; i < K; i++, o += 4) {
    const c = pinta(((i + 0.5) / K - 0.5) * LADO_CAMPO_COSTA, ((j + 0.5) / K - 0.5) * LADO_CAMPO_COSTA);
    bytes[o] = aSRGB(c[0]); bytes[o + 1] = aSRGB(c[1]); bytes[o + 2] = aSRGB(c[2]); bytes[o + 3] = 255;
  }
  const tColor = new THREE.DataTexture(new Uint8Array(bytes.buffer), K, K, THREE.RGBAFormat);
  tColor.colorSpace = THREE.SRGBColorSpace; tColor.minFilter = tColor.magFilter = THREE.LinearFilter; tColor.needsUpdate = true;
  const tDet = detalleCosta();
  propias.push(tCampo, tColor, tDet);
  const m = toon('#ffffff'), antes = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    antes.call(m, sh, r);
    Object.assign(sh.uniforms, { viento: VIENTO, tCampo: { value: tCampo }, tColor: { value: tColor }, tDet: { value: tDet } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCosta;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCosta = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vCosta; uniform float viento; uniform sampler2D tCampo, tColor, tDet;
        #define LADO ${LADO_CAMPO_COSTA.toFixed(1)}
        #define DET(p, s) textureGrad(tDet, (p) * (s), dX * (s), dY * (s))`)
      .replace('#include <map_fragment>', SUELO_COSTA)
      .replace('colorBorde * fuerzaBorde *', '0.0 * colorBorde * fuerzaBorde *')
      .replace('#include <opaque_fragment>', 'outgoingLight += brilla;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'costa-piso';
  // Cuadrícula más cerrada junto a la orilla, que es donde el suelo baja.
  const xs = [], zs = [];
  for (let x = -96; x <= 96; x += Math.abs(x) < 46 ? 1.25 : 5) xs.push(x);
  for (let z = -100; z <= 66; z += z < -40 ? 6 : z < 0 ? 1 : 1.6) zs.push(z);
  const pos = [], nor = [], ind = [], w = xs.length;
  for (const z of zs) for (const x of xs) {
    const d = z < -50 ? -40 : campo.mar(x, z);
    pos.push(x, alturaCosta(d, x, z, mapa.lado), z); nor.push(0, 1, 0);
  }
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; ind.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ind);
  const malla = new THREE.Mesh(g, m);
  malla.receiveShadow = true; malla.frustumCulled = false;
  return malla;
}

// ───────────────────────────── Plantas ──────────────────────────────────────

/** Palmera de cocos: tronco curvo con anillos, dos coronas de hojas y cocos. */
function palmeraCosta(v) {
  const T = tallerCosta(), az = semilla(700 + v * 13), alto = 4.1 + v * 0.5, cae = v === 1 ? 1.15 : 0.6, pts = [];
  for (let i = 0; i <= 9; i++) { const k = i / 9; pts.push([k * k * cae, k * alto - 0.1, Math.sin(k * 2.4) * 0.14]); }
  const [cx, cy, cz] = pts[9];
  T.tubo(pts, (k) => 0.21 * (1 - k * 0.5) + (k < 0.08 ? 0.09 : 0), (u, w, i, j) => (j % 2 ? '#a87d56' : '#c79a6c'), { lados: 7, b: 0, me: [0, 0.35] });
  for (let i = 0; i < 9; i++) { const k = 0.12 + i * 0.1; T.poner('cil6', '#8a6040', { p: [k * k * cae, k * alto - 0.1, Math.sin(k * 2.4) * 0.14], s: [0.235 * (1 - k * 0.48), 0.045, 0.235 * (1 - k * 0.48)], b: 0, me: k * k * 0.3 }); }
  const fronda = (a, sube, largo, cuelga, c0, c1, n) => {
    const dx = Math.cos(a), dz = Math.sin(a), en = (k) => [cx + dx * largo * k * (1 - 0.12 * k), cy + sube * k - cuelga * k * k, cz + dz * largo * k * (1 - 0.12 * k)];
    const luz = [dx * 0.42, 1, dz * 0.42];
    for (let i = 0; i < n; i++) {
      const k = (i + 0.7) / n, p = en(k), q = en(Math.min(1.04, k + 0.05)), l = largo * 0.36 * Math.sin(Math.PI * (0.16 + k * 0.78)) + 0.12;
      const fx = q[0] - p[0], fy = q[1] - p[1], fz = q[2] - p[2], fl = Math.hypot(fx, fy, fz);
      for (const s of [-1, 1]) {
        const z = [p[0] - dz * s * l * 0.86 + (fx / fl) * l * 0.55, p[1] + (fy / fl) * l * 0.5 - l * (0.3 + az() * 0.16), p[2] + dx * s * l * 0.86 + (fz / fl) * l * 0.55];
        T.hoja(p, z, largo * 0.094, [luz[0] - dz * s * 0.5, 0.9, luz[2] + dx * s * 0.5], mezclaCosta(c0, c1, k * 0.4 + (s > 0 ? 0.12 : 0)), mezclaCosta(c0, c1, 0.45 + k * 0.5 + az() * 0.15), 0.5 + k * 1.3, [fx, fy, fz]);
      }
    }
    for (let i = 0; i < 4; i++) T.hoja(en(i / 4), en((i + 1.25) / 4), 0.07, luz, mezclaCosta(c1, '#c9cf6a', 0.2), mezclaCosta(c1, '#dfe08a', 0.2), 0.4 + i * 0.35);
  };
  T.poner('esf', '#4a6b2c', { p: [cx, cy, cz], s: [0.24, 0.3, 0.24], b: 0, me: 0.35 });
  const verdes = [['#1c6a43', '#5fae45'], ['#23784a', '#7dba4a'], ['#17603f', '#4a9d46']][v];
  for (let i = 0; i < 7; i++) fronda((i / 7) * TAU + az() * 0.3 + v, 0.25, 2.15 + az() * 0.3, 1.55 + az() * 0.35, '#16523a', verdes[0] === '#1c6a43' ? '#4b9440' : '#57983f', 12);
  for (let i = 0; i < 7; i++) fronda((i / 7) * TAU + 0.45 + az() * 0.3 + v, 0.95 + az() * 0.2, 2.05 + az() * 0.3, 1.25 + az() * 0.3, verdes[0], verdes[1], 13);
  for (let i = 0; i < 3; i++) fronda(i * 2.1 + v, 1.35, 1.25, 0.75, '#3f9444', '#9ccb55', 9);
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + v; T.poner('esf', i % 3 ? ['#5a3a24', '#96683e'] : ['#5f7a2c', '#a6bf4e'], { p: [cx + Math.cos(a) * 0.27, cy - 0.2 - (i % 2) * 0.1, cz + Math.sin(a) * 0.27], s: 0.17, b: 0, me: 0.35 }); }
  return T.geo();
}

/** Mangle: raíces en arco que se meten al agua y copa de hojas gordas. */
function mangleCosta(v) {
  const T = tallerCosta(), az = semilla(810 + v * 7), base = 1.05;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + az() * 0.4, r = 0.75 + az() * 0.75, y = base + (i % 3) * 0.22, c = Math.cos(a), s = Math.sin(a);
    T.tubo([[c * 0.06, y, s * 0.06], [c * r * 0.4, y + 0.02, s * r * 0.4], [c * r * 0.8, y * 0.62, s * r * 0.8], [c * r, -0.12, s * r]], [0.1, 0.05], ['#8d5b3c', '#5e4030'], { lados: 5, b: 0 });
    if (i % 3 === 0) T.tubo([[c * r * 0.62, y * 0.85, s * r * 0.62], [c * r * 0.8 - s * 0.3, y * 0.45, s * r * 0.8 + c * 0.3], [c * r * 0.85 - s * 0.42, -0.1, s * r * 0.85 + c * 0.42]], [0.05, 0.035], ['#7c5038', '#5e4030'], { lados: 4, b: 0 });
  }
  const nubes = v ? [[0, 2.75, 0, 0.95], [0.85, 2.35, 0.25, 0.7], [-0.8, 2.4, -0.2, 0.75], [0.1, 2.3, -0.85, 0.7], [-0.1, 2.2, 0.8, 0.62]] : [[0.1, 2.95, 0, 0.9], [0.75, 2.45, -0.45, 0.75], [-0.75, 2.5, 0.4, 0.78], [0.3, 2.2, 0.75, 0.6]];
  T.tubo([[0, base - 0.05, 0], [0.06, 1.6, 0.04], [-0.04, 2.2, 0], [0, 2.7, 0]], [0.17, 0.08], ['#8d5b3c', '#7c5038'], { lados: 6, b: 0 });
  for (const [x, y, z, r] of nubes) {
    T.tubo([[0, 1.55, 0], [x * 0.55, y - r * 0.55, z * 0.55], [x * 0.9, y, z * 0.9]], [0.08, 0.03], '#7c5038', { lados: 4, b: 0 });
    T.poner('ico', ['#123f33', '#1f5a3c'], { p: [x, y, z], s: [r * 0.74, r * 0.55, r * 0.74], b: 0, me: 0.4 });
    const n = Math.round(74 * r);
    for (let i = 0; i < n; i++) {
      const h = 1 - (1.72 * (i + 0.5)) / n, a = i * 2.39996 + az() * 0.6, q = Math.sqrt(1 - h * h), dx = Math.cos(a) * q, dz = Math.sin(a) * q, l = 0.3 + az() * 0.14;
      const p = [x + dx * r * 0.82, y + h * r * 0.68, z + dz * r * 0.82], g = az() * TAU, k = clamp(h * 0.5 + 0.5 + (az() - 0.5) * 0.35, 0, 1);
      const zz = [p[0] + dx * l * 0.7 + Math.cos(g) * l * 0.5, p[1] + (0.12 + az() * 0.25) * l + h * 0.1, p[2] + dz * l * 0.7 + Math.sin(g) * l * 0.5];
      T.hoja(p, zz, l * 0.72, [dx * 0.7, h * 0.7 + 0.45, dz * 0.7], mezclaCosta('#1b5a3c', '#4d9440', k), mezclaCosta('#2f7a45', i % 12 ? '#a2c853' : '#e8c85a', k), 0.5 + k * 0.5, null, true);
    }
  }
  return T.geo();
}

/** Mata de pasto de duna: hojas largas que se doblan. */
function pastoCosta() {
  const T = tallerCosta(), az = semilla(55);
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4 + az(), r = 0.05 + (i / 15) * 0.17, h = 0.42 + az() * 0.4, x = Math.cos(a), z = Math.sin(a), o = 0.2 + az() * 0.3;
    const p1 = [x * (r + o * 0.35), h * 0.72, z * (r + o * 0.35)];
    T.hoja([x * r, -0.02, z * r], p1, 0.085, [x * 0.4, 1, z * 0.4], '#6f8a3c', '#b4bf58', 0.5);
    T.hoja([x * (r + o * 0.2), h * 0.5, z * (r + o * 0.2)], [x * (r + o * 1.25), h * (0.86 + az() * 0.2), z * (r + o * 1.25)], 0.065, [x * 0.4, 1, z * 0.4], '#a3b552', '#ecdf96', 1.3);
  }
  for (const [x, z] of [[0.06, 0.02], [-0.08, 0.06]]) { T.hoja([x * 0.4, 0, z * 0.4], [x * 2, 0.95, z * 2], 0.03, [0, 1, 0.3], '#b9a65a', '#d9c078', 1); T.hoja([x * 1.6, 0.72, z * 1.6], [x * 2.6, 1.14, z * 2.6], 0.11, [0, 1, 0.3], '#d9b26a', '#fbe7b0', 1.5); }
  return T.geo();
}

/** Uva de playa: arbusto bajo de hojas redondas que cierra las orillas. */
function uvaCosta() {
  const T = tallerCosta(), az = semilla(66);
  for (const [x, y, z, r] of [[0, 0.55, 0, 0.95], [0.85, 0.35, 0.3, 0.7], [-0.8, 0.4, 0.15, 0.72]]) {
    T.poner('ico', ['#1c4a34', '#2c6b3e'], { p: [x, y * 0.7, z], s: [r * 0.8, r * 0.7, r * 0.8], b: 0, me: 0.2 });
    for (let i = 0; i < 62 * r; i++) {
      const h = 1 - (1.15 * (i + 0.5)) / (62 * r), a = i * 2.39996 + az(), q = Math.sqrt(1 - h * h), dx = Math.cos(a) * q, dz = Math.sin(a) * q, l = 0.29 + az() * 0.1, k = clamp(h + (az() - 0.5) * 0.4, 0, 1);
      const p = [x + dx * r * 0.8, y * 0.75 + h * r * 0.75, z + dz * r * 0.8];
      T.hoja(p, [p[0] + dx * l + (az() - 0.5) * 0.2, p[1] + l * 0.3, p[2] + dz * l + (az() - 0.5) * 0.2], l * 1.05, [dx * 0.6, h * 0.6 + 0.6, dz * 0.6], mezclaCosta('#2c6b3e', '#5d9c45', k), mezclaCosta('#4a8a42', i % 13 ? '#a9c95a' : '#f0a05a', k), 0.4, null, true);
    }
  }
  return T.geo();
}

/** Siembra una planta repetida. `lugares`: [x, z, giro, tamaño, r, g, b]. */
function sembrarCosta(geo, mat, lugares, recortables, { sombra = true, y = null, largoZ = [-38, 20] } = {}) {
  const m = new THREE.InstancedMesh(geo, mat, lugares.length), o = new THREE.Object3D(), c = new THREE.Color();
  lugares.forEach(([x, z, g, t, r = 1, v = 1, a = 1], i) => { o.position.set(x, y ? y(x, z) : 0, z); o.rotation.y = g; o.scale.setScalar(t); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setRGB(r, v, a)); });
  m.castShadow = sombra; m.receiveShadow = true; m.frustumCulled = false;
  recortables.push({ m, mat: m.instanceMatrix.array.slice(), col: m.instanceColor.array.slice(), n: lugares.length, largoZ });
  return m;
}

// ───────────────────────────── Figuras del mar ──────────────────────────────

/** Caracol en espiral. `r` radio, `alto` de la torre, `boca` abierta. */
function caracolCosta(T, r, alto, [c0, c1, dentro], { vueltas = 3.1, nu = 40, nv = 8, b = 0.03, boca = true } = {}) {
  const eje0 = (u) => { const k = Math.exp(-u * 2.5); return { k, a: u * vueltas * TAU, R: r * 0.52 * k, t: r * 0.56 * k + 0.004, y: r * 0.5 * k + (1 - k) * alto }; };
  T.rejilla(nu, nv, (u, v) => { const e = eje0(u), w = v * TAU, q = e.R + Math.cos(w) * e.t * (1 + (boca && u < 0.03 ? 0.18 : 0)), bulto = 1 + 0.07 * Math.cos(e.a * 4); return [Math.cos(e.a) * q * bulto, e.y + Math.sin(w) * e.t * 1.02, Math.sin(e.a) * q * bulto]; },
    (u, v, i) => (Math.sin(v * TAU * 2 + u * 5) > 0.55 ? c1 : i % 4 === 0 ? mezclaCosta(c0, c1, 0.4) : c0), { b, volteo: true });
  // Boca: labio abierto y garganta rosada.
  if (boca) T.en([r * 0.52, r * 0.5, 0], [0, 0, 0], 1, () => {
    const L = [[0.56, 0.05], [0.72, -0.16], [0.84, -0.3], [0.8, -0.34], [0.55, -0.14], [0.2, 0.1], [0, 0.16]];
    T.rejilla(14, 6, (u, v) => { const q = L[Math.round(v * 6)], w = u * TAU, o = 1 + (v > 0.2 && v < 0.6 ? 0.05 * Math.cos(w * 7) : 0); return [Math.cos(w) * q[0] * r * o * (Math.cos(w) > 0 ? 1.12 : 0.92), Math.sin(w) * q[0] * r * o, q[1] * r]; }, (u, v, i, j) => (j < 1 ? c0 : j < 3 ? c1 : mezclaCosta(dentro, '#c8443f', (j - 3) * 0.3)), { b, volteo: true });
  });
}
/** Estrella de cinco brazos, plana sobre la arena. */
function estrellaCosta(T, p, t, c, giro = 0, ag = 0) {
  T.en(p, [0, giro, 0], t, () => {
    T.rejilla(20, 3, (u, v) => { const a = -u * TAU, r = (1 - v) * (0.62 + 0.38 * Math.cos(a * 5)) + 0.0; return [Math.cos(a) * r, 0.02 + 0.24 * Math.sqrt(v) * (0.5 + 0.5 * (1 - v) + 0.2), Math.sin(a) * r]; }, (u, v) => mezclaCosta(c, '#ffe2b0', v * 0.5), { b: 0, ag, liso: true });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; for (const r of [0.3, 0.55]) T.poner('octa', '#fff0cf', { p: [Math.cos(a) * r, 0.19 - r * 0.1, -Math.sin(a) * r], s: 0.045, b: 0, ag }); }
  });
}
/** Concha de abanico con costillas. */
function abanicoCosta(T, p, t, c, giro, inclina = 0.25) {
  T.en(p, [inclina, giro, 0], t, () => {
    T.rejilla(12, 4, (u, v) => { const a = Math.PI * (0.06 + 0.88 * u), o = 0.5 + 0.5 * Math.cos(u * TAU * 6), r = v * (1 + o * 0.07); return [-Math.cos(a) * r, 0.04 + Math.sin(v * Math.PI * 0.86) * (0.26 + o * 0.05), 0.42 - Math.sin(a) * r * 0.95]; }, (u, v, i, j) => mezclaCosta(i % 2 ? c : mezclaCosta(c, '#fff4e2', 0.45), '#fff4e2', j === 3 ? 0.5 : 0), { b: 0, volteo: true });
    T.poner('caja', '#fff4e2', { p: [0, 0.05, 0.42], s: [0.42, 0.07, 0.14], b: 0 });
  });
}
/** Rama de coral. */
function coralCosta(T, az, c, { ag = 0, b = 0.018 } = {}) {
  const rama = (p, a, inc, l, r, n) => {
    const z = [p[0] + Math.cos(a) * Math.sin(inc) * l, p[1] + Math.cos(inc) * l, p[2] + Math.sin(a) * Math.sin(inc) * l], mm = [(p[0] + z[0]) / 2 + Math.cos(a) * 0.04, (p[1] + z[1]) / 2 - 0.02, (p[2] + z[2]) / 2 + Math.sin(a) * 0.04];
    T.tubo([p, mm, z], [r, r * 0.72], [c[0], c[1]], { lados: 5, b, ag });
    T.poner('ico', c[2], { p: z, s: r * 0.95, b: 0, ag });
    if (n) for (let i = 0; i < 2 + (az() < 0.4 ? 1 : 0); i++) rama(z, a + (i - 0.5) * 1.8 + az() * 0.5, inc * 0.55 + 0.35 + az() * 0.3, l * 0.7, r * 0.72, n - 1);
  };
  for (let i = 0; i < 3; i++) rama([0, -0.03, 0], i * 2.1 + az(), 0.45 + az() * 0.3, 0.3, 0.075, 1);
}
/** Roca de playa con algas en la base. */
function rocaCosta(T, p, s, tono, giro, { b = 0.03, alga = true } = {}) {
  T.en(p, [0, giro, 0], 1, () => {
    T.poner('piedra', [['#5f7466', '#d2b698'], ['#66756a', '#c5a890'], ['#5b6f68', '#dcc4a4']][tono % 3], { p: [0, s * 0.3, 0], s: [s * 0.95, s * 0.72, s * 0.8], b });
    T.poner('piedra', [['#5f7466', '#c4a78c'], ['#66756a', '#d4b99e'], ['#5b6f68', '#c0a58c']][tono % 3], { p: [s * 0.72, s * 0.12, s * 0.36], s: [s * 0.46, s * 0.4, s * 0.42], r: [0.4, 1, 0.2], b });
    if (alga) for (let i = 0; i < 5; i++) { const a = i * 1.3 + giro; T.poner('ico', i % 2 ? '#5d8f4a' : '#7fae52', { p: [Math.cos(a) * s * 0.82, s * 0.1, Math.sin(a) * s * 0.72], s: [s * 0.2, s * 0.09, s * 0.17], b: 0 }); }
  });
}

/** Casco de barco. Largo 2L sobre x, manga B, quilla en y=0. `col(s, u, i, j)`: s va de 0 (borda) a 1 (quilla). */
function cascoCosta(T, { L, B, alto, proa = 0.5, popa = 0.3, llena = 2.4, grueso = 0.08, dentro = '#b98552', b = 0.035, nu = 18, nv = 12 }, col) {
  const borda = (x) => alto + (x > 0 ? proa : popa) * x * x * Math.abs(x);
  const manga = (x) => B * Math.max(0.03, (1 - Math.max(0, x) ** llena) * (x < 0 ? 1 - 0.32 * x * x : 1));
  const f = (k) => (u, v) => {
    const x = u * 2 - 1, s = v * 2 - 1, a = Math.abs(s), quilla = 0.42 * alto * Math.max(0, x) ** 3 + 0.12 * alto * Math.max(0, -x) ** 3;
    return [x * L * k, quilla + (borda(x) - quilla) * a ** 1.7 + (1 - k) * alto * 1.6 * (1 - a), Math.sign(s) * manga(x) * a ** 0.62 * k];
  };
  T.rejilla(nu, nv, f(1), (u, v, i, j) => col(1 - Math.abs(v * 2 - 1), u, i, j), { b });
  T.rejilla(nu, nv, f(1 - grueso / B), (u, v, i) => mezclaCosta(dentro, '#6d4630', 0.15 + (i % 3) * 0.16), { b: 0, volteo: true });
  // Espejo de popa y borda.
  const c = col(0.05, 0, 0, 0);
  T.rejilla(1, 6, (u, v) => { const p = f(1)(0, v), q = [p[0], borda(-1), p[2]]; return u ? q : p; }, () => mezclaCosta(c, '#5a3a2a', 0.2), { b: 0 });
  for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 12; i++) { const x = (i / 12) * 2 - 1; pts.push([x * L, borda(x) + 0.01, s * manga(x)]); } T.tubo(pts, grueso * 0.75, '#fff1d8', { lados: 5, b: 0.012 }); }
  return { borda, manga };
}

function barcaCosta(T, az, tono) {
  const [a, f, r] = [['#1f8fb4', '#ffd35c', '#fff4df'], ['#e8604a', '#fff4df', '#2f9f96'], ['#f2b632', '#2476a8', '#fff4df']][tono % 3];
  T.en([0, 0.02, 0], [0.16, 0, 0.04], 1, () => {
    const { borda } = cascoCosta(T, { L: 1.55, B: 0.62, alto: 0.62, proa: 0.42, popa: 0.1 }, (s) => (s < 0.17 ? f : s < 0.34 ? r : s < 0.8 ? a : '#8c3f33'));
    for (const x of [-0.8, -0.1, 0.6]) T.caja([x, 0.46, 0], [0.24, 0.05, 1.04 - Math.max(0, x) * 0.45], '#d9a566', { b: 0.014 });
    T.palo([-1.1, 0.62, 0.32], [0.9, 0.74, 0.5], 0.03, '#c98f52'); T.poner('caja', r, { p: [1.05, 0.75, 0.52], s: [0.42, 0.035, 0.16], r: [0, -0.1, 0.06], b: 0.012 });
    for (let i = 0; i < 5; i++) T.poner('toro', i % 2 ? '#f3e2bb' : '#dcc288', { p: [-0.45, 0.5 + i * 0.03, -0.05], s: [0.22, 0.22, 0.14], r: [Math.PI / 2, 0, i], b: 0 });
    T.poner('ico', '#ff7a4d', { p: [0.25, 0.55, 0.12], s: 0.11 }); T.poner('ico', '#ffe07a', { p: [0.36, 0.53, -0.08], s: 0.1 });
    T.poner('cil', '#fff4df', { p: [1.12, borda(0.8) - 0.17, 0.32], s: [0.085, 0.03, 0.085], r: [1.3, 0, -0.5], b: 0 });
    T.poner('cil', '#29363f', { p: [1.13, borda(0.8) - 0.17, 0.335], s: [0.045, 0.03, 0.045], r: [1.3, 0, -0.5], b: 0 });
  });
  for (const s of [-1, 1]) T.palo([s * 0.7, 0.05, 0.72], [s * 0.66, 0.4, 0.5], 0.05, '#8a5f3d');
}

/** Tiras de palma en capas sobre un techo. `f(u, k)` da el punto en la capa k (0 arriba). */
function palmaTecho(T, az, f, nu, capas, largo = 0.34) {
  for (let k = 0; k < capas; k++) for (let i = 0; i < nu; i++) {
    const u = (i + 0.5 + (k % 2) * 0.4) / nu, a = f(u, k / capas), z = f(u + (az() - 0.5) * 0.03, Math.min(1.12, (k + 1.45) / capas + az() * 0.05));
    const t = az();
    T.hoja([a[0], a[1] + 0.07, a[2]], [z[0], z[1] + 0.03, z[2]], largo, [z[0] - a[0], 0.9, z[2] - a[2]], mezclaCosta('#b98a4a', '#d9ac62', t), mezclaCosta('#e8c67c', '#fbe6ac', t), k === capas - 1 ? 0.35 : 0);
  }
}

/** Casita de pescador. Frente hacia +z; choque de 3.8 × 3. */
function casitaCosta(T, az, tono) {
  const [muro, claro, puerta, ribete] = [['#2f7fc0', '#5fa6d8', '#ffd05a', '#fff6e2'], ['#f6bf3f', '#ffd978', '#1f8f94', '#fff6e2'], ['#ee6f59', '#ff9880', '#2a6fae', '#fff6e2']][tono % 3];
  const w = 3.3, d = 2.4, h = 2.05, f = d / 2;
  // Tarima sobre pilotes y paredes de tablas.
  T.caja([0, 0.14, 0.12], [w + 0.4, 0.14, d + 0.55], '#c08d58', { b: 0.03 });
  T.caja([0, 0.2 + h / 2, 0], [w, h, d], muro, { b: 0.035 });
  for (let i = 0; i < 11; i++) { const x = -w / 2 + (w / 11) * (i + 0.5); T.caja([x, 0.2 + h / 2, f + 0.02], [w / 11 - 0.03, h - 0.04, 0.05], az() < 0.4 ? claro : az() < 0.3 ? mezclaCosta(muro, '#fff0d0', 0.45) : muro, { b: 0 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) T.caja([s * (w / 2 + 0.02), 0.2 + h / 2, -f + (d / 6) * (i + 0.5)], [0.05, h - 0.04, d / 6 - 0.03], i % 2 ? claro : muro, { b: 0 });
  for (const s of [-1, 1]) T.caja([s * (w / 2), 0.2 + h / 2, f], [0.16, h, 0.16], ribete, { b: 0.012 });
  T.caja([0, 0.3, f + 0.05], [w + 0.05, 0.16, 0.06], ribete, { b: 0 });
  const lado = tono % 2 ? -1 : 1, px = lado * 0.85;
  T.caja([px, 1.02, f + 0.07], [0.95, 1.62, 0.08], ribete, { b: 0.012 }); T.caja([px, 1, f + 0.12], [0.74, 1.5, 0.07], puerta, { b: 0 });
  for (const y of [0.55, 1.05, 1.5]) T.caja([px, y, f + 0.165], [0.6, 0.05, 0.02], mezclaCosta(puerta, '#40281c', 0.3), { b: 0 });
  T.poner('cil', '#bfeaf0', { p: [px, 1.36, f + 0.17], s: [0.15, 0.03, 0.15], r: [Math.PI / 2, 0, 0], b: 0.018 }); T.esf([px - 0.27, 0.98, f + 0.19], 0.045, '#ffe08a', { b: 0 });
  T.caja([px, 0.12, f + 0.55], [1.1, 0.12, 0.4], '#d9a566', { b: 0.018 });
  // Ventana con contraventanas y jardinera de flores.
  const vx = -lado * 0.72;
  T.caja([vx, 1.32, f + 0.07], [0.94, 0.88, 0.08], ribete, { b: 0.012 }); T.caja([vx, 1.32, f + 0.1], [0.72, 0.68, 0.06], ['#3c8fa6', '#a8e4e6'], { b: 0 });
  T.caja([vx, 1.32, f + 0.14], [0.05, 0.68, 0.03], ribete, { b: 0 }); T.caja([vx, 1.35, f + 0.14], [0.72, 0.05, 0.03], ribete, { b: 0 });
  for (const s of [-1, 1]) T.poner('caja', puerta, { p: [vx + s * 0.6, 1.32, f + 0.13], s: [0.3, 0.86, 0.05], r: [0, -s * 0.35, 0], b: 0.012 });
  T.caja([vx, 0.84, f + 0.2], [0.98, 0.17, 0.22], '#a86a40', { b: 0.016 });
  for (let i = 0; i < 16; i++) T.poner('ico', i < 6 ? '#4f9a4a' : ['#ff6f7f', '#fff3df', '#ffb03a'][i % 3], { p: [vx + (az() - 0.5) * 0.92, 0.95 + az() * 0.13, f + 0.2 + (az() - 0.5) * 0.2], s: i < 6 ? 0.12 : 0.065, b: 0 });
  // Techo: palma o tejamanil de colores.
  const alza = 1.0, tw = w / 2 + 0.32, td = f + 0.5, y0 = 0.2 + h - 0.12;
  for (const s of [-1, 1]) T.rejilla(1, 1, (u, v) => [(u * 2 - 1) * tw * s, y0 + alza * v, s * td * (1 - v)], () => (tono % 3 === 1 ? '#8c3f33' : '#9b7040'), { b: 0.045 });
  for (const s of [-1, 1]) T.rejilla(1, 1, (u, v) => [s * (w / 2), y0 + (alza - 0.05) * v * (u ? 1 : 1), (u * 2 - 1) * -s * (f + 0.1) * (1 - v)], () => muro, { b: 0 });
  if (tono % 3 === 1) {
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) for (let i = 0; i < 9; i++) { const v = (k + 0.5) / 5, x = -tw + ((i + 0.5 + (k % 2) * 0.35) / 9.35) * tw * 2; T.poner('caja', ['#e07a4e', '#cf6242', '#ee9360'][Math.floor(az() * 3)], { p: [x, y0 + alza * (1 - v) + 0.06, s * td * v], s: [tw * 0.205, 0.06, 0.36], r: [s * Math.atan2(alza, td), 0, 0], b: 0 }); }
    T.caja([0, y0 + alza + 0.07, 0], [tw * 2 + 0.1, 0.12, 0.2], '#fff1d8', { b: 0.02 });
  } else {
    for (const s of [-1, 1]) palmaTecho(T, az, (u, k) => [(u * 2 - 1) * (tw + 0.05), y0 + alza * (1 - k) + 0.03, s * td * k], 22, 6, 0.3);
    T.poner('cil', '#cfa45c', { p: [0, y0 + alza + 0.06, 0], s: [0.13, tw * 2 + 0.16, 0.13], r: [0, 0, Math.PI / 2], b: 0.02 });
    for (const x of [-1.2, 0, 1.2]) T.poner('toro', '#8a5f3d', { p: [x, y0 + alza + 0.06, 0], s: [0.15, 0.15, 0.14], r: [0, Math.PI / 2, 0], b: 0 });
  }
  // Boyas, remo y salvavidas en la fachada.
  T.palo([-lado * (w / 2 + 0.16), 0.15, f + 0.1], [-lado * (w / 2 + 0.02), 1.9, f + 0.12], 0.035, '#d9a566'); T.poner('caja', '#fff4df', { p: [-lado * (w / 2 + 0.01), 1.92, f + 0.13], s: [0.2, 0.46, 0.04], r: [0, 0, lado * 0.08], b: 0.012 });
  const bx = lado * (w / 2 - 0.13);
  for (let i = 0; i < 3; i++) { T.palo([bx, 1.95, f + 0.12], [bx + (i - 1) * 0.1, 1.5 - i * 0.24, f + 0.16], 0.012, '#6d4630', { b: 0 }); T.poner('esf', ['#ff7a4d', '#fff4df', '#2f9f96'][i], { p: [bx + (i - 1) * 0.1, 1.42 - i * 0.24, f + 0.18], s: [0.095, 0.12, 0.095], b: 0.012 }); }
  T.poner('toro', '#fff4df', { p: [lado * 0.12, 1.62, f + 0.14], s: [0.2, 0.2, 0.28], b: 0.012 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; T.poner('caja', '#e8604a', { p: [lado * 0.12 + Math.cos(a) * 0.2, 1.62 + Math.sin(a) * 0.2, f + 0.14], s: [0.1, 0.1, 0.14], r: [0, 0, a], b: 0 }); }
}

/** Palapa: poste, techo de palma en capas y mesa con comida. */
function palapaCosta(T, az) {
  T.palo([0, 0, 0], [0.05, 2.9, 0], 0.11, '#a87547', { base: 'cil' });
  T.torno([[1.95, 2.18], [1.3, 2.62], [0.6, 3], [0.05, 3.3]], 14, () => '#8c6236', { b: 0.04 });
  T.torno([[1.95, 2.18], [0.05, 2.75]], 14, () => '#7d5530', { b: 0, volteo: true });
  palmaTecho(T, az, (u, k) => { const a = u * TAU, r = 0.12 + 2.02 * k; return [Math.cos(a) * r, 3.32 - 1.16 * k ** 1.15, Math.sin(a) * r]; }, 30, 6, 0.38);
  T.poner('cono', ['#cfa45c', '#fbe6ac'], { p: [0.05, 3.42, 0], s: [0.24, 0.42, 0.24] });
  T.poner('cilG', ['#a87547', '#e2b173'], { p: [0, 0.78, 0], s: [0.86, 0.08, 0.86] });
  for (const [a, c] of [[0.5, '#e8604a'], [2.6, '#2f9f96'], [4.6, '#ffd05a']]) { const x = Math.cos(a) * 1.25, z = Math.sin(a) * 1.25; T.cil([x, 0.44, z], 0.24, 0.1, c); for (let i = 0; i < 3; i++) { const q = i * 2.1 + a; T.palo([x + Math.cos(q) * 0.2, 0, z + Math.sin(q) * 0.2], [x + Math.cos(q) * 0.1, 0.4, z + Math.sin(q) * 0.1], 0.03, '#8a5f3d', { b: 0 }); } }
  // Coco con popote, pescado asado y limones.
  T.poner('esf', ['#4f7f36', '#8fbf4e'], { p: [0.45, 0.96, 0.3], s: 0.16 }); T.cil([0.45, 1.08, 0.3], 0.1, 0.05, '#fff4df', { b: 0 }); T.palo([0.47, 1.05, 0.3], [0.58, 1.32, 0.3], 0.015, '#e8604a', { b: 0 });
  T.poner('cilG', '#fff4df', { p: [-0.32, 0.84, 0.38], s: [0.3, 0.03, 0.22], b: 0.012 }); T.poner('esf', ['#c9793f', '#f2a85c'], { p: [-0.34, 0.89, 0.38], s: [0.2, 0.05, 0.09], b: 0.01 }); T.poner('cono5', '#d98a4a', { p: [-0.12, 0.89, 0.38], s: [0.08, 0.12, 0.03], r: [0, 0, 1.57], b: 0 });
  for (const [x, z] of [[-0.05, 0.6], [0.1, 0.55]]) T.poner('ico', '#a8d048', { p: [x, 0.86, z], s: 0.06, b: 0 });
  T.poner('cil', '#2a7fae', { p: [-0.35, 0.93, -0.35], s: [0.11, 0.24, 0.11] });
}

function redesCosta(T, az) {
  // Red puesta a secar entre dos palos.
  T.palo([-1.15, 0, 0], [-1.05, 1.65, -0.05], 0.06, '#a87547', { base: 'cil' }); T.palo([1.15, 0, 0], [1.05, 1.6, 0.05], 0.06, '#a87547', { base: 'cil' });
  const f = (u, v) => { const x = (u - 0.5) * 2.1, c = 0.28 * Math.sin(u * Math.PI); return [x, lerp(1.5 - c, 0.1 + 0.25 * Math.cos(u * 9), v), 0.25 * v * Math.sin(u * 6) + v * 0.18]; };
  for (let i = 0; i <= 12; i++) { const pts = []; for (let k = 0; k <= 4; k++) pts.push(f(clamp(i / 12 + (k % 2) * 0.035, 0, 1), k / 4)); T.tubo(pts, 0.014, '#2f8f94', { lados: 3, b: 0, me: [0.1, 0.8] }); }
  for (let k = 0; k <= 5; k++) { const pts = []; for (let i = 0; i <= 10; i++) pts.push(f(i / 10, k / 5)); T.tubo(pts, k ? 0.014 : 0.03, k ? '#3fa6a4' : '#f3e2bb', { lados: 3, b: 0, me: k * 0.15 }); }
  for (let i = 0; i < 6; i++) { const p = f((i + 0.5) / 6, 0); T.poner('esf', i % 2 ? '#fff4df' : '#ff7a4d', { p, s: [0.11, 0.085, 0.085], b: 0.012 }); }
  for (let i = 0; i < 3; i++) T.poner('ico', ['#ff7a4d', '#ffe07a', '#fff4df'][i], { p: [-0.7 + i * 0.22, 0.09, 0.62 + (i % 2) * 0.12], s: 0.1, b: 0.012 });
}

function fogataCosta(T) {
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; T.poner('piedra', ['#8a7a70', i % 2 ? '#d8c4ae' : '#bfa894'], { p: [Math.cos(a) * 0.56, 0.08, Math.sin(a) * 0.56], s: [0.17, 0.13, 0.15], r: [a, a * 2, 0], b: 0.018 }); }
  T.poner('cil', '#4a3a36', { p: [0, 0.02, 0], s: [0.46, 0.04, 0.46], b: 0 });
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; T.palo([Math.cos(a) * 0.42, 0.06, Math.sin(a) * 0.42], [-Math.cos(a) * 0.06, 0.42, -Math.sin(a) * 0.06], 0.07, ['#8a5a3a', '#3a2620'], { b: 0.014 }); }
  for (const a of [2.5, 3.6]) { const x = Math.cos(a), z = Math.sin(a); T.palo([x * 0.78, 0, z * 0.78], [x * 0.2, 0.86, z * 0.2], 0.02, '#8a5f3d', { b: 0 }); T.poner('esf', ['#f0a83a', '#ffd95e'], { p: [x * 0.27, 0.76, z * 0.27], s: [0.075, 0.19, 0.075], b: 0.012 }); }
  T.poner('cil', '#a87547', { p: [-0.3, 0.17, -1.35], s: [0.2, 1.5, 0.2], r: [0, 0.2, Math.PI / 2] }); for (const x of [-1.05, 0.46]) T.poner('cil', '#f0cf98', { p: [x, 0.17, -1.35 - (x + 0.3) * 0.2], s: [0.17, 0.03, 0.17], r: [0, 0.2, Math.PI / 2], b: 0 });
}

function castilloCosta(T, az) {
  const A = ['#d79a5c', '#ffdf9f'], B = ['#c98a50', '#f6cc86'];
  T.torno([[1.02, 0], [0.86, 0.17], [0, 0.18]], 18, (u, v, i) => (i % 2 ? '#eebc78' : '#e6b06a'), { b: 0.02 });
  const torre = (x, z, r, h, bandera) => {
    T.poner('cil', A, { p: [x, 0.15 + h / 2, z], s: [r, h, r] }); T.poner('cil', B, { p: [x, 0.17 + h, z], s: [r * 1.18, 0.12, r * 1.18], b: 0.016 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; T.caja([x + Math.cos(a) * r, 0.28 + h, z + Math.sin(a) * r], r * 0.36, '#ffe3a8', { b: 0 }); }
    if (bandera) { T.palo([x, 0.2 + h, z], [x, 0.85 + h, z], 0.018, '#8a5f3d', { b: 0 }); T.hoja([x, 0.74 + h, z], [x + 0.42, 0.7 + h, z + 0.04], 0.3, [0, 0.5, 1], bandera, bandera, 1.2, [0, 1, 0]); }
    else T.poner('cono', ['#e6a45e', '#ffe9b8'], { p: [x, 0.42 + h, z], s: [r * 0.95, 0.42, r * 0.95] });
  };
  torre(0, -0.1, 0.27, 0.78, '#e8604a'); for (const [x, z, h] of [[-0.55, 0.3, 0.42], [0.55, 0.3, 0.42], [-0.46, -0.45, 0.5], [0.5, -0.42, 0.5]]) torre(x, z, 0.17, h, null);
  T.caja([0, 0.3, 0.34], [1, 0.3, 0.14], A, { b: 0.016 }); T.poner('cil', '#8a5534', { p: [0, 0.24, 0.42], s: [0.12, 0.03, 0.16], r: [Math.PI / 2, 0, 0], b: 0 });
  for (const x of [-0.3, 0.3]) abanicoCosta(T, [x, 0.38, 0.43], 0.12, '#ff9d84', 0, 1.2);
  estrellaCosta(T, [0, 0.62, 0.18], 0.16, '#ff8a5a', 0.3);
  T.en([1.15, 0, 0.62], [0, 0, 0], 1, () => { T.poner('cil', ['#1f7fae', '#3fb3d8'], { p: [0, 0.18, 0], s: [0.2, 0.34, 0.2] }); T.torno([[0.2, 0.35], [0.24, 0.35], [0.24, 0.4], [0.2, 0.4]], 10, () => '#fff4df', { b: 0 }); T.tubo([[-0.2, 0.36, 0], [-0.12, 0.56, 0], [0.12, 0.56, 0], [0.2, 0.36, 0]], 0.018, '#fff4df', { lados: 4, b: 0 }); T.palo([0.2, 0.3, 0.16], [0.5, 0.02, 0.4], 0.025, '#ffd05a'); T.poner('caja', '#ffd05a', { p: [0.55, 0.04, 0.45], s: [0.2, 0.03, 0.18], r: [0, -0.8, 0], b: 0.01 }); });
  if (az() > 2) return;
  T.poner('caja', '#c98a50', { p: [0, 0.03, 1], s: [0.5, 0.03, 0.4], b: 0 });
}

/** El faro: torre a rayas en espiral coronada por un caracol gigante. */
function faroCosta(T, az) {
  for (let i = 0; i < 17; i++) { const a = (i / 17) * TAU, r = 1.95 + az() * 0.3, s = 0.42 + az() * 0.36; if (Math.abs(a - Math.PI / 2) < 0.42) continue; T.poner('piedra', ['#6c7f76', ['#d8bfa2', '#c9ae94', '#e6d0b2'][i % 3]], { p: [Math.cos(a) * r, s * 0.24, Math.sin(a) * r], s: [s, s * 0.72, s * 0.86], r: [0, a * 3, 0.1], b: 0.03 }); }
  // Zócalo de azulejo y torre.
  T.torno([[1.85, 0], [1.8, 0.62], [1.68, 0.7], [1.62, 0.7]], 24, (u, v, i, j) => (j ? '#fff3dc' : i % 2 ? '#2a78b4' : '#f7f0dc'), { b: 0.04 });
  for (let i = 0; i < 12; i++) { const a = -(i + 0.5) / 12 * TAU - TAU / 48 * 1; T.poner('octa', '#ffc64a', { p: [Math.cos(a) * 1.84, 0.33, Math.sin(a) * 1.84], s: [0.09, 0.13, 0.09], b: 0 }); }
  const H = 4.9, R = (k) => 1.5 - 0.62 * k + 0.16 * (1 - k) ** 4;
  const n = 32, filas = 16;
  T.rejilla(n, filas, (u, v) => { const a = -(u + v * 0.5) * TAU, r = R(v); return [Math.cos(a) * r, 0.7 + H * v, Math.sin(a) * r]; }, (u, v, i) => { const s = Math.floor(i / 4) % 2; return mezclaCosta(s ? '#e94f41' : '#fff6e4', s ? '#ff7a5c' : '#ffffff', v); }, { b: 0.045 });
  // Puerta azul con arco, escalones y farolitos.
  T.en([0, 0, 1.5], [0, 0, 0], 1, () => {
    T.caja([0, 0.95, 0.06], [1.12, 1.6, 0.5], '#fff3dc', { b: 0.025 }); T.poner('cilG', '#fff3dc', { p: [0, 1.75, 0.06], s: [0.56, 0.5, 0.56], r: [Math.PI / 2, 0, 0], b: 0.025 });
    T.caja([0, 0.95, 0.32], [0.78, 1.5, 0.06], ['#1c5f95', '#2f86c4'], { b: 0 }); T.poner('cilG', '#2f86c4', { p: [0, 1.7, 0.32], s: [0.39, 0.06, 0.39], r: [Math.PI / 2, 0, 0], b: 0 });
    for (const x of [-0.2, 0, 0.2]) T.caja([x, 1.05, 0.355], [0.03, 1.5, 0.02], '#164f7e', { b: 0 });
    T.esf([0.26, 1, 0.38], 0.05, '#ffc64a', { b: 0 }); abanicoCosta(T, [0, 1.7, 0.46], 0.22, '#ffb09a', 0, 1.35);
    for (let i = 0; i < 3; i++) T.caja([0, 0.08 + i * 0.09, 0.95 - i * 0.24], [1.5 - i * 0.16, 0.16 + i * 0.12, 0.3], ['#d9b48f', '#f3dcb8'], { b: 0.02 });
    for (const s of [-1, 1]) { T.poner('cil', ['#c5623c', '#e88a5a'], { p: [s * 0.95, 0.2, 0.62], s: [0.2, 0.36, 0.2] }); for (let i = 0; i < 15; i++) T.poner('ico', i < 5 ? '#4f9a4a' : i % 2 ? '#ff6f7f' : '#ffd05a', { p: [s * 0.95 + (az() - 0.5) * 0.42, 0.48 + az() * 0.26, 0.62 + (az() - 0.5) * 0.4], s: i < 5 ? 0.15 : 0.075, b: 0 }); }
  });
  // Ventanas que suben en espiral.
  for (const [k, a] of [[0.36, 1.05], [0.52, 1.95], [0.7, 1.4], [0.86, 2.2]]) T.en([Math.cos(a) * (R(k) + 0.01), 0.7 + H * k, Math.sin(a) * (R(k) + 0.01)], [0, Math.PI / 2 - a, 0], 1, () => { T.caja([0, 0, 0], [0.46, 0.62, 0.14], '#ffd05a', { b: 0.02 }); T.poner('cil', '#ffd05a', { p: [0, 0.3, 0], s: [0.23, 0.14, 0.23], r: [Math.PI / 2, 0, 0], b: 0.02 }); T.caja([0, 0.03, 0.05], [0.28, 0.5, 0.08], ['#1f6f8f', '#9fe2e6'], { b: 0 }); T.caja([0, -0.36, 0.1], [0.56, 0.1, 0.22], '#fff3dc', { b: 0.014 }); });
  // Balcón con barandal.
  const y = 0.7 + H;
  T.torno([[0.9, y - 0.35], [1.42, y - 0.02], [1.45, y + 0.12], [0, y + 0.12]], 20, (u, v, i, j) => (j === 1 ? '#ffd05a' : j ? '#d9a566' : '#fff3dc'), { b: 0.035 });
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; T.palo([Math.cos(a) * 1.35, y + 0.1, Math.sin(a) * 1.35], [Math.cos(a) * 1.35, y + 0.62, Math.sin(a) * 1.35], 0.025, '#fff6e4', { b: 0 }); }
  for (const [h, g, c] of [[0.64, 0.055, '#2a78b4'], [0.38, 0.03, '#fff6e4']]) { const pts = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU; pts.push([Math.cos(a) * 1.35, y + h, Math.sin(a) * 1.35]); } T.tubo(pts, g, c, { lados: 5, b: 0.016 }); }
  // Linterna: columnas, cornisa y el caracol.
  T.poner('cilG', ['#1c5f95', '#2f86c4'], { p: [0, y + 0.24, 0], s: [0.78, 0.26, 0.78], b: 0.02 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; T.palo([Math.cos(a) * 0.72, y + 0.3, Math.sin(a) * 0.72], [Math.cos(a) * 0.72, y + 1.5, Math.sin(a) * 0.72], 0.04, '#ffd05a', { b: 0.012 }); }
  T.torno([[0.7, y + 1.45], [1.02, y + 1.5], [1.0, y + 1.64], [0, y + 1.68]], 20, (u, v, i, j) => (j === 2 ? '#fff3dc' : '#2a78b4'), { b: 0.03 });
  T.en([0, y + 1.36, 0], [0, 2.2, 0], 1, () => caracolCosta(T, 1.32, 2.3, ['#ff8f7c', '#fff3df', '#ffd0b8'], { vueltas: 3.2, nu: 60, nv: 10, b: 0.035, boca: false }));
  T.esf([0, y + 3.85, 0], 0.15, '#ffd05a');
}

/** El Barco Dormido: galeón varado, recargado de lado y lleno de plantas. */
function barcoCosta(T, az) {
  const L = 4.7, B = 1.75, mad = ['#a8683e', '#96593a', '#b87a4a', '#8c5236'];
  T.en([0.1, -0.12, -0.1], [0.2, 0, 0.035], 1, () => {
    const { borda, manga } = cascoCosta(T, { L, B, alto: 1.95, proa: 0.85, popa: 0.75, llena: 2.6, grueso: 0.13, dentro: '#a8764a', b: 0.05, nu: 30, nv: 20 }, (s, u, i, j) => (s < 0.12 ? '#ffd05a' : s < 0.22 ? '#2b7f8c' : s < 0.31 ? '#fff0d2' : s > 0.78 ? '#5d7a4e' : mad[(i * 7 + j * 3) % 4]));
    // Cubierta de tablas.
    T.rejilla(16, 9, (u, v) => { const x = (u * 2 - 1) * 0.93; return [x * L, 1.42 + 0.55 * Math.max(0, x) ** 3 + 0.3 * Math.max(0, -x) ** 3, -(v * 2 - 1) * manga(x) * 0.93]; }, (u, v, i, j) => ['#d0a06a', '#bf8d58', '#dcb07a'][(i * 5 + j * 2 + (i % 3)) % 3], { b: 0 });
    // Cámara de popa con puerta y ventanas, y su techo con barandal.
    T.caja([-3.35, 2.1, 0], [1.75, 1.35, 2.5], ['#7d4a34', '#a8683e'], { b: 0.04 }); T.caja([-3.35, 2.82, 0], [2, 0.13, 2.75], '#ffd05a', { b: 0.025 }); for (let i = 0; i < 8; i++) T.caja([-3.35, 2.9, -1.15 + i * 0.33], [1.84, 0.03, 0.3], i % 3 ? '#cf9c66' : '#b98654', { b: 0 });
    for (const z of [-0.75, 0.1, 0.8]) { T.caja([-2.46, 2.1, z], [0.06, 0.9, 0.5], z === 0.1 ? '#2b7f8c' : '#fff0d2', { b: 0 }); if (z !== 0.1) T.caja([-2.43, 2.15, z], [0.06, 0.55, 0.34], ['#2b7f8c', '#8fe0dc'], { b: 0 }); }
    for (const x of [-3.75, -3]) { T.caja([x, 2.15, 1.27], [0.46, 0.56, 0.06], '#fff0d2', { b: 0.012 }); T.caja([x, 2.15, 1.3], [0.3, 0.4, 0.05], ['#e8a03a', '#ffe08a'], { b: 0 }); }
    for (let i = 0; i < 6; i++) for (const z of [-1.28, 1.28]) T.palo([-4.2 + i * 0.35, 2.85, z], [-4.2 + i * 0.35, 3.25, z], 0.035, '#fff0d2', { b: 0 });
    for (const z of [-1.28, 1.28]) T.caja([-3.35, 3.28, z], [1.95, 0.08, 0.1], '#2b7f8c', { b: 0.014 });
    for (let i = 0; i < 9; i++) { const x = -1.9 + i * 0.62, k = x / L; for (const s of [-1, 1]) T.palo([x, borda(k) - 0.02, s * manga(k)], [x, borda(k) + 0.32, s * manga(k)], 0.035, '#fff0d2', { b: 0 }); }
    for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 9; i++) { const x = -2 + i * 0.62, k = x / L; pts.push([x, borda(k) + 0.33, s * manga(k)]); } T.tubo(pts, 0.05, '#2b7f8c', { lados: 5, b: 0.014 }); }
    // Mástil, cofa, verga y vela remendada.
    T.palo([0.35, 1.2, 0], [0.15, 6.5, 0], 0.15, ['#7d4a34', '#b87a4a'], { base: 'cil', b: 0.03 }); T.poner('cil', '#96593a', { p: [0.17, 5.5, 0], s: [0.42, 0.34, 0.42] }); T.poner('cil', '#ffd05a', { p: [0.17, 5.68, 0], s: [0.46, 0.07, 0.46], b: 0 });
    T.palo([-1.55, 5.05, 0.2], [2, 4.85, 0.2], 0.075, '#96593a', { base: 'cil' });
    const vela = (u, v) => { const x = -1.45 + 3.3 * u, h = 5 - 0.2 * u - v * (2.5 + 0.2 * Math.sin(u * 7)); return [x + (v * v) * 0.12, h, 0.25 + Math.sin(v * Math.PI * 0.82) * 0.62 * (0.6 + 0.4 * Math.sin(u * Math.PI)) + 0.06 * Math.sin(u * 14)]; };
    const parches = { '2,2': '#ff8a6a', '3,2': '#ff8a6a', '2,3': '#ff8a6a', '3,3': '#ff8a6a', '8,1': '#5fc0c4', '9,1': '#5fc0c4', '8,2': '#5fc0c4', '9,2': '#5fc0c4', '6,5': '#ffd05a', '7,5': '#ffd05a', '6,6': '#ffd05a', '7,6': '#ffd05a', '1,6': '#8fc46a', '10,5': '#f7a93c', '10,6': '#f7a93c' };
    T.rejilla(12, 8, (u, v) => vela(u, 1 - v), (u, v, i, j) => parches[`${i},${7 - j}`] || (i % 3 === 0 ? '#f0dcb4' : '#fff4dc'), { b: 0.02, me: (u, v) => (1 - v) * 1.1 });
    for (const [x, z] of [[-3.6, 1.2], [-3.6, -1.2], [4, 0]]) T.palo([0.17, 5.9, 0], [x, x > 0 ? 3.1 : 3.3, z], 0.018, '#6d4630', { b: 0 });
    T.palo([4.1, 2.75, 0], [6, 3.7, 0], 0.1, '#96593a', { base: 'cil' });
    T.hoja([0.15, 6.45, 0], [-0.95, 6.3, 0.15], 0.42, [0, 0.6, 1], '#e8604a', '#ff8a6a', 1.6, [0, 1, 0]);
    // Mascarón: un caracol dorado en la proa.
    T.en([4.55, 2.55, 0], [0, 0, -1.1], 1, () => caracolCosta(T, 0.36, 0.72, ['#ffd05a', '#fff0b8', '#ffb03a'], { nu: 26, nv: 6, b: 0.022, boca: false }));
    // Rumbo en el casco: tablas rotas, ojos de buey, ancla y percebes.
    for (const x of [-1.9, -0.8, 0.4, 2.7]) { const k = x / L, z = manga(k); T.poner('toro', '#ffd05a', { p: [x, 1.28, z * 0.9], s: [0.2, 0.2, 0.22], r: [0.35, 0, 0], b: 0.014 }); T.poner('cil', ['#235f74', '#7fd0d4'], { p: [x, 1.28, z * 0.9], s: [0.17, 0.05, 0.17], r: [Math.PI / 2 + 0.35, 0, 0], b: 0 }); }
    T.poner('esf', '#2c1f22', { p: [1.55, 0.92, 1.32], s: [0.62, 0.44, 0.16], r: [0.35, 0, 0], b: 0 });
    for (const [x, y, g, c] of [[1.15, 1.22, 0.25, 0], [1.7, 1.28, -0.12, 1], [1.95, 0.7, 0.5, 2], [1.2, 0.62, -0.4, 3]]) T.poner('caja', mad[c], { p: [x, y, 1.5], s: [0.75, 0.13, 0.06], r: [0.35, 0, g], b: 0.014 });
    // Musgo, flores y pasto que crecen en la madera.
    for (let i = 0; i < 46; i++) { const x = -4.1 + az() * 8, k = x / L, s = az() < 0.72 ? 1 : -1, z = s * manga(k) * (0.96 + az() * 0.06), cae = az() * 0.6; T.poner('ico', ['#5d8f4a', '#7fae52', '#48803f'][i % 3], { p: [x, borda(k) - cae + 0.03, z * (1 - cae * 0.06) + s * 0.03], s: [0.2 + az() * 0.16, 0.1 + cae * 0.12, 0.13], b: 0 }); }
    const flores = (x, y, z, n, t) => { for (let i = 0; i < n; i++) { const a = az() * TAU, r = Math.sqrt(az()) * 0.62; T.poner('ico', i < n * 0.42 ? (i % 2 ? '#4f9a4a' : '#7ab84e') : t[i % t.length], { p: [x + Math.cos(a) * r, y + (0.4 - r * r) * 0.45 + az() * 0.08, z + Math.sin(a) * r * 0.65], s: i < n * 0.42 ? 0.17 : 0.085, r: [a, a, 0], b: 0 }); } };
    flores(-1.4, 1.6, 0.6, 34, ['#ff6f7f', '#ffd0c4']); flores(1.9, 1.62, 0.35, 34, ['#ffd05a', '#fff4df']); flores(3.35, 2.02, 0.1, 24, ['#ff8a5a', '#ffe07a']); flores(-3.2, 2.95, 0.5, 26, ['#ff6f7f', '#fff4df']); flores(1.5, 0.75, 1.42, 20, ['#fff4df', '#ffd05a']);
    for (let i = 0; i < 5; i++) { const x = 0.8 + i * 0.42; T.tubo([[x, borda(x / L) + 0.05, manga(x / L)], [x + 0.05, 1.5, manga(x / L) + 0.1], [x, 0.95 - (i % 2) * 0.3, manga(x / L) * 0.94]], 0.03, '#5d8f4a', { lados: 4, b: 0, me: [0, 0.4] }); }
    T.caja([1.2, 1.72, -0.65], [0.7, 0.5, 0.55], ['#7d4a34', '#b87a4a'], { b: 0.022 }); T.caja([1.2, 1.76, -0.36], [0.74, 0.08, 0.04], '#ffd05a', { b: 0 });
  });
  // Arena que se amontona contra el casco y ancla tirada.
  for (const [x, z, s] of [[-3, 1.35, 1.2], [0.4, 1.75, 1.5], [3.3, 1.1, 1], [-1.4, 1.55, 1]]) T.poner('esf', ['#e2ad68', '#f3cd8c'], { p: [x, -0.12, z], s: [s, 0.36, 0.62], b: 0 });
  T.en([3.7, 0.08, 2.05], [-1.35, 0, 0.5], 1, () => { T.palo([0, -0.6, 0], [0, 0.6, 0], 0.06, '#4a5a62'); T.palo([-0.32, 0.4, 0], [0.32, 0.4, 0], 0.045, '#4a5a62'); T.poner('toro', '#4a5a62', { p: [0, 0.72, 0], s: [0.13, 0.13, 0.2] }); T.tubo([[-0.5, -0.25, 0], [-0.3, -0.55, 0], [0, -0.66, 0], [0.3, -0.55, 0], [0.5, -0.25, 0]], 0.06, '#4a5a62', { lados: 5 }); });
  // Timón de mano al frente: ahí se juega.
  T.en([1.6, 0, 3.05], [-0.12, 0, 0], 1, () => {
    T.palo([0, 0, -0.1], [0, 0.95, -0.1], 0.1, '#96593a', { base: 'cil' }); T.poner('toro', '#c98a50', { p: [0, 1.05, 0.05], s: [0.44, 0.44, 0.32], b: 0.02 }); T.poner('cil', '#ffd05a', { p: [0, 1.05, 0.05], s: [0.12, 0.14, 0.12], r: [Math.PI / 2, 0, 0], b: 0.014 });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; T.palo([-Math.cos(a) * 0.66, 1.05 - Math.sin(a) * 0.66, 0.05], [Math.cos(a) * 0.66, 1.05 + Math.sin(a) * 0.66, 0.05], 0.035, '#e2b173', { b: 0.01 }); }
  });
}

// ───────────────────────────── Animales y adornos ───────────────────────────

/** Pelícano dormido, con el pico metido en el pecho. */
function pelicanoCosta(T, p, giro) {
  T.en(p, [0, giro, 0], 1, () => {
    T.poner('esf', ['#8a7566', '#d8c8b4'], { p: [0, 0.3, 0], s: [0.24, 0.23, 0.34] }); T.poner('esf', ['#6d5a50', '#a8947f'], { p: [0, 0.33, -0.12], s: [0.27, 0.17, 0.32], b: 0 }); T.poner('cono5', '#6d5a50', { p: [0, 0.28, -0.46], s: [0.13, 0.24, 0.06], r: [-1.5, 0, 0], b: 0 });
    T.tubo([[0, 0.42, 0.18], [0, 0.62, 0.3], [0, 0.72, 0.22]], [0.12, 0.095], '#fff6e4', { lados: 7, b: 0.016 }); T.esf([0, 0.76, 0.22], [0.13, 0.13, 0.15], '#fff6e4', { b: 0.016 });
    T.poner('cono5', ['#ffcf6a', '#f0953a'], { p: [0, 0.56, 0.42], s: [0.075, 0.46, 0.06], r: [2.72, 0, 0], b: 0.014 }); T.poner('esf', '#ffb85a', { p: [0, 0.56, 0.38], s: [0.07, 0.17, 0.06], r: [-0.4, 0, 0], b: 0 });
    for (const s of [-1, 1]) { T.poner('caja', '#3a2a28', { p: [s * 0.115, 0.77, 0.28], s: [0.02, 0.018, 0.075], b: 0 }); T.poner('cil6', '#f0953a', { p: [s * 0.09, 0.05, 0.05], s: [0.03, 0.14, 0.03], b: 0 }); }
  });
}
/** Garza blanca, parada en una pata. */
function garzaCosta(T, p, giro, t = 1) {
  T.en(p, [0, giro, 0], t, () => {
    T.palo([0, 0, 0], [0, 0.72, 0], 0.024, '#3f4a44', { b: 0 }); T.tubo([[0.07, 0.72, 0], [0.09, 0.48, 0.14], [0.05, 0.5, 0]], 0.02, '#3f4a44', { lados: 4, b: 0 });
    T.poner('esf', ['#d8ecea', '#ffffff'], { p: [0, 0.86, -0.04], s: [0.16, 0.18, 0.32], r: [-0.25, 0, 0] }); T.poner('cono5', '#eef8f4', { p: [0, 0.78, -0.42], s: [0.12, 0.34, 0.06], r: [-1.75, 0, 0], b: 0.012 });
    T.tubo([[0, 0.95, 0.2], [0, 1.16, 0.36], [0, 1.34, 0.22], [0, 1.52, 0.26]], [0.075, 0.045], '#ffffff', { lados: 6, b: 0.014 }); T.esf([0, 1.55, 0.3], [0.07, 0.07, 0.1], '#ffffff', { b: 0.014 });
    T.poner('cono5', '#ffb03a', { p: [0, 1.53, 0.52], s: [0.028, 0.34, 0.028], r: [1.65, 0, 0], b: 0.008 }); for (const s of [-1, 1]) T.poner('octa', '#2a2422', { p: [s * 0.062, 1.57, 0.34], s: 0.016, b: 0 }); T.hoja([0, 1.6, 0.24], [0, 1.52, -0.08], 0.05, [0, 1, 0], '#ffffff', '#d8ecea', 0.6);
  });
}
function sombrillaCosta(T, p, inclina, giro, [a, b]) {
  T.en(p, [0, giro, 0], 1, () => T.en([0, 0, 0], [inclina, 0, 0], 1, () => {
    T.palo([0, 0, 0], [0, 2.3, 0], 0.04, '#fff6e4', { base: 'cil6' });
    const ribete = (u) => 1 + 0.045 * Math.abs(Math.sin(u * TAU * 4));
    const f = (u, v) => { const q = -u * TAU, r = 1.42 * (1 - v) * lerp(ribete(u), 1, v); return [Math.cos(q) * r, 1.72 + 0.6 * Math.sin(v * Math.PI / 2) - (1 - v) ** 6 * 0.1, Math.sin(q) * r]; };
    T.rejilla(24, 5, f, (u, v, i) => (Math.floor(i / 3) % 2 ? a : b), { b: 0.028 });
    T.esf([0, 2.36, 0], 0.07, '#ffd05a', { b: 0.012 });
  }));
  T.poner('esf', '#edc27e', { p: [p[0], 0, p[2]], s: [0.26, 0.1, 0.26], b: 0 });
}
function toallaCosta(T, p, giro, [a, b, c]) {
  T.en(p, [0, giro, 0], 1, () => {
    T.rejilla(3, 14, (u, v) => [(u - 0.5) * 0.95, 0.035 + 0.012 * Math.sin(v * 13 + u * 4), (0.5 - v) * 2], (u, v, i, j) => (j === 0 || j === 13 ? '#fff6e4' : j % 4 < 2 ? a : j % 4 === 2 ? b : c), { b: 0.016 });
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) T.caja([-0.42 + i * 0.14, 0.025, s * 1.06], [0.03, 0.02, 0.12], '#fff6e4', { b: 0 });
  });
}
/** Tira de banderines entre dos puntos. */
function banderinesCosta(T, a, b, n, cuelga) {
  const en = (k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * cuelga, lerp(a[2], b[2], k)], pts = [];
  for (let i = 0; i <= 12; i++) pts.push(en(i / 12));
  T.tubo(pts, 0.016, '#fff4df', { lados: 3, b: 0 });
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]), ex = (b[0] - a[0]) / l, ez = (b[2] - a[2]) / l, w = (l / n) * 0.42;
  for (let i = 0; i < n; i++) {
    const p = en((i + 0.5) / n), c = ['#e8604a', '#ffd05a', '#2f9fb8', '#fff4df', '#ff9a5a', '#3fae8a'][i % 6];
    T.rejilla(2, 3, (u, v) => { const k = 1 - v, q = (u - 0.5) * 2 * w * (1 - k * 0.92); return [p[0] + ex * q, p[1] - k * 0.52, p[2] + ez * q + k * 0.05]; }, () => c, { b: 0, me: (u, v) => (1 - v) * 1.4 });
  }
}
/** Hamaca tejida entre dos palmeras. */
function hamacaCosta(T, a, b) {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]), ex = (b[0] - a[0]) / l, ez = (b[2] - a[2]) / l;
  const f = (u, v) => { const k = 0.17 + u * 0.66, s = v * 2 - 1, w = 0.52 * Math.sin(u * Math.PI) ** 0.55 * s, y = lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * 0.72 + s * s * 0.2; return [lerp(a[0], b[0], k) - ez * w, y, lerp(a[2], b[2], k) + ex * w]; };
  const c = ['#e8604a', '#ffd05a', '#2f9fb8', '#fff4df', '#ff9a5a'];
  T.rejilla(18, 5, f, (u, v, i) => c[Math.floor(i / 2) % 5], { b: 0.018, me: (u) => Math.sin(u * Math.PI) * 0.5 });
  for (const [q, u] of [[a, 0], [b, 1]]) for (const v of [0.35, 0.5, 0.65]) T.palo(q, f(u, v), 0.014, '#fff4df', { b: 0 });
  for (const q of [a, b]) T.poner('toro', '#f3e2bb', { p: q, s: [0.2, 0.2, 0.3], r: [Math.PI / 2, 0, 0], b: 0 });
}

/** El muelle: tablones, pilotes que bajan al agua, sogas, faroles y pelícanos. */
function muelleCosta(T, az, M, nivel) {
  const an = M.ancho + 0.22, z0 = M.z0 + 2.6, z1 = M.z1 - 0.15, n = Math.round((z0 - z1) / 0.36), mad = ['#c99a68', '#b98654', '#d9ae7a', '#a9754a', '#c08e5e'];
  for (const x of [-an * 0.72, an * 0.72]) T.caja([M.x + x, -0.17, (z0 + z1) / 2], [0.18, 0.18, z0 - z1], '#7d5238', { b: 0.02 });
  for (let i = 0; i < n; i++) { const z = z0 - ((i + 0.5) * (z0 - z1)) / n; T.poner('caja', mad[Math.floor(az() * 5)], { p: [M.x + (az() - 0.5) * 0.1, 0.002 + az() * 0.012, z], s: [an * 2 + (az() - 0.5) * 0.16, 0.08, 0.31], r: [0, (az() - 0.5) * 0.02, 0], b: 0.016 }); for (const s of [-1, 1]) T.poner('caja', '#6d4a34', { p: [M.x + s * an * 0.72, 0.052, z], s: [0.045, 0.01, 0.045], b: 0 }); }
  const postes = [];
  for (let z = z0 - 1.6, i = 0; z >= z1 - 0.1; z -= 2.05, i++) for (const s of [-1, 1]) {
    const x = M.x + s * (an + 0.08), y = nivel(x, z), alto = 0.72 + (i % 2) * 0.08;
    T.palo([x, y - 0.4, z], [x, alto, z], 0.125, ['#6b4a38', '#b98654'], { base: 'cil' }); T.poner('cil', '#fff0d2', { p: [x, alto + 0.02, z], s: [0.14, 0.07, 0.14], b: 0.014 }); T.poner('cil', '#dcc288', { p: [x, alto - 0.2, z], s: [0.155, 0.12, 0.155], b: 0.01 });
    if (y < -0.3) T.poner('cil', '#f4fffb', { p: [x, y + 0.03, z], s: [0.24, 0.03, 0.24], b: 0 });
    postes.push([x, alto, z, s, i]);
  }
  for (const q of postes) { const w = postes.find((o) => o[3] === q[3] && o[4] === q[4] + 1); if (w) { const pts = []; for (let k = 0; k <= 7; k++) { const u = k / 7; pts.push([lerp(q[0], w[0], u), lerp(q[1], w[1], u) - 0.2 - Math.sin(u * Math.PI) * 0.27, lerp(q[2], w[2], u)]); } T.tubo(pts, 0.04, '#e8d3a0', { lados: 5, b: 0.012 }); } }
  // Pelícanos dormidos y faroles en los postes.
  for (const [i, s, g] of [[2, -1, 0.6], [4, 1, -0.7], [5, -1, 0.3]]) { const q = postes.find((o) => o[4] === i && o[3] === s); if (q) pelicanoCosta(T, [q[0], q[1] + 0.05, q[2]], g); }
  for (const [i, s] of [[1, 1], [3, -1], [6, 1], [6, -1]]) {
    const q = postes.find((o) => o[4] === i && o[3] === s); if (!q) continue;
    T.palo([q[0], q[1], q[2]], [q[0], 1.95, q[2]], 0.05, '#2a5f74'); T.tubo([[q[0], 1.9, q[2]], [q[0] - s * 0.12, 2.12, q[2]], [q[0] - s * 0.36, 2.1, q[2]], [q[0] - s * 0.4, 1.96, q[2]]], 0.035, '#2a5f74', { lados: 5, b: 0.012 });
    T.en([q[0] - s * 0.4, 1.72, q[2]], [0, 0, 0], 1, () => { T.poner('cono5', '#2a5f74', { p: [0, 0.22, 0], s: [0.2, 0.17, 0.2] }); T.poner('cil6', ['#ffb84a', '#fff0b0'], { s: [0.12, 0.27, 0.12], b: 0 }); for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.78; T.palo([Math.cos(a) * 0.135, -0.14, Math.sin(a) * 0.135], [Math.cos(a) * 0.135, 0.15, Math.sin(a) * 0.135], 0.014, '#2a5f74', { b: 0 }); } T.poner('cil6', '#2a5f74', { p: [0, -0.16, 0], s: [0.16, 0.05, 0.16] }); });
  }
  // Cosas de pesca en las orillas: cubeta, caña y red.
  const e = an - 0.25;
  T.en([M.x + e, 0, z1 + 1.1], [0, 0, 0], 1, () => { T.poner('cil', ['#2f9fb8', '#5fd0dc'], { p: [0, 0.16, 0], s: [0.17, 0.32, 0.17] }); T.poner('cono5', '#ffb03a', { p: [0.03, 0.38, 0], s: [0.05, 0.18, 0.03], r: [0, 0, 0.3], b: 0.01 }); T.poner('cono5', '#5fc0c4', { p: [-0.06, 0.37, 0.03], s: [0.05, 0.16, 0.03], r: [0, 0, -0.4], b: 0.01 }); });
  T.palo([M.x - e, 0, z1 + 0.9], [M.x - e - 0.7, 1.5, z1 - 1.4], 0.025, '#8a5f3d', { b: 0.01 }); T.palo([M.x - e - 0.7, 1.5, z1 - 1.4], [M.x - e - 0.75, nivel(M.x, z1 - 1.6), z1 - 1.6], 0.008, '#fff6e4', { b: 0 });
  for (let i = 0; i < 4; i++) T.poner('toro', i % 2 ? '#f3e2bb' : '#dcc288', { p: [M.x - e + 0.05, 0.04 + i * 0.05, z0 - 3.4], s: [0.26 - i * 0.02, 0.26 - i * 0.02, 0.2], r: [Math.PI / 2, 0, i], b: 0 });
}

/** Poza de marea: brocal de piedras y vida bajo el agua. */
function pozaCosta(T, az, d) {
  const borde = (a) => 1 + Math.sin(a * 3 + d.x) * 0.09 + Math.sin(a * 5 + d.z) * 0.05, n = Math.round((d.w + d.d) * 6.5);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + az() * 0.12, r = borde(a) + 0.12 + az() * 0.1, s = 0.17 + az() * 0.17;
    T.poner('piedra', ['#6f8078', ['#d8bfa2', '#c9ae94', '#e8d3b6', '#bfa68e'][i % 4]], { p: [Math.cos(a) * d.w * r, s * 0.22, Math.sin(a) * d.d * r], s: [s * 1.15, s * 0.66, s], r: [0, a * 5, 0.1], b: 0.02 });
    if (az() < 0.32) T.poner('ico', az() < 0.5 ? '#6fa04e' : '#4f8a55', { p: [Math.cos(a) * d.w * (r - 0.06), s * 0.55, Math.sin(a) * d.d * (r - 0.06)], s: [0.13, 0.05, 0.11], b: 0 });
  }
  const dentro = (k, a) => [Math.cos(a) * d.w * k, 0.01, Math.sin(a) * d.d * k];
  for (let i = 0; i < 4; i++) { // erizos
    const p = dentro(0.3 + az() * 0.38, i * 1.7 + az()), t = 0.13 + az() * 0.07;
    T.poner('ico', '#33272e', { p: [p[0], 0.05, p[2]], s: t, b: 0, ag: 0.12 });
    for (let k = 0; k < 16; k++) { const h = 1 - (k + 0.5) / 17, a = k * 2.4, q = Math.sqrt(1 - h * h); T.hoja([p[0], 0.05, p[2]], [p[0] + Math.cos(a) * q * t * 2.2, 0.05 + h * t * 1.7, p[2] + Math.sin(a) * q * t * 2.2], 0.045, [Math.cos(a), 1, Math.sin(a)], '#4a2f38', '#b0525a'); }
  }
  for (let i = 0; i < 4; i++) { // anémonas
    const p = dentro(0.35 + az() * 0.4, i * 1.5 + 0.8 + az()), c = [['#ff7f8f', '#ffd9cf'], ['#5fcf9a', '#e4ffd0'], ['#ffa64a', '#fff0b8']][Math.floor(az() * 3)], t = 0.8 + az() * 0.5;
    T.poner('cil6', c[0], { p: [p[0], 0.03, p[2]], s: [0.09 * t, 0.08, 0.09 * t], b: 0, ag: 0.15 });
    for (let k = 0; k < 16; k++) { const a = k * 2.4, q = 0.35 + (k / 16) * 0.65; T.hoja([p[0] + Math.cos(a) * 0.05, 0.05, p[2] + Math.sin(a) * 0.05], [p[0] + Math.cos(a) * 0.25 * q * t, 0.24 * t - q * 0.09, p[2] + Math.sin(a) * 0.25 * q * t], 0.055, [Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4], c[0], c[1], 1.6); }
  }
  for (let i = 0; i < 3; i++) estrellaCosta(T, dentro(0.2 + az() * 0.6, az() * TAU), 0.2 + az() * 0.08, ['#f0603f', '#ff9a3f', '#e8506a'][i], az() * 6, 0.1);
  T.en(dentro(0.72, az() * TAU), [0, az() * 6, 0], 0.62, () => coralCosta(T, az, ['#e8604a', '#ff9a80', '#ffe0d0'], { ag: 0.1, b: 0 }));
}
/** Charca del manglar: hojas flotantes, juncos y raíces. */
function charcaCosta(T, az, d) {
  for (let i = 0; i < 6; i++) {
    const a = i * 1.1 + az(), k = 0.25 + az() * 0.5, s = 0.2 + az() * 0.16, x = Math.cos(a) * d.w * k, z = Math.sin(a) * d.d * k, g = az() * 6;
    T.rejilla(9, 1, (u, v) => { const q = -g - u * TAU * 0.9; return [x + Math.cos(q) * s * (1 - v), 0.03 + (1 - v) * 0.015, z + Math.sin(q) * s * (1 - v)]; }, (u) => mezclaCosta('#5f9e44', '#a8cf5c', u), { b: 0.012 });
    if (i % 3 === 0) for (let p = 0; p < 9; p++) { const q = p * 0.7, r = p < 5 ? 0.17 : 0.1; T.hoja([x, 0.05, z], [x + Math.cos(q) * r, p < 5 ? 0.13 : 0.2, z + Math.sin(q) * r], 0.1, [Math.cos(q) * 0.4, 1, Math.sin(q) * 0.4], '#fff6e4', p < 5 ? '#ffc4b0' : '#fff6e4'); }
  }
  for (let i = 0; i < 12; i++) { const a = 2.6 + (i / 12) * 2.6 + az() * 0.2, x = Math.cos(a) * d.w * (0.98 + az() * 0.2), z = Math.sin(a) * d.d * (0.98 + az() * 0.2), h = 0.8 + az() * 0.6; T.hoja([x, 0, z], [x + (az() - 0.5) * 0.3, h, z + (az() - 0.5) * 0.2], 0.07, [0, 0.8, 0.6], '#4f7f36', '#b4c95a', 1); if (i % 3 === 0) { T.palo([x + 0.05, 0, z], [x + 0.05, h * 0.95, z], 0.013, '#7d8a40', { b: 0 }); T.poner('cil6', '#8a5432', { p: [x + 0.05, h, z], s: [0.05, 0.25, 0.05], b: 0.01 }); } }
}

/** Material de luz pura (haz del faro, rayos del manglar): suma y se deshace en las orillas. */
function matLuzCosta(tono, fuerza, movido) {
  return new THREE.ShaderMaterial({
    uniforms: { viento: VIENTO, tono: { value: new THREE.Color(tono) }, fuerza: { value: fuerza } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'varying vec2 vU; varying float vF; void main(){ vU = uv; vF = position.x * 1.7 + position.z * 0.9; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float viento, fuerza; uniform vec3 tono; varying vec2 vU; varying float vF;
      void main(){ float lado = 1.0 - abs(vU.x * 2.0 - 1.0); float a = smoothstep(0.0, 0.75, lado) * smoothstep(1.0, ${movido ? '0.55' : '0.0'}, vU.y) * smoothstep(0.0, ${movido ? '0.35' : '0.03'}, vU.y);
        ${movido ? 'a *= 0.6 + 0.4 * sin(viento * 0.5 + vF);' : ''} gl_FragColor = vec4(tono * a * fuerza, 1.0); }`,
  });
}
function cuadrosLuzCosta(lista) {
  const p = [], u = [], i = [];
  for (const [a, b, c, d] of lista) { const o = p.length / 3; p.push(...a, ...b, ...c, ...d); u.push(0, 0, 1, 0, 1, 1, 0, 1); i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(i);
  return g;
}

// ───────────────────────────── La tierra completa ───────────────────────────

export function montarCosta(mapa) {
  const raiz = new THREE.Group(), decor = mapa.decor, propias = [], recortables = [], az = semilla(2468);
  const campo = medirCosta(mapa), mats = materialesCosta(), L = mapa.lado, nivel = (x, z) => alturaCosta(z < -50 ? -40 : campo.mar(x, z), x, z, L);
  const zona = Object.fromEntries(mapa.zonas.map((z) => [z.clave, z]));
  raiz.add(pisoCosta(campo, mapa, propias));

  // Lo quieto se reparte en celdas: la cámara solo dibuja las que ve.
  const celdas = new Map(), LADO = 18;
  const celda = (x, z) => { const k = `${Math.floor((x + 45) / LADO)},${Math.floor((z + 45) / LADO)}`; if (!celdas.has(k)) celdas.set(k, tallerCosta()); return celdas.get(k); };
  const colocar = (d, f, rot = d.rot || 0) => { const T = celda(d.x, d.z); T.en([d.x, 0, d.z], [0, rot, 0], d.tam || 1, () => f(T)); };
  const puestos = [];
  const estorbo = (x, z, r) => puestos.some((p) => Math.hypot(p[0] - x, p[1] - z) < p[2] + r) || decor.some((d) => d.tipo !== 'pastoduna' && d.tipo !== 'conchita' && d.tipo !== 'coral' && (d.caja ? Math.abs(d.x - x) < d.caja[0] + r && Math.abs(d.z - z) < d.caja[1] + r : Math.hypot(d.x - x, d.z - z) < (d.w ? Math.max(d.w, d.d) * d.tam : d.r || 0.4) + r))
    || Object.values(mapa.vecinos).some((v) => Math.hypot(v.x - x, v.z - z) < r + 1.4) || mapa.sitios.some((v) => Math.hypot(v.x - x, v.z - z) < r + 1) || mapa.pasajes.some((v) => Math.hypot(v.x - x, v.z - z) < r + 3);
  /** Busca cerca de (x, z) un hueco libre de radio r, fuera de los caminos. */
  const hueco = (x, z, r, lejos = 1.3) => { for (let i = 0; i < 90; i++) { const a = i * 2.4, q = Math.sqrt(i) * 0.55, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (!estorbo(X, Z, r) && campo.camino(X, Z) > r + lejos && campo.mar(X, Z) > 2.2 && campo.poza(X, Z) < -0.4) return [X, Z]; } return null; };

  const vivo = {};
  decor.forEach((d, i) => {
    if ((d.tipo === 'coral' || d.tipo === 'conchita') && campo.poza(d.x, d.z) > -0.35) return;
    const a = semilla(i * 97 + 31);
    switch (d.tipo) {
      case 'faro': colocar(d, (T) => faroCosta(T, a)); vivo.faro = d; break;
      case 'barco': colocar(d, (T) => barcoCosta(T, a)); break;
      case 'cabanapesca': colocar(d, (T) => casitaCosta(T, a, d.tono)); break;
      case 'palapa': colocar(d, (T) => palapaCosta(T, a)); break;
      case 'fogata': colocar(d, (T) => fogataCosta(T)); vivo.fogata = d; break;
      case 'castillo': colocar(d, (T) => castilloCosta(T, a)); break;
      case 'barca': colocar(d, (T) => barcaCosta(T, a, i)); break;
      case 'redes': colocar(d, (T) => redesCosta(T, a), Math.sin(d.rot) * 0.5); break;
      case 'poza': colocar(d, (T) => pozaCosta(T, a, d)); break;
      case 'charca': colocar(d, (T) => charcaCosta(T, a, d)); break;
      case 'roca': colocar(d, (T) => rocaCosta(T, [0, 0, 0], 0.78, d.tono, 0)); break;
      case 'caracolota': colocar(d, (T) => T.en([0, 0.2, 0], [0.5, 2.5 - (d.rot || 0) + Math.sin(d.rot * 3) * 0.6, 0.15], 1, () => caracolCosta(T, 0.66, 1.15, [['#ffb39a', '#fff3df', '#ff8a7a'], ['#ffd58a', '#fff6e4', '#ff9d84'], ['#5fc4bd', '#fff0d2', '#ffb39a']][d.tono % 3]))); break;
      case 'coral': colocar(d, (T) => coralCosta(T, a, [['#e8604a', '#ff9a80', '#ffe0d0'], ['#f0953a', '#ffc46a', '#fff0c8'], ['#ecd6bd', '#fff6e8', '#ffffff']][d.tono % 3])); break;
      case 'conchita': { const t = d.tam * 0.3; if (d.tono === 1) colocar(d, (T) => T.en([0, 0.02, 0], [1.1, 0, 0.3], 1, () => caracolCosta(T, 0.15, 0.3, ['#f7c9a0', '#fff6e4', '#ff9d84'], { nu: 16, nv: 5, b: 0.012, boca: false }))); else abanicoCosta(celda(d.x, d.z), [d.x, 0, d.z], t, d.tono ? '#ffb45a' : '#ff8f80', d.rot); break; }
      default:
    }
  });
  muelleCosta(celda(mapa.muelle.x, (mapa.muelle.z0 + mapa.muelle.z1) / 2), semilla(12), mapa.muelle, nivel);

  // Playa del Arco: sombrillas con su toalla, pelota, hielera y hamaca.
  const colores = [['#e8604a', '#fff4df'], ['#2f9fb8', '#fff4df'], ['#ffc64a', '#fff4df'], ['#2f9f8a', '#ffe9c0']];
  [[-5.4, 26.4], [5.2, 24.4], [-7.4, 20.2], [13.2, 26.8], [15.2, 13.4], [-6.4, 14], [-16.4, 7.2], [11.8, 3.6]].forEach(([x, z], i) => {
    const p = hueco(x, z, 1.05, 0.7); if (!p) return;
    const T = celda(...p), c = colores[i % 4], s = i % 2 ? 1 : -1;
    puestos.push([...p, 0.6], [p[0] + s * 1.05, p[1] + 0.35, 1.35], [p[0] - s, p[1] + 0.5, 0.5]);
    sombrillaCosta(T, [p[0], 0, p[1]], 0.2, s * 0.9 + i, c);
    toallaCosta(T, [p[0] + s * 1.05, 0, p[1] + 0.35], 0.3 * s, [colores[(i + 1) % 4][0], '#fff4df', c[0]]);
    if (i % 3 === 0) { T.poner('esfG', '#fff4df', { p: [p[0] - s * 1.1, 0.27, p[1] + 0.8], s: 0.27 }); for (let k = 0; k < 3; k++) T.poner('toro', ['#e8604a', '#2f9fb8', '#ffc64a'][k], { p: [p[0] - s * 1.1, 0.27, p[1] + 0.8], s: [0.255, 0.255, 0.42], r: [k * 1.05, 0.5, 0.4], b: 0 }); }
    else T.en([p[0] - s * 0.9, 0, p[1] + 0.3], [0, 0.4 * s, 0], 1, () => { T.caja([0, 0.2, 0], [0.62, 0.36, 0.4], ['#1f7fae', '#3fb3d8']); T.caja([0, 0.41, 0], [0.66, 0.09, 0.44], '#fff6e4'); T.tubo([[-0.33, 0.35, 0], [-0.2, 0.62, 0], [0.2, 0.62, 0], [0.33, 0.35, 0]], 0.022, '#e8604a', { lados: 4, b: 0 }); });
  });
  const palmas = decor.filter((d) => d.tipo === 'palmera');
  let par = null;
  for (const a of palmas) for (const b of palmas) { const q = Math.hypot(a.x - b.x, a.z - b.z); if (a.x >= b.x || q < 2.6 || q > 5.4 || a.orilla || b.orilla) continue; const m = [(a.x + b.x) / 2, (a.z + b.z) / 2], c = Math.hypot(m[0], m[1] - 25) + Math.abs(q - 3.8) * 2 + (campo.camino(...m) < 1.4 ? 30 : 0); if (!par || c < par.c) par = { a, b, c }; }
  if (par) hamacaCosta(celda(par.a.x, par.a.z), [par.a.x, 1.35, par.a.z], [par.b.x, 1.35, par.b.z]);

  // Caleta: banderines entre casitas y palapa.
  const casas = decor.filter((d) => d.tipo === 'cabanapesca'), palapa = decor.find((d) => d.tipo === 'palapa');
  if (casas.length > 2) {
    const T = celda(casas[1].x, casas[1].z), [c0, c1, c2] = casas, mastil = (x, z) => { T.palo([x, 0, z], [x, 3.5, z], 0.055, '#fff4df', { base: 'cil6' }); T.esf([x, 3.55, z], 0.09, '#ffd05a'); return [x, 3.42, z]; };
    const m1 = mastil(-7.8, 5.4), m2 = mastil(3, 7.9);
    banderinesCosta(T, [c0.x + 1.7, 2.9, c0.z + 1.3], [c1.x - 1.7, 2.9, c1.z + 1.3], 12, 0.5); banderinesCosta(T, [c1.x + 1.7, 2.9, c1.z + 1.3], [palapa.x - 0.6, 3.1, palapa.z - 0.4], 10, 0.45);
    banderinesCosta(T, m1, [c1.x - 1.7, 2.9, c1.z + 1.3], 9, 0.45); banderinesCosta(T, [c2.x + 1.7, 2.9, c2.z + 1.3], m1, 6, 0.3); banderinesCosta(T, m2, [c1.x + 1.7, 2.9, c1.z + 1.3], 12, 0.5);
  }
  for (const [x, z, c] of [[-6.9, 1, 0], [-3.9, -1.6, 1], [2.6, 0.2, 2], [-8.6, 4.4, 1], [-14.4, 4.6, 2], [8.4, 4.6, 0], [-24, 3, 1], [-18.8, -5.6, 2]]) { // cajas, barriles y trampas
    const p = hueco(x, z, 0.45, 0.5); if (!p) continue;
    puestos.push([...p, 0.6]);
    celda(...p).en([p[0], 0, p[1]], [0, x, 0], 1, () => {
      const T = celda(...p);
      if (c === 0) { for (let k = 0; k < 3; k++) { T.caja([k === 2 ? 0.05 : (k - 0.5) * 0.62, k === 2 ? 0.6 : 0.21, 0], [0.56, 0.38, 0.42], ['#c99a68', '#b98654', '#d9ae7a'][k]); T.caja([k === 2 ? 0.05 : (k - 0.5) * 0.62, k === 2 ? 0.6 : 0.21, 0.215], [0.48, 0.05, 0.02], '#7d5238', { b: 0 }); } for (let k = 0; k < 6; k++) T.poner('esf', k % 2 ? '#8fd0d8' : '#c4e8e4', { p: [0.05 + (k % 3 - 1) * 0.15, 0.82, (k > 2 ? 0.08 : -0.08)], s: [0.12, 0.05, 0.05], r: [0, k, 0], b: 0 }); }
      else if (c === 1) { T.torno([[0.28, 0], [0.35, 0.22], [0.36, 0.42], [0.35, 0.6], [0.28, 0.8], [0, 0.8]], 12, (u, v, i, j) => (i % 2 ? '#a8764a' : '#96643e'), { b: 0.022 }); for (const y of [0.16, 0.66]) T.poner('toro', '#4a5a62', { p: [0, y, 0], s: [0.335, 0.335, 0.16], r: [Math.PI / 2, 0, 0], b: 0 }); T.poner('toro', '#e8d3a0', { p: [0.55, 0.05, 0.3], s: [0.25, 0.25, 0.25], r: [Math.PI / 2, 0, 0], b: 0.012 }); T.poner('toro', '#dcc288', { p: [0.55, 0.12, 0.3], s: [0.2, 0.2, 0.25], r: [Math.PI / 2, 0, 0], b: 0 }); }
      else { T.rejilla(8, 4, (u, v) => { const a = Math.PI * u; return [Math.cos(a) * 0.36, Math.sin(a) * 0.42, (v - 0.5) * 0.8]; }, (u, v, i, j) => ((i + j) % 2 ? '#d9ae7a' : '#8a5f3d'), { b: 0.02, volteo: true }); T.poner('esf', '#ff7a4d', { p: [0.5, 0.11, 0.2], s: 0.12 }); T.poner('esf', '#fff4df', { p: [0.42, 0.1, -0.12], s: 0.1 }); }
    });
  }

  // Lo que la marea deja: algas, troncos, conchas y estrellas a lo largo de la orilla.
  for (let x = -40; x < 41; x += 0.75) {
    const zz = mapa.orilla(x), dz = 2.05 + az() * 0.7, X = x + (az() - 0.5) * 0.6; let Z = zz + dz;
    while (campo.mar(X, Z) < 1.9 && Z < zz + 14) Z += 0.4;
    if (Math.abs(X - mapa.muelle.x) < 2.6 || estorbo(X, Z, 0.3) || Math.abs(campo.mar(X, Z) - 2.2) > 0.9) continue;
    const T = celda(X, Z), q = az();
    if (q < 0.5) for (let k = 0; k < 5; k++) { const a = az() * TAU, l = 0.25 + az() * 0.3; T.hoja([X + (az() - 0.5) * 0.5, 0.03, Z + (az() - 0.5) * 0.3], [X + Math.cos(a) * l, 0.06 + az() * 0.05, Z + Math.sin(a) * l * 0.6], 0.09, [0, 1, 0], '#6d5a2c', '#9c8a3c'); }
    else if (q < 0.72) abanicoCosta(T, [X, 0, Z], 0.13 + az() * 0.1, ['#ff8f80', '#ffb45a', '#fff0d8'][Math.floor(az() * 3)], az() * 6);
    else if (q < 0.8) T.poner('piedra', ['#8a7a70', '#d8c4ae'], { p: [X, 0.04, Z], s: [0.14, 0.09, 0.12], b: 0.014 });
    else if (q < 0.84) T.en([X, 0.08, Z], [0, az() * 0.8 - 0.4, 0], 1, () => { T.tubo([[-0.9, 0, 0], [-0.3, 0.05, 0.1], [0.4, 0, 0.02], [0.95, 0.12, -0.12]], [0.15, 0.08], ['#a89078', '#dcc8ae'], { lados: 6 }); T.tubo([[0.2, 0.02, 0.02], [0.42, 0.28, 0.2]], [0.06, 0.03], '#cdb89c', { lados: 5, b: 0.014 }); });
  }
  // Enredaderas de playa con flores blancas y coral, a ras del suelo.
  for (let i = 0; i < 46; i++) {
    const x = (az() * 2 - 1) * L.x, z = -8 + az() * 42, r = 0.9;
    if (campo.camino(x, z) < 2 || campo.mar(x, z) < 4 || estorbo(x, z, 0.5) || campo.lodo(x, z) > 0.3) continue;
    const T = celda(x, z), t = az() < 0.6 ? ['#fff6e4', '#ffd05a'] : ['#ff8a7a', '#fff0d0'];
    for (let k = 0; k < 4; k++) { const a = k * 1.6 + az(), pts = []; for (let j = 0; j <= 5; j++) pts.push([x + Math.cos(a + j * 0.16) * j * 0.24 * r, 0.03, z + Math.sin(a + j * 0.16) * j * 0.24 * r]); T.tubo(pts, 0.018, '#7d8a40', { lados: 3, b: 0 });
      for (let j = 1; j <= 5; j++) for (const s of [-1, 1]) { const p = pts[j], g = a + s * 1.2; T.hoja([p[0], 0.05, p[2]], [p[0] + Math.cos(g) * 0.24, 0.1, p[2] + Math.sin(g) * 0.24], 0.2, [0, 1, 0], '#4f8f42', '#9ac653', 0.2); }
      const f = pts[3 + (k % 2)]; for (let j = 0; j < 5; j++) { const g = j * 1.257; T.hoja([f[0], 0.13, f[2]], [f[0] + Math.cos(g) * 0.13, 0.17, f[2] + Math.sin(g) * 0.13], 0.12, [0, 1, 0], t[1], t[0], 0.2); } }
  }
  // Raicillas que brotan del lodo, juncos y hongos naranjas.
  for (let i = 0; i < 260; i++) {
    const x = zona.manglar.x + (az() - 0.5) * 24, z = zona.manglar.z + (az() - 0.42) * 25;
    if (campo.lodo(x, z) < 0.6 || campo.camino(x, z) < 1.3 || campo.poza(x, z) > -0.15) continue;
    const T = celda(x, z), q = az();
    if (q < 0.6) for (let k = 0; k < 5; k++) { const a = az() * TAU, r = az() * 0.45, h = 0.14 + az() * 0.26; T.poner('cono5', ['#5a3b2c', '#a06a48'], { p: [x + Math.cos(a) * r, h / 2, z + Math.sin(a) * r], s: [0.035, h, 0.035], b: 0 }); }
    else if (q < 0.93) for (let k = 0; k < 9; k++) { const a = k * 2.4, h = 0.35 + az() * 0.4; T.hoja([x + Math.cos(a) * 0.08, 0, z + Math.sin(a) * 0.08], [x + Math.cos(a) * (0.2 + h * 0.35), h, z + Math.sin(a) * (0.2 + h * 0.35)], 0.1, [Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4], '#2f6d3c', k % 2 ? '#8fbf4e' : '#6fae48', 0.8); }
    else for (let k = 0; k < 3; k++) { const X = x + (k - 1) * 0.16, h = 0.16 + (k % 2) * 0.1; T.poner('cil6', '#fbead0', { p: [X, h / 2, z + k * 0.05], s: [0.03, h, 0.03], b: 0 }); T.poner('cono', ['#ff9a4a', '#e8604a'], { p: [X, h + 0.03, z + k * 0.05], s: [0.1, 0.1, 0.1], b: 0.01 }); }
  }
  // Caracolas gigantes a medio enterrar en las dunas.
  for (const [x, z, t, c] of [[30.6, 25.4, 2.3, 0], [18.4, 30.8, 1.9, 1], [27.4, 31.6, 2.1, 2], [32.6, 18, 1.8, 1], [15.6, 17.4, 1.6, 0]]) {
    const p = hueco(x, z, 0.9, 1.2); if (!p) continue;
    puestos.push([...p, 1.1]);
    celda(...p).en([p[0], -0.12, p[1]], [0.5, 2.7 + az() * 0.9, 0.2], t * 0.72, () => caracolCosta(celda(...p), 0.66, 1.25, [['#ff9f86', '#fff3df', '#ff8a7a'], ['#ffcb6e', '#fff6e4', '#ff9d84'], ['#5fc4bd', '#fff0d2', '#ffb39a']][c], { nu: 54, nv: 10 }));
    for (const s of [-1, 1]) celda(...p).poner('esf', ['#dfae66', '#f3cd8c'], { p: [p[0] + s * 0.6, -0.06, p[1] + 0.3], s: [0.8, 0.24, 0.6], b: 0 });
  }
  // Garzas entre las charcas del manglar y en lo bajo del mar.
  decor.filter((d) => d.tipo === 'charca').forEach((d, i) => { if (i % 2 === 0) garzaCosta(celda(d.x, d.z), [d.x - 0.5, 0, d.z - 0.2], i * 1.3, 1.15); });
  for (const [x, dz, g] of [[-9, -1.6, 0.6], [-10.2, -2.3, -0.8], [13, -1.8, 2]]) { const z = mapa.orilla(x) + dz; garzaCosta(celda(x, z), [x, nivel(x, z) - 0.1, z], g, 1.05); }
  // Rocas mar adentro, con espuma al pie, y boyas.
  for (const [x, dz, s] of [[-12, -7, 1.3], [-13.6, -8.2, 0.8], [-31, -5.5, 1.5], [-29.4, -7, 0.9], [12, -7.5, 1.1], [11, -9, 0.7], [15, -16, 1.2], [31.5, -13.5, 1.3], [33, -12, 0.8], [27.6, -7, 1], [18.6, -9.5, 0.9], [35, -8, 1.4], [-20, -13, 1.1], [-3, -21, 1.2]]) {
    const z = mapa.orilla(x) + dz, y = nivel(x, z), T = celda(x, z);
    T.poner('esf', '#eafff8', { p: [x, y - 0.02, z], s: [s * 1.35, 0.06, s * 1.12], b: 0 }); rocaCosta(T, [x, y - 0.1, z], s, Math.floor(az() * 3), az() * 6);
  }
  for (const [x, z, c] of [[-1.4, -21, '#e8604a'], [9.6, -24, '#ffc64a'], [-7, -28, '#2f9f96']]) { const T = celda(x, z), y = nivel(x, z); T.poner('esf', c, { p: [x, y + 0.12, z], s: [0.34, 0.3, 0.34] }); T.poner('cil', '#fff4df', { p: [x, y + 0.14, z], s: [0.35, 0.1, 0.35], b: 0 }); T.poner('cono', c, { p: [x, y + 0.66, z], s: [0.17, 0.6, 0.17] }); }
  // Barquita anclada junto al muelle.
  celda(0.4, -17).en([0.3, nivel(0.3, -17.4) - 0.16, -17.4], [0, 1.25, 0], 1.1, () => barcaCosta(celda(0.4, -17), az, 1));
  celda(8.4, -20).en([8.2, nivel(8.2, -19.6) - 0.16, -19.6], [0, -1.75, 0], 1.05, () => barcaCosta(celda(8.4, -20), az, 2));

  for (const T of celdas.values()) {
    if (T.I.length) { const m = new THREE.Mesh(T.geo(), mats.hoja); m.castShadow = m.receiveShadow = true; raiz.add(m); }
    if (T.BI.length) raiz.add(new THREE.Mesh(T.geo(true), mats.borde));
  }

  // Plantas repetidas.
  const tinte = () => { const k = 0.86 + az() * 0.18; return [k * (0.96 + az() * 0.1), k, k * (0.9 + az() * 0.1)]; };
  for (let v = 0; v < 3; v++) raiz.add(sembrarCosta(palmeraCosta(v), mats.hoja, palmas.filter((_, i) => i % 3 === v).map((d) => [d.x, d.z, d.rot, d.tam, ...tinte()]), recortables));
  const mangles = decor.filter((d) => d.tipo === 'mangle');
  for (let v = 0; v < 2; v++) raiz.add(sembrarCosta(mangleCosta(v), mats.hoja, mangles.filter((_, i) => i % 2 === v).map((d) => [d.x, d.z, d.rot, d.tam, ...tinte()]), recortables));
  const matas = [];
  for (const d of decor) if (d.tipo === 'pastoduna' && campo.poza(d.x, d.z) < -0.45 && !puestos.some((p) => Math.hypot(p[0] - d.x, p[1] - d.z) < p[2] + 0.2)) { matas.push([d.x, d.z, d.rot, d.tam * 1.15, ...tinte()]); for (let k = 0; k < 3; k++) { const a = az() * TAU, r = 0.35 + az() * 0.6, x = d.x + Math.cos(a) * r, z = d.z + Math.sin(a) * r; if (campo.camino(x, z) > 1.2 && campo.poza(x, z) < -0.4 && !estorbo(x, z, 0)) matas.push([x, z, a, d.tam * (0.5 + az() * 0.4), ...tinte()]); } }
  for (let i = 0; i < 900 && matas.length < 760; i++) {
    const x = (az() * 2 - 1) * (L.x + 5), z = -9 + az() * 51, borde = Math.max(Math.abs(x) - 29, z - 29) / 8, dunas = Math.hypot(x - zona.dunas.x, z - zona.dunas.z) < 12;
    if (az() > (borde > 0 ? 0.9 : dunas ? 0.6 : 0.16) || campo.camino(x, z) < 1.7 || campo.mar(x, z) < 3.4 || campo.poza(x, z) > -0.5 || estorbo(x, z, 0)) continue;
    for (let k = 0; k < 3; k++) matas.push([x + (az() - 0.5) * 1.1, z + (az() - 0.5) * 1.1, az() * 6, 0.6 + az() * 0.6, ...tinte()]);
  }
  const altura = (x, z) => nivel(x, z);
  raiz.add(sembrarCosta(pastoCosta(), mats.hoja, matas, recortables, { sombra: false, y: altura, largoZ: [-34, 18] }));
  const uvas = [];
  for (let k = 0; k < 150; k++) { const s = k % 3, q = (az() * 2 - 1), x = s === 0 ? q * (L.x + 6) : (s === 1 ? 1 : -1) * (L.x + 0.9 + az() * 6), z = s === 0 ? L.z + 1.4 + az() * 7 : -7 + az() * 50; if (campo.mar(x, z) < 3 || Math.hypot(x, z - 34) < 4.4) continue; uvas.push([x, z, az() * 6, 0.85 + az() * 0.7, ...tinte()]); }
  raiz.add(sembrarCosta(uvaCosta(), mats.hoja, uvas, recortables, { sombra: false, y: altura }));
  // Huellas que siguen los caminos.
  const huellas = [];
  for (const c of mapa.caminos) for (let i = 1; i < c.length; i++) { const [ax, ez] = c[i - 1], [bx, bz] = c[i], l = Math.hypot(bx - ax, bz - ez), g = Math.atan2(bx - ax, bz - ez); for (const pista of [0, 1]) for (let s = az(), k = 0; s < l; s += 0.42, k++) { const o = (pista ? 0.55 : -0.45) + Math.sin(s * 0.5 + pista * 2) * 0.35 + (k % 2 ? 0.13 : -0.13), x = ax + ((bx - ax) * s) / l + Math.cos(g) * o, z = ez + ((bz - ez) * s) / l - Math.sin(g) * o; if (campo.mar(x, z) > 1.5 && campo.poza(x, z) < -0.25) huellas.push([x, z, g + (pista ? Math.PI : 0) + (az() - 0.5) * 0.3, 0.85 + az() * 0.3]); } }
  const tHuella = lienzoTextura(64, 64, (c) => {
    c.clearRect(0, 0, 64, 64);
    const pata = (dy, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(32, 40 + dy, 13, 10, 0, 0, TAU); c.fill(); for (const [x, y] of [[15, 26], [26, 16], [39, 16], [50, 26]]) { c.beginPath(); c.ellipse(x, y + dy, 5.2, 7, 0, 0, TAU); c.fill(); } };
    pata(3, 'rgba(255,236,190,0.75)'); pata(0, 'rgba(150,92,52,0.85)');
  });
  propias.push(tHuella);
  const gH = new THREE.PlaneGeometry(0.27, 0.27); gH.rotateX(-Math.PI / 2); gH.rotateY(Math.PI);
  const mH = toon('#ffffff', { mapa: tHuella, transparente: true }); mH.polygonOffset = true; mH.polygonOffsetFactor = -1; mH.polygonOffsetUnits = -2;
  const hh = sembrarCosta(gH, mH, huellas, recortables, { sombra: false, y: () => 0.012 }); hh.renderOrder = 1; raiz.add(hh);

  // ───── Lo que se mueve ─────
  const suelto = (f, mat = mats.hoja, sombra = true) => { const T = tallerCosta(), g = new THREE.Group(); f(T); const m = new THREE.Mesh(T.geo(), mat); m.castShadow = sombra; g.add(m); if (T.BI.length) g.add(new THREE.Mesh(T.geo(true), mats.borde)); raiz.add(g); return g; };
  // Velero en el horizonte, ballena, islas y nubes de algodón.
  const velero = suelto((T) => T.en([0, -0.1, 0], [0, 0, 0], 1.5, () => {
    cascoCosta(T, { L: 1.7, B: 0.55, alto: 0.6, proa: 0.35, popa: 0.1 }, (s) => (s < 0.2 ? '#ffd05a' : s < 0.7 ? '#fff4df' : '#e8604a')); T.palo([0.1, 0.4, 0], [0.1, 3.6, 0], 0.05, '#a87547');
    for (const [x0, x1, c0, c1] of [[0, -1.35, '#fff6e4', '#ff8a6a'], [0.25, 1.35, '#fff6e4', '#ffd05a']]) T.rejilla(4, 7, (u, v) => [lerp(x0, lerp(x1, x0, v), u), 0.75 + v * 2.7, Math.sin(u * 2.4) * (1 - v) * 0.4], (u, v, i, j) => (j === 2 || j === 3 ? c1 : c0), { b: 0.03 });
  }));
  const cola = suelto((T) => { T.tubo([[0, -1.6, 0.3], [0, 0, 0], [0, 1.2, -0.25], [0, 1.9, -0.6]], [0.75, 0.16], ['#2f5f7c', '#3f7f9c'], { lados: 9 }); for (const s of [-1, 1]) T.rejilla(6, 2, (u, v) => { const x = u * 1.5; return [s * x, 1.85 + 0.3 * Math.sin(u * 2.6), -0.55 - 0.35 * u + (v - 0.5) * 0.85 * (1 - u) ** 0.7 + 0.15 * u]; }, (u, v, i, j) => (j ? '#4f93ae' : '#3f7f9c'), { b: 0.03, volteo: s > 0 }); });
  suelto((T) => {
    for (const [x, z, s] of [[-24, -56, 1.5], [30, -60, 1.9], [4, -72, 1.6]]) { T.poner('esf', ['#f6dca0', '#f3cd8c'], { p: [x, -1, z], s: [7 * s, 0.7, 3.4 * s], b: 0 }); for (let i = 0; i < 6; i++) { const a = az(); T.poner('esf', [['#3f7a58', '#8fbf62'], ['#4a8a5c', '#a4cc6c']][i % 2], { p: [x + (i - 2.5) * 1.9 * s, -0.7, z + (az() - 0.5) * 2 * s], s: [2.2 * s, (1.4 + a * 1.8) * s, 1.7 * s], b: 0 }); } }
  }, mats.hoja, false);
  const nubes = suelto((T) => { for (let k = 0; k < 9; k++) { const x = -52 + k * 13 + az() * 5, z = -37 - az() * 11, y = 2.6 + az() * 1.6; for (let i = 0; i < 6; i++) T.poner('esf', ['#d4eef2', '#ffffff'], { p: [x + (i - 2.5) * 0.85, y + Math.sin(i * 1.26) * 0.3 + (i % 5 ? 0.35 : 0), z + (az() - 0.5) * 0.7], s: [0.95 + az() * 0.4, 0.62 + (i % 5 ? 0.3 : 0), 0.8], b: 0 }); } }, mats.hoja, false);
  // Gaviotas.
  const TG = tallerCosta();
  TG.poner('esf', ['#dcecf0', '#ffffff'], { p: [0, 0, 0], s: [0.13, 0.12, 0.34], b: 0 }); TG.poner('cono5', '#ffb03a', { p: [0, 0.03, 0.44], s: [0.035, 0.16, 0.035], r: [1.57, 0, 0], b: 0 }); TG.poner('esf', '#ffffff', { p: [0, 0.05, 0.29], s: [0.09, 0.09, 0.11], b: 0 });
  for (const s of [-1, 1]) TG.rejilla(5, 2, (u, v) => [s * (0.06 + u * 0.92), 0.05 + 0.16 * Math.sin(u * 2.4), (v - 0.5) * 0.34 * (1 - u * 0.72) - u * u * 0.26], (u) => (u > 0.8 ? '#4a5a62' : u > 0.55 ? '#b4c8d0' : '#f4fbfb'), { b: 0, me: () => 0.55, luz: [0, 1, 0] });
  TG.hoja([0, 0.02, -0.25], [0, 0.02, -0.56], 0.24, [0, 1, 0], '#ffffff', '#dcecf0');
  const gaviotas = new THREE.InstancedMesh(TG.geo(), mats.ala, 9); gaviotas.castShadow = true; gaviotas.frustumCulled = false; raiz.add(gaviotas);
  const bandada = Array.from({ length: 9 }, (_, i) => ({ r: 4 + az() * 6, f: az() * TAU, v: (0.24 + az() * 0.14) * (i % 2 ? 1 : -1), y: 5 + az() * 3, dx: (az() - 0.5) * 26, dz: -5 - az() * 9 }));
  // Peces en lo bajo.
  const TP = tallerCosta();
  TP.poner('esf', ['#ffffff', '#c8c8c8'], { s: [0.1, 0.05, 0.27], b: 0, ag: 0.22 }); TP.hoja([0, 0.01, -0.2], [0.12, 0.01, -0.44], 0.13, [0, 1, 0], '#ffffff', '#ffffff', 0); TP.hoja([0, 0.01, -0.2], [-0.12, 0.01, -0.44], 0.13, [0, 1, 0], '#ffffff', '#ffffff', 0);
  const peces = new THREE.InstancedMesh(TP.geo(), mats.hoja, 44); peces.frustumCulled = false; raiz.add(peces);
  const banco = [], tono = new THREE.Color();
  for (let i = 0; i < 44; i++) { const g = Math.floor(i / 5), x = g < 3 ? [0, 7.6, 1.6][g] + (az() - 0.5) * 2 : -36 + (g - 3) * 11 + (az() - 0.5) * 3, z = mapa.orilla(x) - (g < 3 ? 4 + g * 2.6 : 3.6 + az() * 2); banco.push({ x, z, r: 0.8 + az() * 1.1, f: (i % 5) * 0.32 + g, v: (0.5 + (g % 3) * 0.12) * (g % 2 ? 1 : -1) }); peces.setColorAt(i, tono.set(['#ff8a3f', '#ffd24a', '#dff6f4', '#ff6f5a', '#3f8fc4'][g % 5])); }
  // Fuego de la fogata.
  let fuego = null;
  if (vivo.fogata) {
    const T = tallerCosta();
    for (const [r, h, c, d] of [[0.3, 0.95, '#ff6a1f', '#ffa52e'], [0.21, 0.72, '#ffa52e', '#ffd84a'], [0.12, 0.46, '#fff0a0', '#ffffff']]) T.torno([[r * 0.7, 0], [r, h * 0.2], [r * 0.72, h * 0.5], [r * 0.3, h * 0.8], [0, h]], 8, (u, v) => mezclaCosta(c, d, 1 - v), { b: 0, me: (u, v) => v * 2.4 });
    const m = new THREE.MeshBasicMaterial({ vertexColors: true }); vestirCosta(m, 'fuego'); m.color.setScalar(1.35); propias.push(m);
    fuego = new THREE.Mesh(T.geo(), m); fuego.position.set(vivo.fogata.x, 0.1, vivo.fogata.z); raiz.add(fuego);
  }
  // Perla y haz del faro.
  const mPerla = toon('#f4f0e4', { brillo: 0.01, emisivo: '#fff0b8' }), perla = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), mPerla), yLuz = 0.7 + 4.9 + 0.9;
  const haz = new THREE.Mesh(cuadrosLuzCosta([1, -1].flatMap((s) => [[[-0.3, 0, s * 0.5], [0.3, 0, s * 0.5], [3.6, -1.2, s * 20], [-3.6, -1.2, s * 20]], [[0, -0.35, s * 0.5], [0, 0.35, s * 0.5], [0, 2.2, s * 20], [0, -4.6, s * 20]]])), matLuzCosta('#ffe9a0', 0.36, false));
  const faro = vivo.faro || { x: 23, z: -20 };
  perla.position.set(faro.x, yLuz, faro.z); haz.position.copy(perla.position); haz.visible = false; haz.frustumCulled = false; haz.renderOrder = 5; raiz.add(perla, haz);
  // Rayos de luz que bajan entre los mangles.
  const rayos = [];
  for (let i = 0; i < 15; i++) { const x = zona.manglar.x + (az() - 0.5) * 17, z = zona.manglar.z + (az() - 0.4) * 17, w = 0.7 + az() * 0.9; rayos.push([[x - w, 0, z], [x + w, 0, z], [x - 2.4 + w * 0.7, 5, z + 1.8], [x - 2.4 - w * 0.7, 5, z + 1.8]]); }
  const velo = new THREE.Mesh(cuadrosLuzCosta(rayos), matLuzCosta('#fff0a8', 0.2, true)); velo.renderOrder = 5; raiz.add(velo);

  // Se fija a qué distancia está la cámara, para recortar justo lo que ve.
  let lejosCam = 46;
  raiz.children[0].onBeforeRender = (_, __, cam) => { if (cam.isPerspectiveCamera) lejosCam = clamp(cam.position.y / 0.743, 16, 46); };
  const o = new THREE.Object3D();
  let chorro = 0;
  return {
    raiz,
    luz: { aire: '#a9e2ec', cielo: '#dff3ff', suelo: '#c99a7a', ambiente: 1.55, sol: '#fff0cc', solFuerza: 2.75, solDir: [-13, 21, 7], borde: '#fff2cc', bordeFuerza: 0.36, neblina: [12, 52] },
    avanzar(dt, t, ctx) {
      const { x: cx, z: cz, brillo, polvo, calma } = ctx, h = ctx.heroe || ctx;
      HEROE_COSTA.value.set(h.x, 0.8, h.z);
      const cerca = (x, z, d) => Math.abs(x - cx) < d && Math.abs(z - cz) < d;
      const alNorte = cz < 14;
      velero.visible = cola.visible = nubes.visible = cz < 0;
      if (cz < 0) {
        const va = t * 0.045 + 0.2, x = 6 + Math.sin(va) * 17; velero.position.set(x, -0.95 + Math.sin(t * 0.9) * 0.08, -34.5 - Math.cos(va * 2) * 1.5); velero.rotation.set(Math.sin(t * 0.8) * 0.05, Math.cos(va) > 0 ? 0.1 : Math.PI - 0.1, Math.sin(t * 0.6) * 0.05);
        nubes.position.x = Math.sin(t * 0.02) * 9;
        // La ballena sopla y luego enseña la cola.
        const c = (t % 17) / 17, y = c > 0.45 && c < 0.8 ? Math.sin(((c - 0.45) / 0.35) * Math.PI) : 0;
        cola.visible = y > 0.02; cola.position.set(-4, -2.9 + y * 2.3, -33.5); cola.rotation.set(-0.3 + c * 0.8, 0.3, 0);
        chorro += dt; if (c > 0.12 && c < 0.24 && chorro > 0.05) { chorro = 0; brillo.emitir(-4, -0.6, -33.5, { n: 2, vel: 0.7, vy: 6.5, vida: 1.1, tam: 0.6, colores: ['#eafcff', '#bff0f4'], gravedad: 7 }); }
      }
      gaviotas.visible = true;
      bandada.forEach((g, i) => { const a = g.f + t * g.v, s = Math.sign(g.v), bx = clamp(cx * 0.5 + g.dx, -30, 30), bz = Math.min(cz * 0.35 - 2, 6) + g.dz * 0.8; o.position.set(bx + Math.cos(a) * g.r, g.y + Math.sin(t * 0.5 + i) * 0.4, bz + Math.sin(a) * g.r * 0.7); o.rotation.set(0, Math.atan2(-Math.sin(a) * s, Math.cos(a) * 0.7 * s), 0); o.rotateZ(0.35 * s); o.scale.setScalar(0.92); o.updateMatrix(); gaviotas.setMatrixAt(i, o.matrix); });
      gaviotas.instanceMatrix.needsUpdate = true;
      peces.visible = alNorte;
      if (alNorte) {
        banco.forEach((p, i) => { const a = p.f + t * p.v * 0.6, s = Math.sign(p.v), x = p.x + Math.cos(a) * p.r * 1.7, z = p.z + Math.sin(a) * p.r; o.position.set(x, nivel(x, z) + 0.035, z); o.rotation.set(0, Math.atan2(-Math.sin(a) * 1.7 * s, Math.cos(a) * s) + Math.sin(t * 7 + i) * 0.16, 0); o.scale.setScalar(1); o.updateMatrix(); peces.setMatrixAt(i, o.matrix); });
        peces.instanceMatrix.needsUpdate = true;
      }
      const luce = !!ctx.fin || ctx.mision >= 6;
      haz.visible = luce && cerca(faro.x, faro.z, 40);
      mPerla.emissiveIntensity = luce ? 1.7 + (calma ? 0 : 0.25 * Math.sin(t * 2.1)) : 0.01; mPerla.color.set(luce ? '#fff6d8' : '#a9b4b4');
      haz.rotation.y = t * (calma ? 0.22 : 0.5);
      velo.visible = cx < 4 && cz > 2;
      if (fuego && cerca(fuego.position.x, fuego.position.z, 24)) {
        fuego.scale.set(1 + Math.sin(t * 9) * 0.07, 1 + Math.sin(t * 12.3) * 0.12, 1 + Math.cos(t * 10) * 0.07); fuego.rotation.y = t * 0.8;
        if (Math.random() < dt * 5) polvo.emitir(fuego.position.x, 1.1, fuego.position.z, { n: 1, vel: 0.22, vy: 1.1, vida: 2.6, tam: 0.8, colores: ['#fff6ea', '#e4ded8'], gravedad: -0.18 });
        if (Math.random() < dt * 7) brillo.emitir(fuego.position.x, 0.7, fuego.position.z, { n: 1, vel: 0.5, vy: 1.8, vida: 0.9, tam: 0.13, colores: ['#ffb03a', '#ff7a2f'], gravedad: -0.6 });
      }
      // Lo que flota en cada lugar: mariposas de luz en el manglar, arena en las dunas, brisa en la playa.
      if (Math.random() < dt * 6) {
        const x = cx + (Math.random() - 0.5) * 20, z = cz + (Math.random() - 0.5) * 16;
        if (ctx.zona === 'manglar') brillo.emitir(x, 0.5 + Math.random() * 1.8, z, { n: 1, vel: 0.3, vy: 0.2, vida: 2.2, tam: 0.2, colores: ['#f2ff9a', '#ffe9a0'], gravedad: 0 });
        else if (ctx.zona === 'dunas') polvo.emitir(x, 0.12, z, { n: 1, vel: 2, vy: 0.3, vida: 1.6, tam: 0.3, colores: ['#ffe9bd', '#f7d596'], gravedad: 0.1, dir: 0.3, abanico: 0.4 });
        else if (campo.mar(x, z) < -0.5) brillo.emitir(x, nivel(x, z) + 0.15, z, { n: 1, vel: 0.1, vy: 0.3, vida: 0.9, tam: 0.22, colores: ['#ffffff', '#eaffff'], gravedad: 0 });
      }
    },
    recortar(x, z, medio) {
      const q = medio > 26 ? Math.min(27, lejosCam) : lejosCam, norte = -q * 0.57 - 4.5, sur = q * 0.33 + 5.5; // a lo ancho la cámara nunca pasa de 27
      for (const { m, mat, col, n, largoZ } of recortables) {
        const M = m.instanceMatrix.array, C = m.instanceColor.array;
        let k = 0;
        for (let i = 0; i < n; i++) {
          const dx = mat[i * 16 + 12] - x, dz = mat[i * 16 + 14] - z;
          if (Math.abs(dx) > medio || dz < Math.max(largoZ[0], norte) || dz > Math.min(largoZ[1], sur)) continue;
          for (let j = 0; j < 16; j++) M[k * 16 + j] = mat[i * 16 + j];
          for (let j = 0; j < 3; j++) C[k * 3 + j] = col[i * 3 + j];
          k++;
        }
        m.count = k; m.visible = k > 0;
        m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
      }
    },
    soltar() {
      raiz.traverse((n) => { if (n.isMesh) { n.geometry.dispose(); n.material.dispose(); if (n.isInstancedMesh) n.dispose(); } });
      for (const x of propias) x.dispose();
      recortables.length = 0;
    },
  };
}

// ───────────────────────────── Mapa ─────────────────────────────────────────

/** Mapa de la costa visto desde arriba, pintado como carta de marinero. */
export function pintarMapaCosta(c, w, mapa) {
  const lado = (mapa.lado.x + 8) * 2, k = w / lado, px = (v) => (v + lado / 2) * k, N = 200;
  const campo = medirCosta(mapa), pinta = pintorCosta(campo, mapa), chico = document.createElement('canvas');
  chico.width = chico.height = N;
  const cc = chico.getContext('2d'), im = cc.createImageData(N, N), aS = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  const agua = [[0, '#eafff6'], [0.7, '#8fe6d6'], [3.5, '#3cc4c8'], [9, '#1f8fbe'], [20, '#1c5f9c'], [40, '#1a4a86']].map(([d, h]) => [d, rgbCosta(h)]);
  for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) {
    const x = ((i + 0.5) / N) * lado - lado / 2, z = ((j + 0.5) / N) * lado - lado / 2, d = campo.mar(x, z);
    let q;
    if (d < 0) { const n = -d; let s = 0; while (s < 4 && n > agua[s + 1][0]) s++; q = mezclaCosta(agua[s][1], agua[s + 1][1], clamp((n - agua[s][0]) / (agua[s + 1][0] - agua[s][0]), 0, 1)); } else { q = pinta(x, z); if (d < 1.2) q = mezclaCosta(q, '#c78d5c', 0.5); }
    im.data[o] = aS(q[0]); im.data[o + 1] = aS(q[1]); im.data[o + 2] = aS(q[2]); im.data[o + 3] = 255;
  }
  cc.putImageData(im, 0, 0);
  c.save();
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(chico, 0, 0, w, w);
  c.lineCap = c.lineJoin = 'round';
  const punto = (x, z, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(px(x), px(z), r * k, 0, TAU); c.fill(); };
  const caja = (x, z, a, b, col) => { c.fillStyle = col; c.fillRect(px(x - a), px(z - b), a * 2 * k, b * 2 * k); };
  // Olitas dibujadas en el mar.
  c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 0.22 * k;
  for (const [x, z] of [[-34, -24], [-22, -32], [-10, -24], [-2, -37], [12, -31], [34, -34], [37, -22], [-37, -38], [14, -19], [-16, -40]]) { c.beginPath(); for (let i = 0; i < 3; i++) c.arc(px(x + i * 1.5), px(z), 0.75 * k, Math.PI, 0); c.stroke(); }
  // Orilla y caminos.
  c.strokeStyle = '#fffdf0'; c.lineWidth = 0.55 * k; c.beginPath(); for (let x = -lado / 2; x <= lado / 2; x += 0.5) { const z = mapa.orilla(x); if (x === -lado / 2) c.moveTo(px(x), px(z)); else c.lineTo(px(x), px(z)); } c.stroke();
  for (const [ancho, col] of [[2.5, '#b87a48'], [1.8, '#ffeab8']]) { c.strokeStyle = col; c.lineWidth = ancho * k; for (const cam of mapa.caminos) { c.beginPath(); cam.forEach(([x, z], i) => (i ? c.lineTo(px(x), px(z)) : c.moveTo(px(x), px(z)))); c.stroke(); } }
  for (const d of mapa.decor) if (d.tipo === 'poza' || d.tipo === 'charca') for (const [m, col] of [[1.18, d.tipo === 'poza' ? '#a88a70' : '#4a5a30'], [1, d.tipo === 'poza' ? '#3cc8c8' : '#4f8a58']]) { c.fillStyle = col; c.beginPath(); c.ellipse(px(d.x), px(d.z), d.w * d.tam * m * k, d.d * d.tam * m * k, -d.rot, 0, TAU); c.fill(); }
  const M = mapa.muelle; caja(M.x + 0.4, (M.z0 + 2.6 + M.z1) / 2 + 0.4, M.ancho + 0.4, (M.z0 + 2.6 - M.z1) / 2, 'rgba(20,50,80,0.4)'); caja(M.x, (M.z0 + 2.6 + M.z1) / 2, M.ancho + 0.4, (M.z0 + 2.6 - M.z1) / 2, '#8a5836');
  for (let z = M.z1; z < M.z0 + 2.4; z += 0.9) caja(M.x, z + 0.4, M.ancho + 0.2, 0.32, '#d9ae7a');
  for (const d of mapa.decor) {
    if (d.tipo === 'roca') { punto(d.x + 0.2, d.z + 0.25, 0.8 * d.tam, 'rgba(60,40,40,0.35)'); punto(d.x, d.z, 0.75 * d.tam, '#b89c86'); punto(d.x - 0.15, d.z - 0.2, 0.42 * d.tam, '#dcc4a8'); }
    if (d.tipo === 'mangle') { punto(d.x + 0.25, d.z + 0.35, 1.35 * d.tam, 'rgba(20,40,30,0.4)'); punto(d.x, d.z, 1.3 * d.tam, '#2f7046'); punto(d.x - 0.3, d.z - 0.35, 0.75 * d.tam, '#5a9c4c'); }
    if (d.tipo === 'caracolota') { punto(d.x, d.z, 0.7 * d.tam, '#c96a55'); punto(d.x, d.z, 0.52 * d.tam, '#ffc4a8'); }
  }
  for (const d of mapa.decor) if (d.tipo === 'palmera') { c.save(); c.translate(px(d.x), px(d.z)); c.rotate(d.rot); for (const [o, col, r] of [[0.3, 'rgba(60,50,30,0.35)', 1.5], [0, '#2f7f46', 1.5], [0, '#7ab84e', 0.95]]) { c.strokeStyle = col; c.lineWidth = 0.42 * k; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + (r < 1 ? 0.5 : 0); c.beginPath(); c.moveTo(o * k, o * k); c.quadraticCurveTo((o + Math.cos(a) * r * 0.6) * k, (o + Math.sin(a) * r * 0.6) * k, (o + Math.cos(a + 0.35) * r * d.tam) * k, (o + Math.sin(a + 0.35) * r * d.tam) * k); c.stroke(); } } c.restore(); }
  for (const d of mapa.decor) {
    if (d.tipo === 'cabanapesca') { const col = ['#2f7fc0', '#f6bf3f', '#ee6f59'][d.tono % 3]; caja(d.x + 0.35, d.z + 0.45, 2.1, 1.7, 'rgba(50,30,30,0.4)'); caja(d.x, d.z, 2.1, 1.7, '#7a4a34'); caja(d.x, d.z - 0.3, 1.9, 1.2, '#e8c67c'); caja(d.x, d.z + 1.2, 1.9, 0.35, col); }
    else if (d.tipo === 'palapa') { punto(d.x + 0.3, d.z + 0.4, 2.1, 'rgba(50,30,30,0.35)'); punto(d.x, d.z, 2, '#b98a4a'); punto(d.x, d.z, 1.4, '#e8c67c'); punto(d.x, d.z, 0.5, '#fbe6ac'); }
    else if (d.tipo === 'fogata') { punto(d.x, d.z, 0.9, '#6a4a40'); punto(d.x, d.z, 0.55, '#ff8a2f'); }
    else if (d.tipo === 'castillo') { caja(d.x, d.z, 0.9, 0.8, '#b87a48'); caja(d.x, d.z, 0.65, 0.55, '#ffdf9f'); }
    else if (d.tipo === 'barca' || d.tipo === 'barco') {
      const g = d.tipo === 'barco' ? 4.9 : 1.6, b = d.tipo === 'barco' ? 1.9 : 0.75;
      c.save(); c.translate(px(d.x), px(d.z)); c.rotate(-d.rot);
      for (const [m, col] of [[1.1, '#6a3f2c'], [0.94, d.tipo === 'barco' ? '#c98f5a' : ['#1f8fb4', '#e8604a', '#f2b632'][d.tono % 3]]]) { c.fillStyle = col; c.beginPath(); c.moveTo(g * m * k, 0); c.quadraticCurveTo(g * 0.4 * k, b * 1.2 * m * k, -g * m * k, b * 0.7 * m * k); c.lineTo(-g * m * k, -b * 0.7 * m * k); c.quadraticCurveTo(g * 0.4 * k, -b * 1.2 * m * k, g * m * k, 0); c.fill(); }
      if (d.tipo === 'barco') { c.fillStyle = '#fff4dc'; c.fillRect(-1.2 * k, -1 * k, 2.6 * k, 1.5 * k); c.fillStyle = '#ff8a6a'; c.fillRect(-0.6 * k, -0.7 * k, 0.9 * k, 0.8 * k); }
      c.restore();
    } else if (d.tipo === 'faro') { punto(d.x + 0.5, d.z + 0.6, 2.5, 'rgba(50,30,30,0.4)'); punto(d.x, d.z, 2.5, '#8a6a58'); for (const [r, col] of [[2.1, '#fff6e4'], [1.65, '#e94f41'], [1.2, '#fff6e4'], [0.75, '#ffc64a']]) punto(d.x, d.z, r, col); }
  }
  c.restore();
}
