/**
 * Personajes y objetos de Villa Pug, hechos a mano con figuras de three.js.
 *
 * Estilo: chibi de cuento, sombreado "toon" de cuatro tonos y contorno
 * cálido (casco invertido). Nada se descarga: todo sale de esferas, conos,
 * cápsulas y toros, así que pesa cero y se puede retocar en código.
 *
 * Todos los modelos miran hacia +z y apoyan los pies en y = 0. Cada uno
 * devuelve un THREE.Group con `userData.partes` (lo que la escena anima) y
 * `userData.mats` (los materiales propios, para el destello al recibir golpe).
 */

import * as THREE from 'three';

// ───────────────────────────── Materiales ───────────────────────────────────

let rampa = null;
/**
 * Rampa pintada para MeshToonMaterial: tres tonos (sombra, media, luz) con el
 * paso entre uno y otro difuminado, como un pincel y no como un recorte.
 */
function gradiente() {
  if (!rampa) {
    const N = 128;
    const datos = new Uint8Array(N);
    const paso = (x, a, b) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
    for (let i = 0; i < N; i++) {
      const x = i / (N - 1);
      datos[i] = Math.round(72 + 78 * paso(x, 0.36, 0.52) + 72 * paso(x, 0.62, 0.74) + 33 * paso(x, 0.86, 1));
    }
    rampa = new THREE.DataTexture(datos, N, 1, THREE.RedFormat);
    rampa.minFilter = THREE.LinearFilter;
    rampa.magFilter = THREE.LinearFilter;
    rampa.generateMipmaps = false;
    rampa.needsUpdate = true;
  }
  return rampa;
}

/** Luz de borde común a todos los materiales; cada mundo le pone su color. */
export const LUZ_BORDE = { color: { value: new THREE.Color('#ffffff') }, fuerza: { value: 0.35 } };

/** Añade al material una orilla iluminada desde arriba: separa la figura del fondo. */
function conLuzDeBorde(sh) {
  sh.uniforms.colorBorde = LUZ_BORDE.color;
  sh.uniforms.fuerzaBorde = LUZ_BORDE.fuerza;
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform vec3 colorBorde;\nuniform float fuerzaBorde;')
    .replace('#include <opaque_fragment>', `
      float contraluz = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
      outgoingLight += colorBorde * fuerzaBorde * smoothstep(0.52, 0.92, contraluz) * (0.35 + 0.65 * max(normal.y, 0.0));
      #include <opaque_fragment>`);
}

/** Material toon. `brillo` > 0 lo hace emisivo (ojos hechizados, cristales). */
export function toon(color, { brillo = 0, emisivo = null, mapa = null, transparente = false } = {}) {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: gradiente(), map: mapa || null });
  m.onBeforeCompile = conLuzDeBorde;
  m.customProgramCacheKey = () => 'toon-borde';
  if (brillo) {
    m.emissive = new THREE.Color(emisivo || color);
    m.emissiveIntensity = brillo;
  }
  if (transparente) { m.transparent = true; m.depthWrite = false; }
  return m;
}

/** Material sin luz para cosas que brillan solas (ojos, magia). */
export const plano = (color, opacidad = 1) =>
  new THREE.MeshBasicMaterial({ color, transparent: opacidad < 1, opacity: opacidad, depthWrite: opacidad >= 1 });

const BORDE = new THREE.MeshBasicMaterial({ color: '#2a1b17', side: THREE.BackSide });

// ───────────────────────────── Geometrías ───────────────────────────────────

const cache = new Map();
const g = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

export const GEO = {
  esfera: () => g('esfera', () => new THREE.SphereGeometry(1, 24, 16)),
  esferaBaja: () => g('esferaBaja', () => new THREE.SphereGeometry(1, 12, 9)),
  cono: () => g('cono', () => new THREE.ConeGeometry(1, 1, 18)),
  conoBajo: () => g('conoBajo', () => new THREE.ConeGeometry(1, 1, 6)),
  cilindro: () => g('cilindro', () => new THREE.CylinderGeometry(1, 1, 1, 18)),
  cilindroBajo: () => g('cilindroBajo', () => new THREE.CylinderGeometry(1, 1, 1, 8)),
  capsula: () => g('capsula', () => new THREE.CapsuleGeometry(1, 1.4, 6, 12)),
  caja: () => g('caja', () => new THREE.BoxGeometry(1, 1, 1)),
  toro: () => g('toro', () => new THREE.TorusGeometry(1, 0.22, 10, 28)),
  toroFino: () => g('toroFino', () => new THREE.TorusGeometry(1, 0.08, 6, 32)),
  medioToro: () => g('medioToro', () => new THREE.TorusGeometry(1, 0.12, 6, 18, Math.PI)),
  colaPug: () => g('colaPug', () => new THREE.TorusGeometry(1, 0.42, 10, 20, Math.PI * 1.6)),
  octa: () => g('octa', () => new THREE.OctahedronGeometry(1, 0)),
  ico: () => g('ico', () => new THREE.IcosahedronGeometry(1, 0)),
  disco: () => g('disco', () => new THREE.CircleGeometry(1, 40)),
  anillo: () => g('anillo', () => new THREE.RingGeometry(0.82, 1, 48)),
};

/**
 * Añade una pieza a `padre`. Con `borde` > 0 le pone contorno: una copia por
 * dentro y por fuera (BackSide) un poco más grande.
 */
export function pieza(padre, geo, mat, { p = [0, 0, 0], s = 1, r = [0, 0, 0], borde = 0.028, sombra = true } = {}) {
  const sc = typeof s === 'number' ? [s, s, s] : s;
  // Una bolita chica no necesita tantas caras: nadie las ve y pesan igual.
  if (geo === GEO.esfera() && Math.max(...sc) < 0.13) geo = GEO.esferaBaja();
  const m = new THREE.Mesh(geo, mat);
  m.position.set(p[0], p[1], p[2]);
  m.scale.set(sc[0], sc[1], sc[2]);
  m.rotation.set(r[0], r[1], r[2]);
  m.castShadow = sombra;
  if (borde > 0) {
    const o = new THREE.Mesh(geo, BORDE);
    // Mismo grosor por los tres lados, aunque la pieza sea larga o plana.
    o.scale.set(...sc.map((v) => 1 + borde / Math.max(0.02, Math.abs(v))));
    o.userData.esBorde = true;
    m.add(o);
  }
  padre.add(m);
  return m;
}

/**
 * Junta todas las piezas quietas de un grupo en unas pocas mallas: miles de
 * tejas, pétalos y hojas se dibujan de un jalón y el teléfono no lo resiente.
 * Los colores lisos viajan en los vértices; lo que brilla o lleva textura
 * conserva su material.
 */
export function fusionar(grupo, { unaSombra = false } = {}) {
  grupo.updateMatrixWorld(true);
  const inversa = grupo.matrixWorld.clone().invert();
  const lotes = new Map();
  grupo.traverse((n) => {
    if (!n.isMesh) return;
    const liso = n.material.isMeshToonMaterial && !n.material.map && !n.material.transparent && !(n.material.emissive.getHex() && n.material.emissiveIntensity);
    const llano = !n.userData.esBorde && n.material.isMeshBasicMaterial && !n.material.map && !n.material.transparent;
    const clave = n.userData.esBorde ? 'borde' : llano ? 'llano' : liso ? `liso${unaSombra || n.castShadow ? 1 : 0}` : n.material.uuid;
    if (!lotes.has(clave)) lotes.set(clave, { mallas: [], material: n.material, liso: liso || llano, llano, sombra: (n.castShadow || (unaSombra && liso)) && !n.userData.esBorde, borde: !!n.userData.esBorde });
    lotes.get(clave).mallas.push(n);
  });
  const salida = new THREE.Group();
  const v = new THREE.Vector3(), mat = new THREE.Matrix4(), normal = new THREE.Matrix3();
  for (const L of lotes.values()) {
    let nv = 0, ni = 0;
    for (const m of L.mallas) { nv += m.geometry.attributes.position.count; ni += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
    const col = L.liso && !L.borde ? new Float32Array(nv * 3) : null;
    const ind = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let a = 0, b = 0;
    for (const m of L.mallas) {
      const G = m.geometry, P = G.attributes.position, N = G.attributes.normal, U = G.attributes.uv;
      mat.multiplyMatrices(inversa, m.matrixWorld);
      normal.getNormalMatrix(mat);
      const c = m.material.color;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(mat).toArray(pos, (a + i) * 3);
        v.fromBufferAttribute(N, i).applyMatrix3(normal).normalize().toArray(nor, (a + i) * 3);
        if (U) { uv[(a + i) * 2] = U.getX(i); uv[(a + i) * 2 + 1] = U.getY(i); }
        if (col) { col[(a + i) * 3] = c.r; col[(a + i) * 3 + 1] = c.g; col[(a + i) * 3 + 2] = c.b; }
      }
      const I = G.index;
      const cuantos = I ? I.count : P.count;
      // Una pieza en espejo voltea sus triángulos: se corrige aquí.
      const espejo = mat.determinant() < 0;
      for (let i = 0; i < cuantos; i += 3) {
        const [p0, p1, p2] = [i, i + 1, i + 2].map((k) => a + (I ? I.getX(k) : k));
        ind[b++] = p0; ind[b++] = espejo ? p2 : p1; ind[b++] = espejo ? p1 : p2;
      }
      a += P.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(new THREE.BufferAttribute(ind, 1));
    geo.userData.propia = true;
    let material = L.material;
    if (col) { material = L.llano ? plano('#ffffff') : toon('#ffffff'); material.vertexColors = true; }
    const malla = new THREE.Mesh(geo, material);
    malla.castShadow = L.sombra;
    malla.receiveShadow = !L.borde;
    malla.userData.esBorde = L.borde;
    salida.add(malla);
  }
  return salida;
}

/**
 * Aligera un personaje sin quitarle articulaciones: dentro de cada parte que se
 * mueve, las piezas fijas quedan en una sola malla. De unas 70 mallas baja a
 * unas 25, y todos los materiales quedan en `userData.mats` para los destellos.
 */
function compactar(raiz) {
  const P = raiz.userData.partes;
  const sueltas = new Set([P.lengua, P.boca, ...P.hilos, ...Object.values(P.extra)].filter((x) => x?.isMesh));
  const grupos = [];
  raiz.traverse((n) => { if (!n.isMesh) grupos.push(n); });
  for (const g of grupos) {
    const fijas = g.children.filter((n) => n.isMesh && !sueltas.has(n));
    if (fijas.length < 2) continue;
    const lote = new THREE.Group();
    lote.add(...fijas);
    for (const m of [...fusionar(lote, { unaSombra: true }).children]) g.add(m);
  }
  const mats = new Set();
  raiz.traverse((n) => { if (n.isMesh && n.material.isMeshToonMaterial) mats.add(n.material); });
  raiz.userData.mats = [...mats];
  return raiz;
}

/** Galleta con chispas. */
export function crearGalleta() {
  const o = new THREE.Group();
  pieza(o, GEO.cilindro(), toon('#e2a95e', { brillo: 0.2 }), { s: [0.24, 0.07, 0.24], borde: 0.025 });
  for (const [x, z] of [[-0.08, 0.06], [0.09, 0.04], [0, -0.1], [0.02, 0.13]]) pieza(o, GEO.esferaBaja(), toon('#5a3018'), { p: [x, 0.04, z], s: 0.035, borde: 0, sombra: false });
  return fusionar(o);
}

/** Montoncito de migas del rastro. */
export function crearMigaja(i) {
  const o = new THREE.Group();
  for (let k = 0; k < 5; k++) {
    const a = i * 1.7 + k * 1.9, r = 0.08 + (k % 3) * 0.07, t = 0.05 + ((i + k) % 3) * 0.02;
    pieza(o, GEO.ico(), toon(k % 2 ? '#f0c078' : '#d99a4e', { brillo: 0.35 }), { p: [Math.cos(a) * r, t * 0.6, Math.sin(a) * r], s: [t, t * 0.7, t], r: [a, a, 0], borde: 0.018, sombra: false });
  }
  return fusionar(o);
}

/** Bola de estambre en la que se enrolla el Gran Gato Ovillo. */
export function crearBolaGigante() {
  const o = new THREE.Group();
  pieza(o, GEO.esfera(), toon('#7a34bd', { brillo: 0.25, emisivo: '#5a1fa0' }), { borde: 0.045 });
  const hebra = [toon('#b77bf0', { brillo: 0.4, emisivo: '#8a3fd8' }), toon('#9a50dd')];
  for (let i = 0; i < 9; i++) pieza(o, GEO.toroFino(), hebra[i % 2], { s: [1.005, 1.005, 2.2], r: [i * 0.7, i * 1.13, 0], borde: 0, sombra: false });
  return fusionar(o);
}

/** Un grupo vacío colocado, para articular (orejas, patas, cabeza). */
export function eje(padre, p = [0, 0, 0], r = [0, 0, 0]) {
  const o = new THREE.Group();
  o.position.set(p[0], p[1], p[2]);
  o.rotation.set(r[0], r[1], r[2]);
  padre.add(o);
  return o;
}

// ───────────────────────────── Texturas ─────────────────────────────────────

function lienzoTextura(w, h, pintar, repetir = [1, 1]) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  pintar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repetir[0], repetir[1]);
  t.anisotropy = 4;
  return t;
}
export { lienzoTextura };

