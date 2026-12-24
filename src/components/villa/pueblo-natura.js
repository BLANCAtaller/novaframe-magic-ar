/**
 * Naturaleza del pueblo: árboles de hojas, pasto, flores, piso y agua.
 *
 * Los árboles son nubes de hojitas: tarjetas con dibujo de hojas cuya luz se
 * calcula como si fueran una copa redonda, así se ven frondosos y pintados y
 * no como bolas. Cada especie se dibuja una sola vez y se repite por todo el
 * pueblo (InstancedMesh). El viento las mueve en la tarjeta de video.
 */

import * as THREE from 'three';
import { TAU, semilla, clamp } from './datos.js';
import { toon, lienzoTextura } from './modelos.js';
import { ALDEA, CAMINOS_ALDEA, DECOR_ALDEA } from './aldea.js';

/** Reloj del viento y el agua, común a todo el pueblo. */
export const VIENTO = { value: 0 };
/** Mirilla: lo alto que tapa a Matías se deshace en un círculo. xy = centro en pixeles, z = radio, w = distancia. */
export const MIRILLA = { value: new THREE.Vector4(0, 0, 0, 0) };

const MIRILLA_GLSL = `
  float lejosM = distance(gl_FragCoord.xy, mirilla.xy) / max(mirilla.z, 1.0);
  if (lejosM < 1.0 && 1.0 / gl_FragCoord.w < mirilla.w - 1.1) {
    ivec2 pm = ivec2(gl_FragCoord.xy) % 4;
    float bayer = float((pm.x ^ pm.y) * 2 + (pm.y & 1) * 5 + pm.x) / 14.0;
    if (smoothstep(0.62, 1.0, lejosM) <= clamp(bayer, 0.04, 0.96)) discard;
  }`;

/** Agrega la mirilla a un material (conserva lo que ya tuviera). */
export function conMirilla(m) {
  const antes = m.onBeforeCompile, clave = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (sh, r) => {
    antes?.call(m, sh, r);
    sh.uniforms.mirilla = MIRILLA;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec4 mirilla;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${MIRILLA_GLSL}`);
  };
  m.customProgramCacheKey = () => `${clave ? clave() : ''}-mirilla`;
  return m;
}

// ───────────────────────────── Dibujos de hojas ─────────────────────────────

/** Un racimo de hojas en blanco y grises (el color lo pone cada especie). La esquina es opaca: sirve para troncos. */
function dibujoFollaje(clase) {
  const az = semilla({ hoja: 11, aguja: 22, flor: 33, tira: 44, pasto: 55 }[clase]);
  const t = lienzoTextura(256, 256, (c, w) => {
    c.clearRect(0, 0, w, w);
    const gris = (a, b) => { const v = Math.round(255 * (a + az() * (b - a))); return `rgb(${v},${v},${v})`; };
    if (clase === 'hoja') {
      for (let capa = 0; capa < 3; capa++) for (let i = 0; i < 44; i++) {
        const a = az() * TAU, r = Math.sqrt(az()) * w * (0.42 - capa * 0.05);
        c.save();
        c.translate(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r);
        c.rotate(a + (az() - 0.5) * 1.6);
        const l = w * (0.075 + az() * 0.035), g = l * 0.5;
        c.fillStyle = gris(0.5 + capa * 0.18, 0.68 + capa * 0.16);
        c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, -g * 1.7, l, 0); c.quadraticCurveTo(0, g * 1.7, -l, 0); c.fill();
        c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-l * 0.8, 0); c.lineTo(l * 0.8, 0); c.stroke();
        c.restore();
      }
    } else if (clase === 'aguja') {
      c.lineCap = 'round';
      for (let i = 0; i < 150; i++) {
        const k = az(), x = w * (0.06 + k * 0.86), lado = i % 2 ? 1 : -1;
        const l = w * 0.36 * (1 - k * 0.72) * (0.7 + az() * 0.4);
        c.strokeStyle = gris(0.52 + k * 0.2, 0.8 + k * 0.2); c.lineWidth = 7.5;
        c.beginPath(); c.moveTo(x, w / 2); c.lineTo(Math.min(w * 0.985, x + l * 0.62), w / 2 + lado * l); c.stroke();
      }
    } else if (clase === 'flor') {
      for (let i = 0; i < 60; i++) {
        const a = az() * TAU, r = Math.sqrt(az()) * w * 0.4, x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r, t0 = w * (0.034 + az() * 0.022);
        c.fillStyle = gris(0.62 + (i / 60) * 0.2, 0.82 + (i / 60) * 0.18);
        for (let k = 0; k < 5; k++) { const b = (k / 5) * TAU + a; c.beginPath(); c.ellipse(x + Math.cos(b) * t0, y + Math.sin(b) * t0, t0, t0 * 0.72, b, 0, TAU); c.fill(); }
        c.fillStyle = 'rgba(120,120,120,0.6)'; c.beginPath(); c.arc(x, y, t0 * 0.42, 0, TAU); c.fill();
      }
    } else if (clase === 'tira') {
      for (let i = 0; i < 11; i++) {
        const x = w * (0.08 + i * 0.084), largo = w * (0.62 + az() * 0.34);
        for (let y = 0; y < largo; y += 11) {
          for (const l of [-1, 1]) { c.fillStyle = gris(0.55, 1); c.beginPath(); c.ellipse(x + l * 5 + Math.sin(y * 0.03 + i) * 5, y + 8, 4.6, 10, -l * 0.6, 0, TAU); c.fill(); }
        }
      }
    }
    c.fillStyle = '#fff';
    c.fillRect(0, w - 12, 12, 12);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  // La orilla de las hojas no se aclara al verlas de lejos.
  t.premultiplyAlpha = false;
  return t;
}
const dibujos = new Map();
const follaje = (k) => { if (!dibujos.has(k)) dibujos.set(k, dibujoFollaje(k)); return dibujos.get(k); };

const materiales = new Map();
/** Material de hojas: dos caras, recortado, con viento. `fuerza` es cuánto se mece. */
function matFollaje(clase, fuerza = 1) {
  const id = clase + fuerza;
  if (materiales.has(id)) return materiales.get(id);
  const m = toon('#ffffff', { mapa: follaje(clase) });
  m.vertexColors = true;
  m.side = THREE.DoubleSide;
  m.alphaTest = 0.42;
  const antes = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => {
    antes(sh);
    sh.uniforms.viento = VIENTO;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float viento;\nattribute float mece;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 lugar = vec2(instanceMatrix[3].x, instanceMatrix[3].z);
        #else
          vec2 lugar = vec2(0.0);
        #endif
        float rafaga = 0.6 + 0.4 * sin(viento * 0.7 + lugar.x * 0.12 + lugar.y * 0.09);
        float ola = sin(viento * 1.7 + lugar.x * 0.5 + lugar.y * 0.4) * rafaga;
        float hojita = sin(viento * 5.0 + position.x * 7.0 + position.z * 9.0 + lugar.x) * 0.35;
        transformed.x += mece * (ola + hojita) * ${(0.075 * fuerza).toFixed(3)};
        transformed.z += mece * (ola * 0.5 - hojita) * ${(0.06 * fuerza).toFixed(3)};
        transformed.y += mece * hojita * ${(0.03 * fuerza).toFixed(3)};`);
    // La luz de la copa no se voltea en la cara de atrás de la hoja.
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
      .replace('colorBorde * fuerzaBorde *', 'colorBorde * fuerzaBorde * 0.12 *');
  };
  m.customProgramCacheKey = () => `follaje-${id}`;
  materiales.set(id, m);
  return m;
}

