/**
 * Los personajes de Villa Pug, esculpidos y pintados en código.
 *
 * Cada cuerpo, cabeza, oreja y pata es una sola pieza de `escultura.js`; la
 * ropa y los accesorios van encima. Todos miran hacia +z y apoyan los pies en
 * y = 0. Devuelven un THREE.Group con `userData.partes` (lo que anima
 * animacion.js) y `userData.mats` (para el destello al recibir un golpe).
 */

import * as THREE from 'three';
import { GEO, toon, plano, pieza, eje, compactar, lienzoTextura } from './modelos.js';
import { esculpir, cortarTela } from './escultura.js';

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

const tono = (c, k) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;
const mezcla = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;

/** Coloca una figura esculpida con su contorno parejo. */
function figura(padre, F, { p, r, borde = true } = {}) {
  const m = pieza(padre, F.geo, blancoVivo(), { p, r, borde: 0 });
  if (borde) {
    const o = new THREE.Mesh(F.borde, CONTORNO);
    o.userData.esBorde = true;
    m.add(o);
  }
  return m;
}
const CONTORNO = new THREE.MeshBasicMaterial({ color: '#33191c', side: THREE.BackSide });
const blancoVivo = () => { const m = toon('#ffffff'); m.vertexColors = true; return m; };

const parpadoGeo = () => (blancoVivo.tapa ||= new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI * 0.5));

/**
 * Ojo grande con párpado de verdad: iris con aro oscuro y luz abajo, dos
 * brillos y tres gestos (abierto, feliz en arquito y apretado).
 */
