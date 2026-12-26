/**
 * El ropero de Villa Pug: qué prendas hay, cuánto cuestan y cómo se cosen.
 *
 * `PRENDAS` y `HUELLAS_PATA` son datos; `coserPrenda` arma una prenda sobre un
 * cuerpo que ya existe. Cada costura recibe `T`, el taller de quien la estrena:
 * dónde queda su cabeza, qué tan ancho es su cuello y cómo es su lomo, para que
 * la misma prenda le quede a un pug y a un gato.
 *
 * Aquí viven también las herramientas de modista (tornear, inflar, laminar)
 * que comparte personajes.js. Este archivo no conoce a personajes.js.
 */

import * as THREE from 'three';
import { GEO, toon, plano, pieza, eje } from './modelos.js';
import { esculpir } from './escultura.js';
import { leerBolsa, yaComprado } from './bolsa.js';

// ───────────────────────────── Catálogo ─────────────────────────────────────

export const HUECOS_ROPA = ['sombrero', 'lentes', 'cuello', 'espalda', 'pelaje', 'huella'];
export const RAREZAS = { comun: 'Común', rara: 'Rara', epica: 'Épica' };

const enCatalogo = (quien, hueco, nombre, precio, rareza, texto, mas = {}) => ({ nombre, quien, hueco, precio, texto, rareza, ...mas });

/** clave → prenda. Las de precio 0 son de todos desde el principio. */
export const PRENDAS = {
  // ── Sombreros ──
  sinSombrero: enCatalogo('ambos', 'sombrero', 'Sin sombrero', 0, 'comun', 'Con las orejas al aire.', { nada: true }),
  boina: enCatalogo('ambos', 'sombrero', 'Boina de pintor', 35, 'comun', 'Roja, de lado y con mucho estilo.'),
  estambre: enCatalogo('matias', 'sombrero', 'Gorro con pompón', 45, 'comun', 'Lo tejió la Abuelita Mona. Pica tantito.'),
  concha: enCatalogo('matias', 'sombrero', 'Concha de la mañana', 60, 'comun', 'Pan dulce recién salido del horno de Darwin.'),
  chefMati: enCatalogo('matias', 'sombrero', 'Gorro de chef', 70, 'comun', 'Con listón rojo de ayudante de cocina.'),
  explorador: enCatalogo('matias', 'sombrero', 'Casco de explorador', 110, 'rara', 'Para bosques hondos y soles bravos.'),
  flores: enCatalogo('ambos', 'sombrero', 'Corona de flores', 130, 'rara', 'Cempasúchil, bugambilia y margaritas.'),
  conejo: enCatalogo('matias', 'sombrero', 'Orejas de conejo', 150, 'rara', 'Una parada y la otra con flojera.'),
  capitan: enCatalogo('matias', 'sombrero', 'Gorra de capitán', 180, 'rara', 'Con ancla dorada. Rumbo a la costa.'),
  catrin: enCatalogo('matias', 'sombrero', 'Chistera de catrín', 230, 'rara', 'Sombrero de gala con su flor de cempasúchil.'),
  charro: enCatalogo('matias', 'sombrero', 'Sombrero charro', 340, 'epica', 'Bordado a mano con hilo de oro.'),
  mago: enCatalogo('matias', 'sombrero', 'Mago de estrellas', 420, 'epica', 'La punta trae una estrella de verdad.'),
  coronaGalleta: enCatalogo('ambos', 'sombrero', 'Corona de galleta', 600, 'epica', 'Oro, gomitas y la receta secreta de Mona.'),
  liston: enCatalogo('gio', 'sombrero', 'Moño coqueto', 40, 'comun', 'Un moñote rosa entre las orejas.'),
  brujula: enCatalogo('gio', 'sombrero', 'Sombrerito de aventura', 160, 'rara', 'De ala corta, con pluma y brújula.'),

  // ── Lentes ──
  sinLentes: enCatalogo('ambos', 'lentes', 'Sin lentes', 0, 'comun', 'Vista de águila, digo, de pug.', { nada: true }),
  lectura: enCatalogo('matias', 'lentes', 'De lectura', 25, 'comun', 'Media luna y cordón, para leer pistas.'),
  redondos: enCatalogo('ambos', 'lentes', 'Redonditos', 40, 'comun', 'Delgados y dorados, muy intelectuales.'),
  sol: enCatalogo('matias', 'lentes', 'De sol', 60, 'comun', 'Para verse importante a mediodía.'),
  cine3d: enCatalogo('ambos', 'lentes', 'De cine 3D', 75, 'comun', 'Un ojo rojo, un ojo azul y palomitas.'),
  corazon: enCatalogo('ambos', 'lentes', 'De corazón', 120, 'rara', 'Todo se ve más bonito desde aquí.'),
  estrella: enCatalogo('ambos', 'lentes', 'De estrella', 150, 'rara', 'Para salir al escenario del kiosco.'),
  piloto: enCatalogo('matias', 'lentes', 'De piloto', 200, 'rara', 'Gota dorada con cristal verde.'),
  gala: enCatalogo('ambos', 'lentes', 'De gran gala', 380, 'epica', 'Oro, turquesas y puntas de diva.'),

  // ── Cuello ──
  sinCuello: enCatalogo('ambos', 'cuello', 'Cuello libre', 0, 'comun', 'Nada al cuello, puro pelo.', { nada: true }),
  paliacate: enCatalogo('ambos', 'cuello', 'Paliacate', 25, 'comun', 'Rojo con flores blancas, de los buenos.'),
  mono: enCatalogo('ambos', 'cuello', 'Moño de fiesta', 40, 'comun', 'Con puntitos. Listo para el baile.'),
  corbata: enCatalogo('matias', 'cuello', 'Corbata de alcalde', 60, 'comun', 'Para firmar papeles y repartir galletas.'),
  cascabel: enCatalogo('ambos', 'cuello', 'Collar de cascabel', 80, 'comun', 'Se ve tan bien que casi suena.'),
  rayas: enCatalogo('ambos', 'cuello', 'Bufanda de rayas', 110, 'rara', 'Larguísima: vuela cuando corres.'),
  collarFlores: enCatalogo('ambos', 'cuello', 'Collar de flores', 140, 'rara', 'Huele a Costa Caracola.'),
  medalla: enCatalogo('ambos', 'cuello', 'Medalla de honor', 320, 'epica', 'La Gran Galleta de Oro de Villa Pug.'),

  // ── Espalda ──
  sinEspalda: enCatalogo('ambos', 'espalda', 'Lomo libre', 0, 'comun', 'Ligero y sin nada encima.', { nada: true }),
  chaleco: enCatalogo('matias', 'espalda', 'Chaleco acolchado', 70, 'comun', 'Calientito y esponjado.'),
  mochila: enCatalogo('matias', 'espalda', 'Mochila de explorador', 100, 'rara', 'Con cobija, bolsa y lugar para el lonche.'),
  capaHeroe: enCatalogo('ambos', 'espalda', 'Capa de héroe', 170, 'rara', 'Roja y con estrella. Pide viento.'),
  carrete: enCatalogo('gio', 'espalda', 'Ovillo de repuesto', 180, 'rara', 'Una bola de estambre con sus dos agujas.'),
  sarape: enCatalogo('ambos', 'espalda', 'Sarape de Saltillo', 220, 'rara', 'Todos los colores del pueblo en un tejido.'),
  alas: enCatalogo('ambos', 'espalda', 'Alas de monarca', 480, 'epica', 'De mariposa viajera. De verdad aletean.'),
  capaReal: enCatalogo('ambos', 'espalda', 'Capa real', 560, 'epica', 'Terciopelo, oro y cuello esponjoso.'),

  // ── Pelajes de Matías ──
  leonado: enCatalogo('matias', 'pelaje', 'Leonado', 0, 'comun', 'El color de siempre.', { tela: { pelo: '#e0b077' } }),
  crema: enCatalogo('matias', 'pelaje', 'Crema', 90, 'comun', 'Como espuma de chocolate caliente.', { tela: { pelo: '#f6dca8', mascara: '#4a352c' } }),
  albaricoque: enCatalogo('matias', 'pelaje', 'Albaricoque', 140, 'rara', 'Naranjita, como atardecer.', { tela: { pelo: '#e9954f', mascara: '#3a211a' } }),
  chocolate: enCatalogo('matias', 'pelaje', 'Chocolate', 190, 'rara', 'De mesa, con canela.', { tela: { pelo: '#9a6238', mascara: '#2e1a14', iris: '#d58a2c' } }),
  plata: enCatalogo('matias', 'pelaje', 'Plata de luna', 300, 'epica', 'Brillan las puntas y los ojos son azules.', { tela: { pelo: '#b4bfd2', mascara: '#2b3040', iris: '#4aa3e8', puntas: '#ffffff' } }),
};

/** Lo que dejan las patas al caminar. `signo` es el dibujo en texto; `forma`: miga, flor, burbuja, corazon o estrella. */
export const HUELLAS_PATA = {
  sinHuella: enCatalogo('ambos', 'huella', 'Sin huella', 0, 'comun', 'Pasos de detective, sin rastro.', { nada: true, colores: [], forma: null }),
  huellaMigas: enCatalogo('ambos', 'huella', 'Migas de galleta', 30, 'comun', 'Alguien se comió la evidencia.', { colores: ['#e2a95e', '#c98544', '#f4d295'], forma: 'miga', signo: '•' }),
  huellaFlores: enCatalogo('ambos', 'huella', 'Flores', 120, 'rara', 'Por donde pisas, florece.', { colores: ['#ff5d8f', '#ffb52e', '#ffffff'], forma: 'flor', signo: '✿' }),
  huellaBurbujas: enCatalogo('ambos', 'huella', 'Burbujas', 150, 'rara', 'Recién bañado, y se nota.', { colores: ['#bfeaff', '#8fd8f0', '#ffffff'], forma: 'burbuja', signo: '○' }),
  huellaCorazones: enCatalogo('ambos', 'huella', 'Corazones', 200, 'rara', 'Cariño a cada paso.', { colores: ['#ff4f7d', '#ff8fb1', '#ffd3e0'], forma: 'corazon', signo: '♥' }),
  huellaEstrellas: enCatalogo('ambos', 'huella', 'Estrellas', 450, 'epica', 'Un cachito de cielo en cada pata.', { colores: ['#ffd84a', '#fff6c8', '#5fe0d2'], forma: 'estrella', signo: '★' }),
};

export const buscarPrenda = (clave) => PRENDAS[clave] || HUELLAS_PATA[clave] || null;
/** ¿Ya es suya? Lo gratis siempre lo es. */
export const tienePrenda = (clave) => { const X = buscarPrenda(clave); return !!X && (X.precio === 0 || yaComprado(clave)); };
export const leQueda = (clave, quien) => { const X = buscarPrenda(clave); return !!X && (X.quien === quien || X.quien === 'ambos'); };

const puestaEn = (quien, hueco) => {
  const k = leerBolsa().puesto[quien]?.[hueco];
  return k && leQueda(k, quien) && buscarPrenda(k).hueco === hueco && tienePrenda(k) ? k : null;
};
/** Lo puesto por 'matias' o 'gio', hueco → clave, listo para crearPug y crearGato. Lo que falta va como siempre. */
export function prendasPuestas(quien) {
  const ropa = {};
  for (const h of HUECOS_ROPA) { const k = puestaEn(quien, h); if (k && !(h === 'huella' && HUELLAS_PATA[k].nada)) ropa[h] = k; }
  return ropa;
}
/** El efecto al caminar de 'matias' o 'gio', o `null`. */
export function huellaPuesta(quien) {
  const X = HUELLAS_PATA[puestaEn(quien, 'huella')];
  return X && !X.nada ? X : null;
}

// ───────────────────────────── Herramientas de modista ──────────────────────

export const tono = (c, k) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;
export const mezcla = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
const CONTORNO = new THREE.MeshBasicMaterial({ color: '#33191c', side: THREE.BackSide });
export const blancoVivo = () => { const m = toon('#ffffff'); m.vertexColors = true; return m; };

/**
 * Como `esculpir`, pero el contorno sale de una malla más gruesa: nadie nota la
 * diferencia en una orilla negra y pesa menos de la mitad.
 */
export function moldear(forma, bultos, pinta, base, manchas, op = {}) {
  const { paso = 0.026, grosor = 0.013, burdo = 1.5 } = op;
  const F = esculpir(forma, bultos, pinta, base, manchas, { paso, grosor });
  return { geo: F.geo, borde: esculpir(`${forma}~`, bultos, 'orilla', '#ffffff', [], { paso: paso * burdo, grosor: grosor * 1.08 }).borde };
}