// ───────────────────────────── Armado de un árbol ───────────────────────────

/** Junta tarjetas y sólidos en una sola geometría con color y vaivén por vértice. */
function costal() {
  const P = [], N = [], U = [], C = [], W = [], I = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3(), mat = new THREE.Matrix4(), mn = new THREE.Matrix3(), q = new THREE.Quaternion(), col = new THREE.Color();
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), aux = new THREE.Vector3();
  const vertice = (p, nn, u, w, c, me) => { P.push(p.x, p.y, p.z); N.push(nn.x, nn.y, nn.z); U.push(u, w); C.push(c.r, c.g, c.b); W.push(me); };
  return {
    /** Tarjeta de hojas centrada en `p`, mirando a `mira`, iluminada como `luz`. */
    hoja(p, mira, ancho, alto, giro, luz, color, mece, colorAbajo = null) {
      const b = P.length / 3;
      Z.copy(mira).normalize();
      X.set(0, 1, 0).cross(Z);
      if (X.lengthSq() < 1e-4) X.set(1, 0, 0); else X.normalize();
      X.applyAxisAngle(Z, giro);
      Y.copy(Z).cross(X);
      n.copy(luz).normalize();
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        v.copy(p).addScaledVector(X, (x * ancho) / 2).addScaledVector(Y, (y * alto) / 2);
        col.set(y < 0 && colorAbajo ? colorAbajo : color);
        vertice(v, n, (x + 1) / 2, (y + 1) / 2, col, mece);
      }
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    },
    /** Rama o tronco que adelgaza de `a` a `z`. */
    rama(a, z, ra, rz, color, lados = 7, mece0 = 0, mece1 = 0) {
      const b = P.length / 3;
      aux.subVectors(z, a);
      q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), aux.clone().normalize());
      const claro = new THREE.Color(color), oscuro = claro.clone().multiplyScalar(0.72);
      for (let k = 0; k <= 1; k++) for (let i = 0; i <= lados; i++) {
        const t = (i / lados) * TAU, r = k ? rz : ra;
        n.set(Math.cos(t), 0.1, Math.sin(t)).applyQuaternion(q).normalize();
        v.copy(k ? z : a).addScaledVector(n, r);
        vertice(v, n, 0.02, 0.02, k ? claro : oscuro, k ? mece1 : mece0);
      }
      for (let i = 0; i < lados; i++) { const o = b + i, u = o + lados + 1; I.push(o, u, o + 1, o + 1, u, u + 1); }
    },
    /** Bulto liso de relleno (el fondo oscuro de la copa, una fruta). */
    bulto(p, s, color, mece = 0, geo = new THREE.IcosahedronGeometry(1, 1)) {
      const b = P.length / 3, G = geo.attributes;
      mat.compose(p, q.identity(), s);
      mn.getNormalMatrix(mat);
      col.set(color);
      for (let i = 0; i < G.position.count; i++) {
        v.fromBufferAttribute(G.position, i).applyMatrix4(mat);
        n.fromBufferAttribute(G.position, i).applyMatrix3(mn).normalize();
        vertice(v, n, 0.02, 0.02, col, mece);
      }
      if (geo.index) for (let i = 0; i < geo.index.count; i++) I.push(b + geo.index.getX(i));
      else for (let i = 0; i < G.position.count; i++) I.push(b + i);
    },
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

/** Copa de hojas alrededor de varias nubes [x, y, z, radio]. */
function copa(S, az, nubes, { sombra, medio, luz, n = 34, tam = 0.62, aplasta = 0.85, fondo = 0.62, cuelga = 0 }) {
  const yMin = Math.min(...nubes.map((q) => q[1] - q[3])), yMax = Math.max(...nubes.map((q) => q[1] + q[3] * aplasta));
  const centro = V3(0, 0, 0);
  nubes.forEach((q) => centro.add(V3(q[0], q[1], q[2])));
  centro.divideScalar(nubes.length);
  for (const [x, y, z, r] of nubes) {
    S.bulto(V3(x, y, z), V3(r * fondo, r * fondo * aplasta, r * fondo), sombra, 0.6);
    const total = Math.round(n * r * 1.7);
    for (let i = 0; i < total; i++) {
      // Puntos parejos en la esfera (espiral de Fibonacci) con algo de azar.
      const h = 1 - (2 * (i + 0.5)) / total, a = i * 2.39996 + az() * 0.7, rr = Math.sqrt(1 - h * h);
      const d = V3(Math.cos(a) * rr, h, Math.sin(a) * rr);
      const p = V3(x + d.x * r * 0.9, y + d.y * r * aplasta * 0.9 - cuelga * (1 - Math.abs(h)) * r, z + d.z * r * 0.9);
      const k = (p.y - yMin) / (yMax - yMin);
      const color = k < 0.5 ? mezclaColor(sombra, medio, k * 2 + (az() - 0.5) * 0.3) : mezclaColor(medio, luz, k * 2 - 1 + (az() - 0.5) * 0.45);
      const luzDir = d.clone().multiplyScalar(0.62).add(p.clone().sub(centro).normalize().multiplyScalar(0.5)).add(V3(0, 0.18, 0));
      const mira = d.clone().add(V3((az() - 0.5) * 0.9, (az() - 0.2) * 0.9, (az() - 0.5) * 0.9));
      const t = tam * (0.8 + az() * 0.45);
      S.hoja(p, mira, t, t, az() * TAU, luzDir, color, 0.7 + k * 0.6);
    }
  }
}