let cuadrosDetective = null;
/** Cuadritos café del sombrero de detective. */
function texturaCuadros() {
  if (!cuadrosDetective) {
    cuadrosDetective = lienzoTextura(64, 64, (c, w) => {
      c.fillStyle = '#c69a62';
      c.fillRect(0, 0, w, w);
      c.globalAlpha = 0.55;
      c.fillStyle = '#7c5530';
      for (let i = 0; i < 4; i++) {
        c.fillRect(i * 16 + 5, 0, 5, w);
        c.fillRect(0, i * 16 + 5, w, 5);
      }
      c.globalAlpha = 0.35;
      c.fillStyle = '#e9c48c';
      for (let i = 0; i < 4; i++) c.fillRect(i * 16 + 12, 0, 2, w);
    }, [3, 2]);
  }
  return cuadrosDetective;
}

// ───────────────────────────── Piezas comunes ───────────────────────────────

/**
 * Ojo grande de caricatura con tres gestos: abierto, feliz (arquito) y
 * apretado (de dolor o mareo). `gesticular` en animacion.js elige cuál se ve.
 */
function ojo(padre, x, y, z, { tam = 0.085, iris = '#3a2a22', pupila = 'redonda', brillo = 0, mats } = {}) {
  const grupo = eje(padre, [x, y, z]);
  const abierto = eje(grupo);
  pieza(abierto, GEO.esfera(), toon('#fffaf2'), { s: [tam, tam * 1.05, tam * 0.75], borde: 0.012, sombra: false });
  const mi = brillo ? toon(iris, { brillo, emisivo: iris }) : toon(iris);
  mats.push(mi);
  pieza(abierto, GEO.esfera(), mi, { p: [0, 0, tam * 0.42], s: [tam * 0.72, tam * 0.8, tam * 0.42], borde: 0, sombra: false });
  if (pupila === 'rendija') {
    pieza(abierto, GEO.esferaBaja(), plano('#120c10'), { p: [0, 0, tam * 0.72], s: [tam * 0.2, tam * 0.62, tam * 0.12], borde: 0, sombra: false });
  } else {
    pieza(abierto, GEO.esferaBaja(), plano('#120c10'), { p: [0, 0, tam * 0.7], s: [tam * 0.46, tam * 0.5, tam * 0.15], borde: 0, sombra: false });
  }
  pieza(abierto, GEO.esferaBaja(), plano('#ffffff'), { p: [tam * 0.25, tam * 0.32, tam * 0.85], s: tam * 0.24, borde: 0, sombra: false });
  pieza(abierto, GEO.esferaBaja(), plano('#ffffff'), { p: [-tam * 0.24, -tam * 0.28, tam * 0.84], s: tam * 0.12, borde: 0, sombra: false });
  const trazo = plano('#1c1016');
  const feliz = eje(grupo, [0, -tam * 0.3, tam * 0.75]);
  pieza(feliz, GEO.medioToro(), trazo, { s: [tam * 0.8, tam * 0.85, tam * 1.4], borde: 0, sombra: false });
  const apretado = eje(grupo, [0, 0, tam * 0.85]);
  for (const k of [-1, 1]) pieza(apretado, GEO.caja(), trazo, { p: [0, k * tam * 0.32, 0], s: [tam * 1.5, tam * 0.34, tam * 0.3], r: [0, 0, Math.sign(x || 1) * k * 0.5], borde: 0, sombra: false });
  feliz.visible = apretado.visible = false;
  grupo.userData = { abierto, feliz, apretado };
  return grupo;
}

/** Cejas sueltas: solas dicen si alguien está atento, enojado o preocupado. */
function cejasVivas(cabeza, P, x, y, z, color, tam = 1) {
  const m = plano(color);
  P.cejas = [-1, 1].map((lado) => {
    const c = eje(cabeza, [lado * x, y, z], [-0.3, 0, 0]);
    pieza(c, GEO.esferaBaja(), m, { s: [0.075 * tam, 0.02 * tam, 0.02], borde: 0, sombra: false });
    c.userData = { lado, y };
    return c;
  });
}

/** Moño de dos lazos. */
function mono(padre, p, color, tam = 1) {
  const m = toon(color);
  const o = eje(padre, p);
  pieza(o, GEO.cono(), m, { p: [-0.075 * tam, 0, 0], s: [0.07 * tam, 0.12 * tam, 0.07 * tam], r: [0, 0, Math.PI / 2], borde: 0.012 });
  pieza(o, GEO.cono(), m, { p: [0.075 * tam, 0, 0], s: [0.07 * tam, 0.12 * tam, 0.07 * tam], r: [0, 0, -Math.PI / 2], borde: 0.012 });
  pieza(o, GEO.esfera(), m, { s: 0.04 * tam, borde: 0.01 });
  return o;
}

/** Vueltas de estambre púrpura alrededor de un cuerpo: la marca del hechizo. */
function enredar(padre, centro, radio, vueltas, mats, color = '#9b4be0') {
  const m = toon(color, { brillo: 0.55, emisivo: '#7b2cc9' });
  mats.push(m);
  const lista = [];
  for (let i = 0; i < vueltas; i++) {
    const a = (i / vueltas) * Math.PI;
    const t = pieza(padre, GEO.toroFino(), m, {
      p: centro,
      s: [radio[0] * (1.02 + (i % 2) * 0.03), radio[1] * 1.02, radio[2] * 1.03],
      r: [Math.PI / 2 + Math.sin(a * 2.3) * 0.6, a, Math.cos(a * 1.7) * 0.4],
      borde: 0, sombra: false,
    });
    lista.push(t);
  }
  return lista;
}

function partesBase() {
  return { patas: [], cola: [], ojos: [], cejas: [], hilos: [], boca: null, extra: {} };
}

// ───────────────────────────── Pugs ─────────────────────────────────────────

/**
 * Un pug. Sirve para Matías, la Abuelita Mona, los gemelos, Darwin, Chuy,
 * Maya y los pugs hechizados.
 * @param {object} o
 * @param {string} o.pelo       Color del pelaje.
 * @param {string} [o.mascara]  Color de la máscara (hocico y orejas).
 * @param {boolean} [o.detective] Sombrero de cuadros y collar con placa.
 * @param {string|null} [o.lazo] Color del moño en la cabeza.
 * @param {boolean} [o.abuelita] Lentes, chal y agujas de tejer.
 * @param {boolean} [o.hechizado] Ojos púrpura y estambre enredado.
 * @param {boolean} [o.cachorro] Cabeza más grande y cuerpo más chico.
 * @param {string|null} [o.panoleta] Color de la pañoleta al cuello (los gemelos).
 * @param {number} [o.gordura] 1 = normal; la Abuelita Mona es más llenita que Maya.
 * @param {boolean} [o.corona]   Corona de flores y rebozo turquesa (Maya).
 * @param {'chef'|'minero'|null} [o.oficio] Gorro de chef y mandil, o casco con lámpara y pico.
 */