/** Coloca una figura esculpida con su contorno parejo. */
export function figura(padre, F, { p, r, s, borde = true } = {}) {
  const m = pieza(padre, F.geo, blancoVivo(), { p, r, s, borde: 0 });
  if (borde) {
    const o = new THREE.Mesh(F.borde, CONTORNO);
    o.userData.esBorde = true;
    m.add(o);
  }
  return m;
}

const moldes = new Map();
const molde = (k, f) => { if (!moldes.has(k)) moldes.set(k, f()); return moldes.get(k); };

/** Cascarón a `g` de distancia de la superficie: contorno parejo para telas y tubos. */
function cascaron(geo, g) {
  const o = geo.clone(), P = o.attributes.position, N = o.attributes.normal;
  for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) + N.getX(i) * g, P.getY(i) + N.getY(i) * g, P.getZ(i) + N.getZ(i) * g);
  o.deleteAttribute('color');
  o.userData = { propia: true };
  return o;
}
/** Coloca una geometría hecha a mano. `color` puede faltar si ya trae color en los vértices. */
export function poner(padre, geo, color, { p, r, s, borde = 0.011, sombra = true } = {}) {
  geo.userData.propia = true;
  const m = pieza(padre, geo, color?.isMaterial ? color : color ? toon(color) : blancoVivo(), { p, r, s, borde: 0, sombra });
  if (borde) {
    const o = new THREE.Mesh(geo.userData.cascaron ||= cascaron(geo, borde), CONTORNO);
    o.userData.esBorde = true;
    m.add(o);
  }
  return m;
}
function pintarVertices(geo, colorDe) {
  const P = geo.attributes.position, col = new Float32Array(P.count * 3), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) c.set(colorDe(P.getX(i), P.getY(i), P.getZ(i), i)).toArray(col, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
function malla(pos, ind, col) {
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (col) G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  G.setIndex(ind);
  G.computeVertexNormals();
  return G;
}

/**
 * Tornear: gira un perfil de pares [radio, altura, color] de abajo hacia arriba.
 * `mover(v, a, i)` deforma cada punto y `tinte(a, i, color)` lo pinta.
 */
export function tornear(perfil, { lados = 32, mover = null, tinte = null } = {}) {
  const pos = [], col = [], ind = [], v = new THREE.Vector3(), c = new THREE.Color(), w = lados;
  perfil.forEach(([r, y, color], i) => {
    for (let j = 0; j < lados; j++) {
      const a = (j / lados) * Math.PI * 2;
      v.set(Math.cos(a) * r, y, Math.sin(a) * r);
      mover?.(v, a, i, r);
      pos.push(v.x, v.y, v.z);
      c.set(tinte?.(a, i, color) || color || '#ffffff').toArray(col, col.length);
      if (i) { const q = (i - 1) * w + j, s = (i - 1) * w + ((j + 1) % w); ind.push(q, q + w, s, s, q + w, s + w); }
    }
  });
  return malla(pos, ind, col);
}

/**
 * Inflar: figura de contorno `radio(a)` abultada por los dos lados (estrellas,
 * corazones, flores). Mira hacia +z y mide 1 de radio.
 */
function inflar(radio, { n = 40, alto = 0.3, anillos = [[1, 0], [0.82, 0.62], [0.45, 0.95]], pintar = null } = {}) {
  const pos = [], ind = [], col = [], c = new THREE.Color();
  const punto = (x, y, z, k) => { pos.push(x, y, z); if (pintar) c.set(pintar(k, z)).toArray(col, col.length); };
  for (const l of [1, -1]) {
    const b = pos.length / 3;
    for (const [k, h] of anillos) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.PI / 2, R = radio(a) * k; punto(Math.cos(a) * R, Math.sin(a) * R, h * alto * l, k); }
    punto(0, 0, alto * l, 0);
    const fin = b + anillos.length * n;
    const cara = (x, y, z) => (l > 0 ? ind.push(x, y, z) : ind.push(x, z, y));
    for (let r = 0; r < anillos.length; r++) for (let i = 0; i < n; i++) {
      const q = b + r * n + i, s = b + r * n + ((i + 1) % n);
      if (r === anillos.length - 1) cara(q, s, fin); else { cara(q, s, q + n); cara(s, s + n, q + n); }
    }
  }
  return malla(pos, ind, pintar ? col : null);
}
const radioEstrella = (a) => { const t = ((a - Math.PI / 2) / (Math.PI * 2)) * 5, k = Math.abs(t - Math.round(t)) * 2; return 1 - 0.52 * Math.pow(k, 0.8); };
const radioFlor = (n, hondo = 0.3) => (a) => 1 - hondo * Math.pow(Math.abs(Math.sin((a * n) / 2)), 3);
export const geoEstrella = () => molde('estrella', () => inflar(radioEstrella, { n: 20, alto: 0.34, anillos: [[1, 0], [0.8, 0.5]] }));
const geoCorazon = () => molde('corazon', () => inflar(contornoCorazon, { n: 36, alto: 0.42 }));
/** Corazón visto desde su centro: la distancia a la orilla en cada ángulo. */
function contornoCorazon(a) {
  const pts = molde('corazonPts', () => Array.from({ length: 200 }, (_, i) => { const t = (i / 200) * Math.PI * 2, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 1.5; return [Math.atan2(y, x), Math.hypot(x, y) / 15.5]; }));
  const q = Math.atan2(Math.sin(a), Math.cos(a));
  let mejor = pts[0], d = 9;
  for (const p of pts) { const e = Math.abs(p[0] - q); if (e < d) { d = e; mejor = p; } }
  return mejor[1];
}

/** Figura de cada huella, de radio 1 y mirando a +z. */
export const geoHuella = (forma) => ({
  estrella: geoEstrella, corazon: geoCorazon, burbuja: GEO.esferaBaja, 
  // Galletita mordida: redonda y con dos dentelladas.
  miga: () => molde('huella-miga', () => inflar((a) => { const d = Math.abs(Math.atan2(Math.sin(a - 0.8), Math.cos(a - 0.8))); return d < 0.62 ? 0.56 + 0.16 * Math.abs(Math.sin(d * 5)) : 0.97 + 0.03 * Math.sin(a * 9); }, { n: 48, alto: 0.24, anillos: [[1, 0], [0.9, 0.75], [0.5, 1]] })),
  flor: () => molde('huella-flor', () => inflar(radioFlor(5, 0.4), { n: 30 })),
})[forma]();

/** Una flor de una sola pieza. `tipo`: margarita, bugambilia o cempa (pompón de cempasúchil). */
export function flor(padre, tipo, color, { p, r, s = 0.08, borde = 0.1, sombra = false } = {}) {
  const g = eje(padre, p, r);
  const petalos = { margarita: 8, bugambilia: 3, cempa: 11, rosa: 5 }[tipo] || 5;
  const claro = mezcla(color, '#ffffff', 0.1), hondo = mezcla(tono(color, 0.7), '#d0401a', tipo === 'cempa' ? 0.45 : 0);
  const geo = molde(`flor-${tipo}-${color}`, () => inflar(radioFlor(petalos, tipo === 'cempa' ? 0.16 : tipo === 'margarita' ? 0.42 : 0.34), {
    n: petalos * 5, alto: tipo === 'cempa' ? 0.5 : 0.26, anillos: [[1, 0], [0.72, 0.7], [0.36, 0.55]], pintar: (k) => (k > 0.9 ? claro : k > 0.5 ? color : hondo),
  }));
  poner(g, geo, null, { s, borde, sombra, r: [-Math.PI / 2, 0, 0] });
  if (tipo === 'cempa') {
    poner(g, geo, null, { s: s * 0.74, p: [0, s * 0.42, 0], borde: 0, sombra, r: [-Math.PI / 2, 0, 0.4] });
    poner(g, geo, null, { s: s * 0.42, p: [0, s * 0.72, 0], borde: 0, sombra, r: [-Math.PI / 2, 0, 0.9] });
  } else pieza(g, GEO.esferaBaja(), toon(tipo === 'bugambilia' ? '#fff3c4' : color === '#ffb52e' ? '#e8740c' : '#ffc52e'), { p: [0, s * 0.24, 0], s: [s * 0.3, s * 0.2, s * 0.3], borde: 0, sombra: false });
  return g;
}

/** Tubo por una lista de puntos: armazones, cordones, cadenas y ribetes. */
export function tubo(padre, pts, radio, color, { cerrado = false, tramos = 0, caras = 6, borde = 0.006, sombra = false, p, r, s } = {}) {
  const curva = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), cerrado, 'centripetal');
  return poner(padre, new THREE.TubeGeometry(curva, tramos || pts.length * 3, radio, caras, cerrado), color, { borde, sombra, p, r, s });
}

/**
 * Lámina de tela con grueso: `forma(u, v)` da el punto (u y v de 0 a 1) y
 * `tinte(u, v, reves)` su color. Va cerrada por las orillas, así se ve bien de
 * los dos lados.
 */
export function laminar(nu, nv, grueso, forma, tinte) {
  const N = (nu + 1) * (nv + 1), base = [], ind = [], col = [], c = new THREE.Color();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) base.push(...forma(i / nu, j / nv));
  const cara = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; cara.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
  const nor = malla(base, cara).attributes.normal, pos = [];
  for (const l of [1, -1]) for (let i = 0; i < N; i++) pos.push(base[i * 3] + nor.getX(i) * grueso * 0.5 * l, base[i * 3 + 1] + nor.getY(i) * grueso * 0.5 * l, base[i * 3 + 2] + nor.getZ(i) * grueso * 0.5 * l);
  for (let k = 0; k < cara.length; k += 3) ind.push(cara[k], cara[k + 1], cara[k + 2], N + cara[k], N + cara[k + 2], N + cara[k + 1]);
  const orilla = [];
  for (let i = 0; i < nu; i++) orilla.push(i);
  for (let j = 0; j < nv; j++) orilla.push(j * (nu + 1) + nu);
  for (let i = nu; i > 0; i--) orilla.push(nv * (nu + 1) + i);
  for (let j = nv; j > 0; j--) orilla.push(j * (nu + 1));
  orilla.forEach((a, i) => { const b = orilla[(i + 1) % orilla.length]; ind.push(a, N + a, b, b, N + a, N + b); });
  for (const reves of [false, true]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) c.set(tinte(i / nu, j / nv, reves)).toArray(col, col.length);
  return malla(pos, ind, col);
}

/**
 * Tela que rodea el cuerpo: capitas, chales, filipinas y overoles. `perfil` son
 * pares [radio, altura] de arriba abajo; `cuadra` la ensancha en hombros y
 * caderas, que es por donde el cuerpo se asomaba.
 */
export function esclavina(perfil, { abre = 0.8, fondo = 1.1, ondas = 8, vuelo = 0.045, cuadra = 0.1, nu = 34, nv = 10, grueso = 0.022, z = 0, tinte }) {
  return laminar(nu, nv, grueso, (u, v) => {
    const a = Math.PI / 2 + abre / 2 + u * (Math.PI * 2 - abre), q = v * (perfil.length - 1), i = Math.min(perfil.length - 2, Math.floor(q)), k = q - i;
    const r = perfil[i][0] + (perfil[i + 1][0] - perfil[i][0]) * k, y = perfil[i][1] + (perfil[i + 1][1] - perfil[i][1]) * k;
    const R = r * (1 + Math.sin(a * ondas) * vuelo * v * v + cuadra * Math.sin(2 * a) ** 2 * Math.min(1, v * 2));
    return [Math.cos(a) * R, y + Math.cos(a * ondas) * vuelo * 0.35 * v * v, Math.sin(a) * R * fondo + z];
  }, tinte);
}

// ───────────────────────────── Talleres (medidas de cada quien) ─────────────

const enTabla = (tabla, z) => {
  if (z <= tabla[0][0]) return tabla[0];
  for (let i = 1; i < tabla.length; i++) if (z <= tabla[i][0]) { const [a, b] = [tabla[i - 1], tabla[i]], k = (z - a[0]) / (b[0] - a[0]); return a.map((v, n) => v + (b[n] - v) * k); }
  return tabla[tabla.length - 1];
};
/** Cortes del lomo: [z, altura del centro, medio ancho, medio alto]. */
const LOMO_PUG = [[-0.5, 0.42, 0.2, 0.16], [-0.42, 0.41, 0.3, 0.22], [-0.3, 0.4, 0.365, 0.265], [-0.1, 0.4, 0.365, 0.29], [0.08, 0.42, 0.345, 0.35], [0.22, 0.46, 0.33, 0.38]];
const LOMO_GATO = [[-0.46, 0.42, 0.15, 0.12], [-0.38, 0.41, 0.24, 0.19], [-0.28, 0.41, 0.3, 0.215], [-0.1, 0.41, 0.3, 0.245], [0.08, 0.42, 0.29, 0.31], [0.2, 0.44, 0.27, 0.34]];