function troncoConRamas(S, az, { alto, radio, color, nubes, torcido = 0.25 }) {
  let p = V3(0, -0.1, 0);
  const pasos = 4;
  for (let i = 1; i <= pasos; i++) {
    const z = V3((az() - 0.5) * torcido * i * 0.5, (alto * i) / pasos, (az() - 0.5) * torcido * i * 0.5);
    S.rama(p, z, radio * (1 - (i - 1) * 0.14), radio * (1 - i * 0.14), color, 8);
    p = z;
  }
  // Raíces que se abren en el pie.
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + az(); S.rama(V3(Math.cos(a) * radio * 2.3, -0.06, Math.sin(a) * radio * 2.3), V3(0, radio * 2.6, 0), radio * 0.3, radio * 0.62, color, 5); }
  for (const [x, y, z, r] of nubes) S.rama(p.clone().multiplyScalar(0.92), V3(x * 0.8, y - r * 0.3, z * 0.8), radio * 0.42, radio * 0.16, color, 5, 0, 0.5);
}

const ESPECIES = {
  fresno: { dibujo: 'hoja', variantes: 2, armar(S, az, v) {
    const nubes = v ? [[0, 3.3, 0, 1.15], [0.85, 2.75, 0.3, 0.85], [-0.8, 2.8, -0.2, 0.9], [0.1, 2.6, 0.85, 0.8], [0, 2.7, -0.85, 0.8]]
      : [[0, 3.5, 0, 1], [0.7, 2.9, -0.4, 0.95], [-0.75, 3, 0.35, 0.95], [0.25, 2.5, 0.75, 0.75]];
    troncoConRamas(S, az, { alto: 2, radio: 0.2, color: '#8a6446', nubes });
    copa(S, az, nubes, { sombra: '#2c5a34', medio: '#5b9440', luz: '#b9cf57', n: 40 });
  } },
  encino: { dibujo: 'hoja', variantes: 2, armar(S, az, v) {
    const nubes = v ? [[0, 2.7, 0, 1.2], [1, 2.3, 0.2, 0.85], [-1, 2.35, 0.1, 0.9], [0, 2.2, 0.95, 0.8], [0.1, 2.3, -0.95, 0.85]]
      : [[0, 3, 0.1, 1.1], [0.9, 2.4, 0.5, 0.8], [-0.85, 2.5, 0.4, 0.85], [-0.1, 2.4, -0.8, 0.9]];
    troncoConRamas(S, az, { alto: 1.6, radio: 0.27, color: '#6b4c39', nubes, torcido: 0.5 });
    copa(S, az, nubes, { sombra: '#1d4636', medio: '#3b7446', luz: '#83aa4d', n: 36, tam: 0.66 });
  } },
  jacaranda: { dibujo: 'flor', variantes: 2, armar(S, az, v) {
    const nubes = v ? [[0, 3.5, 0, 1], [1.15, 3.1, 0.2, 0.8], [-1.1, 3.15, -0.2, 0.85], [0.2, 3, 1.05, 0.78], [-0.2, 3.05, -1.05, 0.8]]
      : [[0.2, 3.6, 0.1, 0.95], [1.05, 3.2, -0.5, 0.8], [-1, 3.3, 0.45, 0.85], [0.1, 2.95, 1, 0.75]];
    troncoConRamas(S, az, { alto: 2.1, radio: 0.17, color: '#7b5a50', nubes, torcido: 0.55 });
    copa(S, az, nubes, { sombra: '#4f4a9c', medio: '#8a83dc', luz: '#cfc4ff', n: 40, aplasta: 0.62, tam: 0.6, fondo: 0.56 });
  } },
  flamboyan: { dibujo: 'flor', variantes: 1, armar(S, az) {
    const nubes = [[0, 3.1, 0, 0.95], [1.2, 2.8, 0.2, 0.8], [-1.2, 2.85, -0.1, 0.85], [0.1, 2.7, 1.1, 0.75], [0, 2.75, -1.1, 0.8]];
    troncoConRamas(S, az, { alto: 1.8, radio: 0.19, color: '#8b6a50', nubes, torcido: 0.5 });
    copa(S, az, nubes, { sombra: '#7c2a28', medio: '#e0522f', luz: '#ffab4a', n: 40, aplasta: 0.55, tam: 0.58, fondo: 0.55 });
  } },
  naranjo: { dibujo: 'hoja', variantes: 1, armar(S, az) {
    const nubes = [[0, 2.2, 0, 1], [0.4, 1.9, 0.4, 0.72], [-0.45, 1.95, -0.2, 0.75]];
    troncoConRamas(S, az, { alto: 1.3, radio: 0.13, color: '#84664a', nubes });
    copa(S, az, nubes, { sombra: '#1f5138', medio: '#3f8a42', luz: '#97c04c', n: 46, tam: 0.5 });
    const g = new THREE.IcosahedronGeometry(1, 1);
    for (let i = 0; i < 22; i++) { const a = i * 2.4, h = 0.85 - (i / 22) * 1.5, rr = Math.sqrt(1 - h * h); S.bulto(V3(Math.cos(a) * rr * 1.1, 2.12 + h * 0.98, Math.sin(a) * rr * 1.1), V3(0.115, 0.115, 0.115), i % 4 ? '#ff9422' : '#ffb84a', 0.8, g); }
  } },
  sauce: { dibujo: 'tira', variantes: 1, armar(S, az) {
    const nubes = [[0, 3.3, 0, 0.9], [0.8, 3, 0.3, 0.6], [-0.8, 3.05, -0.2, 0.62], [0, 2.95, -0.8, 0.6]];
    troncoConRamas(S, az, { alto: 2.3, radio: 0.24, color: '#77604a', nubes, torcido: 0.6 });
    for (const [x, y, z, r] of nubes) S.bulto(V3(x, y, z), V3(r, r * 0.62, r), '#4d7a3c', 0.6);
    for (let capa = 0; capa < 3; capa++) for (let i = 0; i < 15 + capa * 4; i++) {
      const a = (i / (15 + capa * 4)) * TAU + capa * 0.3 + az() * 0.2, r = 0.75 + capa * 0.4, l = 1.7 + az() * 0.7;
      const d = V3(Math.cos(a), 0, Math.sin(a));
      S.hoja(V3(d.x * r * (0.85 + az() * 0.3), 3.55 - capa * 0.26 - l / 2 + (az() - 0.5) * 0.5, d.z * r * (0.85 + az() * 0.3)), d.clone().add(V3(0, 0.12, 0)), 0.62, l * (0.75 + az() * 0.6), 0, d.clone().add(V3(0, 0.7, 0)), ['#6f9a42', '#8ab54c', '#b4d060'][capa], 1.7, ['#88b04a', '#a5c856', '#cfe07a'][capa]);
    }
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 1.1, d = V3(Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6); S.hoja(V3(Math.cos(a) * r, 3.85 - r * r * 0.35, Math.sin(a) * r), d, 0.9, 0.9, az() * 6, d, '#a9c957', 0.8); }
  } },
  oyamel: { dibujo: 'aguja', variantes: 2, armar(S, az, v) {
    const alto = v ? 5.2 : 4.4, pisos = v ? 8 : 7;
    S.rama(V3(0, -0.1, 0), V3(0, alto * 0.95, 0), 0.2, 0.03, '#6f4d38', 7);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + az(); S.rama(V3(Math.cos(a) * 0.42, -0.06, Math.sin(a) * 0.42), V3(0, 0.5, 0), 0.06, 0.13, '#6f4d38', 5); }
    for (let i = 0; i < pisos; i++) {
      const k = i / (pisos - 1), y = 0.95 + k * (alto - 1.25), r = (1 - k) * 1.25 + 0.3, m = Math.round(12 - k * 5);
      S.bulto(V3(0, y + 0.08, 0), V3(r * 0.42, 0.34 - k * 0.2, r * 0.42), '#17392f', 0.3);
      for (let j = 0; j < m; j++) {
        const a = (j / m) * TAU + i * 0.5 + az() * 0.25, d = V3(Math.cos(a), 0, Math.sin(a)), cae = 0.4 + az() * 0.16;
        // La rama nace en el tronco y baja: la tarjeta mira hacia arriba y afuera.
        const eje = d.clone().multiplyScalar(Math.cos(cae)).add(V3(0, -Math.sin(cae), 0)), arriba = d.clone().multiplyScalar(Math.sin(cae)).add(V3(0, Math.cos(cae), 0));
        ramaAguja(S, V3(0, y + 0.24, 0), eje, arriba, r * (1.05 + az() * 0.15), 0.95 - k * 0.25,
          mezclaColor('#1f4d3c', '#3a7a4c', k * 0.7 + az() * 0.3), mezclaColor('#47895a', '#a3c46a', k * 0.6 + az() * 0.4), d.clone().multiplyScalar(0.75).add(V3(0, 0.6, 0)), 0.4 + k);
      }
    }
    for (let j = 0; j < 4; j++) { const a = (j / 4) * Math.PI; ramaAguja(S, V3(0, alto - 0.55, 0), V3(0, 1, 0), V3(Math.cos(a), 0, Math.sin(a)), 0.75, 0.5, '#4d8a55', '#a8c76d', V3(0, 1, 0.3), 1.4); }
  } },
  ahuehuete: { dibujo: 'hoja', variantes: 1, armar(S, az) {
    const nubes = [[0, 5.2, 0, 1.5], [1.7, 4.4, 0.5, 1.15], [-1.7, 4.5, 0.3, 1.2], [0.3, 4.2, 1.5, 1.05], [-0.2, 4.4, -1.6, 1.15], [1.2, 4.9, -1, 1]];
    // Tronco acanalado, ancho como una casa.
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU, r = 0.52 + az() * 0.1, c = i % 2 ? '#7d5a45' : '#694a3b';
      S.rama(V3(Math.cos(a) * (1.25 + az() * 0.5), -0.12, Math.sin(a) * (1.25 + az() * 0.5)), V3(Math.cos(a) * r, 0.9, Math.sin(a) * r), 0.16, 0.4, c, 6);
      S.rama(V3(Math.cos(a) * r, 0.85, Math.sin(a) * r), V3(Math.cos(a) * 0.36, 3.6, Math.sin(a) * 0.36), 0.4, 0.26, c, 6);
    }
    for (const [x, y, z, r] of nubes) S.rama(V3(x * 0.12, 3.1, z * 0.12), V3(x * 0.8, y - r * 0.3, z * 0.8), 0.34, 0.12, '#694a3b', 6, 0, 0.4);
    copa(S, az, nubes, { sombra: '#1f4636', medio: '#48713f', luz: '#a3b050', n: 34, tam: 0.8, cuelga: 0.12 });
    // Heno que cuelga.
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1.3 + (i % 5) * 0.28, d = V3(Math.cos(a), 0, Math.sin(a)); S.hoja(V3(d.x * r, 3.3 - az() * 0.2, d.z * r), d, 0.22, 1 + az() * 0.6, 0, V3(d.x, 0.6, d.z), '#93a382', 1.6, '#c2cba6'); }
  } },
  seco: { dibujo: 'hoja', variantes: 1, armar(S, az) {
    const crece = (p, d, l, r, n) => {
      const z = p.clone().addScaledVector(d, l);
      S.rama(p, z, r, r * 0.62, n > 2 ? '#574763' : '#6d5b7a', 6, 0, 0.1);
      if (n === 0) return;
      for (let i = 0; i < (n > 2 ? 3 : 2); i++) { const a = az() * TAU; crece(z, d.clone().multiplyScalar(0.75).add(V3(Math.cos(a) * 0.75, 0.22 + az() * 0.3, Math.sin(a) * 0.75)).normalize(), l * (0.62 + az() * 0.2), r * 0.6, n - 1); }
    };
    crece(V3(0, -0.1, 0), V3(0.12, 1, 0).normalize(), 1.35, 0.27, 3);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; S.rama(V3(Math.cos(a) * 0.8, -0.08, Math.sin(a) * 0.8), V3(0, 0.55, 0), 0.07, 0.17, '#574763', 5); }
    // Hilos del hechizo que cuelgan de las ramas.
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.5 + (i % 3) * 0.35; S.rama(V3(Math.cos(a) * r, 2.5, Math.sin(a) * r), V3(Math.cos(a) * r * 1.1, 1.2 + az() * 0.5, Math.sin(a) * r * 1.1), 0.022, 0.022, '#c05cff', 4, 0.2, 1.8); }
  } },
};
/** Rama de pino: tarjeta que sale de `p` a lo largo de `eje`. */
function ramaAguja(S, p, eje, arriba, largo, ancho, colorDentro, colorFuera, luz, mece) {
  // hoja() acomoda la tarjeta con su x en `lado`; aquí x debe seguir la rama.
  const c = p.clone().addScaledVector(eje, largo / 2);
  const X = V3(0, 1, 0).cross(arriba);
  if (X.lengthSq() < 1e-4) X.set(1, 0, 0); else X.normalize();
  const Y = arriba.clone().cross(X);
  const giro = Math.atan2(eje.dot(Y), eje.dot(X));
  S.hoja(c, arriba, largo, ancho, giro, luz, mezclaColor(colorDentro, colorFuera, 0.62), mece);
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
export function crearArbolado(decor, sombras = true) {
  const g = new THREE.Group();
  const o = new THREE.Object3D(), tinte = new THREE.Color(), az = semilla(90210);
  for (const [tipo, E] of Object.entries(ESPECIES)) {
    const todos = decor.filter((d) => d.tipo === tipo);
    for (let v = 0; v < E.variantes; v++) {
      const estos = todos.filter((_, i) => i % E.variantes === v);
      if (!estos.length) continue;
      const S = costal();
      E.armar(S, semilla(tipo.length * 100 + v * 17 + 3), v);
      const m = new THREE.InstancedMesh(S.cerrar(), matFollaje(E.dibujo).clone(), estos.length);
      copiarCompilado(m.material, matFollaje(E.dibujo));
      estos.forEach((d, i) => {
        o.position.set(d.x, 0, d.z);
        o.rotation.set(0, d.rot || az() * TAU, 0);
        o.scale.setScalar(d.tam);
        o.scale.y *= 0.92 + az() * 0.18;
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        m.setColorAt(i, tinte.setHSL(0.09 + az() * 0.05, 0.25 * az(), 0.9 + az() * 0.1));
      });
      m.castShadow = sombras;
      m.frustumCulled = false;
      g.add(recortable(m));
    }
  }
  return g;
}
/** Al clonar un material se pierde su receta de sombreado: aquí se le devuelve, con mirilla. */
function copiarCompilado(m, origen) {
  m.onBeforeCompile = origen.onBeforeCompile;
  m.customProgramCacheKey = origen.customProgramCacheKey;
  conMirilla(m);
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
const pisoDuro = (x, z) => Math.hypot(x, z) < 9.3 || enCalle(x, z) || enAtrio(x, z);

/** Matas de pasto y flores regadas por el campo. `cuantas` baja en equipos chicos. */
export function crearPasto(decor, cuantas = 2600) {
  const g = new THREE.Group(), az = semilla(777);
  // Una mata: siete hojas curvas.
  const S = costal();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + az(), d = V3(Math.cos(a), 0, Math.sin(a)), h = 0.24 + az() * 0.2;
    const p0 = d.clone().multiplyScalar(0.05), p1 = d.clone().multiplyScalar(0.1).setY(h * 0.6), p2 = d.clone().multiplyScalar(0.24).setY(h);
    S.rama(p0, p1, 0.028, 0.022, '#d2d2d2', 3, 0, 0.5);
    S.rama(p1, p2, 0.022, 0.002, '#ffffff', 3, 0.5, 1.4);
  }
  const lugares = [];
  const ocupado = decor.filter((d) => d.r > 0 || d.caja || ['huerto', 'charco'].includes(d.tipo));
  for (let i = 0; i < cuantas * 2.2 && lugares.length < cuantas; i++) {
    // En manojos: así se lee como pasto que crece y no como ruido.
    const cx = (az() * 2 - 1) * ALDEA.x, cz = (az() * 2 - 1) * ALDEA.z;
    for (let k = 0; k < 5; k++) {
      const x = cx + (az() - 0.5) * 1.7, z = cz + (az() - 0.5) * 1.7;
      if (pisoDuro(x, z) || lejosDelCamino(x, z) < 1.55 + az() * 0.4) continue;
      if (ocupado.some((d) => (d.caja ? Math.abs(d.x - x) < d.caja[0] + 0.1 && Math.abs(d.z - z) < d.caja[1] + 0.1 : Math.hypot(d.x - x, d.z - z) < (d.r || 1) * 0.95))) continue;
      lugares.push([x, z]);
    }
  }
  const o = new THREE.Object3D(), c = new THREE.Color();
  const m = new THREE.InstancedMesh(S.cerrar(), matFollaje('hoja', 1.6), lugares.length);
  lugares.forEach(([x, z], i) => {
    o.position.set(x, 0, z); o.rotation.y = az() * TAU; o.scale.setScalar(0.75 + az() * 0.7); o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, colorCampo(x, z, c).offsetHSL((az() - 0.5) * 0.03, 0.04, 0.02 + az() * 0.12));
  });
  m.frustumCulled = false;
  g.add(m);
  // Flores silvestres: tallo, cinco pétalos y botón.
  const F = costal();
  F.rama(V3(0, 0, 0), V3(0.02, 0.3, 0), 0.014, 0.01, '#5d8a3e', 4, 0, 1);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; F.bulto(V3(0.02 + Math.cos(a) * 0.075, 0.31, Math.sin(a) * 0.075), V3(0.062, 0.022, 0.062), '#ffffff', 1, new THREE.OctahedronGeometry(1, 0)); }
  F.bulto(V3(0.02, 0.33, 0), V3(0.045, 0.035, 0.045), '#ffd257', 1, new THREE.OctahedronGeometry(1, 0));
  const flores = [];
  for (let i = 0; i < 95; i++) {
    const cx = (az() * 2 - 1) * 31, cz = -12 + az() * 44, tono = ['#ffffff', '#ff8fb8', '#ffb03a', '#8fb4ff', '#ff6f5a'][Math.floor(az() * 5)];
    for (let k = 0; k < 7; k++) {
      const x = cx + (az() - 0.5) * 2, z = cz + (az() - 0.5) * 2;
      if (pisoDuro(x, z) || lejosDelCamino(x, z) < 1.7 || Math.hypot(x - 23, z - 25) < 11 || ocupado.some((d) => (d.caja ? Math.abs(d.x - x) < d.caja[0] && Math.abs(d.z - z) < d.caja[1] : Math.hypot(d.x - x, d.z - z) < (d.r || 0.8)))) continue;
      flores.push([x, z, tono]);
    }
  }
  const f = new THREE.InstancedMesh(F.cerrar(), matFollaje('hoja', 1.6), flores.length);
  flores.forEach(([x, z, t], i) => { o.position.set(x, 0, z); o.rotation.y = az() * TAU; o.scale.setScalar(1 + az() * 0.7); o.updateMatrix(); f.setMatrixAt(i, o.matrix); f.setColorAt(i, c.set(t)); });
  f.frustumCulled = false;
  g.add(f);
  for (const x of g.children) { x.receiveShadow = true; recortable(x); }
  return g;
}