export function crearPug(o = {}) {
  const {
    pelo = '#e0b077', mascara = '#2f2622', detective = false, lazo = null,
    abuelita = false, hechizado = false, cachorro = false, tam = 1,
    panoleta = null, oficio = null, gordura = 1, corona = false,
  } = o;
  const gor = gordura, papada = Math.max(0, gordura - 1);
  const raiz = new THREE.Group();
  const mats = [];
  const P = partesBase();

  const mPelo = toon(hechizado ? '#a395b3' : pelo);
  const mPanza = toon(hechizado ? '#bcb1c9' : new THREE.Color(pelo).lerp(new THREE.Color('#fff4e0'), 0.45));
  const mMasc = toon(hechizado ? '#3d3247' : mascara);
  mats.push(mPelo, mPanza, mMasc);

  const cuerpo = eje(raiz);
  cuerpo.scale.setScalar(tam * (cachorro ? 0.78 : 1));
  P.cuerpo = cuerpo;

  // Torso redondo, panza clara y pecho de pelo. La gordura ensancha y redondea.
  const mSombra = toon(new THREE.Color(hechizado ? '#a395b3' : pelo).multiplyScalar(0.74));
  P.torso = pieza(cuerpo, GEO.esfera(), mPelo, { p: [0, 0.42 + papada * 0.03, -0.02], s: [0.4 * gor, 0.34 * (1 + papada * 0.5), 0.5 * (1 + papada * 0.35)] });
  pieza(cuerpo, GEO.esfera(), mPanza, { p: [0, 0.35, 0.2 + papada * 0.1], s: [0.29 * gor, 0.25 * (1 + papada * 0.35), 0.27], borde: 0 });
  // Caderas redondas y la raya oscura del lomo, que solo se ve de espaldas.
  for (const x of [-1, 1]) pieza(cuerpo, GEO.esfera(), mPelo, { p: [x * 0.2 * gor, 0.34, -0.24], s: [0.2 * gor, 0.22, 0.24], borde: 0.018 });
  pieza(cuerpo, GEO.esfera(), mSombra, { p: [0, 0.57 + papada * 0.16, -0.12], s: [0.07, 0.2, 0.34], borde: 0, sombra: false });
  // Rollito de la nuca y pechera con picos de pelo.
  pieza(cuerpo, GEO.esfera(), mPelo, { p: [0, 0.66, 0.1], s: [0.27 * (1 + papada * 0.6), 0.13, 0.22], borde: 0.014 });
  for (const [x, y] of [[-0.09, 0.5], [0.09, 0.5], [0, 0.45]]) pieza(cuerpo, GEO.cono(), mPanza, { p: [x, y, 0.42 + papada * 0.12], s: [0.075, 0.15, 0.05], r: [Math.PI - 0.35, 0, 0], borde: 0, sombra: false });
  if (papada > 0.15) for (const [y, z, k] of [[0.31, 0.02, 1], [0.24, 0.0, 0.93]]) pieza(cuerpo, GEO.toro(), mPelo, { p: [0, y, z], s: [0.36 * gor * k, 0.43 * k, 0.24], r: [Math.PI / 2, 0, 0], borde: 0.012 });

  // Patas cortas, articuladas en la cadera.
  for (const [x, z] of [[-0.2, 0.25], [0.2, 0.25], [-0.2, -0.25], [0.2, -0.25]].map(([a, b]) => [a * (1 + papada * 0.7), b])) {
    const cadera = eje(cuerpo, [x, 0.3, z]);
    pieza(cadera, GEO.capsula(), mPelo, { p: [0, -0.15, 0], s: [0.085, 0.07, 0.085] });
    pieza(cadera, GEO.esfera(), mMasc, { p: [0, -0.265, 0.035], s: [0.1, 0.05, 0.12], borde: 0.012 });
    for (const d of [-0.045, 0, 0.045]) pieza(cadera, GEO.esferaBaja(), mMasc, { p: [d, -0.27, 0.135], s: [0.028, 0.03, 0.03], borde: 0.008, sombra: false });
    P.patas.push(cadera);
  }

  // Cola enroscada.
  const colaEje = eje(cuerpo, [0, 0.66, -0.42]);
  pieza(colaEje, GEO.colaPug(), mPelo, { s: 0.11, r: [0.3, Math.PI / 2, 0.5], borde: 0.018 });
  P.cola.push(colaEje);

  // Cabeza.
  const cabeza = eje(cuerpo, [0, 0.8, 0.27]);
  if (cachorro) cabeza.scale.setScalar(1.22);
  P.cabeza = cabeza;
  pieza(cabeza, GEO.esfera(), mPelo, { s: [0.37, 0.33, 0.33] });
  // Mejillas y, si está llenita, papada.
  for (const x of [-1, 1]) pieza(cabeza, GEO.esfera(), mPelo, { p: [x * (0.17 + papada * 0.1), -0.1, 0.13], s: [0.17 + papada * 0.12, 0.15 + papada * 0.06, 0.16], borde: 0.015 });
  if (papada > 0.15) pieza(cabeza, GEO.esfera(), mPelo, { p: [0, -0.25, 0.12], s: [0.25, 0.1, 0.2], borde: 0.014 });
  // Antifaz: la máscara sube alrededor de los ojos.
  for (const x of [-1, 1]) pieza(cabeza, GEO.esfera(), mMasc, { p: [x * 0.155, 0.03, 0.195], s: [0.125, 0.12, 0.1], borde: 0, sombra: false });
  // Hocico: puente, dos belfos colgados y barbilla.
  pieza(cabeza, GEO.esfera(), mMasc, { p: [0, -0.06, 0.25], s: [0.185, 0.12, 0.12], borde: 0.015 });
  for (const x of [-1, 1]) pieza(cabeza, GEO.esfera(), mMasc, { p: [x * 0.075, -0.115, 0.31], s: [0.095, 0.08, 0.08], r: [0, 0, x * 0.35], borde: 0.012 });
  pieza(cabeza, GEO.esfera(), mMasc, { p: [0, -0.185, 0.24], s: [0.09, 0.05, 0.08], borde: 0.01 });
  // Nariz con brillo.
  pieza(cabeza, GEO.esfera(), plano('#140e0d'), { p: [0, -0.02, 0.375], s: [0.075, 0.05, 0.04], borde: 0, sombra: false });
  pieza(cabeza, GEO.esferaBaja(), plano('#8d827f'), { p: [-0.022, 0.004, 0.407], s: [0.022, 0.011, 0.01], borde: 0, sombra: false });
  // Arrugas: el pliegue sobre la nariz y las de la frente, con su luz encima.
  const mArruga = toon(new THREE.Color(hechizado ? '#a395b3' : pelo).multiplyScalar(0.62));
  pieza(cabeza, GEO.medioToro(), mPelo, { p: [0, 0.02, 0.325], s: [0.105, 0.06, 0.24], r: [-0.25, 0, 0], borde: 0.008, sombra: false });
  for (const [y, z, w, giro] of [[0.1, 0.305, 0.095, -0.4], [0.155, 0.28, 0.11, -0.5], [0.205, 0.25, 0.08, -0.65]]) pieza(cabeza, GEO.medioToro(), mArruga, { p: [0, y, z], s: [w, 0.045, 0.06], r: [giro, 0, 0], borde: 0, sombra: false });
  for (const x of [-1, 1]) pieza(cabeza, GEO.medioToro(), mArruga, { p: [x * 0.265, -0.02, 0.2], s: [0.05, 0.09, 0.05], r: [0, x * 0.9, -x * 1.3], borde: 0, sombra: false });
  // Lengüita.
  P.lengua = pieza(cabeza, GEO.esfera(), toon('#ff7f8e'), { p: [0, -0.19, 0.3], s: [0.045, 0.02, 0.05], borde: 0.01 });

  // Ojos saltones.
  const irisOjo = hechizado ? '#c85cff' : '#3b2618';
  for (const x of [-0.15, 0.15]) {
    P.ojos.push(ojo(cabeza, x, 0.04, 0.24, { tam: 0.09, iris: irisOjo, brillo: hechizado ? 1.6 : 0, mats }));
  }
  cejasVivas(cabeza, P, 0.15, 0.165, 0.29, hechizado ? '#24102c' : '#4a3020', hechizado ? 1.15 : 1);
  P.boca = pieza(cabeza, GEO.esfera(), plano('#5c1420'), { p: [0, -0.17, 0.27], s: [0.09, 0.02, 0.07], borde: 0.012, sombra: false });

  // Orejas dobladas.
  for (const lado of [-1, 1]) {
    const e = eje(cabeza, [lado * 0.26, 0.2, 0.02], [0, 0, lado * -0.5]);
    pieza(e, GEO.esfera(), mMasc, { p: [lado * 0.08, -0.05, 0.03], s: [0.11, 0.045, 0.13], r: [0.2, 0, lado * 0.7], borde: 0.014 });
    // Punta doblada hacia delante y el rosa de adentro.
    pieza(e, GEO.esfera(), mMasc, { p: [lado * 0.125, -0.1, 0.09], s: [0.07, 0.08, 0.05], r: [0.35, 0, lado * 0.35], borde: 0.012 });
    if (lado < 0) P.orejaI = e; else P.orejaD = e;
  }

  if (detective) {
    // Sombrero de cazador de cuadros, con viseras al frente y atrás.
    const mGorro = toon('#ffffff', { mapa: texturaCuadros() });
    const gorro = eje(cabeza, [0, 0.24, -0.01]);
    pieza(gorro, GEO.esfera(), mGorro, { p: [0, 0.03, 0], s: [0.3, 0.2, 0.31] });
    pieza(gorro, GEO.esfera(), mGorro, { p: [0, -0.02, 0.27], s: [0.2, 0.03, 0.14], r: [0.25, 0, 0], borde: 0.012 });
    pieza(gorro, GEO.esfera(), mGorro, { p: [0, -0.02, -0.27], s: [0.2, 0.03, 0.14], r: [-0.25, 0, 0], borde: 0.012 });
    pieza(gorro, GEO.esfera(), toon('#7c5530'), { p: [0, 0.22, 0], s: 0.04, borde: 0.01 });
    // Capa de detective: se ve desde arriba y lo distingue de lejos.
    const mCapa = toon('#9a6a40');
    const capa = eje(cuerpo, [0, 0.66, 0.08]);
    P.extra.capa = capa;
    pieza(capa, GEO.esfera(), mCapa, { p: [0, -0.01, -0.02], s: [0.41, 0.12, 0.3], r: [-0.15, 0, 0], borde: 0.018 });
    pieza(capa, GEO.toroFino(), toon('#e8c890'), { p: [0, -0.03, -0.02], s: [0.36, 0.27, 1], r: [Math.PI / 2 - 0.15, 0, 0], borde: 0, sombra: false });
    for (const lado of [-1, 1]) {
      pieza(capa, GEO.esfera(), mCapa, { p: [lado * 0.14, 0.05, 0.15], s: [0.13, 0.045, 0.09], r: [0.3, 0, lado * 0.5], borde: 0.012 });
    }
    // Collar rojo con placa dorada.
    pieza(cuerpo, GEO.toro(), toon('#c93a3a'), { p: [0, 0.62, 0.2], s: [0.24, 0.24, 0.24], r: [Math.PI / 2 - 0.5, 0, 0], borde: 0.012 });
    P.extra.placa = pieza(cuerpo, GEO.cilindro(), toon('#ffcf4a', { brillo: 0.25 }), { p: [0, 0.52, 0.42], s: [0.055, 0.015, 0.055], r: [Math.PI / 2 - 0.35, 0, 0], borde: 0.01 });
    // Lupa colgando del costado.
    const lupa = eje(cuerpo, [0.34, 0.46, 0.08], [0, 0, -0.3]);
    pieza(lupa, GEO.toro(), toon('#8a5a2b'), { s: 0.09, r: [0, Math.PI / 2, 0], borde: 0.01 });
    pieza(lupa, GEO.disco(), plano('#bfe8ff', 0.6), { s: 0.085, r: [0, Math.PI / 2, 0], borde: 0, sombra: false });
    pieza(lupa, GEO.cilindro(), toon('#5a3a1c'), { p: [0, -0.15, 0], s: [0.022, 0.12, 0.022], borde: 0.008 });
  }

  if (corona) {
    // Corona de flores y rebozo turquesa con fleco: la jardinera del pueblo.
    const flores = eje(cabeza, [0, 0.2, 0.02], [-0.28, 0, 0]);
    const tonos = ['#ff5d8f', '#ffd35c', '#ffffff', '#ff8a3d', '#c99bff'];
    pieza(flores, GEO.toro(), toon('#4c8f45'), { s: [0.27, 0.27, 0.2], r: [Math.PI / 2, 0, 0], borde: 0.01 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, f = eje(flores, [Math.cos(a) * 0.28, 0.035, Math.sin(a) * 0.28]);
      for (let k = 0; k < 5; k++) { const b = (k / 5) * Math.PI * 2; pieza(f, GEO.esferaBaja(), toon(tonos[i % 5]), { p: [Math.cos(b) * 0.042, 0, Math.sin(b) * 0.042], s: [0.036, 0.024, 0.036], borde: k % 2 ? 0 : 0.008, sombra: false }); }
      pieza(f, GEO.esferaBaja(), toon(i % 5 === 1 ? '#e8740c' : '#ffd257'), { p: [0, 0.022, 0], s: 0.026, borde: 0, sombra: false });
    }
    const mReb = toon('#2fa89e'), mFr = toon('#ffe3a8');
    pieza(cuerpo, GEO.esfera(), mReb, { p: [0, 0.6, 0.07], s: [0.4, 0.13, 0.32], r: [-0.12, 0, 0], borde: 0.018 });
    pieza(cuerpo, GEO.toroFino(), mFr, { p: [0, 0.585, 0.07], s: [0.385, 0.31, 1], r: [Math.PI / 2 - 0.12, 0, 0], borde: 0, sombra: false });
    for (const x of [-1, 1]) { pieza(cuerpo, GEO.caja(), mReb, { p: [x * 0.09, 0.4, 0.45], s: [0.12, 0.3, 0.035], r: [-0.25, 0, x * 0.14], borde: 0.012 }); for (const d of [-0.04, 0, 0.04]) pieza(cuerpo, GEO.caja(), mFr, { p: [x * 0.115 + d, 0.22, 0.49], s: [0.018, 0.08, 0.016], borde: 0, sombra: false }); }
  }
  if (lazo) P.extra.lazo = mono(cabeza, [0.16, 0.27, 0.04], lazo, 1.1);
  if (panoleta) panoletaAlCuello(cuerpo, panoleta);
  if (oficio === 'chef') {
    // Gorro alto de chef, mandil blanco y cucharón.
    const mBlanco = toon('#fbf7ef');
    const gorro = eje(cabeza, [0, 0.25, -0.02]);
    pieza(gorro, GEO.cilindro(), mBlanco, { p: [0, 0.02, 0], s: [0.2, 0.09, 0.2], borde: 0.012 });
    for (const [x, z] of [[0, 0], [-0.1, 0.05], [0.1, 0.05], [0, -0.1]]) {
      pieza(gorro, GEO.esfera(), mBlanco, { p: [x, 0.19, z], s: [0.15, 0.13, 0.15], borde: 0.012 });
    }
    pieza(cuerpo, GEO.esfera(), mBlanco, { p: [0, 0.37, 0.24], s: [0.3, 0.28, 0.24], borde: 0.014 });
    for (const y of [0.46, 0.34]) for (const x of [-0.07, 0.07]) pieza(cuerpo, GEO.esferaBaja(), toon('#e04b3c'), { p: [x, y, 0.475 - (y - 0.36) * 0.12], s: 0.022, borde: 0, sombra: false });
    // Bigotito de harina.
    for (const x of [-1, 1]) pieza(cabeza, GEO.esfera(), mBlanco, { p: [x * 0.07, -0.085, 0.385], s: [0.07, 0.024, 0.02], r: [0, 0, x * 0.35], borde: 0.006, sombra: false });
    panoletaAlCuello(cuerpo, '#e04b3c');
    const cuchara = eje(cuerpo, [0.34, 0.5, 0.12], [0.2, 0, -0.35]);
    pieza(cuchara, GEO.cilindro(), toon('#b98a52'), { p: [0, 0.1, 0], s: [0.018, 0.16, 0.018], borde: 0.006 });
    pieza(cuchara, GEO.esfera(), toon('#c7ccd4', { brillo: 0.3 }), { p: [0, -0.07, 0.02], s: [0.06, 0.03, 0.07], borde: 0.008 });
    P.extra.herramienta = cuchara;
  } else if (oficio === 'minero') {
    // Casco amarillo con lámpara y pico al hombro.
    const casco = eje(cabeza, [0, 0.2, -0.01]);
    pieza(casco, GEO.esfera(), toon('#f2c230', { brillo: 0.15 }), { p: [0, 0.05, 0], s: [0.3, 0.2, 0.3] });
    pieza(casco, GEO.cilindro(), toon('#d9a51c'), { p: [0, -0.04, 0.02], s: [0.34, 0.02, 0.36], borde: 0.01 });
    pieza(casco, GEO.cilindro(), toon('#555'), { p: [0, 0.07, 0.29], s: [0.06, 0.04, 0.06], r: [Math.PI / 2, 0, 0], borde: 0.008 });
    P.extra.lampara = pieza(casco, GEO.disco(), toon('#fff6b0', { emisivo: '#ffe066' }), { p: [0, 0.07, 0.315], s: 0.05, borde: 0, sombra: false });
    panoletaAlCuello(cuerpo, '#e2574c');
    // Overol de mezclilla con peto y tirantes.
    const mMez = toon('#3d62a8'), mCost = toon('#f2c230');
    pieza(cuerpo, GEO.esfera(), mMez, { p: [0, 0.38, -0.08], s: [0.425, 0.33, 0.47], borde: 0.02 });
    pieza(cuerpo, GEO.caja(), mMez, { p: [0, 0.42, 0.45], s: [0.24, 0.18, 0.05], r: [-0.2, 0, 0], borde: 0.012 });
    for (const x of [-1, 1]) pieza(cuerpo, GEO.esferaBaja(), mCost, { p: [x * 0.09, 0.48, 0.475], s: 0.022, borde: 0, sombra: false });
    const pico = eje(cuerpo, [-0.3, 0.62, -0.1], [0.4, 0, 0.5]);
    pieza(pico, GEO.cilindro(), toon('#8a5a2b'), { s: [0.02, 0.22, 0.02], borde: 0.006 });
    pieza(pico, GEO.cono(), toon('#9aa3ad', { brillo: 0.25 }), { p: [0.07, 0.2, 0], s: [0.035, 0.12, 0.035], r: [0, 0, -Math.PI / 2], borde: 0.008 });
    pieza(pico, GEO.cono(), toon('#9aa3ad', { brillo: 0.25 }), { p: [-0.07, 0.2, 0], s: [0.035, 0.12, 0.035], r: [0, 0, Math.PI / 2], borde: 0.008 });
    P.extra.herramienta = pico;
  }

  if (abuelita) {
    // Lentes redondos.
    const mLente = toon('#c9a14a');
    for (const x of [-0.13, 0.13]) {
      pieza(cabeza, GEO.toro(), mLente, { p: [x, 0.05, 0.33], s: 0.085, borde: 0, sombra: false });
      pieza(cabeza, GEO.disco(), plano('#e9f6ff', 0.35), { p: [x, 0.05, 0.335], s: 0.08, borde: 0, sombra: false });
    }
    pieza(cabeza, GEO.cilindro(), mLente, { p: [0, 0.06, 0.34], s: [0.012, 0.06, 0.012], r: [0, 0, Math.PI / 2], borde: 0 });
    // Chal tejido en franjas, con fleco, broche y chongo con agujas.
    const chal = eje(cuerpo, [0, 0.6 + papada * 0.1, 0.03]);
    [['#d4587f', 0.46, 0], ['#f6d0dc', 0.4, 0.07], ['#d4587f', 0.35, 0.115], ['#7d3f8a', 0.29, 0.155]].forEach(([c, w, y]) => pieza(chal, GEO.esfera(), toon(c), { p: [0, y - 0.04, 0], s: [w * gor, 0.15, w * 1.08 * (1 + papada * 0.35)], borde: 0.014 }));
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; pieza(chal, GEO.cono(), toon(i % 2 ? '#f6d0dc' : '#d4587f'), { p: [Math.cos(a) * 0.455 * gor, -0.12, Math.sin(a) * 0.49 * (1 + papada * 0.35)], s: [0.04, 0.13, 0.03], r: [Math.PI, 0, 0], borde: 0.008, sombra: false }); }
    pieza(chal, GEO.esferaBaja(), toon('#ffcf4a', { brillo: 0.25 }), { p: [0, 0.03, 0.42 * (1 + papada * 0.3)], s: [0.05, 0.05, 0.03], borde: 0.01 });
    const mCana = toon('#efe9e0');
    pieza(cabeza, GEO.esfera(), mCana, { p: [0, 0.2, -0.07], s: [0.3, 0.17, 0.27], borde: 0.014 });
    pieza(cabeza, GEO.esfera(), mCana, { p: [0, 0.38, -0.1], s: 0.135, borde: 0.014 });
    for (let i = 0; i < 3; i++) pieza(cabeza, GEO.toroFino(), toon('#cfc5ba'), { p: [0, 0.38, -0.1], s: [0.135, 0.135, 0.4], r: [0.6 + i * 0.7, i * 0.9, 0], borde: 0, sombra: false });
    for (const x of [-1, 1]) pieza(cabeza, GEO.cilindroBajo(), toon('#c94f72'), { p: [0, 0.39, -0.1], s: [0.012, 0.42, 0.012], r: [0, 0, x * 0.9], borde: 0.006 });
    for (const x of [-1, 1]) pieza(cabeza, GEO.esferaBaja(), toon('#ff9d9d'), { p: [x * 0.25, -0.07, 0.25], s: [0.05, 0.035, 0.02], borde: 0, sombra: false });
    // Agujas y ovillo azul turquesa.
    const tejido = eje(cuerpo, [0, 0.42, 0.52 + papada * 0.35]);
    P.extra.tejido = tejido;
    pieza(tejido, GEO.esfera(), toon('#3fc2c9'), { s: 0.12, borde: 0.014 });
    pieza(tejido, GEO.toroFino(), toon('#2aa1a8'), { s: 0.12, r: [0.7, 0.3, 0], borde: 0 });
    for (const lado of [-1, 1]) {
      pieza(tejido, GEO.cilindro(), toon('#e8d6a8'), { p: [lado * 0.08, 0.08, 0.02], s: [0.012, 0.2, 0.012], r: [0.3, 0, lado * 0.6], borde: 0.006 });
    }
  }

  if (hechizado) {
    P.hilos = enredar(cuerpo, [0, 0.42, -0.02], [0.42, 0.36, 0.52], 3, mats);
  }

  raiz.userData = { partes: P, mats, tipo: 'cuadrupedo', especie: 'pug', hechizado, alturaCabeza: 1.15 * tam };
  return compactar(raiz);
}

