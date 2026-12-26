/**
 * Los personajes de Villa Pug, esculpidos y pintados en código.
 *
 * Cada cuerpo, cabeza, oreja y pata es una sola pieza de `escultura.js`; la
 * ropa y los accesorios van encima. Todos miran hacia +z y apoyan los pies en
 * y = 0. Devuelven un THREE.Group con `userData.partes` (lo que anima
 * animacion.js) y `userData.mats` (para el destello al recibir un golpe).
 */

import * as THREE from 'three';
import { GEO, toon, plano, pieza, eje, compactar, lienzoTextura, soltarModelo } from './modelos.js';
import { cortarTela } from './escultura.js';
import { PRENDAS, coserPrenda, esclavina, figura, flor, gorroChef, laminar, mascada, mezcla, moldear, planchar, poner, tono, tornear, tubo } from './ropa.js';

let cuadrosDetective = null;
/** Cuadritos café del sombrero de detective. */
function texturaCuadros() {
  if (!cuadrosDetective) {
    cuadrosDetective = lienzoTextura(64, 64, (c, w) => {
      c.fillStyle = '#b98249';
      c.fillRect(0, 0, w, w);
      c.globalAlpha = 0.5;
      c.fillStyle = '#5f3a1f';
      for (let i = 0; i < 2; i++) { c.fillRect(i * 32 + 8, 0, 11, w); c.fillRect(0, i * 32 + 8, w, 11); }
      c.globalAlpha = 0.7;
      c.fillStyle = '#f0c98a';
      for (let i = 0; i < 2; i++) { c.fillRect(i * 32 + 25, 0, 2, w); c.fillRect(0, i * 32 + 25, w, 2); }
    }, [3, 2]);
  }
  return cuadrosDetective;
}

/**
 * Franjas de tela sin dientes: `lista` son pares [hasta dónde, color]. El cambio
 * se difumina en `suave`, que debe andar por el alto de una fila de la malla.
 */
function franjas(v, lista, suave = 0.03) {
  let i = 0;
  while (i < lista.length - 1 && v > lista[i][0]) i++;
  const [hasta, color] = lista[i];
  if (i < lista.length - 1 && hasta - v < suave / 2) return mezcla(color, lista[i + 1][1], 0.5 - (hasta - v) / suave);
  if (i && v - lista[i - 1][0] < suave / 2) return mezcla(lista[i - 1][1], color, 0.5 + (v - lista[i - 1][0]) / suave);
  return color;
}
/** Punto del ruedo de una esclavina (mismas opciones), para colgarle borlas. */
function ruedo([r, y], { abre, ondas, vuelo, cuadra = 0.1, fondo, z = 0 }, u) {
  const a = Math.PI / 2 + abre / 2 + u * (Math.PI * 2 - abre), R = r * (1 + Math.sin(a * ondas) * vuelo + cuadra * Math.sin(2 * a) ** 2);
  return [Math.cos(a) * R, y + Math.cos(a * ondas) * vuelo * 0.35, Math.sin(a) * R * fondo + z];
}
/** Esfera con la tela puesta de frente: en las orejeras el polo hacía una telaraña. */
const esferaDeTela = () => (esferaDeTela.geo ||= (() => {
  const G = new THREE.SphereGeometry(1, 24, 14), P = G.attributes.position, U = G.attributes.uv;
  for (let i = 0; i < P.count; i++) U.setXY(i, 0.5 + P.getX(i) * 0.08, 0.5 + P.getZ(i) * 0.15);
  return G;
})());

const parpadoGeo = () => (parpadoGeo.tapa ||= new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI * 0.5));

const globos = new Map();
/**
 * Globo del ojo pintado en una sola malla: blanco con sombra del párpado, iris
 * con aro oscuro que se aclara hacia abajo, pupila y dos brillos. Los anillos
 * van más juntos en cada cambio de color, por eso las orillas salen limpias.
 */
function globoOjo(iris, pupila, brillo, lado) {
  const id = [iris, pupila, brillo, lado].join();
  if (globos.has(id)) return globos.get(id);
  const L = 36, pos = [], nor = [], col = [], ind = [], c = new THREE.Color(), v = new THREE.Vector3();
  const giro = new THREE.Matrix4().makeRotationY(-lado * 0.11), luz = brillo ? 1 + brillo * 0.45 : 1;
  const C = (h) => new THREE.Color(h);
  const blanco = C(brillo ? '#f0d8ff' : '#fffcf4'), sombra = C(brillo ? '#a878d8' : '#c3b3cb'), hondo = C(tono(iris, 0.42)), medio = C(iris), claro = C(mezcla(iris, '#fff0a8', 0.62)), orilla = C(brillo ? '#5a1286' : tono(iris, 0.2)), negro = C('#120a10');
  const rendija = pupila === 'rendija';
  // [seno del ángulo, parte]: 0 pupila, 1 iris, 2 aro, 3 blanco.
  const AROS = [...(rendija ? [[0.02, 1], [0.24, 1], [0.44, 1]] : [[0.02, 0], [0.4, 0], [0.425, 1]]), [0.56, 1], [0.67, 1], [0.695, 2], [0.765, 2], [0.79, 3], [0.9, 3], [1, 3]];
  const anillo = (seno, parte, detras = 0) => {
    for (let i = 0; i < L; i++) {
      const a = (i / L) * Math.PI * 2, z = Math.sqrt(1 - seno * seno);
      v.set(Math.cos(a) * seno, Math.sin(a) * seno, detras ? -detras : z).normalize().applyMatrix4(giro);
      pos.push(v.x, v.y, v.z); nor.push(v.x, v.y, v.z);
      const y = Math.sin(a) * seno;
      if (parte === 0) c.copy(negro);
      else if (parte === 2) c.copy(orilla);
      else if (parte === 3) c.copy(blanco).lerp(sombra, Math.min(1, Math.max(0, (y + 0.15) * 0.95)) * 0.85);
      else {
        const k = (0.5 - y / 1.34) + 0.08 * Math.cos(a * 9) * (seno > 0.5 ? 1 : 0.4);
        c.copy(hondo).lerp(medio, Math.min(1, k * 2.1)).lerp(claro, Math.max(0, k - 0.45) * 1.75).multiplyScalar(luz);
      }
      c.toArray(col, col.length);
    }
  };
  for (const [s1, p] of AROS) anillo(s1, p);
  anillo(0.93, 3, 0.36);
  for (let r = 0; r < AROS.length; r++) for (let i = 0; i < L; i++) { const q = r * L + i, w = r * L + ((i + 1) % L); ind.push(q, q + L, w, w, q + L, w + L); }
  // Parches sobre el globo: pupila de gato y brillos.
  const parche = (x, y, rx, ry, color, sale) => {
    const b = pos.length / 3, n = 18;
    c.set(color);
    for (let i = 0; i <= n * 2; i++) {
      const a = (i / n) * Math.PI * 2, k = i === n * 2 ? 0 : i < n ? 1 : 0.5, px = x + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k;
      v.set(px, py, Math.sqrt(Math.max(0.05, 1 - px * px - py * py))).multiplyScalar(sale).applyMatrix4(giro);
      pos.push(v.x, v.y, v.z); nor.push(v.x, v.y, v.z); c.toArray(col, col.length);
      const j = (i + 1) % n;
      if (i < n) ind.push(b + i, b + j, b + n + i, b + j, b + n + j, b + n + i);
      else if (i < n * 2) ind.push(b + i, b + n + j, b + n * 2);
    }
  };
  if (rendija) parche(0, 0, 0.21, 0.55, '#120a10', 1.03);
  parche(0.25, 0.33, 0.22, 0.24, '#ffffff', 1.05);
  parche(-0.27, -0.33, 0.1, 0.1, '#ffffff', 1.045);
  parche(-0.05, 0.42, 0.055, 0.055, '#ffffff', 1.045);
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  G.setIndex(ind);
  globos.set(id, G);
  return G;
}

/**
 * Ojo grande con párpado de verdad y tres gestos: abierto, feliz en arquito y
 * apretado. `trazo` es el color de la línea en los dos últimos.
 */
function ojo(padre, x, y, z, { tam = 0.1, iris = '#a8611f', pupila = 'redonda', brillo = 0, piel = '#e0b077', mira = 0.1, trazo = '#241014', pestanas = false } = {}) {
  const lado = Math.sign(x) || 1, grupo = eje(padre, [x, y, z], [-0.08, lado * mira, 0]);
  const abierto = eje(grupo), vivo = plano('#ffffff');
  vivo.vertexColors = true;
  // El globo gira solo: así miran de reojo sin mover la cabeza.
  const bola = eje(abierto);
  pieza(bola, globoOjo(iris, pupila, brillo, lado), vivo, { s: [tam, tam * 1.08, tam * 0.7], borde: 0.012, sombra: false });
  // Línea de pestañas: gruesa arriba y afilada en la punta de afuera.
  const arco = Array.from({ length: 7 }, (_, i) => { const a = 0.36 + (i / 6) * 2.3; return [Math.cos(a) * tam * 1.06 * lado, Math.sin(a) * tam * 1.13, tam * (0.3 - Math.abs(i - 3) * 0.02)]; });
  tubo(abierto, arco, tam * 0.075, plano(brillo ? '#2a0f3a' : '#2b1513'), { tramos: 12, caras: 5, borde: 0 });
  if (pestanas) for (const [a, l] of [[0.3, 0.52], [0.62, 0.5], [0.95, 0.4]]) {
    const sube = a + 0.1, c = (k) => [Math.cos(a) * tam * 1.04 * lado + Math.cos(sube) * tam * l * k * lado, Math.sin(a) * tam * 1.1 + Math.sin(sube) * tam * l * k + k * k * tam * 0.12, tam * (0.28 - k * 0.12)];
    pieza(abierto, GEO.conoBajo(), plano('#2b1513'), { p: c(0.42), s: [tam * 0.085, tam * l * 1.1, tam * 0.07], r: [0, 0, lado * (sube - Math.PI / 2)], borde: 0, sombra: false });
  }
  const parpado = eje(grupo, [0, 0, 0], [-1.05, 0, 0]);
  pieza(parpado, parpadoGeo(), toon(piel), { s: [tam * 1.1, tam * 1.14, tam * 0.98], borde: 0.012, sombra: false });
  const linea = plano(trazo), filo = trazo === '#241014' ? 0 : 0.012;
  const feliz = eje(grupo, [0, -tam * 0.3, tam * 0.75]);
  tubo(feliz, Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (0.03 + (i / 6) * 0.94); return [Math.cos(a) * tam * 0.88, Math.sin(a) * tam * 0.88, 0]; }), tam * 0.12, linea, { tramos: 14, borde: filo });
  const apretado = eje(grupo, [0, 0, tam * 0.85]);
  for (const k of [-1, 1]) pieza(apretado, GEO.capsula(), linea, { p: [0, k * tam * 0.33, 0], s: [tam * 0.14, tam * 0.46, tam * 0.14], r: [0, 0, lado * k * 0.5 + Math.PI / 2], borde: filo, sombra: false });
  feliz.visible = apretado.visible = false;
  grupo.userData = { abierto, bola, feliz, apretado, parpado, lado };
  return grupo;
}

/** Cejas sueltas: solas dicen si alguien está atento, enojado o preocupado. */
function cejasVivas(cabeza, P, x, y, z, color, tam = 1) {
  const m = toon(color);
  P.cejas = [-1, 1].map((lado) => {
    const c = eje(cabeza, [lado * x, y, z], [-0.35, lado * 0.25, 0]);
    pieza(c, GEO.esferaBaja(), m, { s: [0.07 * tam, 0.02 * tam, 0.02], borde: 0.006, sombra: false });
    c.userData = { lado, y };
    return c;
  });
}