/** Campo de cempasúchil en surcos. */
export function crearCempasuchil({ x, z, w, d }) {
  const S = costal(), az = semilla(31);
  for (let i = 0; i < 6; i++) { const a = i * 1.05; S.hoja(V3(Math.cos(a) * 0.13, 0.14, Math.sin(a) * 0.13), V3(Math.cos(a), 0.7, Math.sin(a)), 0.36, 0.36, az() * 6, V3(Math.cos(a), 1, Math.sin(a)), '#3f7a3c', 0.6); }
  for (const [a, r, h, t] of [[0, 0, 0.42, 0.15], [1, 0.17, 0.36, 0.13], [3.1, 0.18, 0.34, 0.13], [5, 0.16, 0.38, 0.12]]) {
    const p = V3(Math.cos(a) * r, h, Math.sin(a) * r);
    S.bulto(p, V3(t, t * 0.66, t), '#e8740c', 1, new THREE.IcosahedronGeometry(1, 0));
    S.bulto(p.clone().add(V3(0, t * 0.3, 0)), V3(t * 0.72, t * 0.56, t * 0.72), '#ffa51f', 1, new THREE.IcosahedronGeometry(1, 0));
  }
  const lug = [];
  for (let i = -w / 2; i <= w / 2; i += 0.52) for (let k = -d / 2; k <= d / 2; k += 0.86) {
    const X = x + i + (az() - 0.5) * 0.14, Z = z + k + (az() - 0.5) * 0.12;
    if (Math.hypot(X + 28, Z - 3) < 0.9) continue; // ahí cayó un ovillo de la misión
    lug.push([X, Z]);
  }
  return instanciar(S.cerrar(), matFollaje('hoja', 1.2), lug, az, 0.9, 0.35);
}