const TALLER_PUG = {
  gato: false, gorro: [0, 0.21, -0.05], tilt: -0.1, cab: 1, ojo: [0.158, 0.045, 0.374], lente: 1, sien: [0.4, 0.09, 0.02],
  cuello: [0, 0.6, 0.17], aro: 0.32, pecho: [0, 0.42, 0.485], cinta: 0.72, lomo: LOMO_PUG, k: 1,
};
const TALLER_GATO = {
  gato: true, gorro: [0, 0.235, 0.05], tilt: 0.02, cab: 0.6, ojo: [0.138, 0.03, 0.322], lente: 0.9, sien: [0.345, 0.07, 0.0],
  cuello: [0, 0.58, 0.16], aro: 0.29, pecho: [0, 0.4, 0.46], cinta: 0.68, lomo: LOMO_GATO, k: 0.88,
};

/** Punto del lomo: `ang` 0 es la espina, ±π/2 los costados. */
const enLomo = (T, ang, z, aire = 0.02) => { const [, y, w, h] = enTabla(T.lomo, z); return [Math.sin(ang) * (w + aire), y + Math.cos(ang) * (h + aire), z]; };
const aro = (n, R, f) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return f(Math.cos(a) * R, Math.sin(a) * R, a, i); });

// ───────────────────────────── Sombreros ────────────────────────────────────

const ORO = '#ffcb45';
/** Material que brilla, el mismo para toda la prenda: así se dibuja de un jalón. */
const carretes = new Map();
const luce = (color, op) => { const k = color + JSON.stringify(op); if (!carretes.has(k)) carretes.set(k, toon(color, op)); return carretes.get(k); };
const oro = (brillo = 0.35) => luce(ORO, { brillo, emisivo: '#e08a10' });

/** Gorro alto de cocina; `banda` pinta el listón. */
export function gorroChef(g, banda = '#fbf4e6') {
  poner(g, molde(`chef-${banda}`, () => tornear([[0.235, -0.04, '#fff'], [0.245, 0.0, banda], [0.245, 0.05, banda], [0.24, 0.055, '#fffaf0'], [0.235, 0.12, '#f0e6da']])), null, { borde: 0.013 });
  figura(g, moldear('gorro-chef', [
    { p: [0, 0.2, 0], s: [0.2, 0.13, 0.2] },
    ...[0, 1, 2, 3, 4, 5].map((i) => ({ p: [Math.cos(i * 1.047) * 0.16, 0.22 + (i % 2) * 0.02, Math.sin(i * 1.047) * 0.16], s: [0.13, 0.12, 0.13], k: 0.04 })),
    { p: [0.02, 0.32, 0], s: [0.15, 0.09, 0.15], k: 0.05 },
  ], 'b', '#fffaf0', [{ p: [0, 0.12, 0], s: [0.3, 0.06, 0.3], c: '#d8c8b8', b: 0.6 }], { paso: 0.03 }));
}

/** Sube el ala por los lados y la acorta al frente para no tapar los ojos. */
const alaCorta = (desde, frente, lados) => (v, a, i, r) => {
  if (r <= desde) return;
  const k = r - desde;
  v.y += lados * k * k * (0.35 + Math.cos(a) ** 2);
  if (v.z > 0) v.z *= 1 - (1 - frente) * Math.min(1, k * 6) * Math.sin(a);
};