/** Vueltas de estambre púrpura alrededor de un cuerpo: la marca del hechizo. */
/** Espiral que brilla en la frente: la marca del hechizo de la bruja. */
function marcaHechizo(cabeza, y, z, r) {
  const pts = Array.from({ length: 22 }, (_, i) => { const k = i / 21, a = k * 11.5 + 0.6; return [Math.cos(a) * r * k, y + Math.sin(a) * r * k, z - (Math.cos(a) * r * k) ** 2 * 1.4 - Math.sin(a) * r * k * 0.55]; });
  tubo(cabeza, pts, r * 0.1, toon('#f0b8ff', { brillo: 1.5, emisivo: '#c03cff' }), { tramos: 44, caras: 5, borde: 0 });
}
/** Cuernito de estambre enroscado: anillos que se adelgazan hacia la punta. */
function cuernoDeEstambre(padre, l, p, s = 1) {
  const c = eje(padre, p, [-0.25, 0, -l * 0.55]);
  const claro = toon('#c98aff', { brillo: 0.35 }), hondoC = toon('#7d34c4', { brillo: 0.2 });
  for (let i = 0; i < 6; i++) { const k = i / 5, r = 0.082 * (1 - k * 0.72); pieza(c, GEO.esferaBaja(), i % 2 ? claro : hondoC, { p: [l * k * k * 0.1 * s, (0.02 + k * 0.25) * s, k * k * -0.04], s: [r * s, 0.04 * s, r * s], r: [0, 0, -l * k * 0.7], borde: 0.011 }); }
}
/** Hebra suelta que cuelga y se arrastra: por aquí se empieza a desenredar. */
function hebraSuelta(cuerpo, l = 1) {
  tubo(cuerpo, [[l * 0.3, 0.46, -0.1], [l * 0.41, 0.32, -0.16], [l * 0.38, 0.12, -0.28], [l * 0.42, 0.03, -0.46], [l * 0.3, 0.025, -0.64], [l * 0.36, 0.025, -0.8]], 0.016, toon('#c27bff', { brillo: 0.6 }), { tramos: 26, borde: 0.007 });
}
/** Corona de verdad: aro con piedras, puntas curvas con perlas y gorro de terciopelo. */
function coronaReal(cabeza) {
  const mOro = toon('#ffd24a', { brillo: 0.35, emisivo: '#ffae00' }), c = eje(cabeza, [0, 0.27, -0.02], [0.12, 0, 0.08]);
  poner(c, coronaReal.gorro ||= tornear([[0.17, 0.02, '#8a1f6a'], [0.185, 0.09, '#b02f86'], [0.15, 0.17, '#c8449a'], [0.07, 0.215, '#b02f86'], [0.001, 0.22, '#8a1f6a']], { lados: 24, mover: (v, a, i) => { const k = 1 + Math.cos(a * 6) * 0.06 * Math.min(1, i); v.x *= k; v.z *= k; } }), null, { borde: 0.01 });
  poner(c, coronaReal.aro ||= tornear([[0.185, -0.045, '#e0a020'], [0.205, -0.04, '#ffd24a'], [0.2, 0.0, '#fff0a8'], [0.21, 0.04, '#ffd24a'], [0.19, 0.05, '#e0a020']], { lados: 28 }), null, { borde: 0.012 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + Math.PI / 2, x = Math.cos(a), z = Math.sin(a);
    pieza(c, GEO.cono(), mOro, { p: [x * 0.212, 0.1, z * 0.212], s: [0.052, 0.14, 0.052], r: [z * 0.22, 0, -x * 0.22], borde: 0.01 });
    pieza(c, GEO.esferaBaja(), toon('#fff6ea', { brillo: 0.3 }), { p: [x * 0.228, 0.182, z * 0.228], s: 0.03, borde: 0.008, sombra: false });
    const b = a + Math.PI / 7;
    pieza(c, GEO.octa(), toon(['#ff5ad0', '#7bff9a', '#6ad0ff'][i % 3], { brillo: 0.9 }), { p: [Math.cos(b) * 0.212, 0, Math.sin(b) * 0.212], s: 0.03, borde: 0.007, sombra: false });
  }
  pieza(c, GEO.octa(), toon('#ff5ad0', { brillo: 1.2 }), { p: [0, 0.255, 0], s: [0.035, 0.05, 0.035], borde: 0.009 });
}

/** Chopper, el Intrépido: gogles de aviador en la frente y capita de héroe. */
function vestirAviador(cuerpo, cabeza, P, color) {
  const g = eje(cabeza, [0, 0.245, 0.0], [-0.42, 0, 0]), mCuero = toon('#6d4226'), mOro = toon('#e8b03c', { brillo: 0.25 });
  pieza(g, GEO.toroFino(), mCuero, { p: [0, -0.02, -0.03], s: [0.318, 0.292, 0.75], r: [Math.PI / 2, 0, 0], borde: 0.009 });
  for (const l of [-1, 1]) {
    pieza(g, GEO.toro(), mOro, { p: [l * 0.108, 0.015, 0.27], s: [0.088, 0.082, 0.17], r: [0, l * 0.32, 0], borde: 0.011 });
    pieza(g, GEO.esfera(), toon('#8fdcff', { brillo: 0.35 }), { p: [l * 0.108, 0.015, 0.265], s: [0.08, 0.074, 0.03], r: [0, l * 0.32, 0], borde: 0, sombra: false });
    pieza(g, GEO.caja(), plano('#ffffff', 0.85), { p: [l * 0.108 - 0.025, 0.045, 0.296], s: [0.045, 0.014, 0.004], r: [0, l * 0.32, 0.6], borde: 0, sombra: false });
  }
  pieza(g, GEO.caja(), mOro, { p: [0, 0.02, 0.29], s: [0.05, 0.025, 0.03], borde: 0.008 });
  const capa = eje(cuerpo, [0, 0.72, 0.0]);
  P.extra.capa = capa;
  const tela = tono(color, 0.8);
  // Va sobre el lomo y se abre antes de la cola, para que el rulito no la atraviese.
  poner(capa, vestirAviador.tela ||= laminar(18, 12, 0.02, (u, v) => { const x = (u - 0.5) * (0.42 + v * 0.5); return [x, 0.05 - x * x * 1.9 + v * v * 0.07 + Math.sin(u * 19) * 0.016 * v, 0.02 - v * 0.44 - Math.cos(x * 5) * 0.03 * v]; }, (u, v, reves) => (v > 0.86 ? '#ffd76a' : reves ? tela : color)), null, { borde: 0.012 });
  // Estrella en la espalda.
  const e = eje(capa, [0, 0.075, -0.24], [-0.08, 0, 0]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; pieza(e, GEO.esferaBaja(), toon('#ffd76a', { brillo: 0.2 }), { p: [Math.sin(a) * 0.045, 0, -Math.cos(a) * 0.045], s: [0.024, 0.014, 0.046], r: [0, -a, 0], borde: 0, sombra: false }); }
}

/** Topper, el Inquieto: gorrita de gajos con hélice que gira. */
function vestirHelice(cabeza, P) {
  const g = eje(cabeza, [0, 0.22, -0.03], [-0.1, 0, 0.1]), G = ['#3aa0e0', '#ffd35c', '#3aa0e0', '#ff6f5c'];
  poner(g, vestirHelice.gorro ||= tornear([[0.33, -0.01, '#fff'], [0.325, 0.06, '#fff'], [0.285, 0.13, '#fff'], [0.2, 0.19, '#fff'], [0.09, 0.225, '#fff'], [0.001, 0.232, '#fff']], { lados: 48, tinte: (a) => G[Math.floor(((a / (Math.PI * 2)) * 8 + 0.02) % 8) % 4] }), null, { borde: 0.014 });
  pieza(g, GEO.toro(), toon('#2574b0'), { p: [0, 0, 0], s: [0.318, 0.318, 0.13], r: [Math.PI / 2, 0, 0], borde: 0.01 });
  pieza(g, GEO.cilindro(), toon('#59606e'), { p: [0, 0.26, 0], s: [0.016, 0.09, 0.016], borde: 0.007 });
  const h = eje(g, [0, 0.31, 0]);
  P.extra.helice = h;
  for (const l of [-1, 1]) pieza(h, GEO.esfera(), toon(l > 0 ? '#ff6f5c' : '#ffd35c'), { p: [l * 0.1, 0, 0], s: [0.1, 0.014, 0.036], r: [l * 0.35, 0, 0], borde: 0.009 });
  pieza(h, GEO.esferaBaja(), toon('#ffcf4a', { brillo: 0.3 }), { s: 0.03, borde: 0.007 });
}

function enredar(padre, centro, radio, vueltas, mats, color = '#a94df0') {
  const m = toon(color, { brillo: 0.6, emisivo: '#7b2cc9' });
  mats.push(m);
  const lista = [];
  for (let i = 0; i < vueltas; i++) {
    const a = (i / vueltas) * Math.PI;
    lista.push(pieza(padre, GEO.toroFino(), m, {
      p: centro,
      s: [radio[0] * (1.03 + (i % 2) * 0.03), radio[1] * 1.03, radio[2] * 1.03],
      r: [Math.PI / 2 + Math.sin(a * 2.3) * 0.6, a, Math.cos(a * 1.7) * 0.4],
      borde: 0, sombra: false,
    }));
  }
  return lista;
}

const partesBase = () => ({ patas: [], cola: [], ojos: [], cejas: [], hilos: [], boca: null, extra: {} });

// ───────────────────────────── Pugs ─────────────────────────────────────────

/** `g`: qué tan llenita. Los rasgos cambian el cráneo, el cachete y el hocico de cada quien. */
const CARA_PUG = (g, { ancho = 0, alto = 0, cachete = 0, hocico = 0 } = {}) => [
  { p: [0, 0.05 + alto * 0.5, -0.03], s: [0.37 + ancho, 0.31 + alto, 0.31] },
  { p: [0.15, 0.17, 0.13], s: [0.15, 0.09, 0.11], par: true, k: 0.1 },
  { p: [0.21 + cachete * 0.4, -0.11 - cachete * 0.3, 0.08], s: [0.18 + g * 0.06 + cachete, 0.17 + g * 0.04 + cachete, 0.18 + cachete * 0.4], par: true, k: 0.1 },
  { p: [0, -0.2, 0.06], s: [0.24 + g * 0.08, 0.12 + g * 0.05, 0.2], k: 0.12 },
  // Doble papada: solo en los muy llenitos.
  ...(g > 0.5 ? [{ p: [0, -0.33, 0.1], s: [0.27, 0.09, 0.2], k: 0.035 }] : []),
  { p: [0.155, 0.045, 0.33], s: [0.1, 0.1, 0.09], par: true, quita: true, k: 0.07 },
  { p: [0, -0.06, 0.25], s: [0.16, 0.12, 0.13], k: 0.06 },
  // Belfos que cuelgan y barbilla con su puchero.
  { p: [0.092, -0.122, 0.29], s: [0.108 + hocico, 0.1 + hocico * 0.7, 0.1], par: true, k: 0.03, r: [0, 0, 0.36] },
  { p: [0, -0.218, 0.255], s: [0.095, 0.05, 0.085], k: 0.022 },
  // Rollito sobre la nariz y dos pliegues en la frente: lo más pug de un pug.
  { p: [0.052, 0.062, 0.305], s: [0.082, 0.032, 0.062], par: true, k: 0.022, r: [0, 0, -0.42] },
  { p: [0.045, 0.142, 0.268], s: [0.085, 0.026, 0.05], par: true, k: 0.02, r: [0, 0, -0.5] },
  { p: [0, 0.205, 0.235], s: [0.1, 0.024, 0.05], k: 0.022 },
  // Pliegue que baja del ojo al cachete.
  { p: [0.272, -0.05, 0.2], s: [0.03, 0.105, 0.06], par: true, k: 0.03, r: [0, 0, -0.35] },
];
const TRONCO_PUG = (g, p) => [
  { p: [0, 0.4 + p * 0.08, -0.08 - p * 0.03], s: [0.32 * g, 0.275 * (1 + p * 0.4), 0.4 * (1 + p * 0.3)] },
  { p: [0, 0.46, 0.2], s: [0.3 * g, 0.3, 0.245 * (1 + p * 0.4)], k: 0.12 },
  // Pecho de barril, hombros y muslos bien plantados.
  { p: [0, 0.4, 0.33], s: [0.17 * g, 0.2, 0.13], k: 0.1 },
  { p: [0.185 * g, 0.35, -0.28], s: [0.175 * g, 0.225, 0.215], par: true, k: 0.07 },
  { p: [0.215 * g, 0.38, 0.2], s: [0.125, 0.19, 0.15], par: true, k: 0.06 },
  { p: [0, 0.65, 0.15], s: [0.25 * (1 + p * 0.4), 0.19, 0.2], k: 0.12 },
  // Muy llenita: panza que cuelga, llantitas y pompas redondas.
  ...(p > 0.5 ? [
    { p: [0, 0.37, 0.12], s: [0.5, 0.3, 0.42], k: 0.1 },
    { p: [0.4, 0.42, 0.02], s: [0.2, 0.13, 0.27], par: true, k: 0.035 },
    { p: [0.2, 0.47, -0.47], s: [0.28, 0.27, 0.21], par: true, k: 0.05 },
  ] : []),
];
const PATA_PUG = [
  { p: [0, -0.05, 0], s: [0.108, 0.17, 0.112] },
  { p: [0, -0.17, 0.0], s: [0.088, 0.08, 0.09], k: 0.05 },
  { p: [0, -0.245, 0.035], s: [0.112, 0.06, 0.13], k: 0.05 },
  { p: [0.066, -0.25, 0.135], s: [0.042, 0.045, 0.052], par: true, k: 0.014 },
  { p: [0, -0.245, 0.155], s: [0.044, 0.048, 0.052], k: 0.014 },
];
const OREJA_PUG = [
  { p: [0.05, 0.005, 0.015], s: [0.11, 0.05, 0.115], r: [0.2, 0, 0.2] },
  { p: [0.125, -0.04, 0.05], s: [0.085, 0.085, 0.07], r: [0.3, 0, 0.35], k: 0.05 },
  // La puntita doblada al frente.
  { p: [0.142, -0.125, 0.09], s: [0.055, 0.075, 0.038], r: [0.35, 0, 0.2], k: 0.05 },
];

/** Boca que sonríe aun callada: del centro sube hacia los cachetes. */
const SONRISA_PUG = [[0, -0.12, 0.394], [0.04, -0.152, 0.392], [0.09, -0.164, 0.392], [0.142, -0.142, 0.384], [0.18, -0.098, 0.352]];
const SONRISA_GATO = [[0, -0.108, 0.309], [0.03, -0.134, 0.309], [0.066, -0.137, 0.308], [0.1, -0.113, 0.302], [0.118, -0.085, 0.285]];
function sonrisa(cabeza, mitad, grueso, color = '#1d0e0d') {
  tubo(cabeza, [...mitad.slice(1).reverse().map(([x, y, z]) => [-x, y, z]), ...mitad], grueso, plano(color), { tramos: 22, caras: 5, borde: 0 });
}
/** Pecas, colmillos de abajo, dientito y lunar: lo chiquito que hace reconocible a cada quien. */
function detallesDeCara(cabeza, { pecas, colmillos, diente }, pelo) {
  if (pecas) for (const l of [-1, 1]) for (const [x, y, z] of [[0.262, -0.065, 0.264], [0.3, -0.092, 0.24], [0.272, -0.118, 0.27]]) pieza(cabeza, GEO.esferaBaja(), plano(tono(pelo, 0.55)), { p: [l * x, y, z], s: [0.012, 0.012, 0.008], borde: 0, sombra: false });
  const marfil = plano('#fffaf0');
  if (colmillos) for (const l of [-1, 1]) pieza(cabeza, GEO.conoBajo(), marfil, { p: [l * 0.088, -0.143, 0.398], s: [0.019, 0.05, 0.014], borde: 0.007, sombra: false });
  if (diente) pieza(cabeza, GEO.caja(), marfil, { p: [diente * 0.03, -0.158, 0.398], s: [0.03, 0.032, 0.012], borde: 0.006, sombra: false });
}

/** Cola de pug: un caracol que se adelgaza hacia la punta. */
const colaDePug = () => (colaDePug.geo ||= (() => {
  const V = [], N = 26, L = 9, pos = [], ind = [];
  for (let i = 0; i <= N; i++) { const k = i / N, a = -1.9 + k * 7.6, r = 0.125 - k * 0.075; V.push(new THREE.Vector3(-0.05 + k * 0.13, Math.sin(a) * r, Math.cos(a) * r)); }
  // El arranque se mete en el cuerpo para que la cola nazca de él.
  V.unshift(V[0].clone().add(new THREE.Vector3(-0.13, -0.02, 0.07)));
  const C = new THREE.CatmullRomCurve3(V), F = C.computeFrenetFrames(N);
  for (let i = 0; i <= N; i++) {
    const k = i / N, g = 0.062 * (1 - k * 0.45) * (k > 0.94 ? Math.sqrt(Math.max(0, (1 - k) / 0.06)) : 1), c = C.getPointAt(k);
    for (let j = 0; j < L; j++) { const a = (j / L) * Math.PI * 2, u = Math.cos(a) * g, w = Math.sin(a) * g, n = F.normals[i], b = F.binormals[i]; pos.push(c.x + n.x * u + b.x * w, c.y + n.y * u + b.y * w, c.z + n.z * u + b.z * w); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < L; j++) { const q = i * L + j, t = i * L + ((j + 1) % L); ind.push(q, t, q + L, t, t + L, q + L); }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  G.setIndex(ind);
  G.computeVertexNormals();
  return G;
})());

/**
 * Un pug. Sirve para Matías, la Abuelita Mona, los gemelos, Darwin, Chuy,
 * Maya, los pugs hechizados y los dobles de sombra.
 * @param {object} o
 * @param {string} o.pelo       Color del pelaje.
 * @param {string} [o.mascara]  Color de la máscara (hocico y orejas).
 * @param {boolean} [o.detective] Sombrero, monóculo, capa y lupa.
 * @param {boolean} [o.abuelita] Lentes, chal y agujas de tejer.
 * @param {boolean} [o.hechizado] Ojos púrpura y estambre enredado.
 * @param {boolean} [o.sombra]   Doble de sombra: cuerpo oscuro y ojos de luz.
 * @param {boolean} [o.cachorro] Cabeza más grande y cuerpo más chico.
 * @param {string|null} [o.panoleta] Color de la pañoleta al cuello (los gemelos).
 * @param {number} [o.gordura] 1 = normal; Mona es más llenita que Maya.
 * @param {boolean} [o.corona]   Corona de flores y rebozo turquesa (Maya).
 * @param {object} [o.rasgos] Lo que hace única una cara: { ancho, alto, cachete, hocico, iris, ojos, ceja, canas, pecas, tizne, colmillos, diente, oreja }.
 * @param {'chef'|'minero'|null} [o.oficio]
 * @param {object|null} [o.ropa] Prendas de ropa.js por hueco: { sombrero, lentes, cuello, espalda, pelaje }. Lo que falte se queda como siempre.
 */
export function crearPug(o = {}) {
  const {
    detective = false, abuelita = false, hechizado = false, sombra = false, cachorro = false, tam = 1,
    panoleta = null, oficio = null, gordura = 1, corona = false, ropa = null, rasgos = {}, traje = null,
  } = o;
  const tela = PRENDAS[ropa?.pelaje]?.tela || {};
  const embrujo = hechizado || sombra;
  const pelo = sombra ? '#4a3d78' : hechizado ? '#a48fc4' : tela.pelo || o.pelo || '#e0b077';
  const mascara = sombra ? '#1d1538' : hechizado ? '#3a2a50' : tela.mascara || o.mascara || '#3a2620';
  const claro = mezcla(pelo, sombra ? '#7a6ab8' : tela.puntas || '#fff1d8', 0.6), hondo = tono(pelo, 0.66);
  // El hocico se aclara donde le pega la luz: así se leen los belfos.
  const belfo = mezcla(mascara, pelo, embrujo ? 0.2 : 0.3);
  const g = gordura, papada = Math.max(0, gordura - 1);
  const raiz = new THREE.Group(), mats = [], P = partesBase();
  const id = `${pelo}${mascara}${tela.puntas || ''}`;

  const cuerpo = eje(raiz);
  cuerpo.scale.setScalar(tam * (cachorro ? 0.78 : 1));
  P.cuerpo = cuerpo;
  P.torso = figura(cuerpo, moldear(`pug-t${g}`, TRONCO_PUG(g, papada), id, pelo, [
    { p: [0, 0.68, -0.14], s: [0.085, 0.3, 0.4], c: hondo, b: 0.5, a: 0.75, arriba: true },
    { p: [0, 0.3, 0.16], s: [0.24 * g, 0.24, 0.42], c: claro, b: 0.35 },
    { p: [0, 0.5, 0.4], s: [0.18, 0.2, 0.16], c: claro, b: 0.4 },
    { p: [0.3 * g, 0.46, -0.02], s: [0.1, 0.12, 0.2], c: tono(pelo, 0.9), b: 0.6, par: true },
    ...(tela.puntas ? [{ p: [0.18, 0.6, -0.2], s: [0.12, 0.12, 0.3], c: tela.puntas, b: 0.8, par: true, a: 0.6, arriba: true }] : []),
  ], { paso: 0.027 }));
  const F = moldear('pug-pata', PATA_PUG, id, pelo, [
    { p: [0, -0.28, 0.05], s: [0.2, 0.125, 0.24], c: mascara, b: 0.3 },
    { p: [0, -0.215, 0.165], s: [0.13, 0.025, 0.06], c: belfo, b: 0.6, arriba: true, a: 0.7 },
  ], { paso: 0.022, grosor: 0.011, burdo: 1.25 });
  for (const [x, z] of [[-0.19, 0.24], [0.19, 0.24], [-0.19, -0.26], [0.19, -0.26]]) {
    const cadera = eje(cuerpo, [x * (1 + papada * 0.75), 0.3, z + Math.sign(z) * papada * 0.24]);
    figura(cadera, F, { s: [1 + papada * 0.3, 1, 1 + papada * 0.25] });
    // Cojinetes: se ven al correr y al sentarse.
    pieza(cadera, GEO.esferaBaja(), toon(embrujo ? '#6a4a8a' : '#8a5a55'), { p: [0, -0.292, 0.03], s: [0.06, 0.016, 0.06], borde: 0, sombra: false });
    P.patas.push(cadera);
  }

  // Cola enroscada.
  const colaEje = eje(cuerpo, [0, 0.6 + papada * 0.12, -0.46 - papada * 0.24]);
  poner(colaEje, colaDePug(), tono(pelo, 0.96), { p: [0, 0.07, -0.02], r: [0.35, 1.1, 0], s: 1.12, borde: 0.014 });
  P.cola.push(colaEje);

  // Cabeza, un poco levantada: la cámara va arriba y así se le ve la cara.
  const cuello = eje(cuerpo, [0, 0.83 + papada * 0.09, 0.24 + papada * 0.14]);
  P.cabeza = cuello;
  const cabeza = eje(cuello, [0, 0, 0], [-0.24, 0, 0]);
  cabeza.scale.setScalar(cachorro ? 1.3 : 1.1);
  const { ancho = 0, alto = 0, cachete = 0, hocico = 0 } = rasgos, cara = [ancho, alto, cachete, hocico].join();
  const surco = embrujo ? tono(pelo, 0.62) : mezcla(pelo, '#5c3320', 0.55);
  figura(cabeza, moldear(`pug-c${papada}|${cara}`, CARA_PUG(papada, rasgos), `${id}${rasgos.canas ? 'canas' : ''}${rasgos.tizne ? 'tizne' : ''}`, pelo, [
    { p: [0.2, 0.2, 0], s: [0.14, 0.12, 0.2], c: tela.puntas || tono(pelo, 1.08), b: 0.6, par: true, a: 0.7 },
    { p: [0.27, -0.12, 0.2], s: [0.13, 0.13, 0.12], c: claro, b: 0.6, par: true, a: 0.6 },
    { p: [0.165, 0.03, 0.29], s: [0.137, 0.122, 0.14], c: mascara, b: 0.2, par: true, a: 0.94 },
    { p: [0, -0.12, 0.33], s: [0.225, 0.15, 0.2], c: mascara, b: 0.18 },
    { p: [0.1, -0.08, 0.39], s: [0.075, 0.05, 0.05], c: belfo, b: 0.8, par: true, a: 0.95 },
    { p: [0, -0.235, 0.325], s: [0.07, 0.03, 0.05], c: belfo, b: 0.7, a: 0.8 },
    { p: [0, 0.075, 0.36], s: [0.115, 0.034, 0.08], c: tono(pelo, 1.02), b: 0.45, a: 0.95 },
    // Hondura entre pliegue y pliegue.
    { p: [0.05, 0.103, 0.315], s: [0.1, 0.0125, 0.1], c: surco, b: 0.45, a: 0.95, par: true, r: [0, 0, -0.45] },
    { p: [0.03, 0.176, 0.28], s: [0.11, 0.012, 0.1], c: surco, b: 0.45, a: 0.85, par: true, r: [0, 0, -0.2] },
    { p: [0, 0.238, 0.24], s: [0.09, 0.011, 0.1], c: surco, b: 0.5, a: 0.6 },
    { p: [0.3, -0.045, 0.2], s: [0.013, 0.1, 0.1], c: surco, b: 0.5, a: 0.3, par: true, r: [0, 0, -0.35] },
    // Canas alrededor del hocico y sobre los ojos: años de cuentos y galletas.
    ...(rasgos.canas ? [
      { p: [0, -0.235, 0.32], s: [0.15, 0.055, 0.12], c: '#efe6da', b: 0.7, a: 0.9 },
      { p: [0.165, -0.15, 0.33], s: [0.05, 0.07, 0.08], c: '#efe6da', b: 0.9, par: true, a: 0.75 },
      { p: [0.15, 0.17, 0.27], s: [0.1, 0.03, 0.08], c: '#f3ece2', b: 0.8, par: true, a: 0.75 },
    ] : []),
    ...(rasgos.tizne ? [
      { p: [0.27, -0.13, 0.22], s: [0.05, 0.02, 0.08], c: '#3a3436', b: 0.7, a: 0.75, r: [0, 0, 0.5] },
      { p: [-0.24, -0.02, 0.25], s: [0.04, 0.016, 0.08], c: '#3a3436', b: 0.7, a: 0.6, r: [0, 0, -0.4] },
    ] : []),
    // Chapitas.
    ...(embrujo ? [] : [{ p: [0.295, -0.115, 0.2], s: [0.07, 0.05, 0.1], c: '#ff8f7a', b: 0.9, par: true, a: abuelita || corona ? 0.85 : 0.5 }]),
  ], { paso: 0.0185, grosor: 0.012, burdo: 1.6 }));
  // Nariz ancha con brillo, y la raya del hocico.
  pieza(cabeza, GEO.esfera(), plano('#120a0b'), { p: [0, -0.008, 0.375], s: [0.082, 0.054, 0.045], borde: 0, sombra: false });
  pieza(cabeza, GEO.esferaBaja(), plano('#d8cccb'), { p: [-0.024, 0.02, 0.408], s: [0.028, 0.012, 0.01], r: [0, 0, 0.2], borde: 0, sombra: false });
  for (const l of [-1, 1]) {
    pieza(cabeza, GEO.esferaBaja(), plano('#4a3432'), { p: [l * 0.034, -0.012, 0.411], s: [0.014, 0.011, 0.008], borde: 0, sombra: false });
    // Puntitos de los bigotes.
    for (const [x, y, z] of [[0.095, -0.1, 0.392], [0.13, -0.125, 0.376], [0.1, -0.145, 0.387]]) pieza(cabeza, GEO.octa(), plano(tono(mascara, 0.45)), { p: [l * x, y, z], s: 0.0085, borde: 0, sombra: false });
  }
  pieza(cabeza, GEO.cilindroBajo(), plano('#120a0b'), { p: [0, -0.085, 0.383], s: [0.007, 0.075, 0.007], r: [-0.1, 0, 0], borde: 0, sombra: false });
  P.lengua = pieza(cabeza, GEO.esfera(), toon('#ff7486'), { p: [0, -0.215, 0.33], s: [0.055, 0.02, 0.06], borde: 0.01 });
  P.boca = pieza(cabeza, GEO.esfera(), plano('#4c0f1c'), { p: [0, -0.19, 0.31], s: [0.1, 0.02, 0.07], borde: 0.01, sombra: false });
  const piel = tono(mezcla(pelo, mascara, 0.45), 0.95);
  for (const x of [-0.158, 0.158]) P.ojos.push(ojo(cabeza, x, 0.045, 0.255, { tam: rasgos.ojos || 0.112, iris: sombra ? '#ff5ad0' : hechizado ? '#d25cff' : tela.iris || rasgos.iris || '#b8661c', brillo: embrujo ? 1.7 : 0, piel, trazo: embrujo ? '#f3d6ff' : '#fff1d8', pestanas: corona || abuelita }));
  cejasVivas(cabeza, P, 0.155, 0.196, 0.262, embrujo ? '#1c0f2a' : rasgos.canas ? '#f3ece2' : tono(pelo, 0.42), embrujo ? 1.15 : rasgos.ceja || 1);
  if (!embrujo) sonrisa(cabeza, SONRISA_PUG, 0.0085);
  detallesDeCara(cabeza, rasgos, pelo);
  const O = moldear('pug-oreja', OREJA_PUG, id, mascara, [
    { p: [0.14, -0.08, 0.13], s: [0.045, 0.07, 0.05], c: mezcla(mascara, '#c97a72', 0.35), b: 0.5 },
  ], { paso: 0.02, grosor: 0.011, burdo: 1.3 });
  for (const lado of [-1, 1]) {
    const e = eje(cabeza, [lado * 0.25, 0.22, 0.0], [0, 0, lado * -0.25]);
    const oreja = figura(e, O);
    oreja.scale.x = lado;
    // Orejita traviesa: una se queda parada.
    if (rasgos.oreja === lado) { oreja.rotation.set(-0.5, 0, lado * 0.75); oreja.position.set(lado * -0.02, 0.03, 0); }
    if (lado < 0) P.orejaI = e; else P.orejaD = e;
  }

  if (detective) vestirHuecos('matias', ropa, DE_DETECTIVE, { cuerpo, cabeza, P });
  if (corona) vestirJardinera(cuerpo, cabeza);
  if (panoleta) {
    mascada(cuerpo, P, panoleta, { r: 0.33, y: 0.58, z: 0.17, puntas: traje !== 'aviador' });
    if (traje === 'aviador') vestirAviador(cuerpo, cabeza, P, panoleta);
    if (traje === 'helice') vestirHelice(cabeza, P);
    else copete(cabeza, tono(pelo, 0.8), claro, [0, 0.35, 0.0], 1.35);
  }
  if (oficio === 'chef') vestirChef(cuerpo, cabeza, P, papada);
  if (oficio === 'minero') vestirMinero(cuerpo, cabeza, P);
  if (abuelita) vestirAbuelita(cuerpo, cabeza, P, g, papada);
  if (hechizado) {
    P.hilos = enredar(cuerpo, [0, 0.42, -0.04], [0.38, 0.35, 0.5], 3, mats);
    // Toro de estambre: cuernos, marca en la frente, colmillos y collar de púas.
    for (const l of [-1, 1]) {
      cuernoDeEstambre(cabeza, l, [l * 0.15, 0.31, 0.0], 1.15);
      pieza(cabeza, GEO.conoBajo(), plano('#fffaf0'), { p: [l * 0.1, -0.15, 0.395], s: [0.024, 0.075, 0.018], borde: 0.008, sombra: false });
    }
    marcaHechizo(cabeza, 0.285, 0.225, 0.06);
    hebraSuelta(cuerpo, 1);
    pieza(cuerpo, GEO.toro(), toon('#2c1c3e'), { p: [0, 0.59, 0.17], s: [0.33, 0.33, 0.24], r: [Math.PI / 2 - 0.42, 0, 0], borde: 0.012 });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + Math.PI / 2; pieza(cuerpo, GEO.cono(), toon('#d8c8ea', { brillo: 0.3 }), { p: [Math.cos(a) * 0.4, 0.59 - Math.sin(a) * 0.16, 0.17 + Math.sin(a) * 0.37], s: [0.034, 0.1, 0.034], r: [Math.PI / 2 * Math.sin(a), 0, -Math.PI / 2 * Math.cos(a)], borde: 0.009 }); }
  }
  if (sombra) {
    // Costuras de luz y humo congelado: se nota que alguien lo copió.
    const mLuz = toon('#ff7ae0', { brillo: 1.6, emisivo: '#ff3fc8' });
    mats.push(mLuz);
    for (let i = 0; i < 6; i++) pieza(cuerpo, GEO.caja(), mLuz, { p: [0, 0.69 - i * i * 0.004, 0.02 - i * 0.085], s: [0.12, 0.016, 0.016], r: [0, 0.3 * (i % 2 ? 1 : -1), 0], borde: 0, sombra: false });
    for (let i = 0; i < 5; i++) pieza(cuerpo, GEO.cono(), toon('#2a1f50'), { p: [Math.sin(i * 2.4) * 0.2, 0.6 + (i % 2) * 0.06, -0.12 - i * 0.075], s: [0.07, 0.24, 0.07], r: [-0.9, 0, Math.sin(i * 2.4) * 0.6], borde: 0.01 });
  }

  raiz.userData = { partes: P, mats, tipo: 'cuadrupedo', especie: 'pug', peso: papada, hechizado: embrujo, alturaCabeza: 1.25 * tam };
  // Con ropa elegida no se guarda copia: al cambiarse, la anterior se libera completa.
  return compactar(planchar(raiz), distinta(ropa) ? null : `pug${JSON.stringify({ ...o, ropa: 0 })}`);
}

const distinta = (ropa) => !!ropa && Object.keys(ropa).some((h) => h !== 'huella');
/**
 * Viste a alguien hueco por hueco: la prenda elegida, nada si pidió «sin», o lo
 * de siempre (`base`) cuando no ha elegido.
 */
function vestirHuecos(quien, ropa, base, partes) {
  for (const h of ['sombrero', 'lentes', 'cuello', 'espalda']) {
    const k = ropa?.[h];
    if (PRENDAS[k]) coserPrenda(k, { quien, ...partes }); else base[h]?.(partes);
  }
}

/** Mechón de pelo rebelde, de una sola pieza. */
function copete(cabeza, color, claro, p, s = 1) {
  figura(cabeza, moldear('copete', [[-0.032, 0.02, 0.55, 0.07], [0.03, 0.022, -0.5, 0.062], [0.002, 0.034, 0.05, 0.088]].map(([x, y, r, l]) => ({ p: [x * 1.5, y, l * 0.62], s: [0.024, l, 0.02], r: [1.12, 0, r], k: 0.012 })),
    `${color}${claro}`, color, [{ p: [0, 0.03, 0.13], s: [0.14, 0.06, 0.05], c: claro, b: 0.8, a: 0.7 }], { paso: 0.012, grosor: 0.008, burdo: 1.3 }), { p, s });
}

/** Lo de siempre de Matías: gorra de cazador, monóculo, mascada naranja y gabardina con lupa. */
/** Tela de cuadros de la capa: dos tonos que se cruzan y un hilo claro. */
const cuadritos = (u, v) => { const a = Math.floor(u * 26) % 2, b = Math.floor(v * 6.67) % 2; return a && b ? '#75452a' : a || b ? '#96613a' : '#b07a4c'; };
const DE_DETECTIVE = {
  sombrero({ cabeza }) {
    const mGorro = toon('#ffffff', { mapa: texturaCuadros() }), mCuero = toon('#7a4a2a');
    const gorro = eje(cabeza, [0, 0.21, -0.05], [-0.1, 0, 0]);
    pieza(gorro, GEO.esfera(), mGorro, { p: [0, 0.05, 0], s: [0.33, 0.235, 0.33], borde: 0.016 });
    pieza(gorro, GEO.toro(), mCuero, { p: [0, 0.0, 0], s: [0.318, 0.318, 0.16], r: [Math.PI / 2, 0, 0], borde: 0.008 });
    for (const l of [1, -1]) pieza(gorro, esferaDeTela(), mGorro, { p: [0, -0.005, l * 0.31], s: [0.23, 0.028, 0.17], r: [l * 0.2, 0, 0], borde: 0.012 });
    // Orejeras amarradas arriba con su moño.
    for (const l of [-1, 1]) {
      pieza(gorro, esferaDeTela(), mGorro, { p: [l * 0.2, 0.2, 0], s: [0.16, 0.05, 0.13], r: [0, 0, -l * 0.62], borde: 0.012 });
      pieza(gorro, GEO.cono(), mCuero, { p: [l * 0.075, 0.305, 0], s: [0.055, 0.12, 0.05], r: [0, 0, l * Math.PI / 2], borde: 0.01 });
    }
    pieza(gorro, GEO.esferaBaja(), mCuero, { p: [0, 0.305, 0], s: 0.042, borde: 0.01 });
  },
  // Monóculo con cadenita: el ojo que todo lo ve en Villa Pug.
  lentes({ cabeza }) {
    const mOro = toon('#ffcf4a', { brillo: 0.35 }), aro = eje(cabeza, [0.158, 0.045, 0.372], [-0.08, 0.12, 0]);
    pieza(aro, GEO.toroFino(), mOro, { s: [0.128, 0.134, 0.14], borde: 0.006, sombra: false });
    pieza(aro, GEO.disco(), plano('#dff4ff', 0.1), { s: [0.12, 0.126, 1], borde: 0, sombra: false });
    pieza(aro, GEO.caja(), plano('#ffffff', 0.6), { p: [-0.045, 0.055, 0.004], s: [0.06, 0.013, 0.002], r: [0, 0, 0.7], borde: 0, sombra: false });
    tubo(cabeza, [[0.285, 0.02, 0.36], [0.325, -0.07, 0.3], [0.345, -0.17, 0.22], [0.31, -0.26, 0.12]], 0.009, mOro, { tramos: 12, borde: 0.005, caras: 5 });
  },
  cuello({ cuerpo, P }) { mascada(cuerpo, P, '#f0861f', { r: 0.31, y: 0.6, z: 0.17 }); },
  // Capita con vuelo y ribete, cuello levantado, cinturón, insignia y lupa.
  espalda({ cuerpo, P }) {
    const mOro = toon('#ffcf4a', { brillo: 0.35 }), mForro = toon('#5f3820'), capa = eje(cuerpo, [0, 0.72, 0.1]);
    P.extra.capa = capa;
    const FALDON = [[0.2, 0.04], [0.3, 0.0], [0.375, -0.08], [0.425, -0.18], [0.465, -0.3]];
    poner(capa, DE_DETECTIVE.faldon ||= esclavina([[0.2, 0.04], [0.3, 0.0], [0.375, -0.08], [0.425, -0.18], [0.465, -0.3]], { abre: 0.84, fondo: 1.12, z: -0.08, nu: 56, nv: 16, tinte: (u, v, reves) => (reves ? '#c98a4e' : v > 0.9 || u < 0.02 || u > 0.98 ? '#e0a96a' : cuadritos(u, v)) }), null, { borde: 0.013 });
    // Segunda capita, como la de los detectives de cuento.
    poner(capa, DE_DETECTIVE.hombros ||= esclavina([[0.205, 0.055], [0.315, 0.02], [0.395, -0.06], [0.43, -0.135]], { abre: 0.95, fondo: 1.12, z: -0.08, nu: 40, nv: 7, tinte: (u, v, reves) => (reves ? '#c98a4e' : v > 0.85 ? '#e0a96a' : '#83502e') }), null, { borde: 0.012 });
    for (const l of [-1, 1]) pieza(capa, GEO.esfera(), mForro, { p: [l * 0.16, 0.06, 0.08], s: [0.14, 0.05, 0.12], r: [0.5, l * 0.3, l * 0.55], borde: 0.012 });
    pieza(cuerpo, GEO.toro(), mForro, { p: [0, 0.4, -0.16], s: [0.36, 0.305, 0.34], borde: 0.012 });
    pieza(cuerpo, GEO.caja(), mOro, { p: [0, 0.725, -0.16], s: [0.1, 0.03, 0.12], borde: 0.01 });
    // Insignia de alcalde: una galleta dorada.
    P.extra.placa = pieza(cuerpo, GEO.cilindro(), mOro, { p: [0.17, 0.5, 0.41], s: [0.07, 0.022, 0.07], r: [Math.PI / 2 - 0.3, 0, -0.3], borde: 0.01 });
    for (const [a, b] of [[0.02, 0.02], [-0.02, -0.015], [0.025, -0.025]]) pieza(cuerpo, GEO.esferaBaja(), toon('#7a4a1a'), { p: [0.175 + a, 0.505 + b, 0.432], s: 0.011, borde: 0, sombra: false });
    const lupa = eje(cuerpo, [0.4, 0.44, -0.02], [0.2, 0.3, -0.35]);
    pieza(lupa, GEO.toro(), mOro, { s: [0.12, 0.12, 0.1], r: [0, Math.PI / 2, 0], borde: 0.01 });
    pieza(lupa, GEO.disco(), plano('#bfeaff', 0.6), { p: [0.005, 0, 0], s: 0.11, r: [0, Math.PI / 2, 0], borde: 0, sombra: false });
    pieza(lupa, GEO.cilindro(), mForro, { p: [0, -0.2, 0], s: [0.028, 0.17, 0.028], borde: 0.008 });
  },
};

/** Maya: corona de flores y rebozo turquesa con fleco. */
function vestirJardinera(cuerpo, cabeza) {
  const flores = eje(cabeza, [0, 0.23, -0.01], [-0.12, 0, 0]);
  tubo(flores, Array.from({ length: 14 }, (_, i) => [Math.cos(i * 0.4488) * 0.3, Math.sin(i * 2.4) * 0.012, Math.sin(i * 0.4488) * 0.3]), 0.036, '#4c8f45', { cerrado: true, tramos: 32, borde: 0.009 });
  const ramo = [['cempa', '#ff9a1f', 0.105], ['margarita', '#ffffff', 0.075], ['rosa', '#ff5d8f', 0.088], ['margarita', '#ffd35c', 0.07], ['bugambilia', '#e0357f', 0.09]];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 2, [t, c, s] = ramo[i % 5];
    flor(flores, t, c, { p: [Math.cos(a) * 0.3, 0.032, Math.sin(a) * 0.3], r: [Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7], s });
    const b = a + Math.PI / 12;
    pieza(flores, GEO.esferaBaja(), toon(i % 2 ? '#6fb25a' : '#3f7d3c'), { p: [Math.cos(b) * 0.33, 0, Math.sin(b) * 0.33], s: [0.028, 0.014, 0.06], r: [0.4, Math.PI / 2 - b, 0], borde: 0.007, sombra: false });
  }
  const mFr = toon('#ffe3a8');
  const REBOZO = { ondas: 10, vuelo: 0.03, abre: 0.5, fondo: 1.26, z: -0.045, nu: 52, nv: 20 };
  poner(cuerpo, vestirJardinera.tela ||= esclavina([[0.2, 0.06], [0.33, -0.02], [0.425, -0.15], [0.47, -0.29]], { ...REBOZO, tinte: (u, v) => franjas(v, [[0.2, '#268a82'], [0.52, '#2fa89e'], [0.6, '#ffe3a8'], [0.7, '#2fa89e'], [0.82, '#ff5d8f'], [0.92, '#2fa89e'], [1, '#ffe3a8']], 0.05) }), null, { p: [0, 0.7, 0.01], borde: 0.013 });
  // Borlitas de colores en todo el ruedo.
  for (let i = 0; i < 22; i++) { const [x, y, z] = ruedo([0.47, -0.29], REBOZO, (i + 0.5) / 22); pieza(cuerpo, GEO.octa(), toon(['#ff5d8f', '#ffe3a8', '#ff9a1f'][i % 3]), { p: [x, 0.68 + y, z + 0.01], s: [0.022, 0.034, 0.022], borde: 0.007, sombra: false }); }
  // Las dos caídas del rebozo, con franjas y fleco.
  for (const x of [-1, 1]) {
    poner(cuerpo, laminar(4, 9, 0.022, (u, v) => [x * (0.075 + v * 0.035) + (u - 0.5) * (0.12 + v * 0.03), 0.52 - v * 0.27, 0.43 + v * 0.06 + Math.sin(v * 5 + x) * 0.012], (u, v) => (v > 0.9 ? '#ffe3a8' : v > 0.68 && v < 0.8 ? '#ff5d8f' : v > 0.52 && v < 0.6 ? '#ffe3a8' : '#2fa89e')), null, { borde: 0.012 });
    for (let d = -2; d <= 2; d++) pieza(cuerpo, GEO.conoBajo(), mFr, { p: [x * 0.112 + d * 0.031, 0.225, 0.49], s: [0.014, 0.07, 0.012], r: [Math.PI, 0, 0], borde: 0.005, sombra: false });
  }
  pieza(cuerpo, GEO.esferaBaja(), toon('#ffcf4a', { brillo: 0.35 }), { p: [0, 0.52, 0.45], s: [0.05, 0.05, 0.03], borde: 0.009 });
}