/** Milpa: maíz alto por donde se puede caminar. */
export function crearMilpa({ x, z, w, d }) {
  const S = costal(), az = semilla(52);
  S.rama(V3(0, 0, 0), V3(0.03, 1.75, 0), 0.04, 0.022, '#86a044', 5, 0, 1.4);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.5, y = 0.35 + i * 0.17, d1 = V3(Math.cos(a), 0, Math.sin(a));
    const p = d1.clone().multiplyScalar(0.3).setY(y + 0.22), q2 = d1.clone().multiplyScalar(0.58).setY(y + 0.02);
    S.rama(V3(0, y, 0), p, 0.035, 0.05, '#6c9a3f', 3, y * 0.6, y * 0.9);
    S.rama(p, q2, 0.05, 0.004, '#9ec052', 3, y * 0.9, y * 1.3);
  }
  S.bulto(V3(0.09, 0.95, 0.06), V3(0.07, 0.17, 0.07), '#ffd24f', 0.8);
  for (let i = 0; i < 4; i++) { const a = i * 1.6; S.rama(V3(0.03, 1.72, 0), V3(Math.cos(a) * 0.14, 2.0, Math.sin(a) * 0.14), 0.014, 0.006, '#e2bd66', 3, 1.4, 1.9); }
  const lug = [];
  for (let i = -w / 2; i <= w / 2; i += 0.72) for (let k = -d / 2; k <= d / 2; k += 0.95) lug.push([x + i + (az() - 0.5) * 0.2, z + k + (az() - 0.5) * 0.16]);
  return instanciar(S.cerrar(), matFollaje('hoja', 1), lug, az, 0.9, 0.3, true);
}
function instanciar(geo, material, lugares, az, base, azar, tapa = false) {
  let mat = material;
  if (tapa) { mat = material.clone(); copiarCompilado(mat, material); }
  const m = new THREE.InstancedMesh(geo, mat, lugares.length), o = new THREE.Object3D(), c = new THREE.Color();
  lugares.forEach(([x, z], i) => { o.position.set(x, 0, z); o.rotation.y = az() * TAU; o.scale.setScalar(base + az() * azar); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setScalar(0.88 + az() * 0.12)); });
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