const SOMBREROS = {
  boina(g) {
    figura(g, moldear('boina', [
      { p: [0.03, 0.09, -0.02], s: [0.4, 0.115, 0.38] }, { p: [0.17, 0.1, 0.02], s: [0.25, 0.1, 0.26], k: 0.08 }, { p: [0, 0.01, 0], s: [0.32, 0.05, 0.31], k: 0.05 },
    ], 'r', '#d1304a', [{ p: [0, -0.02, 0], s: [0.36, 0.05, 0.36], c: '#8e1a34', b: 0.4 }, { p: [-0.1, 0.2, 0.08], s: [0.2, 0.06, 0.16], c: '#f0657a', b: 0.8, a: 0.7 }], { paso: 0.032 }), { r: [0.05, 0, -0.14] });
    pieza(g, GEO.capsula(), toon('#8e1a34'), { p: [0.03, 0.225, -0.02], s: [0.022, 0.026, 0.022], r: [0, 0, -0.3], borde: 0.009 });
  },
  estambre(g) {
    const cols = ['#127a74', '#1c958c'];
    const franja = (i) => (i === 5 || i === 6 ? '#ffb52e' : i === 8 ? '#fff6e6' : null);
    const perfil = [[0.335, 0.03], [0.34, 0.07], [0.33, 0.11], [0.32, 0.14], [0.305, 0.17], [0.29, 0.195], [0.27, 0.22], [0.245, 0.24], [0.215, 0.262], [0.13, 0.297], [0.0, 0.312]];
    poner(g, molde('estambre', () => tornear(perfil, { lados: 48, mover: (v, a) => { const k = 1 + 0.022 * Math.cos(a * 24); v.x *= k; v.z *= k; }, tinte: (a, i) => franja(i) || cols[Math.round((a / (Math.PI * 2)) * 48) % 2] })), null, { borde: 0.013 });
    // Dobladillo gordo de resorte.
    poner(g, molde('estambre-dobla', () => tornear([[0.315, -0.03], [0.35, -0.035], [0.372, 0.0], [0.372, 0.05], [0.352, 0.08], [0.32, 0.075]], { lados: 60, mover: (v, a) => { const k = 1 + 0.018 * Math.cos(a * 30); v.x *= k; v.z *= k; }, tinte: (a) => (Math.cos(a * 30) > 0 ? '#fff6e6' : '#e6d3b8') })), null, { borde: 0.013 });
    figura(g, moldear('pompon', [{ p: [0, 0, 0], s: 0.085 }, ...aro(6, 0.055, (x, z, a, i) => ({ p: [x, i % 2 ? 0.045 : -0.03, z], s: 0.055, k: 0.015 })), { p: [0, 0.07, 0], s: 0.055, k: 0.015 }], 'p', '#ffb52e', [{ p: [0, 0.1, 0], s: 0.09, c: '#ffe08a', b: 0.7 }], { paso: 0.02 }), { p: [0, 0.38, 0], s: 1.12 });
  },
  concha(g) {
    const surco = (a, k) => Math.abs(Math.sin(a * 3.5 + k * 1.1));
    poner(g, molde('concha', () => tornear([[0.33, -0.02, '#c98544'], [0.375, 0.02, '#dc9c56'], [0.375, 0.07, '#e8b272'], [0.352, 0.1, '#ff9fb8'], [0.335, 0.14, '#ffb0c5'], [0.3, 0.19, '#ffb0c5'], [0.245, 0.235, '#ffb0c5'], [0.175, 0.268, '#ffbccd'], [0.09, 0.286, '#ffc6d5'], [0, 0.292, '#ffc6d5']], {
      lados: 60, mover: (v, a, i) => { if (i < 3 || i > 8) return; const k = 1 - 0.05 * (surco(a, i * 0.25) < 0.3 ? 1 : 0); v.multiplyScalar(k); },
      tinte: (a, i, c) => (i > 3 && i < 9 && surco(a, i * 0.25) < 0.3 ? '#e2799a' : c),
    })), null, { borde: 0.013 });
    for (const [x, y, z] of aro(9, 0.24, (x, z, a, i) => [x * (0.7 + (i % 3) * 0.2), 0, z * (0.7 + (i % 3) * 0.2)])) { const d = Math.hypot(x, z); pieza(g, GEO.octa(), toon('#ffffff'), { p: [x, 0.292 - d * d * 1.55 + y, z], s: 0.014, borde: 0, sombra: false }); }
  },
  chefMati(g) { gorroChef(eje(g, [0, 0.05, 0], [0, 0, 0.08]), '#e04b3c'); },
  explorador(g) {
    const lona = '#e3c793', cuero = '#7a4a2a';
    poner(g, molde('explorador', () => tornear([[0.3, 0.02, lona], [0.4, 0.045, '#cfae76'], [0.47, 0.05, '#cfae76'], [0.475, 0.068, '#f1dcb2'], [0.4, 0.085, lona], [0.332, 0.09, cuero], [0.33, 0.14, cuero], [0.327, 0.145, lona], [0.31, 0.2, lona], [0.265, 0.265, lona], [0.19, 0.31, '#ead2a2'], [0.09, 0.335, '#ead2a2'], [0, 0.34, '#ead2a2']], { lados: 40, mover: (v, a, i, r) => { if (r > 0.38) { v.y -= 0.18 * (r - 0.38) * (1 + Math.cos(a * 2)); if (v.z > 0) v.z *= 0.86; } v.z *= 1.05; } })), null, { borde: 0.013 });
    for (let i = 0; i < 4; i++) tubo(g, [0.1, 0.45, 0.85, 1.25].map((t) => { const a = i * (Math.PI / 2) + Math.PI / 4; return [Math.cos(a) * Math.cos(t) * 0.325, 0.142 + Math.sin(t) * 0.205, Math.sin(a) * Math.cos(t) * 0.34]; }), 0.007, '#c29d62', { borde: 0, caras: 4 });
    pieza(g, GEO.esferaBaja(), toon(cuero), { p: [0, 0.345, 0], s: [0.05, 0.025, 0.05], borde: 0.008 });
    // Goggles subidos en la banda.
    for (const x of [-0.092, 0.092]) {
      pieza(g, GEO.cilindro(), luce('#b98a3a', { brillo: 0.2 }), { p: [x, 0.165, 0.325], s: [0.075, 0.05, 0.075], r: [Math.PI / 2 - 0.25, 0, 0], borde: 0.009 });
      pieza(g, GEO.disco(), luce('#8fe0ee', { brillo: 0.35 }), { p: [x, 0.172, 0.353], s: 0.056, r: [-0.25, 0, 0], borde: 0, sombra: false });
      pieza(g, GEO.disco(), plano('#ffffff'), { p: [x - 0.02, 0.193, 0.357], s: [0.02, 0.012, 1], r: [-0.25, 0, 0.5], borde: 0, sombra: false });
    }
  },
  flores(g, T) {
    const R = T.gato ? 0.33 : 0.315, giro = T.gato ? [0.12, 0, 0] : [0, 0, 0], c = eje(g, [0, T.gato ? 0.03 : 0.05, T.gato ? -0.02 : 0], giro);
    tubo(c, aro(16, R, (x, z, a, i) => [x, Math.sin(i * 2.4) * 0.012, z]), 0.034, '#4c8f45', { cerrado: true, tramos: 32 });
    const ramo = [['cempa', '#ff9a1f', 0.098], ['margarita', '#ffffff', 0.075], ['bugambilia', '#e0357f', 0.085], ['rosa', '#ffd35c', 0.07], ['bugambilia', '#ff6f9f', 0.08]];
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + Math.PI / 2, [t, col, s] = ramo[i % 5];
      flor(c, t, col, { p: [Math.cos(a) * R, 0.028, Math.sin(a) * R], r: [Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75], s, borde: 0.1 });
    }
    for (let i = 0; i < 11; i++) { const a = ((i + 0.5) / 11) * Math.PI * 2 + Math.PI / 2; pieza(c, GEO.esferaBaja(), toon(i % 2 ? '#6fb25a' : '#3f7d3c'), { p: [Math.cos(a) * (R + 0.03), -0.005, Math.sin(a) * (R + 0.03)], s: [0.03, 0.014, 0.065], r: [0.4, Math.PI / 2 - a, 0], borde: 0.007, sombra: false }); }
  },
  conejo(g) {
    tubo(g, [[-0.335, -0.02, 0.03], [-0.29, 0.11, 0.03], [-0.16, 0.19, 0.03], [0, 0.215, 0.03], [0.16, 0.19, 0.03], [0.29, 0.11, 0.03], [0.335, -0.02, 0.03]], 0.028, '#ff8fb1', { tramos: 24, borde: 0.009 });
    const larga = moldear('oreja-conejo', [{ p: [0, 0.18, 0], s: [0.1, 0.24, 0.05] }, { p: [0, 0.02, 0], s: [0.055, 0.07, 0.045], k: 0.06 }, { p: [0, 0.2, 0.06], s: [0.05, 0.17, 0.03], quita: true, k: 0.03 }], 'b', '#fffaf4', [{ p: [0, 0.18, 0.05], s: [0.058, 0.19, 0.04], c: '#ff9db5', b: 0.35 }, { p: [0, 0.0, 0], s: [0.1, 0.05, 0.1], c: '#e2d2c8', b: 0.8 }], { paso: 0.024 });
    figura(g, larga, { p: [-0.135, 0.2, 0.0], r: [-0.18, 0.1, 0.2] });
    figura(g, moldear('oreja-floja', [{ p: [0, 0.1, 0], s: [0.09, 0.15, 0.05] }, { p: [0.05, 0.26, 0.035], s: [0.095, 0.07, 0.055], k: 0.06, r: [0, 0, -0.5] }, { p: [0.14, 0.19, 0.075], s: [0.08, 0.13, 0.045], k: 0.06, r: [0, 0, 0.35] }], 'b', '#fffaf4', [{ p: [0, 0.1, 0.05], s: [0.05, 0.13, 0.035], c: '#ff9db5', b: 0.35 }, { p: [0.05, 0.3, 0], s: [0.16, 0.05, 0.1], c: '#e2d2c8', b: 0.9, a: 0.6 }], { paso: 0.024 }), { p: [0.135, 0.19, 0.0], r: [-0.12, 0, -0.16] });
    flor(g, 'margarita', '#ffffff', { p: [-0.225, 0.17, 0.075], r: [0.9, 0, 0.55], s: 0.075 });
  },
  capitan(g) {
    const azul = '#1f3f86', blanco = '#fdf9ee';
    poner(g, molde('capitan', () => tornear([[0.325, -0.02, azul], [0.336, 0.0, azul], [0.336, 0.085, azul], [0.338, 0.09, ORO], [0.338, 0.105, ORO], [0.36, 0.12, '#e2dccb'], [0.415, 0.165, blanco], [0.42, 0.195, blanco], [0.38, 0.222, blanco], [0.2, 0.245, blanco], [0, 0.25, blanco]], { lados: 40, mover: (v, a, i) => { if (i > 4) { v.y += (v.z + 0.05) * 0.18; } } })), null, { borde: 0.013 });
    poner(g, molde('visera', () => laminar(16, 3, 0.022, (u, v) => { const a = Math.PI * (0.14 + u * 0.72), R = 0.325 + v * 0.125 * Math.sin(Math.PI * u) ** 0.6; return [Math.cos(a) * R, 0.012 - v * 0.035 + 0.03 * v * v, Math.sin(a) * R]; }, () => '#1a1626')), null, { borde: 0.01 });
    tubo(g, Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.12 + (i / 8) * 0.76); return [Math.cos(a) * 0.35, 0.03, Math.sin(a) * 0.35]; }), 0.012, oro(), { borde: 0.005 });
    // Ancla con laurel.
    const an = eje(g, [0, 0.125, 0.375], [-0.35, 0, 0]);
    tubo(an, [[-0.055, -0.02, 0], [-0.035, -0.052, 0], [0, -0.062, 0], [0.035, -0.052, 0], [0.055, -0.02, 0]], 0.012, oro(), { borde: 0.005 });
    pieza(an, GEO.cilindroBajo(), oro(), { p: [0, 0, 0], s: [0.011, 0.12, 0.011], borde: 0.005 });
    pieza(an, GEO.cilindroBajo(), oro(), { p: [0, 0.03, 0], s: [0.01, 0.07, 0.01], r: [0, 0, Math.PI / 2], borde: 0.005 });
    pieza(an, GEO.toroBajo(), oro(), { p: [0, 0.075, 0], s: [0.02, 0.02, 0.06], borde: 0, sombra: false });
  },
  catrin(g) {
    const n = '#2a2536', seda = '#44405a';
    poner(g, molde('catrin', () => tornear([[0.3, 0.055, n], [0.41, 0.075, n], [0.435, 0.09, seda], [0.41, 0.1, n], [0.285, 0.085, '#b3202f'], [0.28, 0.16, '#b3202f'], [0.276, 0.165, n], [0.268, 0.3, n], [0.285, 0.42, n], [0.3, 0.445, seda], [0.285, 0.46, n], [0, 0.465, n]], { lados: 36, mover: alaCorta(0.3, 0.86, 2.2), tinte: (a, i, c) => (i > 5 && i < 9 && Math.cos(a - 2.3) > 0.93 ? '#6d688a' : c) })), null, { borde: 0.013, r: [0, 0, 0.06] });
    pieza(g, GEO.cilindro(), toon(n), { p: [0, 0.02, 0], s: [0.3, 0.1, 0.29], borde: 0 });
    flor(g, 'cempa', '#ff9a1f', { p: [0.235, 0.15, 0.16], r: [0.9, 0, -0.85], s: 0.115 });
    flor(g, 'cempa', '#ffc02e', { p: [0.285, 0.13, 0.03], r: [0.2, 0, -1.2], s: 0.08 });
    for (const [z, l, r] of [[0.02, 0.3, -0.35], [-0.05, 0.24, -0.55]]) pieza(g, GEO.esferaBaja(), toon(z > 0 ? '#e0357f' : '#ff7fae'), { p: [0.33, 0.13 + l * 0.55, z - 0.03], s: [0.018, l * 0.5, 0.045], r: [-0.25, 0, r], borde: 0.008 });
  },
  charro(g) {
    const vino = '#8e1f3a', hondo = '#5f1128';
    const s = eje(g, [0, -0.035, -0.05], [-0.14, 0, 0]);
    poner(s, molde('charro', () => tornear([[0.3, 0.02, hondo], [0.36, 0.055, hondo], [0.47, 0.07, hondo], [0.545, 0.079, hondo], [0.565, 0.085, ORO], [0.575, 0.105, ORO], [0.555, 0.112, ORO], [0.53, 0.108, vino], [0.47, 0.1, vino], [0.41, 0.09, vino], [0.33, 0.09, vino], [0.29, 0.1, ORO], [0.284, 0.135, ORO], [0.275, 0.14, vino], [0.24, 0.24, vino], [0.2, 0.34, vino], [0.15, 0.4, '#a62f4c'], [0.075, 0.42, '#a62f4c'], [0, 0.42, '#a62f4c']], {
      lados: 44, mover: (v, a, i, r) => {
        if (r > 0.33) { const k = r - 0.33; v.y += k * k * (1.7 + 1.5 * Math.cos(a) ** 2); v.z *= 1 - (v.z > 0 ? 0.75 : 1.3) * k * Math.abs(Math.sin(a)); }
        // Cuatro pedradas en la copa.
        if (i > 13 && i < 18) { const q = 1 - 0.16 * Math.abs(Math.cos(a * 2)) ** 3; v.x *= q; v.z *= q; }
      },
    })), null, { borde: 0.014 });
    // Bordado: rombos y estrellas de oro por toda el ala.
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + Math.PI / 14, R = 0.455, k = R - 0.33, z = Math.sin(a) * R * (1 - (Math.sin(a) > 0 ? 0.75 : 1.3) * k * Math.abs(Math.sin(a)));
      const e = eje(s, [Math.cos(a) * R, 0.118 + k * k * (1.7 + 1.5 * Math.cos(a) ** 2), z], [0, -a, 0]);
      const b = eje(eje(e, [0, 0, 0], [0, 0, 0.36 + 0.36 * Math.cos(a) ** 2]), [0, 0, 0], [-Math.PI / 2, 0, 0]);
      if (i % 2) poner(b, geoEstrella(), oro(), { s: [0.05, 0.05, 0.03], borde: 0, sombra: false }); else pieza(b, GEO.octa(), oro(), { s: [0.05, 0.028, 0.02], borde: 0, sombra: false });
    }
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 2; const e = eje(s, [Math.cos(a) * 0.235, 0.24, Math.sin(a) * 0.235], [0, Math.PI / 2 - a, 0]); poner(e, geoEstrella(), oro(), { s: [0.062, 0.062, 0.04], r: [-0.35, 0, 0], borde: 0.12, sombra: false }); }
    tubo(s, aro(18, 0.287, (x, z, a, i) => [x, 0.118 + (i % 2 ? 0.014 : -0.014), z]), 0.012, '#fff3dc', { cerrado: true, borde: 0, tramos: 54, caras: 4 });
    for (const l of [-1, 1]) pieza(s, GEO.esferaBaja(), oro(), { p: [l * 0.02, 0.43, 0], s: 0.02, borde: 0.006 });
  },
  mago(g) {
    const noche = '#22408c', clara = '#3560bd';
    const dobla = (v, a, i) => { const k = Math.max(0, v.y - 0.12); v.x += k * k * 0.55; v.z -= k * k * 0.75; if (i > 6) v.y -= k * k * 0.35; };
    poner(g, molde('mago', () => tornear([[0.3, 0.05, '#16285c'], [0.42, 0.062, '#16285c'], [0.505, 0.075, ORO], [0.51, 0.09, ORO], [0.49, 0.095, noche], [0.4, 0.088, clara], [0.31, 0.092, noche], [0.29, 0.13, noche], [0.262, 0.2, noche], [0.225, 0.29, noche], [0.185, 0.38, noche], [0.145, 0.47, clara], [0.1, 0.56, clara], [0.05, 0.64, clara], [0, 0.68, clara]], { lados: 40, mover: (v, a, i, r) => { alaCorta(0.32, 0.82, 2.4)(v, a, i, r); if (i > 5) dobla(v, a, i); if (i > 6 && i < 12) { const q = 1 + 0.03 * Math.sin(a * 3 + i * 1.7); v.x *= q; v.z *= q; } } })), null, { borde: 0.014 });
    poner(g, molde('mago-cinta', () => tornear([[0.29, 0.09, ORO], [0.306, 0.1, ORO], [0.297, 0.145, ORO], [0.27, 0.15, ORO]], { lados: 32 })), null, { borde: 0.008 });
    // Luna de broche y estrellas cosidas.
    const luna = eje(g, [0, 0.125, 0.315], [-0.15, 0, 0.5]);
    tubo(luna, [[0.03, 0.05, 0], [-0.02, 0.045, 0], [-0.048, 0, 0], [-0.02, -0.045, 0], [0.03, -0.05, 0]], 0.02, luce('#fff3b8', { brillo: 0.7 }), { borde: 0.007 });
    for (const [a, y, s] of [[1.25, 0.24, 0.05], [2.25, 0.3, 0.038], [0.35, 0.3, 0.045], [-0.8, 0.22, 0.05], [3.3, 0.21, 0.05], [-1.9, 0.3, 0.045], [1.8, 0.4, 0.036]]) {
      const v = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), r = 0.3 - (y - 0.1) * 0.43; v.multiplyScalar(r + 0.004); v.y = y; dobla(v, a, 9);
      const e = eje(g, v.toArray(), [0, Math.PI / 2 - a, 0]);
      poner(e, geoEstrella(), luce('#ffe27a', { brillo: 0.6, emisivo: '#ffc21a' }), { s: [s, s, s * 0.5], r: [-0.42, 0, a], borde: 0, sombra: false });
    }
    const v = new THREE.Vector3(0, 0.68, 0); dobla(v, 0, 9);
    poner(g, geoEstrella(), luce('#fff0a0', { brillo: 0.9, emisivo: '#ffcf30' }), { p: [v.x, v.y + 0.05, v.z], s: 0.1, r: [-0.5, 0.2, -0.2], borde: 0.09 });
    for (const [x, y, z, s] of [[0.44, 0.33, 0.12, 0.028], [-0.38, 0.4, 0.05, 0.034], [0.16, 0.62, 0.18, 0.024]]) poner(g, geoEstrella(), plano('#fff3b0'), { p: [x, y, z], s, r: [-0.5, 0, x * 3], borde: 0, sombra: false });
  },
  coronaGalleta(g, T) {
    const c = eje(g, [0, T.gato ? 0.05 : 0.02, 0], [-0.04, 0, 0]);
    // Cojín de terciopelo por dentro y aro de oro.
    poner(c, molde('cojin', () => tornear([[0.3, 0.05, '#a81f3d'], [0.3, 0.14, '#c42a4d'], [0.25, 0.215, '#d63a5e'], [0.14, 0.25, '#d63a5e'], [0, 0.235, '#a81f3d']], { lados: 32, mover: (v, a, i) => { if (i > 0 && i < 4) { const q = 1 - 0.07 * Math.abs(Math.cos(a * 3)) ** 6; v.x *= q; v.z *= q; } } })), null, { borde: 0 });
    poner(c, molde('aro-real', () => tornear([[0.315, -0.02, ORO], [0.345, -0.025, '#ffe39a'], [0.36, 0.0, ORO], [0.345, 0.025, ORO], [0.338, 0.03, '#d99a4e'], [0.338, 0.085, '#e2a95e'], [0.346, 0.09, ORO], [0.352, 0.105, '#ffe39a'], [0.34, 0.12, ORO], [0.31, 0.12, ORO]], { lados: 40 })), null, { borde: 0.012 });
    const galleta = molde('galleta-real', () => inflar((a) => 1 - 0.035 * Math.abs(Math.sin(a * 6)), { n: 24, alto: 0.24, anillos: [[1, 0], [0.92, 0.85], [0.5, 1]], pintar: (k) => (k > 0.95 ? '#b9773a' : k > 0.6 ? '#d99a4e' : '#efbf7a') }));
    const gomas = ['#ff4f7d', '#35c9b4', '#ffb52e', '#4aa3e8'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 2, grande = i === 0, s = grande ? 0.125 : 0.092;
      const e = eje(c, [Math.cos(a) * 0.335, 0.12 + s * 0.8, Math.sin(a) * 0.335], [0, Math.PI / 2 - a, 0]);
      const t = eje(e, [0, 0, 0], [0.14, 0, 0]);
      poner(t, galleta, null, { s, borde: 0.09 });
      for (const [x, y] of [[-0.4, 0.35], [0.35, 0.45], [0.05, -0.1], [-0.45, -0.35], [0.45, -0.4]]) pieza(t, GEO.octa(), toon('#5a2f18'), { p: [x * s, y * s, s * 0.24], s: s * 0.15, borde: 0, sombra: false });
      if (grande) poner(t, geoEstrella(), oro(0.6), { p: [0, 0, s * 0.3], s: [0.062, 0.062, 0.05], borde: 0.1, sombra: false });
      pieza(t, GEO.esferaBaja(), oro(0.5), { p: [0, s + 0.012, 0], s: 0.024, borde: 0.006, sombra: false });
      const b = a + Math.PI / 8;
      pieza(c, GEO.octa(), luce(gomas[i % 4], { brillo: 0.45 }), { p: [Math.cos(b) * 0.352, 0.058, Math.sin(b) * 0.352], s: [0.034, 0.034, 0.034], r: [0, -b, 0], borde: 0.007, sombra: false });
    }
    for (const k of [0, 1]) tubo(c, [0.32, 0.26, 0.13, 0, -0.13, -0.26, -0.32].map((x) => { const y = 0.1 + Math.sqrt(Math.max(0, 1 - (x / 0.33) ** 2)) * 0.235; return k ? [x, y, 0] : [0, y, x]; }), 0.02, oro(), { tramos: 18, borde: 0.007 });
    pieza(c, GEO.esferaBaja(), oro(0.6), { p: [0, 0.375, 0], s: 0.05, borde: 0.009 });
    poner(c, geoCorazon(), luce('#ff4f7d', { brillo: 0.4 }), { p: [0, 0.465, 0], s: 0.062, r: [-0.45, 0, 0], borde: 0.1 });
  },
  liston(g) {
    const e = eje(g, [0, 0.03, -0.02], [-0.55, 0, 0]);
    e.scale.setScalar(1.35);
    lazo(e, '#ff5d8f', '#ffd3e0', 0.24);
    for (const l of [-1, 1]) poner(e, laminar(3, 6, 0.018, (u, v) => [l * (0.03 + v * 0.13) + (u - 0.5) * (0.07 + v * 0.04), -v * 0.16 + (u - 0.5) * l * 0.03, -0.02 - v * 0.05], () => '#e0446f'), null, { borde: 0.01 });
  },
  brujula(g) {
    poner(g, molde('brujula', () => tornear([[0.29, 0.02, '#a8713d'], [0.42, 0.04, '#a8713d'], [0.46, 0.055, '#e2b678'], [0.42, 0.07, '#c98d52'], [0.31, 0.06, '#c98d52'], [0.295, 0.07, '#127a74'], [0.29, 0.13, '#127a74'], [0.285, 0.135, '#c98d52'], [0.265, 0.24, '#c98d52'], [0.21, 0.305, '#d9a066'], [0.1, 0.29, '#c98d52'], [0, 0.275, '#c98d52']], { lados: 36, mover: alaCorta(0.33, 0.9, 6) })), null, { borde: 0.016 });
    pieza(g, GEO.cilindro(), oro(), { p: [0.03, 0.1, 0.31], s: [0.075, 0.03, 0.075], r: [Math.PI / 2 - 0.12, 0, 0], borde: 0.011 });
    pieza(g, GEO.disco(), luce('#fffdf0', { brillo: 0.2 }), { p: [0.03, 0.102, 0.328], s: 0.056, r: [-0.12, 0, 0], borde: 0, sombra: false });
    pieza(g, GEO.octa(), plano('#e0354b'), { p: [0.03, 0.102, 0.334], s: [0.014, 0.05, 0.008], r: [-0.12, 0, -0.6], borde: 0, sombra: false });
    for (const [l, c, r] of [[0.34, '#ff5d8f', -0.5], [0.26, '#ffb52e', -0.8]]) pieza(g, GEO.esferaBaja(), toon(c), { p: [-0.3 - (r + 0.5) * 0.1, 0.1 + l * 0.5, -0.05], s: [0.05, l * 0.52, 0.02], r: [-0.35, 0, -r * 0.7], borde: 0.012 });
  },
};