/** Pañoleta triangular al cuello, con el nudo atrás. */
function panoletaAlCuello(cuerpo, color) {
  const m = toon(color);
  pieza(cuerpo, GEO.toro(), m, { p: [0, 0.62, 0.2], s: [0.25, 0.25, 0.32], r: [Math.PI / 2 - 0.5, 0, 0], borde: 0.012 });
  pieza(cuerpo, GEO.cono(), m, { p: [0, 0.5, 0.39], s: [0.13, 0.13, 0.04], r: [Math.PI + 0.35, 0, 0], borde: 0.01 });
}

/**
 * Jesús, la Nutria Minera: parado en dos patas, barriga clara, cola ancha de
 * remo, manitas con un pico y casco con lámpara.
 */
export function crearNutria() {
  const raiz = new THREE.Group();
  const mats = [];
  const P = partesBase();
  const mPelo = toon('#8a5c38'), mOscuro = toon('#5f3d24'), mClaro = toon('#f0d3a6'), mTela = toon('#2f9f98');
  const cuerpo = eje(raiz);
  P.cuerpo = cuerpo;
  // Cuerpo de pera: cadera ancha, pecho angosto y panza clara al frente.
  P.torso = pieza(cuerpo, GEO.esfera(), mPelo, { p: [0, 0.38, 0], s: [0.31, 0.34, 0.28] });
  pieza(cuerpo, GEO.esfera(), mPelo, { p: [0, 0.64, 0.01], s: [0.235, 0.27, 0.21] });
  pieza(cuerpo, GEO.esfera(), mClaro, { p: [0, 0.42, 0.09], s: [0.225, 0.29, 0.215], borde: 0 });
  pieza(cuerpo, GEO.esfera(), mClaro, { p: [0, 0.66, 0.07], s: [0.155, 0.2, 0.17], borde: 0 });
  // Paliacate con su nudo.
  pieza(cuerpo, GEO.toro(), mTela, { p: [0, 0.8, 0.02], s: [0.185, 0.185, 0.34], r: [Math.PI / 2 - 0.1, 0, 0], borde: 0.014 });
  pieza(cuerpo, GEO.cono(), mTela, { p: [0, 0.71, 0.215], s: [0.12, 0.15, 0.035], r: [Math.PI + 0.12, 0, 0], borde: 0.012 });
  // Cinturón de herramienta.
  pieza(cuerpo, GEO.toro(), toon('#6a4326'), { p: [0, 0.31, 0], s: [0.305, 0.285, 0.36], r: [Math.PI / 2, 0, 0], borde: 0.012 });
  pieza(cuerpo, GEO.caja(), toon('#f2c230', { brillo: 0.2 }), { p: [0, 0.31, 0.285], s: [0.09, 0.075, 0.03], borde: 0.012 });
  // Brazos (0 y 1) y patas de pato (2 y 3).
  for (const x of [-1, 1]) {
    const hombro = eje(cuerpo, [x * 0.21, 0.69, 0.05]);
    pieza(hombro, GEO.capsula(), mPelo, { p: [x * 0.035, -0.12, 0.05], s: [0.066, 0.085, 0.066], r: [-0.35, 0, x * 0.22], borde: 0.016 });
    pieza(hombro, GEO.esfera(), mOscuro, { p: [x * 0.06, -0.235, 0.1], s: [0.062, 0.055, 0.066], borde: 0.012 });
    P.patas.push(hombro);
  }
  for (const x of [-1, 1]) {
    const cadera = eje(cuerpo, [x * 0.16, 0.17, 0.02]);
    pieza(cadera, GEO.esfera(), mPelo, { p: [0, 0, 0.02], s: [0.14, 0.14, 0.15], borde: 0.014 });
    pieza(cadera, GEO.esfera(), mOscuro, { p: [x * 0.02, -0.12, 0.1], s: [0.11, 0.05, 0.17], borde: 0.014 });
    P.patas.push(cadera);
  }
  // Pico al hombro.
  const pico = eje(P.patas[1], [0.07, -0.24, 0.13], [0.55, 0, -0.2]);
  pieza(pico, GEO.cilindro(), toon('#a8713d'), { p: [0, 0.2, 0], s: [0.024, 0.62, 0.024], borde: 0.012 });
  for (const x of [-1, 1]) pieza(pico, GEO.cono(), toon('#b9c4d0', { brillo: 0.35 }), { p: [x * 0.12, 0.485, 0], s: [0.045, 0.25, 0.045], r: [0, 0, -x * (Math.PI / 2 + 0.25)], borde: 0.012 });
  P.extra.herramienta = pico;
  // Cola ancha, en dos tramos para que ondule.
  const colaEje = eje(cuerpo, [0, 0.2, -0.2], [0.15, 0, 0]);
  pieza(colaEje, GEO.esfera(), mPelo, { p: [0, -0.03, -0.16], s: [0.13, 0.075, 0.24], r: [-0.25, 0, 0], borde: 0.016 });
  pieza(colaEje, GEO.esfera(), mOscuro, { p: [0, -0.045, -0.42], s: [0.095, 0.05, 0.2], r: [0.1, 0, 0], borde: 0.014 });
  P.cola.push(colaEje);
  // Cabeza ancha y aplanada, cachetes grandes y bigotes.
  const cabeza = eje(cuerpo, [0, 0.99, 0.05]);
  P.cabeza = cabeza;
  pieza(cabeza, GEO.esfera(), mPelo, { s: [0.29, 0.235, 0.25] });
  for (const x of [-1, 1]) {
    pieza(cabeza, GEO.esfera(), mClaro, { p: [x * 0.085, -0.075, 0.18], s: [0.125, 0.095, 0.1], borde: 0.012 });
    const oreja = eje(cabeza, [x * 0.25, 0.09, -0.02]);
    pieza(oreja, GEO.esfera(), mPelo, { s: [0.062, 0.062, 0.04], borde: 0.012 });
    pieza(oreja, GEO.esfera(), mClaro, { p: [0, 0, 0.025], s: [0.034, 0.034, 0.02], borde: 0, sombra: false });
    for (const [dy, a] of [[-0.055, 0.12], [-0.085, -0.02], [-0.115, -0.16]]) {
      pieza(cabeza, GEO.cilindro(), plano('#fff6e6'), { p: [x * 0.24, dy, 0.2], s: [0.0045, 0.15, 0.0045], r: [0, 0, x * (Math.PI / 2 - a)], borde: 0, sombra: false });
    }
    P.ojos.push(ojo(cabeza, x * 0.115, 0.045, 0.205, { tam: 0.062, iris: '#3a2416', mats }));
  }
  cejasVivas(cabeza, P, 0.115, 0.135, 0.225, '#4a2f1b', 0.8);
  pieza(cabeza, GEO.esfera(), mClaro, { p: [0, -0.15, 0.14], s: [0.12, 0.06, 0.1], borde: 0.012 });
  pieza(cabeza, GEO.esfera(), plano('#1a1210'), { p: [0, -0.025, 0.268], s: [0.062, 0.043, 0.035], borde: 0, sombra: false });
  pieza(cabeza, GEO.esfera(), plano('#ffffff'), { p: [-0.018, -0.012, 0.297], s: [0.014, 0.01, 0.008], borde: 0, sombra: false });
  pieza(cabeza, GEO.caja(), plano('#fffdf5'), { p: [0, -0.125, 0.262], s: [0.05, 0.045, 0.015], borde: 0.008, sombra: false });
  // Casco con ala y lámpara.
  const casco = eje(cabeza, [0, 0.13, -0.01], [-0.08, 0, 0]);
  pieza(casco, GEO.esfera(), toon('#f2c230', { brillo: 0.25 }), { p: [0, 0.03, 0], s: [0.235, 0.165, 0.23] });
  pieza(casco, GEO.cilindro(), toon('#d99a1c'), { p: [0, 0.0, 0.03], s: [0.275, 0.028, 0.285], borde: 0.014 });
  pieza(casco, GEO.cilindro(), toon('#59606e'), { p: [0, 0.085, 0.2], s: [0.062, 0.07, 0.062], r: [Math.PI / 2 - 0.2, 0, 0], borde: 0.012 });
  P.extra.lampara = pieza(casco, GEO.disco(), toon('#fff6b0', { emisivo: '#ffe066' }), { p: [0, 0.09, 0.242], s: 0.05, r: [-0.2, 0, 0], borde: 0, sombra: false });
  raiz.userData = { partes: P, mats, tipo: 'cuadrupedo', especie: 'nutria', alturaCabeza: 1.2 };
  return compactar(raiz);
}

