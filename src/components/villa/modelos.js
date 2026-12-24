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

/**
 * Pinceladas de pelo y tela: vetas largas y finas pegadas a la pieza (se mueven con
 * ella) y un poco de sombra propia por debajo. De lejos se apagan solas, para que no
 * hiervan en una pantalla chica.
 */
function conPinceladas(sh) {
  conLuzDeBorde(sh);
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vPincel;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPincel = position;');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec3 vPincel;
      float azarPincel(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float veta(vec3 p) {
        vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(azarPincel(i), azarPincel(i + vec3(1,0,0)), f.x), mix(azarPincel(i + vec3(0,1,0)), azarPincel(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(azarPincel(i + vec3(0,0,1)), azarPincel(i + vec3(1,0,1)), f.x), mix(azarPincel(i + vec3(0,1,1)), azarPincel(i + vec3(1,1,1)), f.x), f.y), f.z);
      }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 pin = vPincel + vec3(0.0, 0.0, vPincel.y * 0.35);
      float cerca = 1.0 - smoothstep(0.35, 1.1, length(fwidth(pin * vec3(58.0, 13.0, 58.0))));
      float pelito = veta(pin * vec3(58.0, 13.0, 58.0) + 40.0) - 0.5, mancha = veta(pin * vec3(9.0, 5.0, 9.0) + 90.0) - 0.5;
      diffuseColor.rgb *= 1.0 + pelito * 0.2 * cerca + mancha * 0.1;`)
    .replace('float contraluz =', 'outgoingLight *= mix(0.86, 1.0, smoothstep(-0.85, 0.15, normal.y));\n      float contraluz =');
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

const BORDE = new THREE.MeshBasicMaterial({ color: '#33191c', side: THREE.BackSide });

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
  toroBajo: () => g('toroBajo', () => new THREE.TorusGeometry(1, 0.08, 4, 18)),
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
export function fusionar(grupo, { unaSombra = false, guardadas = null } = {}) {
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
  let turno = 0;
  for (const L of lotes.values()) {
    // Mismo personaje ya armado antes: se reusa la malla y solo cambian los materiales.
    const lista = guardadas?.[turno++];
    if (lista) { salida.add(mallaDeLote(lista, L)); continue; }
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
      const c = m.material.color, CV = G.attributes.color;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(mat).toArray(pos, (a + i) * 3);
        v.fromBufferAttribute(N, i).applyMatrix3(normal).normalize().toArray(nor, (a + i) * 3);
        if (U) { uv[(a + i) * 2] = U.getX(i); uv[(a + i) * 2 + 1] = U.getY(i); }
        if (col) { col[(a + i) * 3] = c.r * (CV ? CV.getX(i) : 1); col[(a + i) * 3 + 1] = c.g * (CV ? CV.getY(i) : 1); col[(a + i) * 3 + 2] = c.b * (CV ? CV.getZ(i) : 1); }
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
    geo.userData.propia = !guardadas;
    guardadas?.push(geo);
    salida.add(mallaDeLote(geo, L));
  }
  return salida;
}

function mallaDeLote(geo, L) {
  let material = L.material;
  if (L.liso && !L.borde) { material = L.llano ? plano('#ffffff') : toon('#ffffff'); material.vertexColors = true; }
  const malla = new THREE.Mesh(geo, material);
  malla.castShadow = L.sombra;
  malla.receiveShadow = !L.borde;
  malla.userData.esBorde = L.borde;
  return malla;
}

/**
 * Aligera un personaje sin quitarle articulaciones: dentro de cada parte que se
 * mueve, las piezas fijas quedan en una sola malla. De unas 70 mallas baja a
 * unas 25, y todos los materiales quedan en `userData.mats` para los destellos.
 */
const armados = new Map();
export function compactar(raiz, clave = null) {
  const P = raiz.userData.partes;
  const sueltas = new Set([P.lengua, P.boca, ...P.hilos, ...Object.values(P.extra)].filter((x) => x?.isMesh));
  const grupos = [];
  raiz.traverse((n) => { if (!n.isMesh) grupos.push(n); });
  // Con `clave`, las mallas se comparten entre todos los personajes iguales.
  if (clave && !armados.has(clave)) armados.set(clave, []);
  const memoria = clave ? armados.get(clave) : null;
  grupos.forEach((g, turno) => {
    const fijas = g.children.filter((n) => n.isMesh && !sueltas.has(n));
    if (fijas.length < 2) return;
    const lote = new THREE.Group();
    lote.add(...fijas);
    for (const m of [...fusionar(lote, { unaSombra: true, guardadas: memoria ? (memoria[turno] || (memoria[turno] = [])) : null }).children]) g.add(m);
  });
  const mats = new Set();
  raiz.traverse((n) => { if (n.isMesh && n.material.isMeshToonMaterial) mats.add(n.material); });
  for (const m of mats) if (m.vertexColors) { m.onBeforeCompile = conPinceladas; m.customProgramCacheKey = () => 'toon-pincel'; }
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