/** Moño de dos lazadas con su nudo; mira a +z. */
function lazo(e, color, puntos, ancho) {
  const hondo = tono(color, 0.72);
  const G = molde(`lazo-${color}`, () => {
    const F = moldear('lazada', [{ p: [0.55, 0, 0], s: [0.5, 0.36, 0.2] }, { p: [0.86, 0.17, 0], s: [0.22, 0.24, 0.17], k: 0.15 }, { p: [0.86, -0.17, 0], s: [0.22, 0.24, 0.17], k: 0.15 }, { p: [0.62, 0, 0.24], s: [0.3, 0.1, 0.13], quita: true, k: 0.1 }], color, color, [{ p: [0.1, 0, 0], s: [0.32, 0.3, 0.4], c: hondo, b: 0.6 }], { paso: 0.075, grosor: 0.05, burdo: 1.3 });
    return F;
  });
  for (const l of [-1, 1]) {
    figura(e, G, { s: [ancho * l, ancho, ancho], r: [0, -l * 0.18, l * 0.1] });
    if (puntos) for (const [x, y] of [[0.42, 0.2], [0.74, 0.3], [0.74, -0.28], [0.44, -0.2], [0.98, 0.04]]) pieza(e, GEO.esferaBaja(), toon(puntos), { p: [l * x * ancho, (y + x * 0.1) * ancho, 0.16 * ancho + x * ancho * 0.16], s: [0.075 * ancho, 0.075 * ancho, 0.05 * ancho], borde: 0, sombra: false });
  }
  pieza(e, GEO.esferaBaja(), toon(hondo), { p: [0, 0, 0.04], s: [ancho * 0.2, ancho * 0.24, ancho * 0.2], borde: 0.01 });
}

// ───────────────────────────── Lentes ───────────────────────────────────────

const ovalo = (rx, ry, n = 18, f = null) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, q = f ? f(a) : 1; return [Math.cos(a) * rx * q, Math.sin(a) * ry * q]; });
/** Un par de lentes: `pts` es el contorno del ojo derecho (x hacia afuera). */
function armazon(cabeza, T, pts, { color, aroR = 0.014, cristal = null, opaco = 0.3, sube = 0, patas = true, puente = 0.02, brillo = 0, fuera = null, cadaLado = null }) {
  const [ox, oy, oz] = T.ojo, k = T.lente, mat = toon(color, brillo ? { brillo, emisivo: tono(color, 0.8) } : {});
  const g = eje(cabeza, [0, oy + sube * k, oz], [-0.08, 0, 0]);
  const filo = Math.max(...pts.map((p) => p[0])), dentro = Math.min(...pts.map((p) => p[0]));
  for (const l of [-1, 1]) {
    const e = eje(g, [l * ox, 0, 0], [0, l * 0.12, 0]);
    const P3 = pts.map(([x, y]) => [x * l * k, y * k, 0]);
    tubo(e, P3, aroR * k, mat, { cerrado: true, tramos: pts.length * 2, borde: 0.007, caras: 6 });
    const c = Array.isArray(cristal) ? cristal[l < 0 ? 0 : 1] : cristal;
    if (c) {
      const F = new THREE.Shape(P3.map(([x, y]) => new THREE.Vector2(x, y))), geo = new THREE.ShapeGeometry(F, 1);
      geo.userData.propia = true;
      pieza(e, geo, plano(c, opaco), { p: [0, 0, -0.004], borde: 0, sombra: false });
      // Reflejo en diagonal: dice «vidrio» sin tapar la mirada.
      pieza(e, GEO.caja(), plano('#ffffff', 0.55), { p: [-0.035 * k, 0.045 * k, 0.004], s: [0.055 * k, 0.012 * k, 0.002], r: [0, 0, 0.7], borde: 0, sombra: false });
    }
    cadaLado?.(e, l, k);
    if (patas) {
      const [sx, sy, sz] = T.sien, ini = [l * (ox + filo * k * 0.98), 0.025 * k, -filo * 0.12 * k];
      tubo(g, [ini, [l * (ox + filo * k + 0.03), 0.035, -0.07], [l * sx, sy - oy - 0.02, sz - oz + 0.16], [l * (sx - 0.02), sy - oy - 0.02, sz - oz]], aroR * 0.85 * k, mat, { tramos: 8, borde: 0.006, caras: 5 });
    }
  }
  const px = ox + dentro * k;
  if (puente !== null) tubo(g, [[-px, puente * k, 0.002], [0, (puente + 0.016) * k, 0.014], [px, puente * k, 0.002]], aroR * 0.95 * k, mat, { tramos: 6, borde: 0.006, caras: 5 });
  fuera?.(g, ox, k);
  return g;
}
const DELINEA_CORAZON = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2 + Math.PI / 2; const R = contornoCorazon(a); return [Math.cos(a) * R * 0.148, Math.sin(a) * R * 0.148 - 0.005]; });

const LENTES = {
  lectura(c, T) {
    const media = ovalo(0.128, 0.115, 20).map(([x, y]) => [x, Math.min(0.012, y)]);
    armazon(c, T, media, { color: '#b3402f', aroR: 0.013, cristal: '#d8f2ff', opaco: 0.22, sube: -0.03, puente: 0.0 });
    const [sx, sy, sz] = T.sien;
    for (const l of [-1, 1]) tubo(c, [[l * sx * 0.97, sy, sz], [l * (sx + 0.03), sy - 0.12, sz + 0.02], [l * (sx - 0.02), sy - 0.27, sz - 0.02], [l * (sx - 0.14), sy - 0.34, sz - 0.12]], 0.008, '#ffd35c', { tramos: 10, borde: 0.005, caras: 4 });
  },
  redondos(c, T) { armazon(c, T, ovalo(0.128, 0.13), { color: '#f2b93a', brillo: 0.2, aroR: 0.013, cristal: '#e9f6ff', opaco: 0.16 }); },
  sol(c, T) {
    armazon(c, T, [[-0.12, 0.09], [0, 0.108], [0.13, 0.112], [0.158, 0.075], [0.138, -0.02], [0.095, -0.092], [0, -0.11], [-0.085, -0.092], [-0.122, -0.02]], { color: '#221a26', aroR: 0.022, cristal: '#3a1c10', opaco: 0.5, puente: 0.045, cadaLado: (e, l, k) => pieza(e, GEO.esferaBaja(), oro(), { p: [l * 0.15 * k, 0.085 * k, 0.018], s: 0.012, borde: 0, sombra: false }) });
  },
  cine3d(c, T) {
    armazon(c, T, [[-0.128, 0.1], [0, 0.104], [0.13, 0.1], [0.14, 0.0], [0.13, -0.1], [0.0, -0.104], [-0.128, -0.1], [-0.134, 0]], { color: '#fdfbf4', aroR: 0.02, cristal: ['#ff2f45', '#27a8ff'], opaco: 0.42, puente: 0.04 });
  },
  corazon(c, T) { armazon(c, T, DELINEA_CORAZON, { color: '#ff3f74', brillo: 0.25, aroR: 0.021, cristal: '#ff7fae', opaco: 0.32, puente: 0.03 }); },
  estrella(c, T) {
    const pts = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2 + Math.PI / 2, t = i % 4, R = [0.172, 0.136, 0.112, 0.136][t]; return [Math.cos(a) * R, Math.sin(a) * R]; });
    armazon(c, T, pts, { color: '#ffb52e', brillo: 0.35, aroR: 0.02, cristal: '#ffe27a', opaco: 0.26, puente: 0.02 });
  },
  piloto(c, T) {
    const gota = [[-0.112, 0.085], [-0.04, 0.108], [0.06, 0.11], [0.138, 0.085], [0.155, 0.02], [0.13, -0.075], [0.06, -0.135], [-0.02, -0.125], [-0.09, -0.06], [-0.12, 0.02]];
    armazon(c, T, gota, { color: ORO, brillo: 0.4, aroR: 0.015, cristal: '#1f7a5a', opaco: 0.42, puente: 0.035, fuera: (g, ox, k) => tubo(g, [[-(ox - 0.05 * k), 0.108 * k, 0], [0, 0.118 * k, 0.012], [ox - 0.05 * k, 0.108 * k, 0]], 0.013 * k, oro(0.4), { tramos: 6, borde: 0.006, caras: 5 }) });
  },
  gala(c, T) {
    const gato = [[-0.12, 0.05], [-0.04, 0.09], [0.07, 0.112], [0.195, 0.185], [0.168, 0.06], [0.125, -0.055], [0.04, -0.11], [-0.05, -0.105], [-0.115, -0.04]];
    armazon(c, T, gato, { color: ORO, brillo: 0.5, aroR: 0.021, cristal: '#7fe8dc', opaco: 0.22, puente: 0.03, cadaLado: (e, l, k) => {
      [[-0.075, 0.074, 0.013], [-0.01, 0.098, 0.015], [0.055, 0.112, 0.017], [0.115, 0.14, 0.02]].forEach(([x, y, s], i) => pieza(e, GEO.octa(), luce(i % 2 ? '#ff4f7d' : '#1fd0c0', { brillo: 0.6 }), { p: [l * x * k, y * k, 0.02], s: s * k, borde: 0.004, sombra: false }));
      poner(e, geoEstrella(), luce('#fff3b0', { brillo: 0.8, emisivo: '#ffc21a' }), { p: [l * 0.2 * k, 0.195 * k, 0.012], s: 0.044 * k, r: [0, 0, l * 0.3], borde: 0.12, sombra: false });
    } });
  },
};