/**
 * Silueta: cuando algo tapa al personaje se ve su forma en un solo color, en
 * vez de abrirle un hoyo a la casa. Se pinta después del escenario y antes que
 * el personaje, solo donde hay algo más cerca de la cámara.
 */
export function conSilueta(m, color) {
  const mat = new THREE.MeshBasicMaterial({ color, depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -400 });
  const mallas = [];
  m.traverse((n) => { if (n.isMesh) mallas.push(n); });
  for (const n of mallas) {
    n.renderOrder = 3;
    if (n.userData.esBorde || n.material.transparent) continue;
    const s = new THREE.Mesh(n.geometry, mat);
    s.renderOrder = 2;
    s.userData.esBorde = true; // ni sombras ni destellos
    n.add(s);
  }
  return m;
}

// ───────────────────────────── Gatos ────────────────────────────────────────

/**
 * Un gato. Gio, los gatos hechizados y los que quedan libres.
 * @param {object} o
 * @param {string} o.pelo       Color base.
 * @param {string} o.raya       Color de las rayas.
 * @param {string} [o.ojos]     Color de iris.
 * @param {string|null} [o.bufanda] Color de bufanda (Gio).
 * @param {boolean} [o.hechizado]
 * @param {number} [o.tam]
 * @param {number} [o.ovillo]   0..1: cuánto estambre lo envuelve (gato ovillo).
 * @param {boolean} [o.corona]  Corona del Gran Gato Ovillo.
 * @param {boolean} [o.enredado] Color natural pero con el estambre puesto: para la animación de desenredo.
 * @param {boolean} [o.tejedor] Lleva un ovillo para lanzar.
 */