/** Qué piso va dónde: rojo = piedra, verde = tierra, azul = hojarasca. */
function pintarMascaraPiso(c, w) {
  const k = w / LADO_PISO, px = (v) => (v + LADO_PISO / 2) * k;
  c.fillStyle = '#000'; c.fillRect(0, 0, w, w);
  c.lineCap = c.lineJoin = 'round';
  c.globalCompositeOperation = 'lighter';
  c.filter = `blur(${0.55 * k}px)`;
  trazarCaminos(c, px, 2.75 * k, '#00ff00');
  for (const [x, z, r] of [[-15, 12.5, 2.6], [0, -27, 3], [-24, -21, 3], [25, -25, 3], [22, 26, 3], [9, -12, 2.6], [1.2, 22.6, 1.8], [-1, 11.6, 4], [-29.6, -4.6, 2], [-19, 16, 3.4]]) { c.fillStyle = '#00ff00'; c.beginPath(); c.arc(px(x), px(z), r * k, 0, TAU); c.fill(); }
  for (const [x, z, r] of [[0, -27, 13], [-15, -29, 9], [15, -29, 8], [-27, -20, 9]]) { const g = c.createRadialGradient(px(x), px(z), 0, px(x), px(z), r * k); g.addColorStop(0, '#0000c8'); g.addColorStop(0.7, '#000078'); g.addColorStop(1, '#000000'); c.fillStyle = g; c.fillRect(0, 0, w, w); }
  c.filter = `blur(${0.12 * k}px)`;
  c.fillStyle = '#ff0000';
  c.beginPath(); c.arc(px(0), px(0), 9 * k, 0, TAU); c.fill();
  c.fillRect(px(14.8), px(-2.4), 18.4 * k, 8.8 * k);
  c.fillRect(px(-21), px(-0.5), 7 * k, 8 * k);
  c.filter = 'none';
  c.globalCompositeOperation = 'source-over';
}