/** Darwin: gorro alto, filipina con botones y cucharón. */
function vestirChef(cuerpo, cabeza, P, papada = 0) {
  const gorro = eje(cabeza, [0, 0.27, -0.05], [-0.12, 0, 0.08]);
  gorroChef(gorro);
  const k = 1 + papada * 0.75;
  poner(cuerpo, vestirChef.tela ||= esclavina([[0.2, 0.03], [0.34, -0.08], [0.41, -0.24], [0.42, -0.37]], { ondas: 6, vuelo: 0.012, abre: 0.02, fondo: 1.23, cuadra: 0.17, nu: 44, nv: 18, tinte: (u, v) => (u > 0.985 || u < 0.015 ? '#e04b3c' : franjas(v, [[0.76, '#fbf4e6'], [0.82, '#e04b3c'], [0.87, '#fbf4e6'], [0.94, '#e04b3c'], [1, '#fbf4e6']], 0.05)) }), null, { p: [0, 0.71 + papada * 0.06, 0.0], s: [k, 1, 1 + papada * 0.35], borde: 0.013 });
  for (const y of [0.52, 0.42]) for (const x of [-0.07, 0.07]) pieza(cuerpo, GEO.esferaBaja(), toon('#e04b3c'), { p: [x, y, (0.465 + (0.52 - y) * 0.62) * (1 + papada * 0.35)], s: 0.026, borde: 0.006, sombra: false });
  // Bigotazo de puntas rizadas.
  figura(cabeza, moldear('bigotazo', [{ p: [0.05, -0.068, 0.395], s: [0.055, 0.032, 0.03], par: true }, { p: [0.115, -0.09, 0.38], s: [0.06, 0.026, 0.026], par: true, k: 0.03, r: [0, 0, -0.25] }, { p: [0.175, -0.082, 0.35], s: [0.03, 0.022, 0.022], par: true, k: 0.03, r: [0, 0, 0.6] }, { p: [0.196, -0.055, 0.34], s: [0.016, 0.026, 0.018], par: true, k: 0.02 }], 'g', '#efe6d8', [{ p: [0, -0.1, 0.39], s: [0.25, 0.02, 0.06], c: '#c9b9a4', b: 0.8 }], { paso: 0.013, grosor: 0.009, burdo: 1.3 }));
  mascada(cuerpo, P, '#e04b3c', { r: 0.25, puntas: false });
  const cuchara = eje(cuerpo, [0.42 * k, 0.56, 0.1], [0.2, 0, -0.35]);
  pieza(cuchara, GEO.cilindro(), toon('#b98a52'), { p: [0, 0.12, 0], s: [0.022, 0.42, 0.022], borde: 0.008 });
  pieza(cuchara, GEO.esfera(), toon('#d3d8e0', { brillo: 0.3 }), { p: [0, -0.12, 0.02], s: [0.085, 0.045, 0.095], borde: 0.01 });
  P.extra.herramienta = cuchara;
}