function ojo(padre, x, y, z, { tam = 0.1, iris = '#a8611f', pupila = 'redonda', brillo = 0, piel = '#e0b077', mats, mira = 0.1 } = {}) {
  const grupo = eje(padre, [x, y, z], [-0.08, Math.sign(x) * mira, 0]);
  const abierto = eje(grupo);
  pieza(abierto, GEO.esfera(), toon(brillo ? '#f0d8ff' : '#fffaf0', { brillo: 0.12 }), { s: [tam, tam * 1.06, tam * 0.7], borde: 0.012, sombra: false });
  const cx = -Math.sign(x) * tam * 0.1;
  const disco = (r, dz, mat, dy = 0, dx = 0) => pieza(abierto, GEO.esferaBaja(), mat, { p: [cx + dx, dy, tam * dz], s: [tam * r, tam * r * 1.08, tam * 0.3], borde: 0, sombra: false });
  disco(0.76, 0.46, plano(brillo ? '#5a1286' : tono(iris, 0.3)));
  const mi = toon(iris, { brillo: brillo || 0.3, emisivo: iris });
  mats.push(mi);
  disco(0.65, 0.52, mi);
  disco(0.42, 0.62, plano(mezcla(iris, '#fff2b0', brillo ? 0.6 : 0.5)), -tam * 0.24);
  if (pupila === 'rendija') pieza(abierto, GEO.esferaBaja(), plano('#140a12'), { p: [cx, 0, tam * 0.74], s: [tam * 0.2, tam * 0.52, tam * 0.26], borde: 0, sombra: false });
  else disco(0.4, 0.72, plano('#140a0c'));
  for (const [a, b, r] of [[0.26, 0.34, 0.24], [-0.26, -0.3, 0.12]]) pieza(abierto, GEO.esferaBaja(), plano('#ffffff'), { p: [cx + tam * a, tam * b, tam * 0.92], s: [tam * r, tam * r, tam * 0.08], borde: 0, sombra: false });
  const parpado = eje(grupo, [0, 0, 0], [-1.05, 0, 0]);
  pieza(parpado, parpadoGeo(), toon(piel), { s: [tam * 1.1, tam * 1.14, tam * 0.98], borde: 0.012, sombra: false });
  const trazo = plano('#241014');
  const feliz = eje(grupo, [0, -tam * 0.3, tam * 0.75]);
  pieza(feliz, GEO.medioToro(), trazo, { s: [tam * 0.85, tam * 0.9, tam * 1.6], borde: 0, sombra: false });
  const apretado = eje(grupo, [0, 0, tam * 0.85]);
  for (const k of [-1, 1]) pieza(apretado, GEO.caja(), trazo, { p: [0, k * tam * 0.32, 0], s: [tam * 1.5, tam * 0.34, tam * 0.3], r: [0, 0, Math.sign(x || 1) * k * 0.5], borde: 0, sombra: false });
  feliz.visible = apretado.visible = false;
  grupo.userData = { abierto, feliz, apretado, parpado, lado: Math.sign(x) };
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

/** Mascada con nudo y dos puntas que vuelan atrás. */
function mascada(cuerpo, P, color, { y = 0.63, z = 0.14, r = 0.27, puntas = true, inclina = -0.42 } = {}) {
  const claro = toon(color), hondo = toon(tono(color, 0.72));
  for (const [dy, k, m] of [[0, 1, claro], [-0.06, 1.05, hondo], [0.05, 0.92, claro]]) pieza(cuerpo, GEO.toro(), m, { p: [0, y + dy, z], s: [r * k, r * k, 0.3], r: [Math.PI / 2 + inclina, 0, 0], borde: 0.012 });
  pieza(cuerpo, GEO.cono(), claro, { p: [0, y - 0.18, z + r + 0.015], s: [0.17, 0.24, 0.05], r: [Math.PI + 0.32, 0, 0], borde: 0.012 });
  if (!puntas) return;
  const e = eje(cuerpo, [0.1, y + 0.12, z - r + 0.02]);
  P.extra.bufanda = e;
  for (const [x, l, g] of [[0.05, 0.34, 0.28], [-0.07, 0.27, -0.12]]) {
    pieza(e, GEO.caja(), claro, { p: [x, 0.0, -l / 2], s: [0.1, 0.03, l], r: [0.12, g, 0.1], borde: 0.012 });
    pieza(e, GEO.caja(), hondo, { p: [x - Math.sin(g) * l * 0.42, -0.018, -l * 0.9], s: [0.104, 0.034, 0.05], r: [0.12, g, 0.1], borde: 0, sombra: false });
  }
}

// ───────────────────────────── Pugs ─────────────────────────────────────────

const CARA_PUG = (g) => [
  { p: [0, 0.05, -0.03], s: [0.37, 0.31, 0.31] },
  { p: [0.15, 0.17, 0.13], s: [0.15, 0.09, 0.11], par: true, k: 0.1 },
  { p: [0.21, -0.11, 0.08], s: [0.18 + g * 0.1, 0.17 + g * 0.05, 0.18], par: true, k: 0.1 },
  { p: [0, -0.2, 0.06], s: [0.24 + g * 0.1, 0.12 + g * 0.06, 0.2], k: 0.12 },
  { p: [0.155, 0.045, 0.33], s: [0.1, 0.1, 0.09], par: true, quita: true, k: 0.07 },
  { p: [0, -0.06, 0.25], s: [0.16, 0.12, 0.13], k: 0.06 },
  { p: [0.088, -0.125, 0.29], s: [0.105, 0.1, 0.1], par: true, k: 0.035, r: [0, 0, 0.3] },
  { p: [0, -0.215, 0.24], s: [0.09, 0.05, 0.08], k: 0.03 },
  { p: [0, 0.052, 0.3], s: [0.12, 0.034, 0.06], k: 0.025 },
];
const TRONCO_PUG = (g, p) => [
  { p: [0, 0.4 + p * 0.03, -0.05], s: [0.33 * g, 0.28 * (1 + p * 0.4), 0.43 * (1 + p * 0.3)] },
  { p: [0, 0.47, 0.19], s: [0.29 * g, 0.29, 0.24 * (1 + p * 0.4)], k: 0.12 },
  { p: [0.16 * g, 0.36, -0.28], s: [0.2 * g, 0.24, 0.22], par: true, k: 0.1 },
  { p: [0.2 * g, 0.36, 0.2], s: [0.13, 0.19, 0.15], par: true, k: 0.08 },
  { p: [0, 0.65, 0.15], s: [0.25 * (1 + p * 0.4), 0.19, 0.2], k: 0.12 },
];
const PATA_PUG = [
  { p: [0, -0.06, 0], s: [0.105, 0.17, 0.11] },
  { p: [0, -0.24, 0.035], s: [0.115, 0.065, 0.14], k: 0.08 },
  { p: [0.058, -0.25, 0.14], s: [0.04, 0.042, 0.045], par: true, k: 0.02 },
  { p: [0, -0.248, 0.155], s: [0.04, 0.042, 0.045], k: 0.02 },
];
const OREJA_PUG = [
  { p: [0.06, 0.0, 0.02], s: [0.12, 0.05, 0.12], r: [0.2, 0, 0.2] },
  { p: [0.13, -0.07, 0.07], s: [0.085, 0.11, 0.055], r: [0.25, 0, 0.35], k: 0.05 },
];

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
 * @param {'chef'|'minero'|null} [o.oficio]
 */
export function crearPug(o = {}) {
  const {
    detective = false, abuelita = false, hechizado = false, sombra = false, cachorro = false, tam = 1,
    panoleta = null, oficio = null, gordura = 1, corona = false,
  } = o;
  const embrujo = hechizado || sombra;
  const pelo = sombra ? '#4a3d78' : hechizado ? '#a48fc4' : o.pelo || '#e0b077';
  const mascara = sombra ? '#1d1538' : hechizado ? '#3a2a50' : o.mascara || '#33231f';
  const claro = mezcla(pelo, sombra ? '#7a6ab8' : '#fff1d8', 0.6), hondo = tono(pelo, 0.66);
  const g = gordura, papada = Math.max(0, gordura - 1);
  const raiz = new THREE.Group(), mats = [], P = partesBase();
  const id = `${pelo}${mascara}`;

  const cuerpo = eje(raiz);
  cuerpo.scale.setScalar(tam * (cachorro ? 0.78 : 1));
  P.cuerpo = cuerpo;
  P.torso = figura(cuerpo, esculpir(`pug-t${g}`, TRONCO_PUG(g, papada), id, pelo, [
    { p: [0, 0.68, -0.14], s: [0.085, 0.3, 0.4], c: hondo, b: 0.5, a: 0.75, arriba: true },
    { p: [0, 0.3, 0.16], s: [0.24 * g, 0.24, 0.42], c: claro, b: 0.35 },
    { p: [0, 0.5, 0.4], s: [0.18, 0.2, 0.16], c: claro, b: 0.4 },
    { p: [0.3 * g, 0.46, -0.02], s: [0.1, 0.12, 0.2], c: tono(pelo, 0.9), b: 0.6, par: true },
  ]));
  const F = esculpir('pug-pata', PATA_PUG, id, pelo, [
    { p: [0, -0.28, 0.05], s: [0.2, 0.12, 0.24], c: mascara, b: 0.25 },
  ], { paso: 0.022, grosor: 0.011 });
  for (const [x, z] of [[-0.19, 0.24], [0.19, 0.24], [-0.19, -0.26], [0.19, -0.26]]) {
    const cadera = eje(cuerpo, [x * (1 + papada * 0.7), 0.3, z]);
    figura(cadera, F);
    P.patas.push(cadera);
  }

  // Cola enroscada.
  const colaEje = eje(cuerpo, [0, 0.6, -0.46]);
  pieza(colaEje, GEO.colaPug(), toon(pelo), { s: 0.115, r: [0.3, Math.PI / 2, 0.5], borde: 0.018 });
  pieza(colaEje, GEO.esferaBaja(), toon(claro), { p: [0.0, 0.02, -0.02], s: 0.055, borde: 0.01 });
  P.cola.push(colaEje);

  // Cabeza, un poco levantada: la cámara va arriba y así se le ve la cara.
  const cuello = eje(cuerpo, [0, 0.83, 0.24]);
  P.cabeza = cuello;
  const cabeza = eje(cuello, [0, 0, 0], [-0.24, 0, 0]);
  cabeza.scale.setScalar(cachorro ? 1.3 : 1.1);
  const surco = embrujo ? tono(pelo, 0.62) : mezcla(pelo, '#5c3320', 0.55);
  figura(cabeza, esculpir(`pug-c${papada}`, CARA_PUG(papada), id, pelo, [
    { p: [0.2, 0.2, 0], s: [0.14, 0.12, 0.2], c: tono(pelo, 1.08), b: 0.6, par: true, a: 0.7 },
    { p: [0.26, -0.1, 0.2], s: [0.12, 0.12, 0.12], c: claro, b: 0.6, par: true, a: 0.55 },
    { p: [0.165, 0.03, 0.29], s: [0.135, 0.12, 0.14], c: mascara, b: 0.22, par: true, a: 0.94 },
    { p: [0, -0.12, 0.33], s: [0.225, 0.15, 0.2], c: mascara, b: 0.2 },
    { p: [0, 0.055, 0.35], s: [0.1, 0.028, 0.08], c: tono(pelo, 0.95), b: 0.4, a: 0.7 },
    // Arrugas de la frente y de los cachetes.
    { p: [0, 0.112, 0.31], s: [0.1, 0.012, 0.1], c: surco, b: 0.5, a: 0.9 },
    { p: [0, 0.165, 0.29], s: [0.12, 0.013, 0.1], c: surco, b: 0.5, a: 0.8 },
    { p: [0, 0.215, 0.26], s: [0.08, 0.012, 0.1], c: surco, b: 0.5, a: 0.6 },
    { p: [0.05, 0.14, 0.3], s: [0.012, 0.045, 0.1], c: surco, b: 0.5, a: 0.7, par: true, r: [0, 0, 0.45] },
    { p: [0.27, -0.03, 0.2], s: [0.018, 0.1, 0.1], c: surco, b: 0.6, a: 0.6, par: true, r: [0, 0, -0.3] },
  ], { paso: 0.019, grosor: 0.012 }));
  // Nariz ancha con brillo, y la raya del hocico.
  pieza(cabeza, GEO.esfera(), plano('#120a0b'), { p: [0, -0.008, 0.375], s: [0.082, 0.054, 0.045], borde: 0, sombra: false });
  pieza(cabeza, GEO.esferaBaja(), plano('#b9a9a8'), { p: [-0.024, 0.02, 0.408], s: [0.026, 0.012, 0.01], borde: 0, sombra: false });
  pieza(cabeza, GEO.cilindroBajo(), plano('#120a0b'), { p: [0, -0.085, 0.383], s: [0.007, 0.075, 0.007], r: [-0.1, 0, 0], borde: 0, sombra: false });
  P.lengua = pieza(cabeza, GEO.esfera(), toon('#ff7486'), { p: [0, -0.215, 0.33], s: [0.055, 0.02, 0.06], borde: 0.01 });
  P.boca = pieza(cabeza, GEO.esfera(), plano('#4c0f1c'), { p: [0, -0.19, 0.31], s: [0.1, 0.02, 0.07], borde: 0.01, sombra: false });
  const piel = tono(mezcla(pelo, mascara, 0.45), 0.95);
  for (const x of [-0.158, 0.158]) P.ojos.push(ojo(cabeza, x, 0.045, 0.255, { tam: 0.112, iris: sombra ? '#ff5ad0' : hechizado ? '#d25cff' : '#a85f1e', brillo: embrujo ? 1.7 : 0, piel, mats }));
  cejasVivas(cabeza, P, 0.155, 0.178, 0.305, embrujo ? '#1c0f2a' : tono(pelo, 0.42), embrujo ? 1.15 : 1);
  const O = esculpir('pug-oreja', OREJA_PUG, id, mascara, [
    { p: [0.14, -0.08, 0.13], s: [0.045, 0.07, 0.05], c: mezcla(mascara, '#c97a72', 0.35), b: 0.5 },
  ], { paso: 0.02, grosor: 0.011 });
  for (const lado of [-1, 1]) {
    const e = eje(cabeza, [lado * 0.25, 0.22, 0.0], [0, 0, lado * -0.25]);
    const oreja = figura(e, O);
    oreja.scale.x = lado;
    if (lado < 0) P.orejaI = e; else P.orejaD = e;
  }

  if (detective) vestirDetective(cuerpo, cabeza, P);
  if (corona) vestirJardinera(cuerpo, cabeza);
  if (panoleta) {
    mascada(cuerpo, P, panoleta, { r: 0.33, y: 0.58, z: 0.17 });
    // Mechón rebelde de los gemelos.
    for (const [x, a] of [[-0.03, 0.4], [0.03, -0.1], [0, 0.9]]) pieza(cabeza, GEO.cono(), toon(tono(pelo, 0.8)), { p: [x, 0.37, 0.02], s: [0.03, 0.13, 0.03], r: [a * 0.6, 0, a * 0.7 - 0.2], borde: 0.008 });
  }
  if (oficio === 'chef') vestirChef(cuerpo, cabeza, P);
  if (oficio === 'minero') vestirMinero(cuerpo, cabeza, P);
  if (abuelita) vestirAbuelita(cuerpo, cabeza, P, g, papada);
  if (hechizado) {
    P.hilos = enredar(cuerpo, [0, 0.42, -0.04], [0.38, 0.35, 0.5], 3, mats);
    pieza(cabeza, GEO.toroFino(), toon('#c27bff', { brillo: 0.9 }), { p: [0.03, 0.37, -0.02], s: 0.09, r: [0.4, 0.8, 0], borde: 0, sombra: false });
  }
  if (sombra) {
    // Costuras de luz y humo congelado: se nota que alguien lo copió.
    const mLuz = toon('#ff7ae0', { brillo: 1.6, emisivo: '#ff3fc8' });
    mats.push(mLuz);
    for (let i = 0; i < 6; i++) pieza(cuerpo, GEO.caja(), mLuz, { p: [0, 0.69 - i * i * 0.004, 0.02 - i * 0.085], s: [0.12, 0.016, 0.016], r: [0, 0.3 * (i % 2 ? 1 : -1), 0], borde: 0, sombra: false });
    for (let i = 0; i < 5; i++) pieza(cuerpo, GEO.cono(), toon('#2a1f50'), { p: [Math.sin(i * 2.4) * 0.2, 0.6 + (i % 2) * 0.06, -0.12 - i * 0.075], s: [0.07, 0.24, 0.07], r: [-0.9, 0, Math.sin(i * 2.4) * 0.6], borde: 0.01 });
  }

  raiz.userData = { partes: P, mats, tipo: 'cuadrupedo', especie: 'pug', hechizado: embrujo, alturaCabeza: 1.25 * tam };
  return compactar(raiz, `pug${JSON.stringify(o)}`);
}

/** Matías: gorra de cazador, monóculo, gabardina con capita, mascada naranja y lupa. */
function vestirDetective(cuerpo, cabeza, P) {
  const mGorro = toon('#ffffff', { mapa: texturaCuadros() }), mCuero = toon('#7a4a2a'), mOro = toon('#ffcf4a', { brillo: 0.35 });
  const gorro = eje(cabeza, [0, 0.21, -0.05], [-0.1, 0, 0]);
  pieza(gorro, GEO.esfera(), mGorro, { p: [0, 0.05, 0], s: [0.33, 0.235, 0.33], borde: 0.016 });
  pieza(gorro, GEO.toro(), mCuero, { p: [0, 0.0, 0], s: [0.318, 0.318, 0.16], r: [Math.PI / 2, 0, 0], borde: 0.008 });
  for (const l of [1, -1]) pieza(gorro, GEO.esfera(), mGorro, { p: [0, -0.005, l * 0.31], s: [0.23, 0.028, 0.17], r: [l * 0.2, 0, 0], borde: 0.012 });
  // Orejeras amarradas arriba con su moño.
  for (const l of [-1, 1]) {
    pieza(gorro, GEO.esfera(), mGorro, { p: [l * 0.2, 0.2, 0], s: [0.16, 0.05, 0.13], r: [0, 0, -l * 0.62], borde: 0.012 });
    pieza(gorro, GEO.cono(), mCuero, { p: [l * 0.075, 0.305, 0], s: [0.055, 0.12, 0.05], r: [0, 0, l * Math.PI / 2], borde: 0.01 });
  }
  pieza(gorro, GEO.esferaBaja(), mCuero, { p: [0, 0.305, 0], s: 0.042, borde: 0.01 });
  // Monóculo con cadenita: el ojo que todo lo ve en Villa Pug.
  pieza(cabeza, GEO.toroFino(), mOro, { p: [0.165, 0.045, 0.35], s: [0.125, 0.13, 0.12], r: [-0.08, 0.12, 0], borde: 0.006, sombra: false });
  for (let i = 0; i < 5; i++) pieza(cabeza, GEO.esferaBaja(), mOro, { p: [0.28 + i * 0.012, -0.03 - i * 0.05, 0.3 - i * 0.03], s: 0.013, borde: 0, sombra: false });
  // Gabardina: capita con vuelo, cuello levantado y cinturón.
  const mCapa = toon('#96613a'), mForro = toon('#5f3820');
  mCapa.side = THREE.DoubleSide;
  const capa = eje(cuerpo, [0, 0.72, 0.1]);
  P.extra.capa = capa;
  pieza(capa, (vestirDetective.tela ||= cortarTela([[0.2, 0.04], [0.33, -0.03], [0.41, -0.15], [0.46, -0.29]], { ondas: 8, vuelo: 0.05, abre: 0.9, fondo: 1.12 })), mCapa, { p: [0, 0, -0.08], borde: 0.018 });
  pieza(capa, GEO.toroFino(), toon('#d9a066'), { p: [0, -0.2, -0.08], s: [0.435, 0.485, 0.5], r: [Math.PI / 2, 0, 0], borde: 0, sombra: false });
  for (const l of [-1, 1]) pieza(capa, GEO.esfera(), mForro, { p: [l * 0.16, 0.06, 0.08], s: [0.14, 0.05, 0.12], r: [0.5, l * 0.3, l * 0.55], borde: 0.012 });
  pieza(cuerpo, GEO.toro(), mForro, { p: [0, 0.4, -0.16], s: [0.345, 0.3, 0.34], r: [0, 0, 0], borde: 0.012 });
  mascada(cuerpo, P, '#f0861f', { r: 0.31, y: 0.6, z: 0.17 });
  // Insignia de alcalde: una galleta dorada.
  P.extra.placa = pieza(cuerpo, GEO.cilindro(), mOro, { p: [0.17, 0.5, 0.41], s: [0.07, 0.022, 0.07], r: [Math.PI / 2 - 0.3, 0, -0.3], borde: 0.01 });
  for (const [a, b] of [[0.02, 0.02], [-0.02, -0.015], [0.025, -0.025]]) pieza(cuerpo, GEO.esferaBaja(), toon('#7a4a1a'), { p: [0.175 + a, 0.505 + b, 0.432], s: 0.011, borde: 0, sombra: false });
  const lupa = eje(cuerpo, [0.4, 0.44, -0.02], [0.2, 0.3, -0.35]);
  pieza(lupa, GEO.toro(), mOro, { s: [0.12, 0.12, 0.1], r: [0, Math.PI / 2, 0], borde: 0.01 });
  pieza(lupa, GEO.disco(), plano('#bfeaff', 0.6), { p: [0.005, 0, 0], s: 0.11, r: [0, Math.PI / 2, 0], borde: 0, sombra: false });
  pieza(lupa, GEO.cilindro(), mForro, { p: [0, -0.2, 0], s: [0.028, 0.17, 0.028], borde: 0.008 });
}

/** Maya: corona de flores y rebozo turquesa con fleco. */
function vestirJardinera(cuerpo, cabeza) {
  const flores = eje(cabeza, [0, 0.22, -0.01], [-0.12, 0, 0]);
  const tonos = ['#ff5d8f', '#ffd35c', '#ffffff', '#ff8a3d', '#c99bff'];
  pieza(flores, GEO.toro(), toon('#4c8f45'), { s: [0.29, 0.29, 0.2], r: [Math.PI / 2, 0, 0], borde: 0.01 });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, gr = i % 3 === 0 ? 1.45 : 1, f = eje(flores, [Math.cos(a) * 0.3, 0.035, Math.sin(a) * 0.3], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]);
    for (let k = 0; k < 5; k++) { const b = (k / 5) * Math.PI * 2; pieza(f, GEO.esferaBaja(), toon(tonos[i % 5]), { p: [Math.cos(b) * 0.045 * gr, 0, Math.sin(b) * 0.045 * gr], s: [0.038 * gr, 0.024, 0.038 * gr], borde: 0.007, sombra: false }); }
    pieza(f, GEO.esferaBaja(), toon(i % 5 === 1 ? '#e8740c' : '#ffd257'), { p: [0, 0.022, 0], s: 0.028 * gr, borde: 0, sombra: false });
  }
  const mReb = toon('#2fa89e'), mFr = toon('#ffe3a8');
  mReb.side = THREE.DoubleSide;
  pieza(cuerpo, (vestirJardinera.tela ||= cortarTela([[0.19, 0.06], [0.34, -0.02], [0.41, -0.16], [0.43, -0.26]], { ondas: 10, vuelo: 0.04, abre: 0.5, fondo: 1.1 })), mReb, { p: [0, 0.7, 0.03], borde: 0.018 });
  for (const [y, r] of [[-0.14, 0.405], [-0.2, 0.42]]) pieza(cuerpo, GEO.toroFino(), mFr, { p: [0, 0.7 + y, 0.03], s: [r, r * 1.1, 0.4], r: [Math.PI / 2, 0, 0], borde: 0, sombra: false });
  for (const x of [-1, 1]) {
    pieza(cuerpo, GEO.caja(), mReb, { p: [x * 0.09, 0.4, 0.45], s: [0.12, 0.3, 0.035], r: [-0.25, 0, x * 0.14], borde: 0.012 });
    for (const d of [-0.04, 0, 0.04]) pieza(cuerpo, GEO.caja(), mFr, { p: [x * 0.115 + d, 0.22, 0.49], s: [0.018, 0.08, 0.016], borde: 0, sombra: false });
  }
}