const TEJIDO = {
  // Pasto: pinceladas cortas en claro y oscuro (gris medio = no cambia el color).
  pasto(c, w, az) {
    c.fillStyle = '#9b9b9b'; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 1500; i++) {
      const x = az() * w, y = az() * w, l = 10 + az() * 18, a = -Math.PI / 2 + (az() - 0.5) * 1.1, v = 118 + Math.floor(az() * 86);
      c.strokeStyle = `rgba(${v},${v},${v - 14},0.55)`; c.lineWidth = 2 + az() * 3; c.lineCap = 'round';
      for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, w], [0, -w]]) { c.beginPath(); c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + ox + Math.cos(a) * l * 0.4, y + oy + Math.sin(a) * l * 0.7, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); c.stroke(); }
    }
  },
  // Empedrado: piedras redondeadas, cada una con su luz.
  piedra(c, w, az) {
    c.fillStyle = '#a57d62'; c.fillRect(0, 0, w, w);
    const n = 8, t = w / n, tonos = ['#e3bf98', '#d8ae87', '#ecccA6', '#cf9f7c', '#dfb591', '#e6c5a4'];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = i * t + (j % 2 ? t / 2 : 0) + (az() - 0.5) * t * 0.1, y = j * t + (az() - 0.5) * t * 0.08, a = t * (0.86 + az() * 0.07), h = t * (0.82 + az() * 0.08), r = t * (0.24 + az() * 0.1), tono = tonos[Math.floor(az() * 6)];
      for (const ox of x + a > w ? [0, -w] : [0]) {
        const X = x + ox + t * 0.06, Y = y + t * 0.08;
        c.fillStyle = 'rgba(96,58,48,0.5)'; c.beginPath(); c.roundRect(X + 1, Y + 4, a, h, r); c.fill();
        c.fillStyle = tono; c.beginPath(); c.roundRect(X, Y, a, h, r); c.fill();
        c.strokeStyle = 'rgba(255,244,222,0.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(X + r, Y + 3); c.lineTo(X + a - r, Y + 3); c.stroke();
        for (let q = 0; q < 5; q++) { c.fillStyle = az() < 0.5 ? 'rgba(140,92,70,0.18)' : 'rgba(255,246,230,0.25)'; c.beginPath(); c.ellipse(X + a * (0.15 + az() * 0.7), Y + h * (0.2 + az() * 0.6), 2 + az() * 5, 1.5 + az() * 3, az() * 3, 0, TAU); c.fill(); }
      }
    }
  },
  tierra(c, w, az) {
    c.fillStyle = '#d6a671'; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 260; i++) {
      const x = az() * w, y = az() * w, r = 3 + az() * az() * 26;
      for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, w], [0, -w]]) { c.fillStyle = az() < 0.5 ? 'rgba(178,124,78,0.2)' : 'rgba(244,208,154,0.25)'; c.beginPath(); c.ellipse(x + ox, y + oy, r * 1.6, r, 0.3, 0, TAU); c.fill(); }
    }
    for (let i = 0; i < 46; i++) {
      const x = 14 + az() * (w - 28), y = 14 + az() * (w - 28), r = 3 + az() * 7;
      c.fillStyle = 'rgba(110,68,46,0.4)'; c.beginPath(); c.ellipse(x + 1, y + 3, r, r * 0.75, 0, 0, TAU); c.fill();
      c.fillStyle = ['#e9c597', '#c9966a', '#dcb489'][i % 3]; c.beginPath(); c.ellipse(x, y, r, r * 0.75, 0, 0, TAU); c.fill();
    }
  },
};
function tejido(clase, repite) {
  const t = lienzoTextura(512, 512, (c, w) => TEJIDO[clase](c, w, semilla(clase.length * 91)));
  t.colorSpace = clase === 'pasto' ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.userData = { repite };
  return t;
}