// ───────────────────────────── Cuello ───────────────────────────────────────

/** Mascada con nudo y dos puntas que vuelan atrás: la de siempre del detective. */
export function mascada(cuerpo, P, color, { y = 0.63, z = 0.14, r = 0.27, puntas = true, inclina = -0.42, sale = 0.02 } = {}) {
  const claro = toon(color), hondo = toon(tono(color, 0.72));
  for (const [dy, k, m] of [[0, 1, claro], [-0.06, 1.05, hondo]]) pieza(cuerpo, GEO.toro(), m, { p: [0, y + dy, z], s: [r * k, r * k, 0.34], r: [Math.PI / 2 + inclina, 0, 0], borde: 0.012 });
  babero(cuerpo, [0, y - r * 0.4 - 0.015, z + r * 0.9 + sale], r * 0.62, 0.22, (u, v) => (v > 0.8 || Math.abs(u - 0.5) > 0.42 ? tono(color, 0.72) : color));
  if (!puntas) return;
  const e = eje(cuerpo, [0.1, y + 0.12, z - r + 0.02]);
  P.extra.bufanda = e;
  pieza(e, GEO.esferaBaja(), hondo, { p: [0, 0.0, 0.0], s: [0.07, 0.055, 0.06], borde: 0.011 });
  for (const [x, l, g] of [[0.05, 0.36, 0.32], [-0.06, 0.29, -0.16]]) puntaTela(e, [x, 0, 0], l, 0.115, g, (u, v) => (v > 0.84 ? tono(color, 0.72) : color));
}
/**
 * Plancha un modelo antes de compactarlo: saca las piezas de los grupos que nunca
 * se mueven y las deja directo en la parte que sí se anima. Sin esto, cada flor
 * de una corona se dibujaría por separado.
 */
export function planchar(raiz) {
  const P = raiz.userData.partes, ojos = P.ojos.flatMap((o) => [o, ...['abierto', 'bola', 'feliz', 'apretado', 'parpado'].map((k) => o.userData[k])]);
  const vivos = new Set([raiz, P.cuerpo, P.cabeza, P.orejaI, P.orejaD, P.lengua, P.boca, ...P.patas, ...P.cola, ...P.cejas, ...P.hilos, ...ojos, ...Object.values(P.extra).flat()]);
  const mallas = [];
  raiz.traverse((n) => { if (n.isMesh && !n.parent.isMesh && !vivos.has(n)) mallas.push(n); });
  for (const m of mallas) {
    let g = m.parent;
    if (vivos.has(g)) continue;
    m.updateMatrix();
    while (!vivos.has(g)) { g.updateMatrix(); m.matrix.premultiply(g.matrix); g = g.parent; }
    m.matrixAutoUpdate = false;
    g.add(m);
  }
  return raiz;
}

/** Punta de tela que ondea hacia atrás. */
function puntaTela(padre, p, largo, ancho, giro, tinte, tramos = 8) {
  poner(padre, laminar(3, tramos, 0.02, (u, v) => { const w = ancho * (0.55 + v * 0.55), x = (u - 0.5) * w, z = -v * largo; return [p[0] + x * Math.cos(giro) - Math.sin(giro) * v * largo, p[1] + Math.sin(v * 5.2) * 0.035 + (u - 0.5) * 0.02, p[2] + z - (Math.abs(u - 0.5) < 0.2 && v > 0.95 ? -0.03 : 0)]; }, (u, v) => tinte(u, v)), null, { borde: 0.011 });
}
/** Triángulo de tela bajo la barbilla. */
function babero(cuerpo, p, ancho, largo, tinte, inclina = -0.32) {
  return poner(cuerpo, laminar(8, 6, 0.022, (u, v) => { const w = ancho * (1 - v * 0.94), x = (u - 0.5) * 2 * w; return [x, -v * largo + Math.abs(u - 0.5) * 0.02, -x * x * 1.6 + 0.012 * Math.sin(u * 9) * (1 - v)]; }, tinte), null, { p, r: [inclina, 0, 0], borde: 0.012 });
}

const CUELLOS = {
  paliacate(cuerpo, P, T) {
    const [, y, z] = T.cuello, R = T.aro;
    for (const [dy, k, c] of [[0, 1, '#d92a3f'], [-0.055, 1.04, '#a01a2c']]) pieza(cuerpo, GEO.toro(), toon(c), { p: [0, y + dy, z], s: [R * k, R * k, 0.34], r: [Math.PI / 2 - 0.42, 0, 0], borde: 0.012 });
    const b = babero(cuerpo, [0, y - R * 0.4, z + R * 0.9 + (T.gato ? 0.06 : 0.02)], R * 0.84, 0.29 * T.k, (u, v) => (v > 0.8 || u < 0.1 || u > 0.9 ? '#fff3e6' : '#d92a3f'));
    for (const [x, h] of [[-0.12, 0.05], [0, 0.045], [0.12, 0.05], [-0.06, 0.115], [0.06, 0.115], [0, 0.18]]) flor(b, 'margarita', '#ffffff', { p: [x * T.k, -h * T.k, 0.016 - x * x * 1.6], r: [Math.PI / 2, 0, 0], s: 0.03, borde: 0 });
    const e = eje(cuerpo, [0, y + 0.13, z - R + 0.02]);
    P.extra.bufanda = e;
    pieza(e, GEO.esferaBaja(), toon('#a01a2c'), { s: [0.06, 0.05, 0.05], borde: 0.01 });
    for (const l of [-1, 1]) puntaTela(e, [l * 0.03, 0, 0], 0.18, 0.1, l * 0.6, (u, v) => (v > 0.75 ? '#fff3e6' : '#d92a3f'));
  },
  mono(cuerpo, P, T) {
    const [, y, z] = T.cuello, R = T.aro;
    pieza(cuerpo, GEO.toro(), toon('#1f3f86'), { p: [0, y, z], s: [R, R, 0.24], r: [Math.PI / 2 - 0.42, 0, 0], borde: 0.012 });
    lazo(eje(cuerpo, [T.pecho[0], T.pecho[1] + 0.035, T.pecho[2] + 0.015], [-0.35, 0, 0]), '#2f62c8', '#ffffff', 0.2 * T.k);
  },
  corbata(cuerpo, P, T) {
    const [, y, z] = T.cuello, R = T.aro;
    poner(cuerpo, molde('cuello-camisa', () => tornear([[1.0, -0.13, '#e2e6ee'], [1.06, -0.1, '#ffffff'], [1.0, 0.1, '#ffffff'], [0.92, 0.12, '#e2e6ee']], { lados: 28 })), null, { p: [0, y, z], s: [R, R, R], r: [0.42, 0, 0], borde: 0.04 });
    const e = eje(cuerpo, [0, T.pecho[1] + 0.07, T.pecho[2] - 0.005], [-0.12, 0, 0]);
    for (const l of [-1, 1]) poner(e, laminar(3, 3, 0.02, (u, v) => [l * (0.02 + u * 0.15), 0.05 - v * (0.13 - u * 0.05) + u * 0.02, -u * 0.06], () => '#ffffff'), null, { borde: 0.01 });
    pieza(e, GEO.esferaBaja(), toon('#8e1f3a'), { p: [0, 0, 0.02], s: [0.055, 0.045, 0.035], borde: 0.01 });
    poner(e, laminar(4, 9, 0.026, (u, v) => { const w = v < 0.82 ? 0.05 + v * 0.075 : 0.112 * (1 - (v - 0.82) / 0.185); return [(u - 0.5) * 2 * w, -0.02 - v * 0.29, 0.02 + Math.sin(v * 2.4) * 0.03 - (u - 0.5) ** 2 * 0.05]; }, (u, v) => (Math.floor((v * 9 + u * 1.6) % 3) === 1 ? ORO : '#c2304f')), null, { borde: 0.011 });
  },
  cascabel(cuerpo, P, T) {
    const [, y, z] = T.cuello, R = T.aro;
    poner(cuerpo, molde('collar-cuero', () => tornear([[0.96, -0.11, '#a81f3d'], [1.08, -0.1, '#ff5d78'], [1.1, 0, '#e2354f'], [1.08, 0.1, '#ff5d78'], [0.96, 0.11, '#a81f3d']], { lados: 32 })), null, { p: [0, y - 0.01, z], s: [R, R, R], r: [0.42, 0, 0], borde: 0.036 });
    for (let i = 0; i < 9; i++) { const a = Math.PI * (1.05 + (i / 8) * 0.9); const e = eje(cuerpo, [0, y - 0.01, z], [0.42, 0, 0]); poner(e, geoEstrella(), oro(), { p: [Math.cos(a) * R * 1.1, 0, Math.sin(a) * R * 1.1], r: [0, Math.PI / 2 - a, 0], s: [0.03, 0.03, 0.02], borde: 0, sombra: false }); }
    const e = eje(cuerpo, [T.pecho[0], T.pecho[1] + 0.0, T.pecho[2] + 0.025]);
    pieza(e, GEO.toroBajo(), oro(), { p: [0, 0.1, -0.01], s: [0.03, 0.03, 0.1], borde: 0.006 });
    pieza(e, GEO.esfera(), oro(0.45), { s: 0.1 * T.k + 0.005, borde: 0.012 });
    pieza(e, GEO.toroFino(), toon('#c98a12'), { s: [0.104 * T.k + 0.005, 0.104 * T.k + 0.005, 0.12], r: [Math.PI / 2, 0, 0], borde: 0, sombra: false });
    pieza(e, GEO.esferaBaja(), plano('#3a1c10'), { p: [0, -0.045 * T.k, 0.082 * T.k], s: [0.02, 0.02, 0.016], borde: 0, sombra: false });
    pieza(e, GEO.caja(), plano('#3a1c10'), { p: [0, -0.075 * T.k, 0.066 * T.k], s: [0.012, 0.05, 0.02], r: [0.7, 0, 0], borde: 0, sombra: false });
    pieza(e, GEO.esferaBaja(), plano('#fffbe0'), { p: [-0.035, 0.04, 0.078 * T.k], s: [0.02, 0.015, 0.012], borde: 0, sombra: false });
  },
  rayas(cuerpo, P, T) {
    const [, y, z] = T.cuello, R = T.aro, c = ['#d9276f', '#ffb52e', '#127a74', '#fff6e6'];
    const G = (giro) => molde(`bufanda-${giro}`, () => { const q = new THREE.TorusGeometry(1, 0.25, 8, 40); return pintarVertices(q, (x, yy) => c[Math.floor(((Math.atan2(yy, x) + Math.PI) / (Math.PI * 2)) * 16 + giro) % 4]); });
    poner(cuerpo, G(0), null, { p: [0, y - 0.03, z], s: [R * 1.05, R * 1.05, 0.38], r: [Math.PI / 2 - 0.42, 0, 0], borde: 0.035 });
    poner(cuerpo, G(2), null, { p: [0, y + 0.055, z - 0.01], s: [R * 0.94, R * 0.94, 0.34], r: [Math.PI / 2 - 0.36, 0.06, 0], borde: 0.035 });
    const e = eje(cuerpo, [0.12, y + 0.15, z - R + 0.0]);
    P.extra.bufanda = e;
    const franja = (u, v) => (v > 0.93 ? '#fff6e6' : c[Math.floor(v * 9) % 4]);
    puntaTela(e, [0.03, 0, 0], 0.6 * T.k, 0.15, 0.34, franja, 20);
    puntaTela(e, [-0.05, 0.02, 0], 0.42 * T.k, 0.14, -0.12, franja, 18);
    // Punta al frente, sobre el pecho.
    poner(cuerpo, laminar(3, 18, 0.024, (u, v) => [(u - 0.5) * 0.15 + 0.07 + v * 0.03, -v * 0.27, Math.sin(v * 2.6) * 0.03], franja), null, { p: [0, T.pecho[1] + 0.06, T.pecho[2]], borde: 0.011 });
  },
  collarFlores(cuerpo, P, T) {
    const [, y, z] = T.cuello, R = T.aro * 1.06, e = eje(cuerpo, [0, y - 0.02, z], [0.42, 0, 0]);
    pieza(e, GEO.toro(), toon('#4c8f45'), { s: [R * 0.97, R * 0.97, 0.2], r: [Math.PI / 2, 0, 0], borde: 0 });
    const L = [['cempa', '#ff9a1f'], ['rosa', '#ff5d8f'], ['margarita', '#ffffff'], ['cempa', '#ffc02e'], ['bugambilia', '#e0357f']];
    for (let i = 0; i < 15; i++) { const a = (i / 15) * Math.PI * 2 + Math.PI / 2, [t, c] = L[i % 5]; flor(e, t, c, { p: [Math.cos(a) * (R + 0.025), 0.02, Math.sin(a) * (R + 0.025)], r: [Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0], s: 0.078 }); }
    flor(cuerpo, 'cempa', '#ff9a1f', { p: [0, T.pecho[1] - 0.005, T.pecho[2]], r: [1.05, 0, 0], s: 0.105 });
  },
  medalla(cuerpo, P, T) {
    const [, y, z] = T.cuello, R = T.aro * 1.05, e = eje(cuerpo, [0, y - 0.02, z], [0.42, 0, 0]);
    // Listón de tres colores y cadena de oro.
    poner(e, molde('liston-honor', () => tornear([[0.95, -0.09, '#127a74'], [1.03, -0.085, '#127a74'], [1.05, -0.03, '#127a74'], [1.05, -0.028, '#fff6e6'], [1.05, 0.028, '#fff6e6'], [1.05, 0.03, '#c42a4d'], [1.03, 0.085, '#c42a4d'], [0.95, 0.09, '#c42a4d']], { lados: 32 })), null, { s: R, borde: 0.034 });
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; pieza(e, GEO.toroBajo(), oro(), { p: [Math.cos(a) * R * 1.08, -0.05, Math.sin(a) * R * 1.08], s: [0.034, 0.026, 0.12], r: [i % 2 ? 0.9 : 0, Math.PI / 2 - a, 0], borde: 0, sombra: false }); }
    const m = eje(cuerpo, [0, T.pecho[1] - 0.045, T.pecho[2] + 0.02], [-0.22, 0, 0]);
    for (const l of [-1, 1]) poner(m, laminar(2, 3, 0.02, (u, v) => [l * (0.012 + u * 0.06 - v * 0.02), 0.17 - v * 0.12, -0.012], (u, v) => (u < 0.4 ? '#fff6e6' : l < 0 ? '#127a74' : '#c42a4d')), null, { borde: 0.009 });
    const s = 0.15 * T.k;
    poner(m, molde('medallon', () => inflar((a) => 1 - 0.1 * Math.abs(Math.sin(a * 8)), { n: 48, alto: 0.2, anillos: [[1, 0], [0.86, 1], [0.8, 0.5]], pintar: (k) => (k > 0.9 ? '#e0972a' : '#ffd766') })), null, { s, borde: 0.075 });
    poner(m, molde('galleta-oro', () => inflar(() => 1, { n: 24, alto: 0.3, pintar: (k) => (k > 0.9 ? '#b9773a' : '#efb866') })), null, { p: [0, 0, s * 0.12], s: s * 0.66, borde: 0, sombra: false });
    for (const [x, yy] of [[-0.3, 0.25], [0.28, 0.3], [0.32, -0.25], [-0.28, -0.3]]) pieza(m, GEO.octa(), toon('#6a3517'), { p: [x * s, yy * s, s * 0.27], s: s * 0.11, borde: 0, sombra: false });
    poner(m, geoEstrella(), luce('#fff3b0', { brillo: 0.7, emisivo: '#ffb81a' }), { p: [0, 0, s * 0.3], s: [s * 0.34, s * 0.34, s * 0.3], borde: 0.1, sombra: false });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + Math.PI / 2; pieza(m, GEO.octa(), luce(i % 2 ? '#1fd0c0' : '#ff4f7d', { brillo: 0.6 }), { p: [Math.cos(a) * s * 0.82, Math.sin(a) * s * 0.82, s * 0.2], s: s * 0.1, borde: 0.004, sombra: false }); }
  },
};