export function crearGato(o = {}) {
  const {
    pelo = '#f29a4a', raya = '#c0621f', pecho = '#fff3e2', ojos = '#86d957',
    bufanda = null, hechizado = false, tam = 1, ovillo = 0, corona = false, tejedor = false, delgado = false, enredado = false, canasta = false,
  } = o;
  const raiz = new THREE.Group();
  const mats = [];
  const P = partesBase();

  const mPelo = toon(hechizado ? '#7d6b96' : pelo);
  const mRaya = toon(hechizado ? '#4e3f66' : raya);
  const mPecho = toon(hechizado ? '#b7adc8' : pecho);
  const mRosa = toon('#ff9db4');
  mats.push(mPelo, mRaya, mPecho);

  const cuerpo = eje(raiz);
  cuerpo.scale.setScalar(tam);
  P.cuerpo = cuerpo;

  const ancho = delgado ? 0.27 : 0.32;
  P.torso = pieza(cuerpo, GEO.esfera(), mPelo, { p: [0, 0.4, -0.04], s: [ancho, 0.28, 0.44] });
  pieza(cuerpo, GEO.esfera(), mPecho, { p: [0, 0.4, 0.2], s: [ancho * 0.72, 0.24, 0.22], borde: 0 });
  // Rayas del lomo.
  for (let i = 0; i < 5; i++) {
    pieza(cuerpo, GEO.esfera(), mRaya, { p: [0, 0.4 + 0.27 * Math.sqrt(1 - ((-0.26 + i * 0.12) / 0.44) ** 2), -0.3 + i * 0.12], s: [ancho * 0.52, 0.03, 0.04], r: [0.2 - i * 0.1, 0, 0], borde: 0, sombra: false });
  }

  // Patas largas con calcetines.
  const mCalcetin = hechizado ? mPelo : mPecho;
  for (const [x, z] of [[-0.16, 0.22], [0.16, 0.22], [-0.16, -0.24], [0.16, -0.24]]) {
    const cadera = eje(cuerpo, [x, 0.3, z]);
    pieza(cadera, GEO.capsula(), mPelo, { p: [0, -0.13, 0], s: [0.07, 0.07, 0.07] });
    pieza(cadera, GEO.esfera(), mCalcetin, { p: [0, -0.265, 0.025], s: [0.085, 0.05, 0.1], borde: 0.012 });
    for (const d of [-0.038, 0, 0.038]) pieza(cadera, GEO.esferaBaja(), mCalcetin, { p: [d, -0.27, 0.11], s: [0.025, 0.028, 0.028], borde: 0.008, sombra: false });
    P.patas.push(cadera);
  }

  // Cola: cadena de segmentos que ondula.
  let padre = eje(cuerpo, [0, 0.48, -0.44], [-1.35, 0, 0]);
  P.cola.push(padre);
  for (let i = 0; i < 6; i++) {
    const r = 0.06 - i * 0.004;
    pieza(padre, GEO.esfera(), i % 2 ? mRaya : mPelo, { p: [0, 0.07, 0], s: [r, 0.08, r], borde: 0.014 });
    padre = eje(padre, [0, 0.11, 0], [0.24, 0, 0]);
    P.cola.push(padre);
  }
  pieza(padre, GEO.esfera(), hechizado ? mRaya : mPecho, { p: [0, 0.03, 0], s: 0.055, borde: 0.012 });

  // Cabeza.
  const cabeza = eje(cuerpo, [0, 0.76, 0.24]);
  P.cabeza = cabeza;
  pieza(cabeza, GEO.esfera(), mPelo, { s: [0.33, 0.29, 0.29] });
  // Cachetes esponjados.
  pieza(cabeza, GEO.esfera(), mPelo, { p: [-0.2, -0.1, 0.06], s: [0.14, 0.11, 0.13], borde: 0.014 });
  pieza(cabeza, GEO.esfera(), mPelo, { p: [0.2, -0.1, 0.06], s: [0.14, 0.11, 0.13], borde: 0.014 });
  // Mechones de pelo en los cachetes, el pecho y la coronilla.
  for (const lado of [-1, 1]) {
    for (const [y, l] of [[-0.06, 0.1], [-0.14, 0.12]]) pieza(cabeza, GEO.conoBajo(), mPelo, { p: [lado * 0.32, y, 0.03], s: [0.05, l, 0.05], r: [0, 0, -lado * (Math.PI / 2 + 0.35)], borde: 0.012 });
  }
  for (const [x, g] of [[-0.05, 0.35], [0, 0], [0.05, -0.35]]) pieza(cabeza, GEO.conoBajo(), mRaya, { p: [x, 0.3, 0.04], s: [0.03, 0.09, 0.03], r: [0.3, 0, g], borde: 0.01 });
  for (const [x, y, g] of [[-0.07, 0.5, 0.25], [0.07, 0.5, -0.25], [0, 0.44, 0]]) pieza(cuerpo, GEO.conoBajo(), mPecho, { p: [x, y, 0.4], s: [0.07, 0.14, 0.05], r: [Math.PI - 0.35, 0, g], borde: 0.01 });
  // Hocico blanco y naricita rosa.
  pieza(cabeza, GEO.esfera(), mPecho, { p: [0, -0.1, 0.22], s: [0.14, 0.09, 0.09], borde: 0.012 });
  pieza(cabeza, GEO.esfera(), mRosa, { p: [0, -0.05, 0.3], s: [0.035, 0.025, 0.02], borde: 0, sombra: false });
  // Rayas de la frente.
  for (const [x, r] of [[0, 0], [-0.1, 0.35], [0.1, -0.35]]) {
    pieza(cabeza, GEO.esfera(), mRaya, { p: [x, 0.21, 0.13], s: [0.025, 0.07, 0.04], r: [0.6, 0, r], borde: 0, sombra: false });
  }
  // Bigotes.
  const mBigote = plano(hechizado ? '#d9b8ff' : '#fffaf0');
  for (const lado of [-1, 1]) {
    for (const k of [-1, 1]) {
      pieza(cabeza, GEO.cilindroBajo(), mBigote, {
        p: [lado * 0.2, -0.1 + k * 0.025, 0.2], s: [0.005, 0.14, 0.005], r: [0, 0, Math.PI / 2 + lado * k * 0.12], borde: 0, sombra: false,
      });
    }
  }

  // Ojos.
  const irisOjo = hechizado ? '#d061ff' : ojos;
  for (const x of [-0.12, 0.12]) {
    P.ojos.push(ojo(cabeza, x, 0.03, 0.22, { tam: 0.085, iris: irisOjo, pupila: 'rendija', brillo: hechizado ? 1.8 : 0.15, mats }));
  }
  cejasVivas(cabeza, P, 0.12, 0.145, 0.265, hechizado ? '#24102c' : new THREE.Color(raya).multiplyScalar(0.6), hechizado ? 1.1 : 0.85);
  P.boca = pieza(cabeza, GEO.esfera(), plano('#6a1a2c'), { p: [0, -0.13, 0.27], s: [0.045, 0.012, 0.03], borde: 0.008, sombra: false });

  // Orejas puntiagudas.
  for (const lado of [-1, 1]) {
    const e = eje(cabeza, [lado * 0.17, 0.22, -0.02], [0, 0, lado * -0.28]);
    pieza(e, GEO.cono(), mPelo, { p: [0, 0.08, 0], s: [0.1, 0.2, 0.07], borde: 0.016 });
    pieza(e, GEO.cono(), mRosa, { p: [0, 0.07, 0.035], s: [0.055, 0.13, 0.03], borde: 0, sombra: false });
    if (lado < 0) P.orejaI = e; else P.orejaD = e;
  }

  if (bufanda) {
    const mB = toon(bufanda);
    pieza(cuerpo, GEO.toro(), mB, { p: [0, 0.57, 0.17], s: [0.265, 0.265, 0.42], r: [Math.PI / 2 - 0.3, 0, 0], borde: 0.016 });
    const punta = eje(cuerpo, [0.14, 0.64, -0.06]);
    P.extra.bufanda = punta;
    pieza(punta, GEO.caja(), mB, { p: [0.03, 0.02, -0.16], s: [0.13, 0.035, 0.36], r: [0.1, 0.3, 0], borde: 0.014 });
    pieza(punta, GEO.caja(), toon('#fff3c4'), { p: [0.075, 0.005, -0.28], s: [0.134, 0.04, 0.05], r: [0.1, 0.3, 0], borde: 0 });
  }

  if (corona) {
    const mOro = toon('#ffd24a', { brillo: 0.35, emisivo: '#ffae00' });
    const c = eje(cabeza, [0, 0.27, 0]);
    pieza(c, GEO.cilindro(), mOro, { s: [0.17, 0.08, 0.17], borde: 0.012 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      pieza(c, GEO.cono(), mOro, { p: [Math.cos(a) * 0.15, 0.09, Math.sin(a) * 0.15], s: [0.04, 0.09, 0.04], borde: 0.008 });
      pieza(c, GEO.esferaBaja(), toon('#d63fff', { brillo: 1 }), { p: [Math.cos(a) * 0.17, 0.02, Math.sin(a) * 0.17], s: 0.025, borde: 0, sombra: false });
    }
  }

  if (hechizado) {
    if (ovillo > 0) {
      // Gato ovillo: casi una bola de estambre con patas.
      const mO = toon('#8c3fd1', { brillo: 0.35, emisivo: '#6a1fb0' });
      mats.push(mO);
      pieza(cuerpo, GEO.esfera(), mO, { p: [0, 0.44, -0.04], s: [0.4, 0.36, 0.5] });
      P.hilos = enredar(cuerpo, [0, 0.44, -0.04], [0.41, 0.37, 0.51], 6, mats, '#c27bff');
    } else {
      P.hilos = enredar(cuerpo, [0, 0.4, -0.04], [ancho * 1.05, 0.3, 0.46], 2, mats);
    }
    // Un mechón de estambre que se sale de la cabeza.
    pieza(cabeza, GEO.toroFino(), toon('#b867ff', { brillo: 0.8 }), { p: [0.05, 0.27, -0.05], s: 0.08, r: [0.4, 0.8, 0], borde: 0, sombra: false });
  }

  if (canasta) {
    // El ladrón: canasta de galletas al lomo y antifaz de estambre.
    const c = eje(cuerpo, [0, 0.72, -0.12], [-0.15, 0, 0]);
    pieza(c, GEO.cilindro(), toon('#b07a42'), { s: [0.24, 0.2, 0.24], borde: 0.018 });
    pieza(c, GEO.toro(), toon('#8a5a2b'), { p: [0, 0.1, 0], s: [0.24, 0.24, 0.3], r: [Math.PI / 2, 0, 0], borde: 0.012 });
    for (const [x, z, g] of [[-0.09, 0.05, 0.3], [0.1, 0, -0.4], [0, -0.09, 0.2], [0.02, 0.1, 0.9]]) {
      pieza(c, GEO.cilindro(), toon('#e0a860'), { p: [x, 0.15, z], s: [0.1, 0.03, 0.1], r: [g, 0, g], borde: 0.012 });
    }
    pieza(cabeza, GEO.toro(), toon('#3a1d52'), { p: [0, 0.03, 0.02], s: [0.31, 0.27, 0.5], r: [Math.PI / 2 - 0.05, 0, 0], borde: 0.01 });
  }

  if (enredado) {
    P.hilos = enredar(cuerpo, [0, 0.42, -0.04], [ancho * 1.12, 0.32, 0.48], 5, mats, '#b867ff');
    for (const h of P.hilos) h.material.transparent = true;
  }

  if (tejedor) {
    const bola = eje(cuerpo, [0, 0.5, 0.5]);
    P.extra.bola = bola;
    const mBola = toon('#b25cff', { brillo: 0.6, emisivo: '#8a2be2' });
    mats.push(mBola);
    pieza(bola, GEO.esfera(), mBola, { s: 0.13, borde: 0.014 });
    pieza(bola, GEO.toroFino(), toon('#e0b4ff', { brillo: 0.6 }), { s: 0.135, r: [0.6, 0.4, 0], borde: 0, sombra: false });
  }

  raiz.userData = { partes: P, mats, tipo: 'cuadrupedo', especie: 'gato', hechizado, alturaCabeza: 1.05 * tam };
  return compactar(raiz);
}

// ───────────────────────────── La bruja ─────────────────────────────────────

export function crearBruja() {
  const raiz = new THREE.Group();
  const mats = [];
  const P = partesBase();
  const cuerpo = eje(raiz);
  cuerpo.scale.setScalar(2.1);
  P.cuerpo = cuerpo;

  const mTunica = toon('#4b2a74');
  const mTunica2 = toon('#2f1a4d');
  const mPiel = toon('#86bf5c');
  const mPelo = toon('#a7a0b8');
  mats.push(mTunica, mPiel);

  // Túnica acampanada que flota.
  P.torso = pieza(cuerpo, GEO.cono(), mTunica, { p: [0, 0.62, 0], s: [0.5, 1.05, 0.5] });
  pieza(cuerpo, GEO.toro(), mTunica2, { p: [0, 0.12, 0], s: [0.47, 0.47, 0.35], r: [Math.PI / 2, 0, 0], borde: 0.015 });
  // Cinturón de estambre.
  pieza(cuerpo, GEO.toro(), toon('#c27bff', { brillo: 0.6 }), { p: [0, 0.78, 0], s: [0.24, 0.24, 0.22], r: [Math.PI / 2, 0, 0], borde: 0 });

  // Manos.
  for (const lado of [-1, 1]) {
    const brazo = eje(cuerpo, [lado * 0.3, 0.86, 0.05], [0, 0, lado * 0.7]);
    pieza(brazo, GEO.cono(), mTunica, { p: [0, -0.12, 0], s: [0.1, 0.28, 0.1], r: [Math.PI, 0, 0] });
    pieza(brazo, GEO.esfera(), mPiel, { p: [0, -0.28, 0], s: 0.07, borde: 0.012 });
    if (lado < 0) P.orejaI = brazo; else P.orejaD = brazo;
  }

  // Cabeza.
  const cabeza = eje(cuerpo, [0, 1.22, 0.02]);
  P.cabeza = cabeza;
  pieza(cabeza, GEO.esfera(), mPiel, { s: [0.24, 0.24, 0.23] });
  pieza(cabeza, GEO.cono(), mPiel, { p: [0, -0.03, 0.26], s: [0.05, 0.16, 0.05], r: [Math.PI / 2 + 0.3, 0, 0], borde: 0.012 });
  pieza(cabeza, GEO.esfera(), plano('#3a1f3c'), { p: [0, -0.13, 0.18], s: [0.08, 0.02, 0.03], borde: 0, sombra: false });
  for (const x of [-0.09, 0.09]) {
    P.ojos.push(ojo(cabeza, x, 0.04, 0.18, { tam: 0.065, iris: '#ff4fd8', pupila: 'rendija', brillo: 2.2, mats }));
  }
  // Melena.
  for (const lado of [-1, 1]) {
    pieza(cabeza, GEO.esfera(), mPelo, { p: [lado * 0.2, -0.1, -0.05], s: [0.1, 0.22, 0.12], borde: 0.014 });
  }
  // Sombrero puntiagudo doblado.
  const mSomb = toon('#5a2d8a', { brillo: 0.25, emisivo: '#3a1060' });
  const sombrero = eje(cabeza, [0, 0.16, 0]);
  P.extra.sombrero = sombrero;
  pieza(sombrero, GEO.cilindro(), mSomb, { s: [0.44, 0.025, 0.44], borde: 0.015 });
  pieza(sombrero, GEO.toro(), toon('#c27bff', { brillo: 0.6 }), { p: [0, 0.06, 0], s: [0.21, 0.21, 0.35], r: [Math.PI / 2, 0, 0], borde: 0 });
  const punta1 = eje(sombrero, [0, 0.03, 0]);
  pieza(punta1, GEO.cono(), mSomb, { p: [0, 0.22, 0], s: [0.22, 0.45, 0.22] });
  const punta2 = eje(punta1, [0, 0.4, 0], [0.5, 0, 0.2]);
  pieza(punta2, GEO.cono(), mSomb, { p: [0, 0.12, 0], s: [0.09, 0.26, 0.09], borde: 0.012 });
  P.extra.punta = punta2;

  // Tres ovillos que orbitan.
  const orbita = eje(cuerpo, [0, 0.8, 0]);
  P.extra.orbita = orbita;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const b = eje(orbita, [Math.cos(a) * 0.78, 0, Math.sin(a) * 0.78]);
    const m = toon('#b25cff', { brillo: 0.9, emisivo: '#9b30ff' });
    mats.push(m);
    pieza(b, GEO.esfera(), m, { s: 0.11, borde: 0.012 });
    pieza(b, GEO.toroFino(), toon('#f0d4ff', { brillo: 0.8 }), { s: 0.115, r: [0.5, i, 0], borde: 0, sombra: false });
  }

  raiz.userData = { partes: P, mats, tipo: 'bruja', alturaCabeza: 2.4 };
  return compactar(raiz);
}