/** El piso completo: campo pintado, empedrado, tierra y hojarasca con orillas irregulares. */
export function crearPiso() {
  const color = lienzoTextura(1024, 1024, (c, w) => pintarPisoPueblo(c, w));
  const mascara = lienzoTextura(1024, 1024, pintarMascaraPiso);
  mascara.colorSpace = THREE.NoColorSpace;
  for (const t of [color, mascara]) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const m = toon('#ffffff', { mapa: color });
  const antes = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => {
    antes(sh);
    Object.assign(sh.uniforms, { tMascara: { value: mascara }, tPasto: { value: tejido('pasto') }, tPiedra: { value: tejido('piedra') }, tTierra: { value: tejido('tierra') } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPiso;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPiso = (modelMatrix * vec4(position, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPiso;\nuniform sampler2D tMascara, tPasto, tPiedra, tTierra;')
      .replace('#include <map_fragment>', `
        vec2 uvP = clamp(vPiso / ${LADO_PISO.toFixed(1)} + 0.5, 0.0, 1.0);
        uvP.y = 1.0 - uvP.y;
        vec3 campo = texture2D(map, uvP).rgb;
        vec3 mas = texture2D(tMascara, uvP).rgb;
        float g1 = texture2D(tPasto, vPiso * 0.31).r, g2 = texture2D(tPasto, vPiso.yx * 0.083 + 0.37).r;
        float grano = g1 * 0.7 + g2 * 0.3;
        vec3 pasto = campo * (0.62 + grano * 0.62);
        vec3 hojas = mix(campo * 0.8, vec3(0.23, 0.13, 0.055), 0.35) * (0.45 + 0.95 * texture2D(tPasto, vPiso.yx * 0.22).r);
        vec3 piso = mix(pasto, hojas, smoothstep(0.25, 0.75, mas.b + (g2 - 0.6) * 0.9));
        vec3 tierra = texture2D(tTierra, vPiso * 0.21).rgb;
        float kt = mas.g + (g1 - 0.6) * 0.75;
        // Orilla: tierra más oscura donde el pasto se asoma.
        piso = mix(piso, tierra * 0.66, smoothstep(0.3, 0.42, kt));
        piso = mix(piso, tierra, smoothstep(0.44, 0.62, kt));
        vec3 piedra = texture2D(tPiedra, vPiso * 0.24).rgb;
        float kp = mas.r + (g1 - 0.6) * 0.35;
        piso = mix(piso, piedra * 0.55, smoothstep(0.3, 0.42, kp));
        piso = mix(piso, piedra, smoothstep(0.46, 0.56, kp));
        diffuseColor.rgb *= piso;`);
  };
  m.customProgramCacheKey = () => 'piso-pueblo';
  const malla = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), m);
  malla.rotation.x = -Math.PI / 2;
  malla.receiveShadow = true;
  return malla;
}

// ───────────────────────────── Agua ─────────────────────────────────────────

/** Agua de caricatura: color por profundidad, ondas claras y espuma en la orilla. */
export function crearAgua(rx, rz, { hondo = '#1f7f9c', bajo = '#63d0c4', espuma = '#f1fff6', onda = 0.13, semillaAgua = 1 } = {}) {
  const az = semilla(semillaAgua * 13), n = 48, f = new THREE.Shape();
  const fases = [az() * 6, az() * 6];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU, r = 1 + Math.sin(a * 3 + fases[0]) * onda * 0.5 + Math.sin(a * 5 + fases[1]) * onda * 0.3;
    if (i) f.lineTo(Math.cos(a) * r, Math.sin(a) * r); else f.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ShapeGeometry(f, 8);
  const m = new THREE.ShaderMaterial({
    uniforms: { viento: VIENTO, hondo: { value: new THREE.Color(hondo) }, bajo: { value: new THREE.Color(bajo) }, espuma: { value: new THREE.Color(espuma) }, onda: { value: onda }, fases: { value: new THREE.Vector2(...fases) }, medida: { value: new THREE.Vector2(rx, rz) } },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform float viento, onda; uniform vec3 hondo, bajo, espuma; uniform vec2 fases, medida; varying vec2 vP;
      // Celdas redondeadas: la red de luz que hace el sol en el agua.
      float celdas(vec2 p){ vec2 i = floor(p), f = fract(p); float d = 1.0, d2 = 1.0; for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){ vec2 g = vec2(x,y); vec2 o = fract(sin(vec2(dot(i+g,vec2(127.1,311.7)),dot(i+g,vec2(269.5,183.3))))*43758.5); o = 0.5 + 0.42*sin(viento*0.8 + 6.283*o); float q = length(g+o-f); if (q < d) { d2 = d; d = q; } else if (q < d2) d2 = q; } return d2 - d; }
      void main(){
        float a = atan(vP.y, vP.x);
        float orilla = 1.0 + (sin(a*3.0+fases.x)*onda*0.5 + sin(a*5.0+fases.y)*onda*0.3) * smoothstep(0.2, 0.75, length(vP));
        float d = (orilla - length(vP)) * min(medida.x, medida.y);
        vec2 q = vP * medida;
        vec3 c = mix(bajo, hondo, smoothstep(0.1, 2.2, d));
        float red = smoothstep(0.07, 0.0, celdas(q*0.95 + 0.25*sin(q.yx*2.3 + viento*0.6))) * (0.45 + 0.55*sin(q.x*0.9 + q.y*1.3 + viento*0.5));
        c = mix(c, mix(bajo, espuma, 0.5), clamp(red, 0.0, 1.0) * 0.5);
        float borde = smoothstep(0.16, 0.12, d + sin(a*22.0 + viento*1.3)*0.03) + smoothstep(0.05, 0.0, abs(d - 0.38 - sin(viento*0.9)*0.08)) * 0.55;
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

/** Cerros que cierran el horizonte. */
export function crearCerros() {
  const g = new THREE.Group(), az = semilla(404), S = costal();
  for (const [r, tono, n, alto] of [[50, '#5d9160', 26, 7], [64, '#7eaaa0', 22, 13]]) for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + az() * 0.1, h = alto * (0.6 + az() * 0.7);
    S.bulto(V3(Math.cos(a) * r, -1.5, Math.sin(a) * r), V3(8 + az() * 5, h, 8 + az() * 5), mezclaColor(tono, '#c7c58a', az() * 0.25), 0, new THREE.IcosahedronGeometry(1, 3));
  }
  const geo = S.cerrar();
  const mat = toon('#ffffff'); mat.vertexColors = true;
  const m = new THREE.Mesh(geo, mat);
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