/** Chuy: casco con lámpara, overol de mezclilla y pico. */
function vestirMinero(cuerpo, cabeza, P) {
  const mAma = toon('#f5bf2a', { brillo: 0.15 }), mSuc = toon('#cf921a');
  const casco = eje(cabeza, [0, 0.21, -0.04], [-0.1, 0, 0]);
  pieza(casco, GEO.esfera(), mAma, { p: [0, 0.05, 0], s: [0.33, 0.225, 0.33], borde: 0.016 });
  pieza(casco, GEO.esfera(), mSuc, { p: [0, 0.07, 0], s: [0.06, 0.225, 0.335], borde: 0, sombra: false });
  pieza(casco, GEO.cilindro(), mSuc, { p: [0, -0.02, 0.03], s: [0.37, 0.025, 0.4], borde: 0.012 });
  pieza(casco, GEO.cilindro(), toon('#5a5f6b'), { p: [0, 0.09, 0.31], s: [0.085, 0.08, 0.085], r: [Math.PI / 2, 0, 0], borde: 0.01 });
  P.extra.lampara = pieza(casco, GEO.disco(), toon('#fff6b0', { emisivo: '#ffe066' }), { p: [0, 0.09, 0.355], s: 0.07, borde: 0, sombra: false });
  mascada(cuerpo, P, '#e2574c', { r: 0.25, puntas: false });
  const mMez = toon('#3d62a8'), mCost = toon('#f2c230');
  poner(cuerpo, vestirMinero.tela ||= esclavina([[0.33, 0.13], [0.385, 0.02], [0.4, -0.14], [0.35, -0.26]], { abre: 0.02, ondas: 0, vuelo: 0, fondo: 1.29, cuadra: 0.17, tinte: (u, v) => (v > 0.1 && v < 0.2 ? '#f2c230' : v > 0.92 ? '#2f4d8a' : '#3d62a8') }), null, { p: [0, 0.44, -0.04], borde: 0.013 });
  pieza(cuerpo, GEO.caja(), mMez, { p: [0, 0.5, 0.465], s: [0.26, 0.2, 0.06], r: [-0.25, 0, 0], borde: 0.012 });
  for (const x of [-1, 1]) {
    pieza(cuerpo, GEO.esferaBaja(), mCost, { p: [x * 0.1, 0.565, 0.485], s: 0.028, borde: 0.006, sombra: false });
    pieza(cuerpo, GEO.toro(), mMez, { p: [x * 0.17, 0.55, 0.05], s: [0.3, 0.24, 0.18], r: [0, Math.PI / 2, 0], borde: 0.01 });
  }
  pieza(cuerpo, GEO.caja(), toon('#5b83cc'), { p: [0, 0.49, 0.5], s: [0.13, 0.1, 0.03], r: [-0.25, 0, 0], borde: 0.009 });
  pieza(cuerpo, GEO.caja(), mCost, { p: [0, 0.527, 0.505], s: [0.13, 0.014, 0.034], r: [-0.25, 0, 0], borde: 0, sombra: false });
  // Parche cosido en la pompa y cinturón con martillito y cuerda.
  pieza(cuerpo, GEO.caja(), toon('#c8643c'), { p: [0.3, 0.42, -0.43], s: [0.15, 0.14, 0.03], r: [0.1, 2.55, 0.15], borde: 0.009 });
  for (const [x, y] of [[-0.05, 0.05], [0.05, 0.05], [-0.05, -0.05], [0.05, -0.05]]) pieza(cuerpo, GEO.caja(), mCost, { p: [0.3 - x * 0.8 - 0.01, 0.42 + y, -0.45 - x * 0.55], s: [0.03, 0.01, 0.02], r: [0, 2.55, 0.7], borde: 0, sombra: false });
  const mCuero = toon('#7a4a2a');
  poner(cuerpo, vestirMinero.cinto ||= esclavina([[0.412, 0.03], [0.415, -0.035]], { abre: 0.02, ondas: 0, vuelo: 0, fondo: 1.29, cuadra: 0.17, nv: 2, tinte: () => '#7a4a2a' }), null, { p: [0, 0.37, -0.04], borde: 0.012 });
  pieza(cuerpo, GEO.caja(), toon('#ffcf4a', { brillo: 0.3 }), { p: [0, 0.37, 0.5], s: [0.1, 0.085, 0.03], borde: 0.01 });
  for (const l of [-1, 1]) pieza(cuerpo, GEO.caja(), mCuero, { p: [l * 0.45, 0.35, 0.14], s: [0.07, 0.15, 0.16], borde: 0.011 });
  pieza(cuerpo, GEO.cilindro(), toon('#b9773f'), { p: [0.46, 0.46, 0.14], s: [0.018, 0.15, 0.018], borde: 0.008 });
  pieza(cuerpo, GEO.caja(), toon('#aeb8c4', { brillo: 0.25 }), { p: [0.46, 0.54, 0.14], s: [0.05, 0.05, 0.13], borde: 0.009 });
  const pico = eje(cuerpo, [-0.4, 0.62, -0.05], [0.5, 0, 0.5]);
  pieza(pico, GEO.cilindro(), toon('#9a6231'), { s: [0.026, 0.55, 0.026], borde: 0.01 });
  for (const x of [-1, 1]) pieza(pico, GEO.cono(), toon('#aeb8c4', { brillo: 0.25 }), { p: [x * 0.12, 0.24, 0], s: [0.05, 0.24, 0.05], r: [0, 0, -x * (Math.PI / 2 + 0.2)], borde: 0.01 });
  P.extra.herramienta = pico;
}