// ───────────────────────────── Proyectiles ──────────────────────────────────

const matsProyectil = {};
function mp(clave, f) { return matsProyectil[clave] || (matsProyectil[clave] = f()); }

/** Proyectiles: hueso (Matías), ovillo (Gio), corazón (los gemelos), estambre (gatos). */
export function crearProyectil(tipo) {
  const o = new THREE.Group();
  if (tipo === 'hueso') {
    const m = mp('hueso', () => toon('#fff3dc', { brillo: 0.25, emisivo: '#ffe2a8' }));
    pieza(o, GEO.cilindro(), m, { s: [0.05, 0.3, 0.05], r: [0, 0, Math.PI / 2], borde: 0.015, sombra: false });
    for (const x of [-0.16, 0.16]) for (const z of [-0.05, 0.05]) {
      pieza(o, GEO.esferaBaja(), m, { p: [x, 0, z], s: 0.065, borde: 0.012, sombra: false });
    }
  } else if (tipo === 'ovillo') {
    const m = mp('ovillo', () => toon('#ff9a3d', { brillo: 0.35, emisivo: '#ff7a00' }));
    pieza(o, GEO.esfera(), m, { s: 0.13, borde: 0.014, sombra: false });
    const h = mp('ovilloHilo', () => toon('#ffd9a3', { brillo: 0.4 }));
    pieza(o, GEO.toroFino(), h, { s: 0.135, r: [0.5, 0.2, 0], borde: 0, sombra: false });
    pieza(o, GEO.toroFino(), h, { s: 0.135, r: [1.4, 1.1, 0], borde: 0, sombra: false });
  } else if (tipo === 'corazon') {
    const m = mp('corazon', () => toon('#ff6f9f', { brillo: 0.7, emisivo: '#ff3f7f' }));
    pieza(o, GEO.esferaBaja(), m, { p: [-0.055, 0.03, 0], s: 0.075, borde: 0.01, sombra: false });
    pieza(o, GEO.esferaBaja(), m, { p: [0.055, 0.03, 0], s: 0.075, borde: 0.01, sombra: false });
    pieza(o, GEO.cono(), m, { p: [0, -0.06, 0], s: [0.11, 0.13, 0.07], r: [Math.PI, 0, 0], borde: 0.01, sombra: false });
  } else {
    const m = mp('estambre', () => toon('#c05cff', { brillo: 1.3, emisivo: '#a12cff' }));
    pieza(o, GEO.esfera(), m, { s: 0.2, borde: 0.016, sombra: false });
    const h = mp('estambreHilo', () => toon('#f3d6ff', { brillo: 1 }));
    pieza(o, GEO.toroFino(), h, { s: 0.205, r: [0.8, 0.3, 0], borde: 0, sombra: false });
  }
  return o;
}

// ─────────────────────────── Estelas y pollito ─────────────────────────────

let texEstela = null;
/** Lágrima de luz: transparente en la cola y brillante en la punta (+x). */
function texturaEstela() {
  if (!texEstela) {
    texEstela = lienzoTextura(128, 32, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.7, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,1)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, h / 2);
      c.quadraticCurveTo(w * 0.7, 2, w, h / 2);
      c.quadraticCurveTo(w * 0.7, h - 2, 0, h / 2);
      c.fill();
    });
    texEstela.wrapS = texEstela.wrapT = THREE.ClampToEdgeWrapping;
  }
  return texEstela;
}
let geoEstela = null;

/**
 * Estela plana (sobre el piso, a la altura del proyectil) que apunta a +x.
 * Se escala a lo largo con la velocidad y se gira con rotation.y.
 */
export function crearEstela(color) {
  if (!geoEstela) {
    geoEstela = new THREE.PlaneGeometry(1, 1);
    geoEstela.rotateX(-Math.PI / 2);
    geoEstela.translate(-0.5, 0, 0); // la punta queda en el origen
  }
  const m = new THREE.Mesh(geoEstela, new THREE.MeshBasicMaterial({
    map: texturaEstela(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  m.userData.propio = true;
  return m;
}

/** Halo brillante para el disparo súper. */
export function crearHalo(color, tam = 0.5) {
  const m = new THREE.Mesh(GEO.esferaBaja(), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.scale.setScalar(tam);
  return m;
}

/**
 * Pierna de pollo asada que baja en un paracaídas de cuadritos rosas. Partes:
 * `pollo` (la pieza que gira), `paracaidas`, `rayo` (columna de luz mientras
 * cae) y `aro` (marca verde en el piso).
 */
export function crearPollo() {
  const o = new THREE.Group();
  const pollo = new THREE.Group();
  pollo.position.y = 0.45;
  o.add(pollo);
  const carne = toon('#c8742e', { brillo: 0.25, emisivo: '#5a2a08' });
  const dorado = toon('#e8a04a', { brillo: 0.35 });
  const hueso = toon('#fff3dc', { brillo: 0.2 });
  pieza(pollo, GEO.esfera(), carne, { p: [0.08, 0, 0], s: [0.3, 0.24, 0.24], borde: 0.02 });
  pieza(pollo, GEO.esferaBaja(), dorado, { p: [0.14, 0.1, 0.04], s: [0.16, 0.08, 0.12], borde: 0, sombra: false });
  pieza(pollo, GEO.cilindro(), hueso, { p: [-0.24, 0, 0], s: [0.06, 0.22, 0.06], r: [0, 0, Math.PI / 2], borde: 0.012 });
  pieza(pollo, GEO.esferaBaja(), hueso, { p: [-0.37, 0.04, 0.03], s: 0.065, borde: 0.012 });
  pieza(pollo, GEO.esferaBaja(), hueso, { p: [-0.37, -0.04, -0.03], s: 0.065, borde: 0.012 });
  // Brillito de "recién horneado".
  pieza(pollo, GEO.esferaBaja(), plano('#fff6d0', 0.9), { p: [0.02, 0.16, 0.12], s: [0.06, 0.03, 0.04], borde: 0, sombra: false });

  const paracaidas = new THREE.Group();
  paracaidas.position.y = 1.35;
  const tela = lienzoTextura(64, 64, (c, w) => {
    c.fillStyle = '#ff8fb1';
    c.fillRect(0, 0, w, w);
    c.fillStyle = '#fff4f7';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) c.fillRect(x * 16, y * 16, 16, 16);
  }, [3, 1]);
  const cupula = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon('#ffffff', { mapa: tela }));
  cupula.scale.set(0.62, 0.38, 0.62);
  cupula.material.side = THREE.DoubleSide;
  paracaidas.add(cupula);
  const cuerda = plano('#6a4a3a');
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const c = new THREE.Mesh(GEO.cilindroBajo(), cuerda);
    c.scale.set(0.012, 0.9, 0.012);
    c.position.set(Math.cos(a) * 0.3, -0.42, Math.sin(a) * 0.3);
    c.rotation.set(Math.sin(a) * -0.32, 0, Math.cos(a) * 0.32);
    paracaidas.add(c);
  }
  o.add(paracaidas);

  const rayo = new THREE.Mesh(GEO.cilindroBajo(), new THREE.MeshBasicMaterial({ color: '#b8ffb0', transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending }));
  rayo.scale.set(0.45, 14, 0.45);
  rayo.position.y = 7;
  const aro = new THREE.Mesh(GEO.anillo(), new THREE.MeshBasicMaterial({ color: '#7dff8a', transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
  aro.rotation.x = -Math.PI / 2;
  aro.position.y = 0.04;
  aro.scale.setScalar(0.85);
  const sombra = new THREE.Mesh(GEO.disco(), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.25, depthWrite: false }));
  sombra.rotation.x = -Math.PI / 2;
  sombra.position.y = 0.02;
  o.add(rayo, aro, sombra);
  o.userData.partesPollo = { pollo, paracaidas, rayo, aro, sombra };
  return o;
}

// ───────────────────────────── Obstáculos ───────────────────────────────────

/** Obstáculos dentro de la arena. Su radio de choque es 1 a escala 1. */
export function crearObstaculo(tipo) {
  const o = new THREE.Group();
  if (tipo === 'barril') {
    // Maceta grande con flores.
    pieza(o, GEO.cilindro(), toon('#c4683e'), { p: [0, 0.35, 0], s: [0.9, 0.7, 0.9] });
    pieza(o, GEO.toro(), toon('#a8532e'), { p: [0, 0.7, 0], s: [0.9, 0.9, 0.9], r: [Math.PI / 2, 0, 0], borde: 0.02 });
    pieza(o, GEO.esfera(), toon('#5ea84a'), { p: [0, 0.85, 0], s: [0.78, 0.38, 0.78] });
    const colores = ['#ff7fa8', '#ffd35c', '#ffffff', '#ff9a4a', '#c79bf0'];
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4;
      const r = 0.25 + (i % 3) * 0.17;
      pieza(o, GEO.esferaBaja(), toon(colores[i % colores.length]), { p: [Math.cos(a) * r, 1.08, Math.sin(a) * r], s: 0.12, borde: 0.015 });
    }
  } else if (tipo === 'tocon') {
    pieza(o, GEO.cilindro(), toon('#7a5233'), { p: [0, 0.3, 0], s: [0.9, 0.6, 0.9] });
    pieza(o, GEO.cilindro(), toon('#d8b07a'), { p: [0, 0.61, 0], s: [0.82, 0.02, 0.82], borde: 0 });
    pieza(o, GEO.toroFino(), toon('#a7804f'), { p: [0, 0.63, 0], s: 0.5, r: [Math.PI / 2, 0, 0], borde: 0 });
    pieza(o, GEO.toroFino(), toon('#a7804f'), { p: [0, 0.63, 0], s: 0.25, r: [Math.PI / 2, 0, 0], borde: 0 });
    // Hongos.
    for (const [x, z, s] of [[0.75, 0.3, 1], [0.6, 0.6, 0.7]]) {
      pieza(o, GEO.cilindro(), toon('#f4ead8'), { p: [x, 0.12 * s, z], s: [0.06 * s, 0.24 * s, 0.06 * s] });
      pieza(o, GEO.esfera(), toon('#e84b4b'), { p: [x, 0.25 * s, z], s: [0.17 * s, 0.1 * s, 0.17 * s] });
    }
  } else if (tipo === 'raiz') {
    const m = toon('#6e4a2e');
    pieza(o, GEO.medioToro(), m, { p: [0, 0, 0], s: [0.85, 0.85, 2.6], borde: 0.03 });
    pieza(o, GEO.medioToro(), m, { p: [0, 0, 0], s: [0.6, 0.65, 2.2], r: [0, 1.3, 0], borde: 0.03 });
    pieza(o, GEO.esfera(), toon('#4f8a3f'), { p: [0.2, 0.75, 0.1], s: [0.3, 0.12, 0.25] });
  } else if (tipo === 'cristal') {
    for (const [x, z, h, r] of [[0, 0, 1.6, 0.42], [0.42, 0.2, 1, 0.3], [-0.35, 0.3, 0.8, 0.28], [0.1, -0.4, 0.7, 0.25]]) {
      pieza(o, GEO.octa(), toon('#9fd8ff', { brillo: 0.55, emisivo: '#6a8cff' }), { p: [x, h * 0.45, z], s: [r, h * 0.6, r], r: [0, x * 3, (x - z) * 0.4] });
    }
  } else {
    // Ovillo gigante de la bruja.
    pieza(o, GEO.esfera(), toon('#7d36c2', { brillo: 0.25 }), { p: [0, 0.8, 0], s: 0.85 });
    for (let i = 0; i < 5; i++) {
      pieza(o, GEO.toroFino(), toon('#b77bf0', { brillo: 0.4 }), { p: [0, 0.8, 0], s: 0.86, r: [i * 0.7, i * 1.1, 0], borde: 0, sombra: false });
    }
  }
  return o;
}

// ───────────────────────────── Decoración ───────────────────────────────────

export function casita(color, techo) {
  const o = new THREE.Group();
  pieza(o, GEO.caja(), toon(color), { p: [0, 0.9, 0], s: [1.9, 1.8, 1.7], borde: 0.03 });
  pieza(o, GEO.conoBajo(), toon(techo), { p: [0, 2.35, 0], s: [1.65, 1.1, 1.5], r: [0, Math.PI / 4, 0], borde: 0.035 });
  const luz = toon('#ffd36a', { brillo: 1.1, emisivo: '#ffb43a' });
  pieza(o, GEO.caja(), luz, { p: [-0.45, 1.1, 0.86], s: [0.4, 0.42, 0.04], borde: 0.015, sombra: false });
  pieza(o, GEO.caja(), luz, { p: [0.5, 1.1, 0.86], s: [0.4, 0.42, 0.04], borde: 0.015, sombra: false });
  pieza(o, GEO.caja(), toon('#6b3f24'), { p: [0, 0.45, 0.86], s: [0.45, 0.9, 0.05], borde: 0.015 });
  pieza(o, GEO.caja(), toon('#c9c0b3'), { p: [0.55, 2.4, -0.2], s: [0.25, 0.6, 0.25], borde: 0.015 });
  return o;
}

export function arbolRedondo(verde = '#5cae4f', tronco = '#7a5233', tam = 1) {
  const o = new THREE.Group();
  pieza(o, GEO.cilindro(), toon(tronco), { p: [0, 0.5 * tam, 0], s: [0.16 * tam, 1 * tam, 0.16 * tam] });
  pieza(o, GEO.esfera(), toon(verde), { p: [0, 1.45 * tam, 0], s: 0.85 * tam, borde: 0.04 });
  pieza(o, GEO.esfera(), toon(verde), { p: [0.45 * tam, 1.2 * tam, 0.2 * tam], s: 0.55 * tam, borde: 0.035 });
  pieza(o, GEO.esfera(), toon(verde), { p: [-0.4 * tam, 1.25 * tam, -0.15 * tam], s: 0.6 * tam, borde: 0.035 });
  return o;
}

export function pino(verde = '#2f7a55', tam = 1) {
  const o = new THREE.Group();
  pieza(o, GEO.cilindro(), toon('#5b3b24'), { p: [0, 0.3 * tam, 0], s: [0.14 * tam, 0.6 * tam, 0.14 * tam] });
  const m = toon(verde);
  for (let i = 0; i < 3; i++) {
    pieza(o, GEO.cono(), m, { p: [0, (0.9 + i * 0.55) * tam, 0], s: [(0.9 - i * 0.22) * tam, 0.95 * tam, (0.9 - i * 0.22) * tam], borde: 0.035 });
  }
  return o;
}

export function farol() {
  const o = new THREE.Group();
  pieza(o, GEO.cilindro(), toon('#3b3946'), { p: [0, 0.9, 0], s: [0.05, 1.8, 0.05], borde: 0.015 });
  pieza(o, GEO.esfera(), toon('#ffe08a', { brillo: 1.6, emisivo: '#ffc94a' }), { p: [0, 1.9, 0], s: 0.16, borde: 0.015 });
  pieza(o, GEO.cono(), toon('#3b3946'), { p: [0, 2.08, 0], s: [0.18, 0.12, 0.18], borde: 0.012 });
  return o;
}

export function hongo(tam = 1, color = '#e84b4b', brillo = 0) {
  const o = new THREE.Group();
  pieza(o, GEO.cilindro(), toon('#f4ead8'), { p: [0, 0.2 * tam, 0], s: [0.09 * tam, 0.4 * tam, 0.09 * tam] });
  pieza(o, GEO.esfera(), toon(color, { brillo, emisivo: color }), { p: [0, 0.42 * tam, 0], s: [0.3 * tam, 0.17 * tam, 0.3 * tam] });
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1;
    pieza(o, GEO.esferaBaja(), toon('#fff6ea'), { p: [Math.cos(a) * 0.17 * tam, 0.53 * tam, Math.sin(a) * 0.17 * tam], s: 0.04 * tam, borde: 0, sombra: false });
  }
  return o;
}

export function roca(color = '#8d8a99', tam = 1) {
  const o = new THREE.Group();
  pieza(o, GEO.ico(), toon(color), { p: [0, 0.25 * tam, 0], s: [0.55 * tam, 0.4 * tam, 0.45 * tam], r: [0.3, tam, 0.2], borde: 0.03 });
  return o;
}

export function cristalGrande(color = '#a9b8ff', tam = 1) {
  const o = new THREE.Group();
  const m = toon(color, { brillo: 0.7, emisivo: color });
  for (const [x, z, h, r, k] of [[0, 0, 2.2, 0.5, 0], [0.5, 0.2, 1.4, 0.34, 0.35], [-0.45, 0.25, 1.2, 0.3, -0.4]]) {
    pieza(o, GEO.octa(), m, { p: [x * tam, h * 0.5 * tam, z * tam], s: [r * tam, h * 0.62 * tam, r * tam], r: [0, 0, k], borde: 0.03 });
  }
  return o;
}

export function caldero() {
  const o = new THREE.Group();
  pieza(o, GEO.esfera(), toon('#2c2a33'), { p: [0, 0.55, 0], s: [0.8, 0.6, 0.8] });
  pieza(o, GEO.toro(), toon('#3c3946'), { p: [0, 1.1, 0], s: [0.6, 0.6, 0.5], r: [Math.PI / 2, 0, 0], borde: 0.02 });
  const sopa = pieza(o, GEO.disco(), toon('#8cff5a', { brillo: 1.4, emisivo: '#5cff3a' }), { p: [0, 1.17, 0], s: 0.55, r: [-Math.PI / 2, 0, 0], borde: 0, sombra: false });
  o.userData.sopa = sopa;
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1;
    pieza(o, GEO.cilindro(), toon('#2c2a33'), { p: [Math.cos(a) * 0.5, 0.12, Math.sin(a) * 0.5], s: [0.07, 0.3, 0.07] });
  }
  return o;
}