// ───────────────────────────── Espalda ──────────────────────────────────────

/**
 * Capa que vuela hacia atrás. Va en un eje volteado para que, cuando la
 * animación la mueve al correr, se levante en vez de hundirse en la cola.
 */
function manto(cuerpo, P, T, { largo, ancho, sube = 0.05, picos = 5, tinte, grueso = 0.024 }) {
  // Con gato la capa es más corta: la cola parada va por detrás.
  const mide = largo * (T.gato ? 0.58 : 1), y0 = T.cinta + 0.045, fuera = eje(cuerpo, [0, y0, 0.06], [0, Math.PI, 0]), mueve = eje(fuera), dentro = eje(mueve, [0, 0, 0], [0, Math.PI, 0]);
  P.extra.capa = mueve;
  poner(dentro, laminar(22, 14, grueso, (u, v) => {
    const s = u * 2 - 1, w = (0.24 + (ancho - 0.24) * Math.pow(v, 0.8)) * T.k, cae = (0.13 + 0.14 * v) * T.k;
    const onda = Math.sin(s * picos * 1.9 + v * 2) * 0.035 * v * v;
    return [Math.sin(s * 1.25) / Math.sin(1.25) * w, sube * Math.sin(v * 2.2) + 0.02 - cae * s * s - 0.07 * v * v + onda, 0.05 + s * s * 0.1 * (1 - v) - v * mide * T.k - (0.05 * Math.cos(s * picos * 1.9)) * v * v];
  }, tinte), null, { borde: 0.014 });
  return dentro;
}