/** Abuelita Mona: chongo con agujas, lentes, chal tejido y su ovillo. */
function vestirAbuelita(cuerpo, cabeza, P, g, papada) {
  const mLente = toon('#d9ab4a', { brillo: 0.25 });
  for (const x of [-0.158, 0.158]) {
    pieza(cabeza, GEO.toroFino(), mLente, { p: [x, 0.04, 0.355], s: [0.128, 0.128, 0.12], r: [-0.08, Math.sign(x) * 0.1, 0], borde: 0.006, sombra: false });
    pieza(cabeza, GEO.disco(), plano('#e9f6ff', 0.12), { p: [x, 0.04, 0.35], s: 0.11, borde: 0, sombra: false });
  }
  pieza(cabeza, GEO.cilindro(), mLente, { p: [0, 0.06, 0.375], s: [0.013, 0.07, 0.013], r: [0, 0, Math.PI / 2], borde: 0 });
  figura(cabeza, moldear('chongo', [
    { p: [0, 0.18, -0.1], s: [0.345, 0.2, 0.3] },
    { p: [0.22, 0.12, 0.06], s: [0.12, 0.12, 0.12], par: true, k: 0.06 },
    { p: [0, 0.25, 0.12], s: [0.14, 0.06, 0.08], k: 0.05 },
    { p: [0, 0.42, -0.12], s: [0.15, 0.13, 0.15], k: 0.03 },
  ], 'c', '#f3ece2', [0, 1, 2, 3, 4].map((i) => ({ p: [-0.24 + i * 0.12, 0.3, -0.1], s: [0.014, 0.24, 0.34], c: '#c4b6ac', b: 0.8, a: 0.75 })), { paso: 0.022 }));
  for (const x of [-1, 1]) {
    pieza(cabeza, GEO.cilindroBajo(), toon('#c98a4a'), { p: [0, 0.44, -0.12], s: [0.015, 0.52, 0.015], r: [0.2, 0, x * 0.85], borde: 0.008 });
    pieza(cabeza, GEO.esferaBaja(), toon('#ff5d8f'), { p: [x * 0.2, 0.61, -0.09], s: 0.035, borde: 0.008 });
  }
  // Flor en el chongo y aretes de perla.
  flor(cabeza, 'rosa', '#ff5d8f', { p: [0.13, 0.36, 0.0], r: [0.5, 0, -0.9], s: 0.085 });
  for (const [x, a] of [[0.17, 0.4], [0.09, -0.5]]) pieza(cabeza, GEO.esferaBaja(), toon('#5fa552'), { p: [x + 0.03, 0.31 + a * 0.05, 0.03], s: [0.05, 0.016, 0.026], r: [0.4, 0, a], borde: 0.006, sombra: false });
  for (const l of [-1, 1]) pieza(cabeza, GEO.esferaBaja(), toon('#fff6ea', { brillo: 0.25 }), { p: [l * 0.4, 0.03, 0.09], s: 0.03, borde: 0.007, sombra: false });
  const chal = eje(cuerpo, [0, 0.76 + papada * 0.1, 0.0 + papada * 0.04]);
  const k = 1 + papada * 0.62, CHAL = { ondas: 14, vuelo: 0.03, abre: 1.75, fondo: 1.14, nu: 56, nv: 16, cuadra: 0.05 };
  // Chal de punto en una pieza: conchitas de crochet, calado y orilla con borlas.
  const PERFIL = [[0.17, 0.1], [0.3, 0.05], [0.385, -0.04], [0.425, -0.16]].map(([r, y], i) => [r * (1 + (k - 1) * [0.15, 0.7, 0.95, 1][i]), y]);
  poner(chal, vestirAbuelita.tela ||= esclavina(PERFIL, { ...CHAL, tinte: (u, v) => franjas(v, [[0.28, '#a8325f'], [0.36, '#ffcf5c'], [0.52, '#fff1ea'], [0.6, '#ee8fae'], [0.74, '#fff1ea'], [0.82, '#ffcf5c'], [1, '#a8325f']], 0.05) }), null, { borde: 0.013 });
  for (let i = 0; i < 26; i++) { const [x, y, z] = ruedo(PERFIL[3], CHAL, (i + 0.5) / 26); pieza(chal, GEO.esferaBaja(), toon(i % 2 ? '#ffcf5c' : '#fff1ea'), { p: [x, y - 0.022, z], s: [0.032, 0.036, 0.032], borde: 0.008, sombra: false }); }
  // Mandil bordado sobre la panza.
  const zp = 0.57 + (papada - 0.75) * 0.3;
  poner(cuerpo, laminar(14, 9, 0.02, (u, v) => { const x = (u - 0.5) * (0.46 + v * 0.12); return [x, 0.56 - v * 0.36 + Math.abs(Math.sin(u * Math.PI * 5)) * 0.022 * (v > 0.95 ? -1 : 0), zp + Math.sin(v * Math.PI * 0.75) * 0.045 - x * x * 0.95 - v * v * 0.04]; }, (u, v) => (v > 0.88 || Math.abs(u - 0.5) > 0.45 ? '#ffd9e4' : '#fffaf2')), null, { borde: 0.011 });
  for (const [x, y, c] of [[-0.15, 0.3, '#ff5d8f'], [0.15, 0.3, '#ff9a1f']]) flor(cuerpo, 'margarita', c, { p: [x, y, zp + 0.035], r: [Math.PI / 2 - 0.1, 0, 0], s: 0.055 });
  const tejido = eje(cuerpo, [0, 0.33, 0.62 + papada * 0.18]);
  P.extra.tejido = tejido;
  pieza(tejido, GEO.esfera(), toon('#3fc2c9'), { s: 0.13, borde: 0.014 });
  for (let i = 0; i < 3; i++) pieza(tejido, GEO.toroFino(), toon('#8be4e0'), { s: 0.132, r: [0.7 + i * 0.7, 0.3 + i, 0], borde: 0, sombra: false });
  for (const l of [-1, 1]) pieza(tejido, GEO.cilindro(), toon('#e8d6a8', { brillo: 0.2 }), { p: [l * 0.09, 0.1, 0.02], s: [0.014, 0.34, 0.014], r: [0.3, 0, l * 0.6], borde: 0.007 });
}

// ───────────────────────────── La nutria ────────────────────────────────────