export function cabana() {
  const o = new THREE.Group();
  const madera = toon('#8a5a36');
  for (let i = 0; i < 5; i++) {
    pieza(o, GEO.cilindro(), madera, { p: [0, 0.25 + i * 0.42, 0], s: [0.22, 3.6, 0.22], r: [0, 0, Math.PI / 2], borde: 0.02 });
  }
  pieza(o, GEO.conoBajo(), toon('#4f6b3a'), { p: [0, 3.0, 0], s: [2.6, 1.3, 1.9], r: [0, Math.PI / 4, 0], borde: 0.035 });
  pieza(o, GEO.caja(), toon('#ffcf6a', { brillo: 1 }), { p: [1.05, 1.1, 0.2], s: [0.4, 0.4, 0.05], borde: 0.012, sombra: false });
  // Raíces sobre la puerta.
  const raiz = toon('#5f3e24');
  for (let i = 0; i < 4; i++) {
    pieza(o, GEO.medioToro(), raiz, { p: [-0.3 + i * 0.2, 0.2, 0.3], s: [0.4, 0.8 + i * 0.1, 0.6], r: [0, 0, i * 0.2], borde: 0.02 });
  }
  return o;
}

export function portal() {
  const o = new THREE.Group();
  const arco = pieza(o, GEO.toro(), toon('#b98cff', { brillo: 1.2, emisivo: '#8a4dff' }), { p: [0, 1.6, 0], s: [1.25, 1.5, 1.2], borde: 0.03 });
  const velo = pieza(o, GEO.disco(), plano('#d6b8ff', 0.55), { p: [0, 1.6, 0], s: [1.15, 1.42, 1], borde: 0, sombra: false });
  for (const x of [-1.35, 1.35]) pieza(o, GEO.octa(), toon('#9fd8ff', { brillo: 0.8 }), { p: [x, 0.5, 0], s: [0.28, 0.6, 0.28] });
  o.userData.velo = velo;
  o.userData.arco = arco;
  return o;
}

export function banca() {
  const o = new THREE.Group();
  const m = toon('#a8693c');
  pieza(o, GEO.caja(), m, { p: [0, 0.45, 0], s: [1.6, 0.08, 0.5], borde: 0.018 });
  pieza(o, GEO.caja(), m, { p: [0, 0.8, -0.24], s: [1.6, 0.35, 0.06], borde: 0.018 });
  for (const x of [-0.7, 0.7]) pieza(o, GEO.caja(), toon('#3b3946'), { p: [x, 0.22, 0], s: [0.08, 0.45, 0.45], borde: 0.012 });
  return o;
}

export function fuente() {
  const o = new THREE.Group();
  const piedra = toon('#c8c1d0');
  pieza(o, GEO.cilindro(), piedra, { p: [0, 0.25, 0], s: [1.5, 0.5, 1.5], borde: 0.03 });
  pieza(o, GEO.disco(), toon('#6fd0ff', { brillo: 0.4 }), { p: [0, 0.51, 0], s: 1.35, r: [-Math.PI / 2, 0, 0], borde: 0, sombra: false });
  pieza(o, GEO.cilindro(), piedra, { p: [0, 0.9, 0], s: [0.18, 0.9, 0.18], borde: 0.02 });
  pieza(o, GEO.cilindro(), piedra, { p: [0, 1.35, 0], s: [0.6, 0.12, 0.6], borde: 0.02 });
  const chorro = pieza(o, GEO.esfera(), toon('#a8e6ff', { brillo: 0.6 }), { p: [0, 1.55, 0], s: [0.2, 0.3, 0.2], borde: 0, sombra: false });
  o.userData.chorro = chorro;
  return o;
}

/** Jaula de estambre donde la bruja tiene a Chopper o a Topper. */
export function jaula() {
  const o = new THREE.Group();
  const m = toon('#a34ff0', { brillo: 0.9, emisivo: '#7a1fd6' });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    pieza(o, GEO.cilindroBajo(), m, { p: [Math.cos(a) * 0.62, 0.65, Math.sin(a) * 0.62], s: [0.035, 1.3, 0.035], borde: 0.01, sombra: false });
  }
  pieza(o, GEO.toroFino(), m, { p: [0, 1.3, 0], s: 0.62, r: [Math.PI / 2, 0, 0], borde: 0, sombra: false });
  pieza(o, GEO.toroFino(), m, { p: [0, 0.05, 0], s: 0.62, r: [Math.PI / 2, 0, 0], borde: 0, sombra: false });
  pieza(o, GEO.cono(), m, { p: [0, 1.55, 0], s: [0.66, 0.5, 0.66], borde: 0.012, sombra: false });
  return o;
}

/** Libera la memoria de un modelo que ya no se usa (las geometrías se comparten). */
export function soltarModelo(o) {
  o.traverse((n) => {
    if (n.isMesh && n.geometry.userData.propia) n.geometry.dispose();
    if (n.isMesh && !n.userData.esBorde) {
      const ms = Array.isArray(n.material) ? n.material : [n.material];
      for (const m of ms) if (!Object.values(matsProyectil).includes(m)) m.dispose();
    }
  });
}