const ESPALDAS = {
  chaleco(cuerpo, P, T) {
    const c = ['#2446a6', '#2f5ac8'];
    [[-0.3, 0.075], [-0.17, 0.08], [-0.03, 0.082], [0.1, 0.08]].forEach(([z, g], i) => {
      const [, y, w, h] = enTabla(T.lomo, z);
      const G = molde(`gajo-${T.gato}-${i}`, () => { const q = new THREE.TorusGeometry(1, 0.2, 8, 30); return pintarVertices(q, (x, yy, zz) => (Math.abs(zz) < 0.09 ? c[1] : c[0])); });
      poner(cuerpo, G, null, { p: [0, y + 0.005, z], s: [w * 0.95, h * 0.95, g / 0.2 * 0.95], borde: 0.03 });
    });
    const p = (z, a) => enLomo(T, a, z, 0.075);
    tubo(cuerpo, [p(-0.36, 0), p(-0.2, 0), p(-0.03, 0), p(0.13, 0)], 0.016, '#ffb52e', { tramos: 14, borde: 0.007 });
    for (const l of [-1, 1]) pieza(cuerpo, GEO.caja(), toon('#ffb52e'), { p: p(-0.17, l * 0.95), s: [0.13, 0.03, 0.09], r: [0, 0, -l * 0.95], borde: 0.012 });
    poner(cuerpo, geoEstrella(), toon('#ffffff'), { p: p(-0.1, 0.5), r: [-1.2, 0.0, -0.5], s: [0.07, 0.07, 0.03], borde: 0, sombra: false });
  },
  mochila(cuerpo, P, T) {
    const lona = '#2f8a5f', tapa = '#e2873a', cuero = '#7a4a2a';
    const e = eje(cuerpo, [0, 0.8, -0.24], [0.06, 0, 0]);
    e.scale.set(0.9, 0.9, 0.8);
    figura(e, moldear('mochila', [{ p: [0, 0.06, 0], s: [0.24, 0.17, 0.19] }, { p: [0, -0.02, 0], s: [0.25, 0.12, 0.2], k: 0.08 }, { p: [0.22, -0.01, 0], s: [0.09, 0.1, 0.12], par: true, k: 0.02 }, { p: [0, 0.0, -0.19], s: [0.15, 0.1, 0.07], k: 0.02 }], 'm', lona, [{ p: [0, 0.21, 0.02], s: [0.3, 0.13, 0.26], c: tapa, b: 0.05 }, { p: [0, -0.14, 0], s: [0.4, 0.06, 0.3], c: tono(lona, 0.7), b: 0.4 }], { paso: 0.03 }));
    // Cobija enrollada arriba, correas y bolsita.
    pieza(e, GEO.cilindro(), toon('#d9276f'), { p: [0, 0.265, 0.02], s: [0.08, 0.44, 0.08], r: [0, 0, Math.PI / 2], borde: 0.013 });
    for (const x of [-1, 1]) {
      pieza(e, GEO.cilindro(), toon('#ffd35c'), { p: [x * 0.15, 0.265, 0.02], s: [0.083, 0.035, 0.083], r: [0, 0, Math.PI / 2], borde: 0, sombra: false });
      pieza(e, GEO.cilindro(), toon('#ff8fb1'), { p: [x * 0.221, 0.265, 0.02], s: [0.05, 0.004, 0.05], r: [0, 0, Math.PI / 2], borde: 0, sombra: false });
      tubo(e, [[x * 0.1, 0.225, 0.13], [x * 0.1, 0.14, 0.21], [x * 0.1, 0.02, 0.2]], 0.017, cuero, { tramos: 8, borde: 0.007 });
      tubo(cuerpo, [[x * 0.13, 0.85, 0.02], [x * 0.24, 0.7, 0.24], [x * 0.33, 0.5, 0.24], [x * 0.345, 0.38, 0.05], [x * 0.27, 0.6, -0.16], [x * 0.2, 0.74, -0.22]], 0.024, cuero, { tramos: 18, borde: 0.009 });
      tubo(e, [[x * 0.1, 0.225, -0.1], [x * 0.1, 0.15, -0.215], [x * 0.1, 0.05, -0.25]], 0.015, cuero, { tramos: 8, borde: 0.007 });
      pieza(e, GEO.esferaBaja(), oro(), { p: [x * 0.1, 0.05, -0.262], s: 0.022, borde: 0.006 });
    }
    // Banderín de Villa Pug.
    pieza(e, GEO.cilindroBajo(), toon('#a8713d'), { p: [0.24, 0.27, -0.09], s: [0.011, 0.36, 0.011], borde: 0.006 });
    poner(e, laminar(5, 3, 0.014, (u, v) => [0.24 + u * 0.17, 0.43 - v * 0.11 * (1 - u * 0.85) - u * 0.045, -0.09 + Math.sin(u * 5) * 0.014], () => '#ffb52e'), null, { borde: 0.009 });
  },
  capaHeroe(cuerpo, P, T) {
    const d = manto(cuerpo, P, T, { largo: 0.8, ancho: 0.5, tinte: (u, v, reves) => (reves ? '#ffb52e' : v > 0.93 || u < 0.03 || u > 0.97 ? '#ffb52e' : mezcla('#ff3b4e', '#c01f3c', v)) });
    poner(d, geoEstrella(), luce('#ffd84a', { brillo: 0.25, emisivo: '#e08a10' }), { p: [0, 0.088, (T.gato ? -0.25 : -0.4) * T.k], r: [-Math.PI / 2, 0, Math.PI], s: [T.gato ? 0.1 : 0.14, T.gato ? 0.1 : 0.14, 0.06], borde: 0.07, sombra: false });
    broches(cuerpo, T, '#ff3b4e');
  },
  capaReal(cuerpo, P, T) {
    const armi = (u, v) => ((Math.round(u * 22) * 7 + Math.round(v * 14) * 5) % 6 === 0 ? '#3a2a36' : '#fffaf0');
    const orla = (u, v) => v > 0.86 || u < 0.05 || u > 0.95;
    const d = manto(cuerpo, P, T, { largo: 0.98, ancho: 0.6, sube: 0.07, picos: 4, grueso: 0.036, tinte: (u, v, reves) => (reves ? '#ffcf5c' : orla(u, v) ? armi(u, v) : v > 0.78 || u < 0.1 || u > 0.9 ? ORO : mezcla('#e2246a', '#8e1248', v * 0.8)) });
    // Galletas de oro bordadas.
    for (const [x, z, s] of T.gato ? [[0, -0.27, 0.085], [-0.17, -0.34, 0.05], [0.17, -0.34, 0.05]] : [[0, -0.3, 0.105], [-0.2, -0.48, 0.07], [0.2, -0.48, 0.07], [0, -0.62, 0.075]]) poner(d, geoEstrella(), oro(0.5), { p: [x * T.k, 0.09 - x * x * 1.6 + (z < -0.5 ? -0.005 : 0.012), z * T.k], r: [-Math.PI / 2 + (z < -0.55 ? 0.05 : 0), -x * 0.9, Math.PI], s: [s * T.k, s * T.k, 0.055], borde: 0.07, sombra: false });
    // Cuello esponjoso de peluche.
    const [, y, z] = T.cuello, R = T.aro, e = eje(cuerpo, [0, y + 0.035, z - 0.01], [0.4, 0, 0]);
    figura(e, moldear(`peluche-${T.gato}`, aro(13, R * 1.03, (x, zz, a) => ({ p: [x, Math.sin(a * 3) * 0.012, zz], s: [0.1 * T.k, 0.082 * T.k, 0.1 * T.k], k: 0.035 })), 'p', '#fffaf0', aro(9, R * 1.12, (x, zz, a, i) => ({ p: [x, 0.045 - (i % 2) * 0.05, zz], s: [0.022, 0.034, 0.022], c: '#3a2a36', b: 0.3 })), { paso: 0.032 }));
    broches(cuerpo, T, '#1fd0c0', true);
  },
  sarape(cuerpo, P, T) {
    const c = ['#d9276f', '#ff7a2e', '#ffc52e', '#fff6e6', '#2fa89e', '#2446a6', '#fff6e6', '#ffc52e', '#ff7a2e', '#d9276f', '#1d1526', '#d9276f'];
    const [z0, z1] = T.gato ? [0.11, -0.36] : [0.12, -0.4], abre = 1.72;
    const rombo = (u, v) => Math.abs(u - 0.5) * 4.2 + Math.abs(v - 0.5) * 3.1;
    const forma = (u, v) => enLomo(T, (u - 0.5) * 2 * abre * (1 - 0.05 * Math.sin(v * Math.PI)), z0 + (z1 - z0) * v, 0.034 + 0.015 * Math.sin(v * 14) * Math.abs(u - 0.5) + 0.03 * Math.abs(u - 0.5) ** 2);
    const tinte = (u, v) => { const r = rombo(u, v); return r < 0.34 ? '#fff6e6' : r < 0.7 ? '#1d1526' : r < 1.05 ? '#ffc52e' : r < 1.35 ? '#d9276f' : c[Math.floor(v * 11.99)]; };
    poner(cuerpo, molde(`sarape-${T.gato}`, () => laminar(36, 24, 0.026, forma, tinte)), null, { borde: 0.014 });
    // Fleco en las dos caídas.
    for (const u of [0, 1]) for (let i = 0; i < 12; i++) { const [x, y, z] = forma(u, (i + 0.5) / 12); pieza(cuerpo, GEO.conoBajo(), toon(i % 2 ? '#fff6e6' : '#ffc52e'), { p: [x, y - 0.035, z], s: [0.016, 0.09, 0.016], r: [Math.PI, 0, 0], borde: 0.006, sombra: false }); }
  },
  alas(cuerpo, P, T) {
    const raizY = T.cinta + 0.01, k = T.k;
    const ejes = [-1, 1].map((l) => { const e = eje(cuerpo, [l * 0.05, raizY, -0.08], [0, 0, l * 0.62]); e.userData.l = l; return e; });
    const contorno = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal').getPoints(36).map((q) => [q.x, q.z]);
    // Ala: placa oscura con celdas naranjas encimadas por los dos lados.
    const placa = (pts, alto, d = 0) => { if (pts.reduce((t, [x, z], i) => { const [q, w] = pts[(i + 1) % pts.length]; return t + x * w - q * z; }, 0) < 0) pts.reverse(); const n = pts.length, cx = pts.reduce((s, q) => s + q[0], 0) / n, cz = pts.reduce((s, q) => s + q[1], 0) / n, pos = [], ind = []; for (const y of [d + alto, d - alto]) { pts.forEach(([x, z]) => pos.push(x, y, z)); pos.push(cx, y, cz); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; ind.push(i, n, j, n + 1 + i, n + 1 + j, 2 * n + 1, i, j, n + 1 + i, j, n + 1 + j, n + 1 + i); } return malla(pos, ind); };
    const ARRIBA = [[0, 0.03], [0.2, 0.2], [0.46, 0.37], [0.62, 0.34], [0.6, 0.18], [0.5, 0.02], [0.3, -0.08], [0.05, -0.06]], ABAJO = [[0, -0.02], [0.26, -0.06], [0.45, -0.15], [0.47, -0.32], [0.33, -0.44], [0.17, -0.36], [0.04, -0.14]];
    const CELDAS = [[[0.07, 0.05], [0.22, 0.16], [0.34, 0.22], [0.3, 0.1], [0.12, 0.02]], [[0.25, 0.155], [0.42, 0.28], [0.51, 0.28], [0.42, 0.14], [0.34, 0.08]], [[0.13, -0.01], [0.32, 0.06], [0.46, 0.11], [0.45, 0.03], [0.29, -0.045], [0.1, -0.035]], [[0.08, -0.07], [0.24, -0.09], [0.26, -0.2], [0.18, -0.24], [0.07, -0.13]], [[0.28, -0.1], [0.4, -0.16], [0.39, -0.26], [0.3, -0.24]], [[0.2, -0.27], [0.29, -0.26], [0.36, -0.29], [0.3, -0.38], [0.2, -0.32]]];
    ejes.forEach((e, i) => {
      const l = i ? 1 : -1, g = eje(e); g.scale.set(l * k * 1.12, k * 1.12, k * 1.12);
      for (const pts of [ARRIBA, ABAJO]) poner(g, placa(contorno(pts), 0.012), '#2a1a22', { borde: 0.01 });
      CELDAS.forEach((pts, n) => poner(g, placa(contorno(pts), 0.023), luce(['#ff8a1f', '#ffab2e', '#ff7a14', '#ff9a2a', '#ffab2e', '#ff7a14'][n], { brillo: 0.22 }), { borde: 0, sombra: false }));
      for (const [x, z] of [[0.565, 0.3], [0.585, 0.24], [0.56, 0.18], [0.53, 0.11], [0.5, 0.345], [0.445, -0.2], [0.445, -0.28], [0.41, -0.35], [0.34, -0.405]]) pieza(g, GEO.esferaBaja(), luce('#fffaf0', { brillo: 0.3 }), { p: [x, 0, z], s: [0.017, 0.027, 0.017], borde: 0, sombra: false });
    });
    // El broche queda suelto: al dibujarse mueve las alas, sin que nadie más lo atienda.
    P.extra.alas = ejes;
    const broche = pieza(cuerpo, GEO.esferaBaja(), oro(), { p: [0, raizY + 0.01, -0.08], s: [0.07, 0.05, 0.1], borde: 0.011 });
    P.extra.broche = broche;
    broche.onBeforeRender = () => { const t = performance.now() / 1000, a = 0.2 * Math.sin(t * 3.1) + 0.1 * Math.sin(t * 7.3) * Math.max(0, Math.sin(t * 0.8)); for (const e of ejes) e.rotation.z = e.userData.l * (0.62 + a); };
    for (const l of [-1, 1]) tubo(cuerpo, [[l * 0.05, raizY, -0.05], enLomo(T, l * 0.9, 0.06, 0.02), enLomo(T, l * 1.6, 0.12, 0.02), enLomo(T, l * 2.3, 0.1, 0.02), enLomo(T, l * 3.1, 0.06, 0.02)], 0.016, '#2a1a22', { tramos: 14, borde: 0.006 });
  },
  carrete(cuerpo, P, T) {
    const y = T.cinta + 0.12, e = eje(cuerpo, [0, y, -0.13]);
    pieza(e, GEO.esfera(), toon('#ff5d8f'), { s: 0.2, borde: 0.015 });
    [['#ff8fb1', 0.4, 0.2], ['#e0446f', 1.2, 0.9], ['#ffb3c8', 0.9, 2.1], ['#ff8fb1', 1.7, 1.4], ['#e0446f', 0.1, 2.7]].forEach(([c, a, b]) => pieza(e, GEO.toroFino(), toon(c), { s: [0.199, 0.199, 0.36], r: [a, b, 0], borde: 0, sombra: false }));
    for (const l of [-1, 1]) {
      pieza(e, GEO.cilindroBajo(), luce('#f0f4ff', { brillo: 0.35 }), { p: [0, 0.06, -0.02], s: [0.017, 0.72, 0.017], r: [0.15, 0, l * 0.75], borde: 0.008 });
      pieza(e, GEO.esferaBaja(), toon(l > 0 ? '#ffb52e' : '#2fa89e'), { p: [-l * 0.255, 0.33, 0.035], s: 0.05, borde: 0.01 });
      tubo(cuerpo, [[l * 0.12, T.cinta + 0.02, -0.02], enLomo(T, l * 0.95, 0.08, 0.02), enLomo(T, l * 1.7, 0.06, 0.02), enLomo(T, l * 1.3, -0.12, 0.02)], 0.018, '#8a5230', { tramos: 14, borde: 0.007 });
    }
    tubo(e, [[0.12, -0.13, -0.1], [0.2, -0.15, -0.2], [0.13, -0.1, -0.3], [0.2, -0.13, -0.38]], 0.014, '#ff5d8f', { tramos: 14, borde: 0.006 });
  },
};
/** Los dos botones que sujetan una capa a los hombros. */
function broches(cuerpo, T, gema, cadena = false) {
  const [, y, z] = T.cuello, R = T.aro, x = R * 0.72, zz = z + R * 0.72, yy = y - R * 0.2;
  for (const l of [-1, 1]) {
    pieza(cuerpo, GEO.esferaBaja(), oro(), { p: [l * x, yy, zz], s: [0.06, 0.06, 0.04], r: [0, l * 0.7, 0], borde: 0.01 });
    pieza(cuerpo, GEO.octa(), luce(gema, { brillo: 0.4 }), { p: [l * (x + 0.022), yy, zz + 0.028], s: 0.028, borde: 0, sombra: false });
  }
  if (cadena) tubo(cuerpo, [[-x, yy, zz], [-x * 0.5, yy - 0.07, zz + 0.09], [0, yy - 0.095, zz + 0.115], [x * 0.5, yy - 0.07, zz + 0.09], [x, yy, zz]], 0.016, oro(), { tramos: 16, borde: 0.006 });
}

// ───────────────────────────── Vestir ───────────────────────────────────────

/**
 * Cose una prenda sobre un personaje a medio armar (antes de `compactar`).
 * `P` son sus partes: ahí se apunta lo que se mueve con el viento.
 */
export function coserPrenda(clave, { quien, cuerpo, cabeza, P }) {
  const X = PRENDAS[clave];
  if (!X || X.nada || X.hueco === 'pelaje') return;
  carretes.clear();
  const T = quien === 'gio' ? TALLER_GATO : TALLER_PUG;
  if (X.hueco === 'sombrero') {
    const g = eje(cabeza, T.gorro, [T.tilt, 0, 0]);
    g.scale.setScalar(T.cab);
    if (clave === 'flores' && T.gato) g.scale.setScalar(0.82);
    SOMBREROS[clave](g, T);
  } else if (X.hueco === 'lentes') LENTES[clave](cabeza, T);
  else if (X.hueco === 'cuello') CUELLOS[clave](cuerpo, P, T);
  else ESPALDAS[clave](cuerpo, P, T);
}