/** Jesús, la Nutria Minera: en dos patas, barriga clara, cola de remo, casco y pico. */
export function crearNutria() {
  const raiz = new THREE.Group(), mats = [], P = partesBase();
  const mOscuro = toon('#5f3d24'), mTela = toon('#2f9f98');
  const cuerpo = eje(raiz);
  P.cuerpo = cuerpo;
  P.torso = figura(cuerpo, moldear('nutria-t', [
    { p: [0, 0.36, 0], s: [0.3, 0.31, 0.27] },
    { p: [0, 0.64, 0.02], s: [0.22, 0.25, 0.19], k: 0.14 },
    { p: [0, 0.85, 0.03], s: [0.16, 0.12, 0.15], k: 0.1 },
    { p: [0.17, 0.2, 0.06], s: [0.15, 0.15, 0.17], par: true, k: 0.08 },
  ], 'n', '#8f5d37', [
    { p: [0, 0.4, 0.26], s: [0.21, 0.31, 0.2], c: '#f6dcb2', b: 0.2 },
    { p: [0, 0.72, 0.2], s: [0.14, 0.2, 0.14], c: '#f6dcb2', b: 0.25 },
    { p: [0, 0.6, -0.25], s: [0.1, 0.4, 0.12], c: '#5f3a22', b: 0.7, a: 0.7 },
  ]));
  mascada(cuerpo, P, '#2f9f98', { y: 0.83, z: 0.03, r: 0.17, inclina: -0.1, sale: 0.07 });
  // Overol corto con tirantes, cinturón con hebilla y bolsitas de minerales.
  const cintura = { abre: 0.02, ondas: 0, vuelo: 0, fondo: 0.95, cuadra: 0.02, nu: 40 };
  poner(cuerpo, crearNutria.overol ||= esclavina([[0.245, 0.56], [0.312, 0.45], [0.338, 0.33], [0.345, 0.2], [0.3, 0.08]], { ...cintura, nv: 14, tinte: (u, v) => (v > 0.94 || v < 0.08 ? '#f2c230' : Math.abs(u - 0.5) < 0.012 ? '#2f4d8a' : '#3f68b4') }), null, { borde: 0.013 });
  poner(cuerpo, crearNutria.cinto ||= esclavina([[0.342, 0.37], [0.35, 0.31]], { ...cintura, nv: 2, tinte: () => '#6a4326' }), null, { borde: 0.012 });
  pieza(cuerpo, GEO.caja(), toon('#f2c230', { brillo: 0.3 }), { p: [0, 0.34, 0.338], s: [0.1, 0.085, 0.03], borde: 0.011 });
  pieza(cuerpo, GEO.caja(), toon('#5b83cc'), { p: [0, 0.47, 0.29], s: [0.15, 0.09, 0.025], r: [-0.25, 0, 0], borde: 0.009 });
  for (const l of [-1, 1]) {
    tubo(cuerpo, [[l * 0.14, 0.54, 0.235], [l * 0.165, 0.7, 0.19], [l * 0.16, 0.8, 0.05], [l * 0.13, 0.72, -0.14], [l * 0.09, 0.54, -0.23]], 0.026, '#3f68b4', { tramos: 16, borde: 0.009 });
    pieza(cuerpo, GEO.esferaBaja(), toon('#f2c230', { brillo: 0.3 }), { p: [l * 0.14, 0.53, 0.255], s: 0.028, borde: 0.007, sombra: false });
    pieza(cuerpo, GEO.caja(), toon('#8a5a34'), { p: [l * 0.355, 0.3, 0.08], s: [0.06, 0.12, 0.13], borde: 0.011 });
    pieza(cuerpo, GEO.octa(), toon(l > 0 ? '#7be0ff' : '#ff9ad8', { brillo: 0.7 }), { p: [l * 0.355, 0.385, 0.08], s: [0.03, 0.05, 0.03], r: [0, 0.5, l * 0.3], borde: 0.008 });
  }
  const brazo = moldear('nutria-b', [{ p: [0.03, -0.1, 0.04], s: [0.07, 0.15, 0.075], r: [-0.35, 0, 0.22] }, { p: [0.06, -0.24, 0.1], s: [0.07, 0.06, 0.075], k: 0.05 }], 'n', '#8f5d37', [{ p: [0.06, -0.26, 0.11], s: [0.1, 0.07, 0.11], c: '#5f3d24', b: 0.3 }], { paso: 0.022 });
  for (const x of [-1, 1]) {
    const hombro = eje(cuerpo, [x * 0.19, 0.71, 0.05]);
    figura(hombro, brazo).scale.x = x;
    P.patas.push(hombro);
  }
  for (const x of [-1, 1]) {
    const cadera = eje(cuerpo, [x * 0.16, 0.17, 0.02]);
    pieza(cadera, GEO.esfera(), mOscuro, { p: [x * 0.02, -0.12, 0.11], s: [0.12, 0.05, 0.19], borde: 0.014 });
    for (const d of [-0.06, 0, 0.06]) pieza(cadera, GEO.esferaBaja(), mOscuro, { p: [x * 0.02 + d, -0.125, 0.28], s: [0.04, 0.035, 0.05], borde: 0.01 });
    P.patas.push(cadera);
  }
  const pico = eje(P.patas[1], [0.07, -0.24, 0.13], [0.55, 0, -0.2]);
  pieza(pico, GEO.cilindro(), toon('#a8713d'), { p: [0, 0.2, 0], s: [0.026, 0.62, 0.026], borde: 0.012 });
  for (const x of [-1, 1]) pieza(pico, GEO.cono(), toon('#b9c4d0', { brillo: 0.35 }), { p: [x * 0.12, 0.485, 0], s: [0.05, 0.27, 0.05], r: [0, 0, -x * (Math.PI / 2 + 0.25)], borde: 0.012 });
  P.extra.herramienta = pico;
  const colaEje = eje(cuerpo, [0, 0.2, -0.2], [0.15, 0, 0]);
  figura(colaEje, moldear('nutria-cola', [{ p: [0, -0.02, -0.12], s: [0.14, 0.09, 0.22] }, { p: [0, -0.05, -0.4], s: [0.12, 0.05, 0.26], k: 0.1 }], 'n', '#8f5d37', [{ p: [0, -0.05, -0.55], s: [0.2, 0.2, 0.26], c: '#5f3a22', b: 0.6 }]));
  P.cola.push(colaEje);
  const cuello = eje(cuerpo, [0, 1.0, 0.05]);
  P.cabeza = cuello;
  const cabeza = eje(cuello, [0, 0, 0], [-0.12, 0, 0]);
  cabeza.scale.setScalar(1.14);
  figura(cabeza, moldear('nutria-c', [
    { p: [0, 0.01, 0], s: [0.29, 0.22, 0.24] },
    { p: [0.17, -0.08, 0.06], s: [0.14, 0.12, 0.15], par: true, k: 0.08 },
    { p: [0.12, 0.045, 0.27], s: [0.075, 0.075, 0.07], par: true, quita: true, k: 0.06 },
    { p: [0.085, -0.085, 0.2], s: [0.115, 0.09, 0.1], par: true, k: 0.04 },
    { p: [0, -0.16, 0.15], s: [0.11, 0.055, 0.1], k: 0.05 },
  ], 'n', '#8f5d37', [
    { p: [0, -0.13, 0.2], s: [0.24, 0.12, 0.2], c: '#f6dcb2', b: 0.2 },
    { p: [0, 0.2, -0.1], s: [0.2, 0.14, 0.24], c: '#5f3a22', b: 0.7, a: 0.5 },
  ], { paso: 0.019, grosor: 0.012 }));
  for (const x of [-1, 1]) {
    const oreja = eje(cabeza, [x * 0.27, 0.09, -0.02]);
    pieza(oreja, GEO.esfera(), toon('#8f5d37'), { s: [0.07, 0.07, 0.045], borde: 0.012 });
    pieza(oreja, GEO.esfera(), toon('#f0b89a'), { p: [0, 0, 0.028], s: [0.04, 0.04, 0.022], borde: 0, sombra: false });
    for (const [dy, a] of [[-0.055, 0.12], [-0.085, -0.02], [-0.115, -0.16]]) pieza(cabeza, GEO.cilindro(), plano('#fff6e6'), { p: [x * 0.26, dy, 0.22], s: [0.005, 0.17, 0.005], r: [0, 0, x * (Math.PI / 2 - a)], borde: 0, sombra: false });
    P.ojos.push(ojo(cabeza, x * 0.12, 0.045, 0.21, { tam: 0.076, iris: '#6b3d1a', piel: '#7d5030' }));
  }
  cejasVivas(cabeza, P, 0.12, 0.142, 0.24, '#3f2614', 0.8);
  pieza(cabeza, GEO.esfera(), plano('#1a1210'), { p: [0, -0.02, 0.295], s: [0.068, 0.047, 0.035], borde: 0, sombra: false });
  pieza(cabeza, GEO.esfera(), plano('#ffffff'), { p: [-0.018, -0.005, 0.325], s: [0.016, 0.01, 0.008], borde: 0, sombra: false });
  sonrisa(cabeza, [[0, -0.085, 0.296], [0.035, -0.112, 0.296], [0.08, -0.118, 0.29], [0.125, -0.095, 0.27], [0.15, -0.065, 0.24]], 0.0075, '#3a1c12');
  P.boca = pieza(cabeza, GEO.esfera(), plano('#5e1426'), { p: [0, -0.15, 0.255], s: [0.065, 0.015, 0.04], borde: 0.008, sombra: false });
  pieza(cabeza, GEO.caja(), plano('#fffdf5'), { p: [0, -0.137, 0.29], s: [0.055, 0.05, 0.015], borde: 0.008, sombra: false });
  const casco = eje(cabeza, [0, 0.12, -0.02], [-0.08, 0, 0]);
  pieza(casco, GEO.esfera(), toon('#f5bf2a', { brillo: 0.2 }), { p: [0, 0.03, 0], s: [0.26, 0.185, 0.255] });
  pieza(casco, GEO.cilindro(), toon('#cf921a'), { p: [0, 0.0, 0.03], s: [0.3, 0.028, 0.31], borde: 0.014 });
  pieza(casco, GEO.cilindro(), toon('#59606e'), { p: [0, 0.09, 0.22], s: [0.072, 0.08, 0.072], r: [Math.PI / 2 - 0.2, 0, 0], borde: 0.012 });
  P.extra.lampara = pieza(casco, GEO.disco(), toon('#fff6b0', { emisivo: '#ffe066' }), { p: [0, 0.098, 0.268], s: 0.058, r: [-0.2, 0, 0], borde: 0, sombra: false });
  raiz.userData = { partes: P, mats, tipo: 'cuadrupedo', especie: 'nutria', alturaCabeza: 1.3 };
  return compactar(planchar(raiz), 'nutria');
}

// ───────────────────────────── Gatos ────────────────────────────────────────

const CARA_GATO = [
  { p: [0, 0.03, -0.02], s: [0.33, 0.27, 0.28] },
  { p: [0.2, -0.08, 0.05], s: [0.15, 0.13, 0.15], par: true, k: 0.09 },
  { p: [0.13, 0.16, 0.12], s: [0.13, 0.08, 0.1], par: true, k: 0.08 },
  { p: [0.14, 0.03, 0.3], s: [0.1, 0.095, 0.08], par: true, quita: true, k: 0.06 },
  { p: [0.056, -0.095, 0.24], s: [0.08, 0.066, 0.075], par: true, k: 0.035 },
  { p: [0, -0.15, 0.19], s: [0.075, 0.05, 0.08], k: 0.04 },
  { p: [0, -0.02, 0.24], s: [0.05, 0.06, 0.07], k: 0.05 },
  // Pelo esponjado de los cachetes: termina en puntas.
  { p: [0.31, -0.005, -0.02], s: [0.1, 0.036, 0.06], par: true, k: 0.06, r: [0, 0, 0.12] },
  { p: [0.315, -0.085, 0.0], s: [0.125, 0.04, 0.065], par: true, k: 0.05, r: [0, 0, -0.3] },
  { p: [0.27, -0.165, 0.02], s: [0.115, 0.038, 0.065], par: true, k: 0.05, r: [0, 0, -0.75] },
];
const TRONCO_GATO = (w) => [
  { p: [0, 0.41, -0.06], s: [w * 0.86, 0.235, 0.4] },
  { p: [0, 0.45, 0.18], s: [w * 0.84, 0.25, 0.2], k: 0.1 },
  { p: [w * 0.45, 0.36, -0.28], s: [w * 0.52, 0.22, 0.2], par: true, k: 0.09 },
  { p: [0, 0.61, 0.17], s: [0.19, 0.18, 0.16], k: 0.1 },
  { p: [0, 0.4, 0.37], s: [0.11, 0.17, 0.07], k: 0.05, r: [0.35, 0, 0] },
  // Pechera esponjada: tres mechones.
  { p: [0, 0.31, 0.43], s: [0.04, 0.1, 0.035], k: 0.03, r: [-0.35, 0, 0] },
  { p: [0.065, 0.37, 0.42], s: [0.036, 0.09, 0.034], par: true, k: 0.03, r: [-0.35, 0, 0.35] },
];
const PATA_GATO = [
  { p: [0, -0.05, 0], s: [0.085, 0.18, 0.09] },
  { p: [0, -0.24, 0.03], s: [0.095, 0.06, 0.12], k: 0.07 },
  { p: [0.045, -0.25, 0.12], s: [0.034, 0.038, 0.04], par: true, k: 0.018 },
  { p: [0, -0.248, 0.132], s: [0.034, 0.038, 0.04], k: 0.018 },
];

/**
 * Un gato. Gio, los gatos hechizados y los que quedan libres.
 * @param {object} o
 * @param {string} o.pelo       Color base.
 * @param {string} o.raya       Color de las rayas.
 * @param {string} [o.ojos]     Color de iris.
 * @param {string|null} [o.bufanda] Color de bufanda (Gio).
 * @param {boolean} [o.hechizado]
 * @param {'capucha'|'hojas'|'moro'|null} [o.traje] Distingue de lejos a cada enemigo.
 * @param {number} [o.tam]
 * @param {number} [o.ovillo]   0..1: cuánto estambre lo envuelve (gato ovillo).
 * @param {boolean} [o.corona]  Corona del Gran Gato Ovillo.
 * @param {boolean} [o.enredado] Color natural pero con el estambre puesto: para la animación de desenredo.
 * @param {boolean} [o.tejedor] Lleva un ovillo para lanzar.
 * @param {object|null} [o.ropa] Prendas de ropa.js por hueco, como en crearPug (solo Gio, que trae bufanda).
 */