/** Darwin: gorro alto, filipina con botones y cucharón. */
function vestirChef(cuerpo, cabeza, P) {
  const mBlanco = toon('#fbf4e6'), mGris = toon('#e2d6c4');
  const gorro = eje(cabeza, [0, 0.27, -0.05], [-0.12, 0, 0.08]);
  pieza(gorro, GEO.cilindro(), mBlanco, { p: [0, 0.03, 0], s: [0.24, 0.13, 0.24], borde: 0.014 });
  figura(gorro, esculpir('gorro-chef', [
    { p: [0, 0.2, 0], s: [0.2, 0.13, 0.2] },
    ...[0, 1, 2, 3, 4, 5].map((i) => ({ p: [Math.cos(i * 1.047) * 0.16, 0.22 + (i % 2) * 0.02, Math.sin(i * 1.047) * 0.16], s: [0.13, 0.12, 0.13], k: 0.04 })),
    { p: [0.02, 0.32, 0], s: [0.15, 0.09, 0.15], k: 0.05 },
  ], 'b', '#fffaf0', [{ p: [0, 0.12, 0], s: [0.3, 0.06, 0.3], c: '#d8c8b8', b: 0.6 }]));
  const mFil = toon('#fbf4e6');
  mFil.side = THREE.DoubleSide;
  pieza(cuerpo, (vestirChef.tela ||= cortarTela([[0.2, 0.02], [0.35, -0.1], [0.4, -0.28], [0.41, -0.36]], { ondas: 6, vuelo: 0.02, abre: 0.02, fondo: 1.22 })), mFil, { p: [0, 0.71, 0.0], borde: 0.016 });
  for (const y of [0.52, 0.42]) for (const x of [-0.07, 0.07]) pieza(cuerpo, GEO.esferaBaja(), toon('#e04b3c'), { p: [x, y, 0.45 + (0.52 - y) * 0.35], s: 0.026, borde: 0.006, sombra: false });
  for (const x of [-1, 1]) pieza(cabeza, GEO.esfera(), mGris, { p: [x * 0.085, -0.075, 0.395], s: [0.085, 0.028, 0.022], r: [0, 0, x * 0.35], borde: 0.008, sombra: false });
  mascada(cuerpo, P, '#e04b3c', { r: 0.25, puntas: false });
  const cuchara = eje(cuerpo, [0.42, 0.56, 0.1], [0.2, 0, -0.35]);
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
  mMez.side = THREE.DoubleSide;
  pieza(cuerpo, (vestirMinero.tela ||= cortarTela([[0.3, 0.12], [0.37, 0], [0.385, -0.16], [0.33, -0.27]], { vuelo: 0, fondo: 1.3 })), mMez, { p: [0, 0.44, -0.06], borde: 0.018 });
  pieza(cuerpo, GEO.toroFino(), mCost, { p: [0, 0.5, -0.06], s: [0.352, 0.455, 0.3], r: [Math.PI / 2, 0, 0], borde: 0, sombra: false });
  pieza(cuerpo, GEO.caja(), mMez, { p: [0, 0.5, 0.42], s: [0.26, 0.2, 0.06], r: [-0.25, 0, 0], borde: 0.012 });
  for (const x of [-1, 1]) {
    pieza(cuerpo, GEO.esferaBaja(), mCost, { p: [x * 0.1, 0.565, 0.44], s: 0.028, borde: 0.006, sombra: false });
    pieza(cuerpo, GEO.toro(), mMez, { p: [x * 0.17, 0.55, 0.05], s: [0.3, 0.24, 0.18], r: [0, Math.PI / 2, 0], borde: 0.01 });
  }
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
    pieza(cabeza, GEO.disco(), plano('#e9f6ff', 0.22), { p: [x, 0.04, 0.35], s: 0.11, borde: 0, sombra: false });
  }
  pieza(cabeza, GEO.cilindro(), mLente, { p: [0, 0.06, 0.375], s: [0.013, 0.07, 0.013], r: [0, 0, Math.PI / 2], borde: 0 });
  figura(cabeza, esculpir('chongo', [
    { p: [0, 0.18, -0.1], s: [0.345, 0.2, 0.3] },
    { p: [0.22, 0.12, 0.06], s: [0.12, 0.12, 0.12], par: true, k: 0.06 },
    { p: [0, 0.25, 0.12], s: [0.14, 0.06, 0.08], k: 0.05 },
    { p: [0, 0.42, -0.12], s: [0.15, 0.13, 0.15], k: 0.03 },
  ], 'c', '#f3ece2', [0, 1, 2, 3, 4].map((i) => ({ p: [-0.24 + i * 0.12, 0.3, -0.1], s: [0.014, 0.24, 0.34], c: '#c4b6ac', b: 0.8, a: 0.75 })), { paso: 0.022 }));
  for (const x of [-1, 1]) {
    pieza(cabeza, GEO.cilindroBajo(), toon('#c98a4a'), { p: [0, 0.44, -0.12], s: [0.015, 0.52, 0.015], r: [0.2, 0, x * 0.85], borde: 0.008 });
    pieza(cabeza, GEO.esferaBaja(), toon('#ff5d8f'), { p: [x * 0.2, 0.61, -0.09], s: 0.035, borde: 0.008 });
    pieza(cabeza, GEO.esferaBaja(), toon('#ff9d9d'), { p: [x * 0.31, -0.08, 0.2], s: [0.05, 0.035, 0.03], borde: 0, sombra: false });
  }
  const chal = eje(cuerpo, [0, 0.73 + papada * 0.1, 0.02]);
  const k = 1 + papada * 0.55;
  [['#c8446e', [[0.2, 0.03], [0.34, -0.06], [0.42, -0.2], [0.45, -0.32]], 0], ['#f7d3dd', [[0.2, 0.045], [0.31, -0.02], [0.38, -0.12], [0.4, -0.2]], 1], ['#7d3f8a', [[0.19, 0.06], [0.26, 0.02], [0.31, -0.05], [0.325, -0.1]], 2]].forEach(([c, perfil, i]) => {
    const m = toon(c); m.side = THREE.DoubleSide;
    (vestirAbuelita.telas ||= [])[i] ||= cortarTela(perfil.map(([r, y]) => [r * k, y]), { ondas: 12, vuelo: 0.05, abre: 0.25, fondo: 1.12 });
    pieza(chal, vestirAbuelita.telas[i], m, { borde: 0.014 });
  });
  for (let i = 0; i < 20; i++) { const a = Math.PI / 2 + 0.25 + (i / 19) * (Math.PI * 2 - 0.5); pieza(chal, GEO.cono(), toon(i % 2 ? '#f7d3dd' : '#c8446e'), { p: [Math.cos(a) * 0.45 * k, -0.36, Math.sin(a) * 0.5 * k], s: [0.03, 0.12, 0.03], r: [Math.PI, 0, 0], borde: 0.007, sombra: false }); }
  pieza(chal, GEO.esferaBaja(), toon('#ffcf4a', { brillo: 0.35 }), { p: [0, -0.05, 0.36 * k], s: [0.06, 0.06, 0.04], borde: 0.01 });
  const tejido = eje(cuerpo, [0, 0.4, 0.55 + papada * 0.35]);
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
  P.torso = figura(cuerpo, esculpir('nutria-t', [
    { p: [0, 0.36, 0], s: [0.3, 0.31, 0.27] },
    { p: [0, 0.64, 0.02], s: [0.22, 0.25, 0.19], k: 0.14 },
    { p: [0, 0.85, 0.03], s: [0.16, 0.12, 0.15], k: 0.1 },
    { p: [0.17, 0.2, 0.06], s: [0.15, 0.15, 0.17], par: true, k: 0.08 },
  ], 'n', '#8f5d37', [
    { p: [0, 0.4, 0.26], s: [0.21, 0.31, 0.2], c: '#f6dcb2', b: 0.2 },
    { p: [0, 0.72, 0.2], s: [0.14, 0.2, 0.14], c: '#f6dcb2', b: 0.25 },
    { p: [0, 0.6, -0.25], s: [0.1, 0.4, 0.12], c: '#5f3a22', b: 0.7, a: 0.7 },
  ]));
  mascada(cuerpo, P, '#2f9f98', { y: 0.83, z: 0.03, r: 0.17, inclina: -0.1 });
  pieza(cuerpo, GEO.toro(), toon('#6a4326'), { p: [0, 0.31, 0], s: [0.3, 0.285, 0.36], r: [Math.PI / 2, 0, 0], borde: 0.012 });
  pieza(cuerpo, GEO.caja(), toon('#f2c230', { brillo: 0.2 }), { p: [0, 0.31, 0.285], s: [0.09, 0.075, 0.03], borde: 0.012 });
  const brazo = esculpir('nutria-b', [{ p: [0.03, -0.1, 0.04], s: [0.07, 0.15, 0.075], r: [-0.35, 0, 0.22] }, { p: [0.06, -0.24, 0.1], s: [0.07, 0.06, 0.075], k: 0.05 }], 'n', '#8f5d37', [{ p: [0.06, -0.26, 0.11], s: [0.1, 0.07, 0.11], c: '#5f3d24', b: 0.3 }], { paso: 0.022 });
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
  figura(colaEje, esculpir('nutria-cola', [{ p: [0, -0.02, -0.12], s: [0.14, 0.09, 0.22] }, { p: [0, -0.05, -0.4], s: [0.12, 0.05, 0.26], k: 0.1 }], 'n', '#8f5d37', [{ p: [0, -0.05, -0.55], s: [0.2, 0.2, 0.26], c: '#5f3a22', b: 0.6 }]));
  P.cola.push(colaEje);
  const cuello = eje(cuerpo, [0, 1.0, 0.05]);
  P.cabeza = cuello;
  const cabeza = eje(cuello, [0, 0, 0], [-0.12, 0, 0]);
  cabeza.scale.setScalar(1.14);
  figura(cabeza, esculpir('nutria-c', [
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
    P.ojos.push(ojo(cabeza, x * 0.12, 0.045, 0.21, { tam: 0.076, iris: '#6b3d1a', piel: '#7d5030', mats }));
  }
  cejasVivas(cabeza, P, 0.12, 0.142, 0.24, '#3f2614', 0.8);
  pieza(cabeza, GEO.esfera(), plano('#1a1210'), { p: [0, -0.02, 0.295], s: [0.068, 0.047, 0.035], borde: 0, sombra: false });
  pieza(cabeza, GEO.esfera(), plano('#ffffff'), { p: [-0.018, -0.005, 0.325], s: [0.016, 0.01, 0.008], borde: 0, sombra: false });
  pieza(cabeza, GEO.caja(), plano('#fffdf5'), { p: [0, -0.145, 0.275], s: [0.055, 0.05, 0.015], borde: 0.008, sombra: false });
  const casco = eje(cabeza, [0, 0.12, -0.02], [-0.08, 0, 0]);
  pieza(casco, GEO.esfera(), toon('#f5bf2a', { brillo: 0.2 }), { p: [0, 0.03, 0], s: [0.26, 0.185, 0.255] });
  pieza(casco, GEO.cilindro(), toon('#cf921a'), { p: [0, 0.0, 0.03], s: [0.3, 0.028, 0.31], borde: 0.014 });
  pieza(casco, GEO.cilindro(), toon('#59606e'), { p: [0, 0.09, 0.22], s: [0.072, 0.08, 0.072], r: [Math.PI / 2 - 0.2, 0, 0], borde: 0.012 });
  P.extra.lampara = pieza(casco, GEO.disco(), toon('#fff6b0', { emisivo: '#ffe066' }), { p: [0, 0.098, 0.268], s: 0.058, r: [-0.2, 0, 0], borde: 0, sombra: false });
  raiz.userData = { partes: P, mats, tipo: 'cuadrupedo', especie: 'nutria', alturaCabeza: 1.3 };
  return compactar(raiz, 'nutria');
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
  { p: [0.32, -0.08, 0.0], s: [0.11, 0.032, 0.05], par: true, k: 0.05, r: [0, 0, -0.25] },
  { p: [0.3, -0.15, 0.02], s: [0.1, 0.03, 0.05], par: true, k: 0.05, r: [0, 0, -0.6] },
];
const TRONCO_GATO = (w) => [
  { p: [0, 0.41, -0.06], s: [w * 0.86, 0.235, 0.4] },
  { p: [0, 0.45, 0.18], s: [w * 0.84, 0.25, 0.2], k: 0.1 },
  { p: [w * 0.45, 0.36, -0.28], s: [w * 0.52, 0.22, 0.2], par: true, k: 0.09 },
  { p: [0, 0.61, 0.17], s: [0.19, 0.18, 0.16], k: 0.1 },
  { p: [0, 0.4, 0.37], s: [0.11, 0.17, 0.07], k: 0.05, r: [0.35, 0, 0] },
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
 */
export function crearGato(o = {}) {
  const {
    ojos = '#86d957', bufanda = null, hechizado = false, tam = 1, ovillo = 0, corona = false, tejedor = false,
    delgado = false, enredado = false, canasta = false, traje = null,
  } = o;
  const pelo = hechizado ? (traje === 'hojas' ? '#4f6b6a' : delgado ? '#8f5fb8' : tejedor ? '#5f5fae' : '#7a5fa8') : o.pelo || '#f29a4a';
  const raya = hechizado ? tono(pelo, 0.42) : o.raya || '#c0621f';
  const pecho = hechizado ? mezcla(pelo, '#f0dcff', 0.6) : o.pecho || '#fff3e2';
  const raiz = new THREE.Group(), mats = [], P = partesBase(), id = `${pelo}${raya}`;

  const cuerpo = eje(raiz);
  cuerpo.scale.setScalar(tam);
  P.cuerpo = cuerpo;
  const ancho = delgado ? 0.27 : 0.33;
  P.torso = figura(cuerpo, esculpir(`gato-t${ancho}`, TRONCO_GATO(ancho), id, pelo, [
    { p: [0, 0.68, -0.05], s: [0.05, 0.2, 0.5], c: raya, b: 0.5, arriba: true, a: 0.8 },
    ...[-0.38, -0.25, -0.12, 0.01].map((z) => ({ p: [0, 0.66, z], s: [ancho * 1.05, 0.26, 0.032], c: raya, b: 0.45, a: 0.9 })),
    { p: [0, 0.4, 0.38], s: [ancho * 0.62, 0.26, 0.2], c: pecho, b: 0.2 },
    { p: [0, 0.2, 0.05], s: [ancho * 0.6, 0.12, 0.42], c: pecho, b: 0.4 },
  ]));
  const F = esculpir('gato-pata', PATA_GATO, id, pelo, [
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
    const r = 0.062 + i * 0.006;
    pieza(padre, GEO.esfera(), i % 2 ? mRaya : mPelo, { p: [0, 0.06, 0], s: [r, 0.115, r], borde: 0.013 });
    padre = eje(padre, [0, 0.11, 0], [0.24, 0, 0]);
    P.cola.push(padre);
  }
  pieza(padre, GEO.esfera(), hechizado ? mRaya : mPecho, { p: [0, 0.04, 0], s: [0.09, 0.13, 0.09], borde: 0.013 });

  const cuello = eje(cuerpo, [0, 0.8, 0.22]);
  P.cabeza = cuello;
  const cabeza = eje(cuello, [0, 0, 0], [-0.24, 0, 0]);
  cabeza.scale.setScalar(1.12);
  figura(cabeza, esculpir('gato-c', CARA_GATO, id, pelo, [
    ...[[0, 0.26, 0.02, 0], [0.085, 0.24, 0.02, 0.2]].map(([x, y, z, r], i) => ({ p: [x, y, z], s: [0.022, 0.12, 0.24], c: raya, b: 0.45, par: i > 0, r: [0, 0, r], arriba: true })),
    ...[0.02, -0.06].map((y) => ({ p: [0.31, y, 0.06], s: [0.09, 0.016, 0.14], c: raya, b: 0.6, par: true, r: [0, 0, 0.2] })),
    { p: [0, -0.13, 0.24], s: [0.155, 0.1, 0.15], c: pecho, b: 0.18 },
    { p: [0.13, 0.03, 0.29], s: [0.13, 0.115, 0.1], c: hechizado ? '#3a2358' : mezcla(pelo, pecho, 0.75), b: 0.3, par: true, a: hechizado ? 0.85 : 0.7 },
    { p: [0.27, -0.16, 0.05], s: [0.1, 0.07, 0.14], c: pecho, b: 0.5, par: true, a: 0.6 },
  ], { paso: 0.019, grosor: 0.012 }));
  pieza(cabeza, GEO.esfera(), toon('#ff8fa8'), { p: [0, -0.045, 0.312], s: [0.042, 0.03, 0.024], borde: 0.006, sombra: false });
  pieza(cabeza, GEO.cilindroBajo(), plano('#5a2028'), { p: [0, -0.085, 0.314], s: [0.006, 0.05, 0.006], borde: 0, sombra: false });
  if (hechizado) for (const x of [-1, 1]) pieza(cabeza, GEO.cono(), plano('#fff6ff'), { p: [x * 0.045, -0.165, 0.29], s: [0.016, 0.06, 0.014], r: [Math.PI, 0, 0], borde: 0.006, sombra: false });
  const mBigote = plano(hechizado ? '#e2c4ff' : '#fffaf0');
  for (const l of [-1, 1]) for (const k of [-1, 0, 1]) pieza(cabeza, GEO.cilindroBajo(), mBigote, { p: [l * 0.22, -0.095 + k * 0.026, 0.245], s: [0.0055, 0.2, 0.0055], r: [0, l * 0.35, Math.PI / 2 + l * k * 0.16], borde: 0, sombra: false });
  for (const x of [-0.138, 0.138]) P.ojos.push(ojo(cabeza, x, 0.03, 0.225, { tam: 0.102, iris: hechizado ? '#d95cff' : ojos, pupila: 'rendija', brillo: hechizado ? 1.8 : 0, piel: hechizado ? tono(pelo, 0.55) : pelo, mats }));
  cejasVivas(cabeza, P, 0.138, 0.155, 0.265, hechizado ? '#1c0f2a' : tono(raya, 0.7), hechizado ? 1.15 : 0.85);
  P.boca = pieza(cabeza, GEO.esfera(), plano('#5e1426'), { p: [0, -0.142, 0.29], s: [0.055, 0.012, 0.035], borde: 0.008, sombra: false });
  const O = esculpir('gato-oreja', [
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
  // Copete.
  if (!corona) for (const [x, a] of [[-0.045, 0.35], [0, 0], [0.045, -0.35]]) pieza(cabeza, GEO.cono(), mRaya, { p: [x, 0.31, 0.08], s: [0.03, 0.11, 0.03], r: [0.7, 0, a], borde: 0.009 });

  if (bufanda) {
    mascada(cuerpo, P, bufanda, { y: 0.58, z: 0.16, r: 0.285 });
    // Morralito de aventura con su botón y una aguja al lomo, como espada.
    const mCuero = toon('#8a5230');
    const bolsa = eje(cuerpo, [-0.3, 0.42, -0.1], [0, 0.1, 0.12]);
    pieza(bolsa, GEO.caja(), mCuero, { s: [0.1, 0.18, 0.22], borde: 0.014 });
    pieza(bolsa, GEO.caja(), toon('#b0713f'), { p: [-0.02, 0.045, 0], s: [0.1, 0.1, 0.235], borde: 0.012 });
    pieza(bolsa, GEO.esferaBaja(), toon('#ffcf4a', { brillo: 0.3 }), { p: [-0.075, 0.0, 0], s: 0.026, borde: 0.006 });
    pieza(cuerpo, GEO.toro(), mCuero, { p: [0, 0.47, 0.0], s: [0.285, 0.27, 0.1], r: [0, 0.35, 0.5], borde: 0.008 });
    const aguja = eje(cuerpo, [0.05, 0.72, -0.16], [1.25, 0.5, 0]);
    pieza(aguja, GEO.cilindro(), toon('#e8eef5', { brillo: 0.35 }), { s: [0.018, 0.62, 0.018], borde: 0.008 });
    pieza(aguja, GEO.esferaBaja(), toon('#ff5d8f'), { p: [0, 0.33, 0], s: 0.05, borde: 0.009 });
  }

  if (corona) {
    const mOro = toon('#ffd24a', { brillo: 0.35, emisivo: '#ffae00' });
    const c = eje(cabeza, [0, 0.29, -0.02], [0.15, 0, 0]);
    pieza(c, GEO.cilindro(), mOro, { s: [0.2, 0.09, 0.2], borde: 0.012 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      pieza(c, GEO.cono(), mOro, { p: [Math.cos(a) * 0.175, 0.11, Math.sin(a) * 0.175], s: [0.05, 0.14, 0.05], borde: 0.009 });
      pieza(c, GEO.esferaBaja(), toon('#ff5ad0', { brillo: 1 }), { p: [Math.cos(a + 0.5) * 0.2, 0.0, Math.sin(a + 0.5) * 0.2], s: 0.032, borde: 0.006, sombra: false });
    }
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
    } else P.hilos = enredar(cuerpo, [0, 0.42, -0.06], [ancho * 1.06, 0.29, 0.43], 3, mats);
    pieza(cabeza, GEO.toroFino(), toon('#c27bff', { brillo: 0.9 }), { p: [0.06, 0.3, -0.08], s: 0.09, r: [0.4, 0.8, 0], borde: 0, sombra: false });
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

  raiz.userData = { partes: P, mats, tipo: 'cuadrupedo', especie: 'gato', hechizado, alturaCabeza: 1.15 * tam };
  return compactar(raiz, `gato${JSON.stringify(o)}`);
}

/** Tejedor: capucha de punto con agujas cruzadas a la espalda. */
function vestirTejedor(cuerpo, cabeza) {
  const m = toon('#3b2f86'), orilla = toon('#ffb84a', { brillo: 0.3 });
  m.side = THREE.DoubleSide;
  pieza(cuerpo, (vestirTejedor.tela ||= cortarTela([[0.16, 0.05], [0.29, -0.05], [0.37, -0.2], [0.42, -0.32]], { ondas: 7, vuelo: 0.09, abre: 0.7, fondo: 1.2 })), m, { p: [0, 0.7, 0], borde: 0.016 });
  pieza(cuerpo, GEO.toroFino(), orilla, { p: [0, 0.5, 0], s: [0.38, 0.45, 0.4], r: [Math.PI / 2, 0, 0], borde: 0, sombra: false });
  figura(cabeza, esculpir('capucha', [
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
  P.torso = pieza(cuerpo, cortarTela([[0.12, 0.98], [0.2, 0.86], [0.19, 0.72], [0.28, 0.5], [0.4, 0.26], [0.54, 0.04]], { ondas: 9, vuelo: 0.12 }), mTunica, { borde: 0.03 });
  pieza(cuerpo, cortarTela([[0.18, 0.7], [0.3, 0.46], [0.45, 0.2], [0.58, 0.0]], { ondas: 7, vuelo: 0.14, abre: 1.5 }), mForro, { p: [0, 0.02, -0.02], borde: 0.02 });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; pieza(cuerpo, GEO.octa(), mLuz, { p: [Math.cos(a) * 0.45, 0.24, Math.sin(a) * 0.45], s: [0.025, 0.05, 0.025], borde: 0, sombra: false }); }
  // Cuello de plumas de cuervo: ya se adivina en qué se convierte.
  for (let f = 0; f < 2; f++) for (let i = 0; i < 13; i++) {
    const a = ((i + f * 0.5) / 13) * Math.PI * 2;
    pieza(cuerpo, GEO.cono(), toon(f ? '#241a3c' : '#38285e'), { p: [Math.cos(a) * (0.25 - f * 0.06), 0.93 + f * 0.05, Math.sin(a) * (0.22 - f * 0.05)], s: [0.05, 0.22, 0.03], r: [Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9], borde: 0.009 });
  }
  pieza(cuerpo, GEO.toro(), mOro, { p: [0, 0.72, 0], s: [0.2, 0.2, 0.22], r: [Math.PI / 2, 0, 0], borde: 0.008 });
  pieza(cuerpo, GEO.esferaBaja(), toon('#7bff6a', { brillo: 1.2 }), { p: [0, 0.72, 0.2], s: 0.05, borde: 0.01 });
  const piel = '#8cc65c';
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
  const cabeza = eje(cuerpo, [0, 1.2, 0.03], [-0.18, 0, 0]);
  P.cabeza = cabeza;
  figura(cabeza, esculpir('bruja-c', [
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
    { p: [0.1, 0.04, 0.2], s: [0.1, 0.09, 0.09], c: '#4b2a63', b: 0.35, par: true, a: 0.85 },
    { p: [0, -0.12, 0.38], s: [0.04, 0.05, 0.05], c: '#b8d070', b: 0.6 },
  ], { paso: 0.016, grosor: 0.011 }));
  pieza(cabeza, GEO.esferaBaja(), toon('#5a7a35'), { p: [0.035, -0.06, 0.37], s: 0.014, borde: 0.004 });
  P.boca = pieza(cabeza, GEO.esfera(), plano('#3a0f2c'), { p: [0, -0.165, 0.165], s: [0.08, 0.02, 0.03], r: [0.2, 0, 0], borde: 0.008, sombra: false });
  for (const x of [-0.1, 0.1]) P.ojos.push(ojo(cabeza, x, 0.045, 0.16, { tam: 0.074, iris: '#ffd23a', pupila: 'rendija', brillo: 1.3, piel: '#5a3a7a', mats }));
  const tercero = ojo(cabeza, 0.001, 0.165, 0.165, { tam: 0.05, iris: '#7bff6a', pupila: 'rendija', brillo: 1.8, piel, mats, mira: 0 });
  P.ojos.push(tercero);
  cejasVivas(cabeza, P, 0.1, 0.135, 0.2, '#d8cfe8', 0.95);
  // Melena blanca con un mechón de su estambre.
  figura(cabeza, esculpir('bruja-pelo', [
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
  return compactar(raiz, 'bruja');
}