export function crearGato(o = {}) {
  const {
    ojos = '#86d957', bufanda = null, hechizado = false, tam = 1, ovillo = 0, corona = false, tejedor = false,
    delgado = false, enredado = false, canasta = false, traje = null, ropa = null,
  } = o;
  const pelo = hechizado ? (traje === 'hojas' ? '#4f6b6a' : delgado ? '#8f5fb8' : tejedor ? '#5f5fae' : '#7a5fa8') : o.pelo || '#f29a4a';
  const raya = hechizado ? tono(pelo, 0.42) : o.raya || '#c0621f';
  const pecho = hechizado ? mezcla(pelo, '#f0dcff', 0.6) : o.pecho || '#fff3e2';
  const raiz = new THREE.Group(), mats = [], P = partesBase(), id = `${pelo}${raya}`;

  const cuerpo = eje(raiz);
  cuerpo.scale.setScalar(tam);
  P.cuerpo = cuerpo;
  const ancho = delgado ? 0.27 : 0.33;
  P.torso = figura(cuerpo, moldear(`gato-t${ancho}`, TRONCO_GATO(ancho), id, pelo, [
    { p: [0, 0.68, -0.05], s: [0.05, 0.2, 0.5], c: raya, b: 0.5, arriba: true, a: 0.8 },
    ...[-0.38, -0.25, -0.12, 0.01].map((z) => ({ p: [0, 0.66, z], s: [ancho * 1.05, 0.26, 0.032], c: raya, b: 0.45, a: 0.9 })),
    { p: [0, 0.4, 0.38], s: [ancho * 0.62, 0.26, 0.2], c: pecho, b: 0.2 },
    { p: [0, 0.2, 0.05], s: [ancho * 0.6, 0.12, 0.42], c: pecho, b: 0.4 },
  ]));
  const F = moldear('gato-pata', PATA_GATO, id, pelo, [
    { p: [0, -0.02, 0.0], s: [0.2, 0.016, 0.2], c: raya, b: 0.6, a: 0.8 },
    { p: [0, 0.05, 0.0], s: [0.2, 0.016, 0.2], c: raya, b: 0.6, a: 0.8 },
    { p: [0, -0.26, 0.05], s: [0.2, 0.1, 0.22], c: hechizado ? raya : pecho, b: 0.22 },
  ], { paso: 0.021, grosor: 0.011 });
  for (const [x, z] of [[-0.155, 0.22], [0.155, 0.22], [-0.16, -0.27], [0.16, -0.27]]) {
    const cadera = eje(cuerpo, [x, 0.3, z]);
    figura(cadera, F);
    P.patas.push(cadera);
  }

  // Cola: tramos que se enciman para que parezca una sola, esponjada en la punta.
  let padre = eje(cuerpo, [0, 0.47, -0.46], [-1.35, 0, 0]);
  P.cola.push(padre);
  const mPelo = toon(pelo), mRaya = toon(raya), mPecho = toon(pecho);
  mats.push(mPelo, mRaya, mPecho);
  for (let i = 0; i < 6; i++) {
    const r = 0.06 + i * 0.009;
    pieza(padre, GEO.esfera(), i % 2 ? mRaya : mPelo, { p: [0, 0.055, 0], s: [r, i % 2 ? 0.1 : 0.175, r * (i % 2 ? 1.03 : 1)], borde: 0.013 });
    padre = eje(padre, [0, 0.11, 0], [0.24, 0, 0]);
    P.cola.push(padre);
  }
  pieza(padre, GEO.esfera(), hechizado ? mRaya : mPecho, { p: [0, 0.05, 0], s: [0.108, 0.16, 0.108], borde: 0.013 });

  const cuello = eje(cuerpo, [0, 0.8, 0.22]);
  P.cabeza = cuello;
  const cabeza = eje(cuello, [0, 0, 0], [-0.24, 0, 0]);
  cabeza.scale.setScalar(1.12);
  figura(cabeza, moldear('gato-c', CARA_GATO, id, pelo, [
    ...[[0, 0.26, 0.02, 0], [0.085, 0.24, 0.02, 0.2]].map(([x, y, z, r], i) => ({ p: [x, y, z], s: [0.022, 0.12, 0.24], c: raya, b: 0.45, par: i > 0, r: [0, 0, r], arriba: true })),
    ...[0.02, -0.06].map((y) => ({ p: [0.31, y, 0.06], s: [0.09, 0.016, 0.14], c: raya, b: 0.6, par: true, r: [0, 0, 0.2] })),
    { p: [0, -0.13, 0.24], s: [0.155, 0.1, 0.15], c: pecho, b: 0.18 },
    { p: [0.13, 0.03, 0.29], s: [0.13, 0.115, 0.1], c: hechizado ? '#3a2358' : mezcla(pelo, pecho, 0.75), b: 0.3, par: true, a: hechizado ? 0.85 : 0.7 },
    { p: [0.27, -0.16, 0.05], s: [0.1, 0.07, 0.14], c: pecho, b: 0.5, par: true, a: 0.6 },
  ], { paso: 0.019, grosor: 0.012 }));
  pieza(cabeza, GEO.esfera(), toon('#ff8fa8'), { p: [0, -0.045, 0.312], s: [0.042, 0.03, 0.024], borde: 0.006, sombra: false });
  pieza(cabeza, GEO.cilindroBajo(), plano('#5a2028'), { p: [0, -0.085, 0.314], s: [0.006, 0.05, 0.006], borde: 0, sombra: false });
  if (!hechizado) sonrisa(cabeza, SONRISA_GATO, 0.0065, '#5a2028');
  if (hechizado) for (const x of [-1, 1]) pieza(cabeza, GEO.cono(), plano('#fff6ff'), { p: [x * 0.045, -0.165, 0.29], s: [0.016, 0.06, 0.014], r: [Math.PI, 0, 0], borde: 0.006, sombra: false });
  const mBigote = plano(hechizado ? '#e2c4ff' : '#fffaf0');
  for (const l of [-1, 1]) for (const k of [-1, 0, 1]) pieza(cabeza, GEO.cilindroBajo(), mBigote, { p: [l * 0.22, -0.095 + k * 0.026, 0.245], s: [0.0055, 0.2, 0.0055], r: [0, l * 0.35, Math.PI / 2 + l * k * 0.16], borde: 0, sombra: false });
  for (const x of [-0.138, 0.138]) P.ojos.push(ojo(cabeza, x, 0.03, 0.225, { tam: 0.102, iris: hechizado ? '#d95cff' : ojos, pupila: 'rendija', brillo: hechizado ? 1.8 : 0, piel: hechizado ? tono(pelo, 0.55) : pelo, pestanas: !!bufanda }));
  cejasVivas(cabeza, P, 0.138, 0.17, 0.232, hechizado ? '#1c0f2a' : tono(raya, 0.7), hechizado ? 1.15 : 0.85);
  P.boca = pieza(cabeza, GEO.esfera(), plano('#5e1426'), { p: [0, -0.142, 0.29], s: [0.055, 0.012, 0.035], borde: 0.008, sombra: false });
  const O = moldear('gato-oreja', [
    { p: [0, 0.02, 0], s: [0.115, 0.07, 0.06] }, { p: [0.005, 0.09, 0], s: [0.085, 0.1, 0.045], k: 0.06 }, { p: [0.015, 0.18, 0], s: [0.042, 0.09, 0.028], k: 0.05 },
    { p: [0, 0.07, 0.07], s: [0.06, 0.1, 0.04], quita: true, k: 0.03 },
  ], id, pelo, [
    { p: [0, 0.08, 0.05], s: [0.06, 0.12, 0.045], c: hechizado ? '#c27bd8' : '#ff9fae', b: 0.3 }, { p: [0.015, 0.25, 0], s: [0.08, 0.06, 0.06], c: raya, b: 0.4 },
  ], { paso: 0.019, grosor: 0.011 });
  for (const l of [-1, 1]) {
    const e = eje(cabeza, [l * 0.19, 0.2, -0.03], [0, 0, l * -0.3]);
    figura(e, O).scale.x = l;
    if (l < 0) P.orejaI = e; else P.orejaD = e;
  }
  if (!corona && !(hechizado && delgado && !canasta) && (!ropa?.sombrero || PRENDAS[ropa.sombrero]?.nada)) copete(cabeza, raya, pelo, [0, 0.29, 0.03], 1.4);

  if (bufanda) vestirHuecos('gio', ropa, deAventurera(bufanda), { cuerpo, cabeza, P });

  if (corona) {
    coronaReal(cabeza);
  }

  if (hechizado) {
    if (ovillo > 0) {
      // Gato ovillo: una madeja con patas, con vueltas de tres tonos.
      const mO = toon('#7d34c4', { brillo: 0.3, emisivo: '#5a1a9a' });
      mats.push(mO);
      pieza(cuerpo, GEO.esfera(), mO, { p: [0, 0.45, -0.08], s: [0.42, 0.38, 0.47] });
      const vueltas = [toon('#a855ee', { brillo: 0.3 }), toon('#5f24a0'), toon('#c98aff', { brillo: 0.4 })];
      for (let i = 0; i < 12; i++) pieza(cuerpo, GEO.toroFino(), vueltas[i % 3], { p: [0, 0.45, -0.08], s: [0.42, 0.42, 1.1], r: [i * 0.53, i * 1.07, 0], borde: 0, sombra: false });
      P.hilos = enredar(cuerpo, [0, 0.45, -0.08], [0.45, 0.42, 0.52], 2, mats, '#d9a0ff');
      // Dos agujas de tejer clavadas en la madeja.
      for (const l of [-1, 1]) {
        const aguja = eje(cuerpo, [l * 0.12, 0.72, -0.2], [-0.45, 0, -l * 0.62]);
        pieza(aguja, GEO.cilindro(), toon('#e8eef5', { brillo: 0.4 }), { p: [0, 0.08, 0], s: [0.02, 0.5, 0.02], borde: 0.009 });
        pieza(aguja, GEO.esferaBaja(), toon('#ff5d8f'), { p: [0, 0.35, 0], s: 0.055, borde: 0.01 });
      }
    } else P.hilos = enredar(cuerpo, [0, 0.42, -0.06], [ancho * 1.06, 0.29, 0.43], 3, mats);
    if (!corona && traje !== 'capucha') marcaHechizo(cabeza, 0.215, 0.232, 0.052);
    if (!ovillo) hebraSuelta(cuerpo, delgado ? -0.85 : 1);
    if (delgado && !canasta) {
      // Veloz: cresta de púas peinada por el viento.
      const mPunta = toon('#ff7ac0', { brillo: 0.7 });
      for (let i = 0; i < 5; i++) {
        const k = i / 4, e = i < 2 ? eje(cabeza, [0, 0.29 - i * 0.05, -0.04 - i * 0.13], [-0.6 - i * 0.4, 0, 0]) : eje(cuerpo, [0, 0.66 - (i - 2) * 0.02, 0.0 - (i - 2) * 0.16], [-1.15, 0, 0]);
        pieza(e, GEO.cono(), mRaya, { p: [0, 0.09, 0], s: [0.04, 0.24 - k * 0.05, 0.065], borde: 0.011 });
        pieza(e, GEO.cono(), mPunta, { p: [0, 0.165 - k * 0.02, 0], s: [0.02, 0.1, 0.032], borde: 0.004, sombra: false });
      }
    } else if (!ovillo && !traje && !canasta) {
      // El de siempre: vendas de estambre en una pata y en la oreja.
      const mVenda = toon('#b46cff', { brillo: 0.45 });
      for (const [y, a] of [[-0.05, 0.15], [-0.1, -0.12], [-0.15, 0.1]]) pieza(P.patas[1], GEO.toroFino(), mVenda, { p: [0, y, 0.01], s: [0.088, 0.088, 0.2], r: [Math.PI / 2 + a, a, 0], borde: 0, sombra: false });
      for (const y of [0.05, 0.09]) pieza(P.orejaI, GEO.toroFino(), mVenda, { p: [-0.005, y, 0], s: [0.105 - y * 0.25, 0.06, 0.2], r: [Math.PI / 2, 0, 0.15], borde: 0, sombra: false });
    }
  }
  if (traje === 'capucha') vestirTejedor(cuerpo, cabeza);
  if (traje === 'hojas') vestirAcechador(cuerpo, cabeza);
  if (delgado && hechizado && !canasta) mascada(cuerpo, P, '#ff4fa8', { y: 0.6, z: 0.14, r: 0.23 });

  if (canasta) {
    // El ladrón: canasta de galletas al lomo y antifaz.
    const c = eje(cuerpo, [0, 0.76, -0.14], [-0.15, 0, 0]);
    pieza(c, GEO.cilindro(), toon('#b07a42'), { s: [0.25, 0.22, 0.25], borde: 0.018 });
    for (const y of [-0.06, 0.02]) pieza(c, GEO.toroFino(), toon('#7a4a22'), { p: [0, y, 0], s: [0.255, 0.255, 0.4], r: [Math.PI / 2, 0, 0], borde: 0, sombra: false });
    pieza(c, GEO.toro(), toon('#8a5a2b'), { p: [0, 0.11, 0], s: [0.25, 0.25, 0.3], r: [Math.PI / 2, 0, 0], borde: 0.012 });
    for (const [x, z, a] of [[-0.09, 0.05, 0.3], [0.1, 0, -0.4], [0, -0.09, 0.2], [0.02, 0.1, 0.9]]) pieza(c, GEO.cilindro(), toon('#e0a860'), { p: [x, 0.16, z], s: [0.1, 0.03, 0.1], r: [a, 0, a], borde: 0.012 });
    pieza(cabeza, GEO.toro(), toon('#1c1030'), { p: [0, 0.035, 0.0], s: [0.325, 0.29, 0.62], r: [Math.PI / 2 - 0.05, 0, 0], borde: 0.008 });
  }
  if (enredado) {
    P.hilos = enredar(cuerpo, [0, 0.42, -0.04], [ancho * 1.12, 0.32, 0.48], 5, mats, '#b867ff');
    for (const h of P.hilos) h.material.transparent = true;
  }
  if (tejedor) {
    const bola = eje(cuerpo, [0, 0.5, 0.55]);
    P.extra.bola = bola;
    const mBola = toon('#c45cff', { brillo: 0.8, emisivo: '#9a2be2' });
    mats.push(mBola);
    pieza(bola, GEO.esfera(), mBola, { s: 0.14, borde: 0.014 });
    for (let i = 0; i < 2; i++) pieza(bola, GEO.toroFino(), toon('#f0d0ff', { brillo: 0.7 }), { s: 0.143, r: [0.6 + i, 0.4 + i, 0], borde: 0, sombra: false });
  }

  raiz.userData = { partes: P, mats, tipo: 'cuadrupedo', especie: 'gato', peso: ovillo ? 0.6 : 0, hechizado, alturaCabeza: 1.15 * tam };
  return compactar(planchar(raiz), distinta(ropa) ? null : `gato${JSON.stringify({ ...o, ropa: 0 })}`);
}

/** Una prenda sola, sin nadie adentro: para las miniaturas de la tienda. `null` es lo de siempre. */
export function crearPrendaSola(quien, hueco, clave) {
  const raiz = new THREE.Group(), P = partesBase(), cuerpo = eje(raiz), cabeza = eje(cuerpo);
  const base = quien === 'gio' ? deAventurera('#33c0b0') : DE_DETECTIVE;
  if (clave) coserPrenda(clave, { quien, cuerpo, cabeza, P }); else base[hueco]?.({ cuerpo, cabeza, P });
  raiz.userData = { partes: P, mats: [] };
  return compactar(planchar(raiz));
}

/**
 * Cambia de ropa a un personaje que ya está en escena, sin perder lo que lleve
 * colgado (foco, burbuja, aros): `nuevo` le presta su cuerpo recién vestido.
 */
export function cambiarCuerpo(viejo, nuevo) {
  const U = viejo.userData, antes = U.partes.cuerpo, N = nuevo.userData;
  viejo.remove(antes);
  soltarModelo(antes);
  viejo.add(N.partes.cuerpo);
  Object.assign(U, { partes: N.partes, mats: N.mats, base: undefined, k0: undefined });
  return viejo;
}

/** Lo de siempre de Gio: pañuelo, morralito con su botón y una aguja al lomo, como espada. */
const deAventurera = (color) => ({
  cuello({ cuerpo, P }) { mascada(cuerpo, P, color, { y: 0.58, z: 0.16, r: 0.285, sale: 0.065 }); },
  espalda({ cuerpo }) {
    const mCuero = toon('#8a5230'), bolsa = eje(cuerpo, [-0.3, 0.42, -0.1], [0, 0.1, 0.12]);
    figura(bolsa, moldear('morral', [{ p: [0, 0, 0], s: [0.075, 0.12, 0.135] }, { p: [-0.02, 0.055, 0], s: [0.07, 0.08, 0.14], k: 0.02 }, { p: [-0.045, -0.045, 0], s: [0.045, 0.055, 0.08], k: 0.015 }], 'm', '#8a5230', [{ p: [-0.03, 0.09, 0], s: [0.1, 0.09, 0.2], c: '#b9773f', b: 0.08 }, { p: [-0.09, -0.05, 0], s: [0.05, 0.04, 0.06], c: '#a5673a', b: 0.4 }], { paso: 0.022, grosor: 0.011 }));
    pieza(bolsa, GEO.esferaBaja(), toon('#ffcf4a', { brillo: 0.3 }), { p: [-0.094, 0.015, 0], s: 0.026, borde: 0.006 });
    pieza(cuerpo, GEO.toro(), mCuero, { p: [0, 0.47, 0.0], s: [0.285, 0.27, 0.1], r: [0, 0.35, 0.5], borde: 0.008 });
    const aguja = eje(cuerpo, [0.05, 0.72, -0.16], [1.25, 0.5, 0]);
    pieza(aguja, GEO.cilindro(), toon('#e8eef5', { brillo: 0.35 }), { s: [0.018, 0.62, 0.018], borde: 0.008 });
    pieza(aguja, GEO.esferaBaja(), toon('#ff5d8f'), { p: [0, 0.33, 0], s: 0.05, borde: 0.009 });
  },
});

/** Tejedor: capucha de punto con agujas cruzadas a la espalda. */
function vestirTejedor(cuerpo, cabeza) {
  const m = toon('#3b2f86'), orilla = toon('#ffb84a', { brillo: 0.3 });
  m.side = THREE.DoubleSide;
  pieza(cuerpo, (vestirTejedor.tela ||= cortarTela([[0.16, 0.05], [0.29, -0.05], [0.37, -0.2], [0.42, -0.32]], { ondas: 7, vuelo: 0.09, abre: 0.7, fondo: 1.2 })), m, { p: [0, 0.7, 0], borde: 0.016 });
  pieza(cuerpo, GEO.toroFino(), orilla, { p: [0, 0.5, 0], s: [0.38, 0.45, 0.4], r: [Math.PI / 2, 0, 0], borde: 0, sombra: false });
  figura(cabeza, moldear('capucha', [
    { p: [0, 0.1, -0.09], s: [0.37, 0.31, 0.29] }, { p: [0, 0.32, -0.24], s: [0.13, 0.14, 0.16], k: 0.12 }, { p: [0, 0.36, -0.42], s: [0.05, 0.05, 0.12], k: 0.08 },
    { p: [0, -0.02, 0.22], s: [0.31, 0.27, 0.24], quita: true, k: 0.03 },
    { p: [0.21, 0.32, 0], s: [0.1, 0.16, 0.07], quita: true, par: true, k: 0.02 },
  ], 't', '#3b2f86', [{ p: [0, 0, 0.2], s: [0.35, 0.31, 0.27], c: '#ffb84a', b: 0.12 }]));
  for (const l of [-1, 1]) {
    pieza(cuerpo, GEO.cilindro(), toon('#e8eef5', { brillo: 0.4 }), { p: [0, 0.75, -0.2], s: [0.02, 0.85, 0.02], r: [-0.5, 0, l * 0.75], borde: 0.01 });
    pieza(cuerpo, GEO.esferaBaja(), toon('#ff5d8f'), { p: [-l * 0.3, 1.04, -0.37], s: 0.055, borde: 0.01 });
  }
}

/** Acechador: capa de hojas con la que se esconde en los arbustos. */
function vestirAcechador(cuerpo, cabeza) {
  const verdes = ['#2f7a4a', '#4c9a55', '#24603f'].map((c) => toon(c));
  for (let f = 0; f < 3; f++) for (let i = 0; i < 9 - f; i++) {
    const a = ((i + f * 0.5) / (9 - f)) * Math.PI * 2;
    pieza(cuerpo, GEO.esferaBaja(), verdes[(i + f) % 3], { p: [Math.cos(a) * (0.3 - f * 0.07), 0.52 + f * 0.08, -0.03 + Math.sin(a) * (0.38 - f * 0.1)], s: [0.075, 0.028, 0.14], r: [0.55, Math.PI / 2 - a, 0], borde: 0.01 });
  }
  for (const [x, a] of [[-0.16, 0.5], [0, 0], [0.16, -0.5], [-0.08, 0.2], [0.08, -0.2]]) pieza(cabeza, GEO.esferaBaja(), verdes[Math.abs(Math.round(x * 20)) % 3], { p: [x, 0.33, -0.02], s: [0.05, 0.14, 0.03], r: [-0.3, 0, a], borde: 0.009 });
  pieza(cabeza, GEO.esferaBaja(), toon('#ff5a6a', { brillo: 0.3 }), { p: [0.13, 0.36, 0.05], s: 0.04, borde: 0.008 });
}

// ───────────────────────────── La bruja ─────────────────────────────────────

/** La Bruja Mala del Este: túnica con vuelo, nariz de gancho, tercer ojo y sus agujas. */
export function crearBruja() {
  const raiz = new THREE.Group(), mats = [], P = partesBase();
  const cuerpo = eje(raiz);
  cuerpo.scale.setScalar(1.95);
  P.cuerpo = cuerpo;
  const mTunica = toon('#4b2482'), mForro = toon('#2a1450'), mOro = toon('#e0a83a', { brillo: 0.3 }), mLuz = toon('#c27bff', { brillo: 0.9 });
  mTunica.side = mForro.side = THREE.DoubleSide;
  mats.push(mTunica);
  // Vestido que se enciende hacia el ruedo, con pliegues y dos galones de oro.
  P.torso = poner(cuerpo, crearBruja.vestido ||= esclavina([[0.12, 0.98], [0.2, 0.86], [0.185, 0.72], [0.28, 0.5], [0.4, 0.26], [0.55, 0.03]], { abre: 0.001, fondo: 1, ondas: 9, vuelo: 0.13, cuadra: 0, nu: 81, nv: 34, tinte: (u, v) => {
    const c = franjas(v, [[0.86, mezcla('#3a1a6e', '#a238c8', Math.max(0, v - 0.35) * 1.5)], [0.895, '#e0a83a'], [0.94, '#5c2596'], [0.975, '#e0a83a'], [1, '#2a1450']], 0.03);
    return v < 0.86 ? mezcla(c, '#1f0d42', Math.max(0, Math.sin((Math.PI / 2 + u * Math.PI * 2) * 9 + 1.9)) * 0.45 * v) : c;
  } }), null, { borde: 0.018 });
  // Corpiño trenzado y bordado de lunas.
  for (let i = 0; i < 4; i++) for (const l of [-1, 1]) pieza(cuerpo, GEO.caja(), mOro, { p: [0, 0.785 + i * 0.035, 0.205 - Math.abs(i - 1.5) * 0.004], s: [0.09, 0.011, 0.014], r: [-0.05, 0, l * 0.5], borde: 0, sombra: false });
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + 0.5; pieza(cuerpo, GEO.medioToro(), mOro, { p: [Math.cos(a) * 0.385, 0.34, Math.sin(a) * 0.385], s: [0.035, 0.035, 0.05], r: [-0.4, Math.PI / 2 - a, i], borde: 0.005, sombra: false }); }
  pieza(cuerpo, cortarTela([[0.18, 0.7], [0.3, 0.46], [0.45, 0.2], [0.58, 0.0]], { ondas: 7, vuelo: 0.14, abre: 1.5 }), mForro, { p: [0, 0.02, -0.02], borde: 0.02 });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; pieza(cuerpo, GEO.octa(), mLuz, { p: [Math.cos(a) * 0.45, 0.24, Math.sin(a) * 0.45], s: [0.025, 0.05, 0.025], borde: 0, sombra: false }); }
  // Cuello de plumas de cuervo: ya se adivina en qué se convierte.
  for (let f = 0; f < 2; f++) for (let i = 0; i < 13; i++) {
    const a = ((i + f * 0.5) / 13) * Math.PI * 2;
    pieza(cuerpo, GEO.cono(), toon(f ? '#241a3c' : '#38285e'), { p: [Math.cos(a) * (0.25 - f * 0.06), 0.93 + f * 0.05, Math.sin(a) * (0.22 - f * 0.05)], s: [0.05, 0.22, 0.03], r: [Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9], borde: 0.009 });
  }
  pieza(cuerpo, GEO.toro(), mOro, { p: [0, 0.72, 0], s: [0.2, 0.2, 0.22], r: [Math.PI / 2, 0, 0], borde: 0.008 });
  pieza(cuerpo, GEO.esferaBaja(), toon('#7bff6a', { brillo: 1.2 }), { p: [0, 0.72, 0.2], s: 0.05, borde: 0.01 });
  const piel = '#a4d86c';
  for (const l of [-1, 1]) {
    const brazo = eje(cuerpo, [l * 0.2, 0.9, 0.04], [0, 0, l * 0.7]);
    pieza(brazo, (crearBruja.manga ||= cortarTela([[0.06, 0], [0.09, -0.14], [0.15, -0.3]], { ondas: 5, vuelo: 0.12, lados: 24 })), mTunica, { borde: 0.016 });
    pieza(brazo, GEO.capsula(), toon(piel), { p: [0, -0.3, 0], s: [0.03, 0.05, 0.03], borde: 0.01 });
    pieza(brazo, GEO.esfera(), toon(piel), { p: [0, -0.37, 0], s: [0.06, 0.055, 0.045], borde: 0.01 });
    for (const d of [-1, 0, 1]) pieza(brazo, GEO.cono(), toon(piel), { p: [d * 0.04, -0.44, 0.01], s: [0.018, 0.1, 0.018], r: [Math.PI, 0, d * 0.25], borde: 0.007 });
    if (l > 0) {
      const aguja = eje(brazo, [0, -0.38, 0.05], [1.2, 0, 0]);
      pieza(aguja, GEO.cilindro(), toon('#f0f4ff', { brillo: 0.6 }), { p: [0, 0.2, 0], s: [0.018, 0.75, 0.018], borde: 0.008 });
      pieza(aguja, GEO.octa(), toon('#8cff6a', { brillo: 1.6 }), { p: [0, 0.62, 0], s: [0.05, 0.09, 0.05], borde: 0, sombra: false });
    }
    if (l < 0) P.orejaI = brazo; else P.orejaD = brazo;
  }
  const cabeza = eje(cuerpo, [0, 1.21, 0.04], [-0.24, 0, 0]);
  cabeza.scale.setScalar(1.2);
  P.cabeza = cabeza;
  figura(cabeza, moldear('bruja-c', [
    { p: [0, 0.02, 0], s: [0.23, 0.22, 0.21] },
    { p: [0.13, -0.04, 0.11], s: [0.09, 0.07, 0.08], par: true, k: 0.05 },
    { p: [0, -0.2, 0.09], s: [0.075, 0.09, 0.08], k: 0.08 },
    { p: [0, -0.27, 0.16], s: [0.035, 0.035, 0.045], k: 0.05 },
    { p: [0.1, 0.045, 0.22], s: [0.075, 0.07, 0.06], par: true, quita: true, k: 0.05 },
    { p: [0, -0.01, 0.23], s: [0.045, 0.06, 0.09], k: 0.04 },
    { p: [0, -0.05, 0.32], s: [0.04, 0.042, 0.075], k: 0.05, r: [0.5, 0, 0] },
    { p: [0, -0.12, 0.37], s: [0.024, 0.045, 0.03], k: 0.04 },
  ], 'b', piel, [
    { p: [0.14, -0.05, 0.17], s: [0.07, 0.05, 0.08], c: '#d98a5a', b: 0.7, par: true, a: 0.6 },
    { p: [0.1, 0.04, 0.2], s: [0.1, 0.09, 0.09], c: '#7a4a9a', b: 0.5, par: true, a: 0.6 },
    { p: [0, -0.12, 0.38], s: [0.04, 0.05, 0.05], c: '#b8d070', b: 0.6 },
  ], { paso: 0.016, grosor: 0.011 }));
  pieza(cabeza, GEO.esferaBaja(), toon('#5a7a35'), { p: [0.035, -0.05, 0.36], s: 0.015, borde: 0.004 });
  P.boca = pieza(cabeza, GEO.esfera(), plano('#3a0f2c'), { p: [0, -0.165, 0.165], s: [0.08, 0.02, 0.03], r: [0.2, 0, 0], borde: 0.008, sombra: false });
  // Sonrisa chueca que se asoma a los lados de la nariz, con su diente de oro.
  tubo(cabeza, [[-0.15, -0.1, 0.17], [-0.11, -0.145, 0.19], [-0.05, -0.168, 0.196], [0.03, -0.165, 0.196], [0.1, -0.13, 0.19], [0.155, -0.065, 0.17]], 0.009, plano('#3a0f2c'), { tramos: 16, caras: 5, borde: 0 });
  pieza(cabeza, GEO.caja(), mOro, { p: [0.095, -0.15, 0.194], s: [0.024, 0.032, 0.012], r: [0, 0.3, 0.4], borde: 0.005, sombra: false });
  for (const l of [-1, 1]) pieza(cabeza, GEO.toroFino(), mOro, { p: [l * 0.235, -0.1, 0.05], s: 0.04, r: [0, 1.2, 0], borde: 0.006, sombra: false });
  for (const x of [-0.1, 0.1]) P.ojos.push(ojo(cabeza, x, 0.045, 0.16, { tam: 0.074, iris: '#ffd23a', pupila: 'rendija', brillo: 1.3, piel: '#5a3a7a' }));
  const tercero = ojo(cabeza, 0.001, 0.165, 0.165, { tam: 0.05, iris: '#7bff6a', pupila: 'rendija', brillo: 1.8, piel, mira: 0 });
  P.ojos.push(tercero);
  cejasVivas(cabeza, P, 0.1, 0.135, 0.2, '#d8cfe8', 0.95);
  // Melena blanca con un mechón de su estambre.
  figura(cabeza, moldear('bruja-pelo', [
    { p: [0, 0.06, -0.08], s: [0.27, 0.24, 0.2] },
    ...[[0.22, -0.12, 0, 0.09, 0.22], [0.27, -0.26, 0.03, 0.055, 0.16], [0.13, -0.2, -0.14, 0.11, 0.24], [0.17, -0.4, -0.16, 0.05, 0.16]].map(([x, y, z, a, b], i) => ({ p: [x, y, z], s: [a, b, a], par: true, k: 0.06, r: [0, 0, i % 2 ? 0.35 : 0.12] })),
  ], 'b', '#d3c8e6', [
    { p: [0.27, -0.2, 0.02], s: [0.03, 0.3, 0.1], c: '#c27bff', b: 0.4 },
    ...[0.1, 0.2].map((x) => ({ p: [x, -0.1, -0.2], s: [0.012, 0.5, 0.2], c: '#9d8fc0', b: 0.8, par: true })),
  ], { paso: 0.021 }));
  // Sombrero torcido, con parches y un broche de cuervo.
  const mSomb = toon('#5a2d9a', { brillo: 0.12, emisivo: '#3a1060' });
  mSomb.side = THREE.DoubleSide;
  const sombrero = eje(cabeza, [0, 0.21, -0.03], [-0.12, 0, 0.06]);
  P.extra.sombrero = sombrero;
  pieza(sombrero, (crearBruja.ala ||= cortarTela([[0.2, 0.05], [0.32, 0.0], [0.47, -0.01]], { ondas: 3, vuelo: 0.12 })), mSomb, { borde: 0.022 });
  pieza(sombrero, GEO.toro(), mOro, { p: [0, 0.05, 0], s: [0.215, 0.215, 0.3], r: [Math.PI / 2, 0, 0], borde: 0.008 });
  pieza(sombrero, GEO.octa(), toon('#7bff6a', { brillo: 1.2 }), { p: [0, 0.06, 0.23], s: [0.05, 0.06, 0.03], borde: 0.008 });
  const punta1 = eje(sombrero, [0, 0.03, 0]);
  pieza(punta1, GEO.cilindro(), mSomb, { p: [0, 0.1, 0], s: [0.19, 0.2, 0.19], borde: 0.014 });
  pieza(punta1, GEO.cono(), mSomb, { p: [0.02, 0.34, 0], s: [0.185, 0.34, 0.185], r: [0, 0, -0.12], borde: 0.014 });
  pieza(punta1, GEO.caja(), toon('#8a4fd0'), { p: [-0.09, 0.2, 0.155], s: [0.09, 0.08, 0.02], r: [-0.2, -0.5, 0.2], borde: 0.006 });
  const punta2 = eje(punta1, [0.04, 0.44, 0], [0.5, 0, 0.2]);
  pieza(punta2, GEO.cono(), mSomb, { p: [0, 0.12, 0], s: [0.085, 0.28, 0.085], borde: 0.012 });
  pieza(punta2, GEO.esfera(), mLuz, { p: [0, 0.28, 0], s: 0.055, borde: 0.01 });
  P.extra.punta = punta2;
  const orbita = eje(cuerpo, [0, 0.8, 0]);
  P.extra.orbita = orbita;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2, b = eje(orbita, [Math.cos(a) * 0.82, 0, Math.sin(a) * 0.82]);
    const m = toon('#b25cff', { brillo: 0.9, emisivo: '#9b30ff' });
    mats.push(m);
    pieza(b, GEO.esfera(), m, { s: 0.11, borde: 0.012 });
    pieza(b, GEO.toroFino(), toon('#f0d4ff', { brillo: 0.8 }), { s: 0.115, r: [0.5, i, 0], borde: 0, sombra: false });
  }
  raiz.userData = { partes: P, mats, tipo: 'bruja', alturaCabeza: 2.5 };
  return compactar(planchar(raiz), 'bruja');
}
