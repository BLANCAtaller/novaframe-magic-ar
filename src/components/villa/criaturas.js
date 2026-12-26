/**
 * Las criaturas de Las Tierras: vecinos del bosque, la costa y el valle, los
 * enemigos nuevos y El Descosido.
 *
 * Se esculpen igual que los demás personajes, pero al terminar todo el cuerpo
 * queda en una sola piel amarrada a sus articulaciones (`amarrarCri`): en vez
 * de unas 50 mallas, cada una se dibuja con 3 a 7. Por fuera no se nota: traen
 * las mismas `userData.partes` y aceptan `posar`, `gesticular`, `desenredar`,
 * el destello de golpe y la silueta.
 *
 * Para moverlas todas: `moverCriatura(modelo, pose)`.
 */

import * as THREE from 'three';
import { GEO, toon, plano, pieza, eje, compactar, lienzoTextura } from './modelos.js';
import { esculpir, cortarTela } from './escultura.js';
import { posar, gesticular, GESTOS_HECHOS } from './animacion.js';
import { clamp, TAU } from './datos.js';

// ───────────────────────────── Taller ───────────────────────────────────────

const guardaCri = new Map();
const unaVezCri = (k, f) => { if (!guardaCri.has(k)) guardaCri.set(k, f()); return guardaCri.get(k); };
const suaveCri = (x) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
const mezclaCri = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
const tonoCri = (c, k) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;

/** Figuras ligeras: aquí todo se cuenta, porque cada cara también lleva contorno. */
const GC = {
  bola: () => unaVezCri('g-bola', () => new THREE.SphereGeometry(1, 10, 7)),
  globo: () => unaVezCri('g-globo', () => new THREE.SphereGeometry(1, 14, 6, 0, TAU, 0, Math.PI * 0.6).rotateX(Math.PI / 2)),
  bolita: () => unaVezCri('g-bolita', () => new THREE.SphereGeometry(1, 7, 5)),
  redonda: () => unaVezCri('g-redonda', () => new THREE.SphereGeometry(1, 16, 11)),
  /** Media esfera que mira a +z: iris, pupilas y brillos. */
  tapa: () => unaVezCri('g-tapa', () => new THREE.SphereGeometry(1, 16, 3, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2)),
  tapita: () => unaVezCri('g-tapita', () => new THREE.SphereGeometry(1, 8, 2, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2)),
  parpado: () => unaVezCri('g-parpado', () => new THREE.SphereGeometry(1, 14, 5, 0, TAU, 0, Math.PI / 2)),
  /** Mechón de pelo: gordo en la raíz, en punta al final. */
  mechon: () => unaVezCri('g-mechon', () => new THREE.LatheGeometry([[0, -0.3], [0.75, -0.12], [1, 0.2], [0.66, 0.62], [0, 1.1]].map(([x, y]) => new THREE.Vector2(x, y)), 5)),
  gema: () => unaVezCri('g-gema', () => new THREE.SphereGeometry(1, 4, 2)),
  arco: () => unaVezCri('g-arco', () => new THREE.TorusGeometry(1, 0.13, 5, 12, Math.PI)),
  aro: () => unaVezCri('g-aro', () => new THREE.TorusGeometry(1, 0.09, 5, 22)),
  dona: () => unaVezCri('g-dona', () => new THREE.TorusGeometry(1, 0.22, 6, 16)),
  hebra: () => unaVezCri('g-hebra', () => new THREE.CylinderGeometry(1, 1, 1, 4, 1, true)),
  palo: () => unaVezCri('g-palo', () => new THREE.CylinderGeometry(1, 1, 1, 6)),
  tubo: () => unaVezCri('g-tubo', () => new THREE.CylinderGeometry(1, 1, 1, 14)),
  punta: () => unaVezCri('g-punta', () => new THREE.ConeGeometry(1, 1, 6)),
  /** Pompón de cempasúchil: tres pisos de pétalos rizados, más hondos entre uno y otro. */
  cempa: () => unaVezCri('g-cempa', () => {
    const pos = [], col = [], ind = [], N = 14, pisos = [[1, 0], [1.02, 0.22], [0.7, 0.3], [0.78, 0.55], [0.42, 0.58], [0.46, 0.8], [0, 0.72]];
    const claro = new THREE.Color('#ffffff'), hondo = new THREE.Color('#c9683c'), c = new THREE.Color();
    pisos.forEach(([r, y], j) => {
      for (let i = 0; i < N; i++) {
        const a = (i / N) * TAU, onda = j % 2 ? 1 + 0.13 * ((i + (j >> 1)) % 2 ? 1 : -1) : 1;
        pos.push(Math.cos(a) * r * onda, y + (j % 2 ? 0.05 * (i % 2 ? 1 : -1) : 0), Math.sin(a) * r * onda);
        c.copy(j % 2 ? claro : hondo).toArray(col, col.length);
      }
    });
    for (let j = 0; j < pisos.length - 1; j++) for (let i = 0; i < N; i++) {
      const a = j * N + i, b = j * N + ((i + 1) % N);
      ind.push(a, a + N, b, b, a + N, b + N);
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    G.setIndex(ind);
    G.computeVertexNormals();
    return G;
  }),
};

/** Color mate. Es solo la receta: al amarrar, todos viajan pintados en una malla. */
const mateCri = (color, doble = false) => unaVezCri(`m${color}${doble}`, () => { const m = toon(color); m.userData = { lote: 'liso', doble }; return m; });
/** Color que no necesita luz: pupilas (k = 1) y brasas (k > 1). */
const luzCri = (color, k = 1) => unaVezCri(`l${color}${k}`, () => { const m = plano(color); m.color.multiplyScalar(k); m.userData.lote = 'luz'; return m; });
const pintadoCri = () => unaVezCri('pintado', () => { const m = toon('#ffffff'); m.vertexColors = true; m.userData.lote = 'liso'; return m; });

/**
 * Esculpe y coloca. El contorno se esculpe aparte y con menos detalle (`ralo`):
 * nadie ve sus caras y ahorra casi un tercio del peso.
 */
let bastoCri = 1;
function tallaCri(padre, id, bultos, base, manchas = [], { paso = 0.028, grosor = 0.014, ralo = 1.6, p, r, s = 1 } = {}) {
  // Los enemigos salen en manada: se esculpen con menos detalle (`bastoCri`).
  paso *= /-[pc]$/.test(id) ? 1 + (bastoCri - 1) * 0.45 : bastoCri;
  id += bastoCri;
  const F = esculpir(`cri-${id}`, bultos, base, base, manchas, { paso });
  const m = pieza(padre, F.geo, pintadoCri(), { p, r, s, borde: 0 });
  if (grosor) {
    const o = new THREE.Mesh(esculpir(`cri-${id}-b`, bultos, 'b', '#000000', [], { paso: paso * ralo, grosor }).borde, CONTORNO_CRI);
    o.userData.esBorde = true;
    m.add(o);
  }
  return m;
}
const CONTORNO_CRI = new THREE.MeshBasicMaterial({ color: '#33191c', side: THREE.BackSide });
const SOMBRA_CRI = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });

/** Pone una pieza chica con geometría ligera. */
function ponCri(padre, geo, mat, p, s, r, borde = 0.011) {
  const m = pieza(padre, geo, mat, { p, s, r, borde, sombra: borde > 0 });
  // El contorno de una bola puede ser más tosco que la bola: solo se ve su orilla.
  const [menor, k] = geo === GC.redonda() ? [GC.bola(), 1.025] : geo === GC.bola() ? [GC.bolita(), 1.05] : [null];
  if (menor && borde) { m.children[0].geometry = menor; m.children[0].scale.multiplyScalar(k); }
  return m;
}
/** Una vara entre dos puntos. */
const ARRIBA_CRI = new THREE.Vector3(0, 1, 0);
function varaCri(padre, a, b, r, mat, borde = 0.009, geo = GC.palo()) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length();
  const m = ponCri(padre, geo, mat, A.addScaledVector(d, 0.5).toArray(), [r, l, r], undefined, borde);
  m.quaternion.setFromUnitVectors(ARRIBA_CRI, d.normalize());
  return m;
}

/** Mechoncitos que rompen la orilla lisa del cuerpo: [x, y, z, largo, hacia]. */
function mechonesCri(padre, color, lista, gordo = 0.045) {
  for (const [x, y, z, l, hacia] of lista) for (const q of x ? [-1, 1] : [1]) {
    const m = ponCri(padre, GC.mechon(), mateCri(color), [q * x, y, z], [gordo, l, gordo * 0.7], undefined, 0.01);
    m.quaternion.setFromUnitVectors(ARRIBA_CRI, new THREE.Vector3(q * hacia[0], hacia[1], hacia[2]).normalize());
  }
}
/** Sonrisa pintada: se ve siempre, aunque la boca esté cerrada. */
const sonrisaCri = (cabeza, p, s, color = '#2a1216', gira = 0.1) => ponCri(cabeza, GC.arco(), luzCri(color), p, s, [Math.PI + gira, 0, 0], 0);
/** Bufanda tejida a rayas, con una punta suelta que vuela al correr. */
function bufandaCri(cuerpo, P, p, radio, colores, { gordo = 0.2, gira = 0.2, vueltas = 3, cae = [0.6, 0.9], largo = 0.34 } = {}) {
  for (let i = 0; i < vueltas; i++) ponCri(cuerpo, GC.dona(), mateCri(colores[i % colores.length]), [p[0], p[1] - i * radio[0] * gordo * 0.72, p[2] + i * 0.012], [radio[0] * (1 + i * 0.05), radio[1] * (1 + i * 0.05), radio[0] * gordo * 3.4], [Math.PI / 2 + gira, 0, 0], 0.011);
  const e = eje(cuerpo, [radio[0] * cae[0], p[1] - radio[0] * gordo * 0.8, p[2] + radio[1] * cae[1]]);
  P.extra.bufanda = e;
  const n = 5, paso = largo / n;
  for (let i = 0; i < n; i++) ponCri(e, GC.redonda(), mateCri(colores[i % colores.length]), [0, -paso * (i + 0.5), 0.02], [radio[0] * 0.24, paso * 0.62, radio[0] * 0.1], [-0.12, 0, 0], 0.01);
  for (const x of [-0.6, 0, 0.6]) ponCri(e, GC.punta(), mateCri(colores[1 % colores.length]), [x * radio[0] * 0.24, -largo - 0.025, 0.04], [0.016, 0.07, 0.016], [Math.PI, 0, 0], 0.005);
}

/** Un nudo que se puede apagar con `.visible` aunque sus piezas ya estén en la piel. */
function apagableCri(padre, p, r) {
  const n = eje(padre, p, r);
  n.userData.llave = eje(n);
  return n;
}

const iniciarCri = (escala = 1) => {
  const raiz = new THREE.Group(), cuerpo = eje(raiz);
  cuerpo.scale.setScalar(escala);
  return { raiz, cuerpo, P: { cuerpo, patas: [], cola: [], ojos: [], cejas: [], hilos: [], boca: null, extra: {} } };
};

/** Ojo con párpado y tres gestos, compatible con `gesticular`. */
function ojoCri(padre, P, x, y, z, { tam = 0.09, iris = '#d98a1f', pupila = 'redonda', brasa = 0, piel, blanco = '#fffaf0', mira = 0.12, sube = -0.08, giro = 0, linea = '#241014' } = {}) {
  const l = Math.sign(x) || 1, grupo = eje(padre, [x, y, z], [sube, l * mira, l * giro]);
  const abierto = apagableCri(grupo), A = abierto.userData.llave;
  ponCri(A, GC.globo(), mateCri(brasa ? tonoCri(iris, 0.35) : blanco), [0, 0, 0], [tam, tam * 1.06, tam * 0.7]);
  const cx = -l * tam * 0.1;
  const disco = (r, dz, mat, dy = 0, geo = GC.tapa(), sx = 1) => ponCri(A, geo, mat, [cx, dy, tam * dz], [tam * r * sx, tam * r * 1.08, tam * 0.3], undefined, 0);
  disco(0.8, 0.44, luzCri(tonoCri(iris, 0.28)));
  disco(0.68, 0.51, luzCri(iris, brasa || 1));
  disco(0.46, 0.58, luzCri(mezclaCri(iris, '#fff2b0', 0.55), brasa || 1), -tam * 0.2);
  disco(pupila === 'rendija' ? 0.52 : 0.42, 0.68, luzCri('#140a0c'), 0, GC.tapa(), pupila === 'rendija' ? 0.36 : 1);
  for (const [a, b, r] of [[0.26, 0.34, 0.25], [-0.26, -0.3, 0.13]]) ponCri(A, GC.tapita(), luzCri('#ffffff'), [cx + tam * a, tam * b, tam * 0.9], [tam * r, tam * r, tam * 0.12], undefined, 0);
  const parpado = apagableCri(grupo, undefined, [-1.05, 0, 0]);
  ponCri(parpado.userData.llave, GC.parpado(), mateCri(piel), [0, 0, 0], [tam * 1.1, tam * 1.14, tam * 0.98]);
  const trazo = luzCri(linea);
  const feliz = apagableCri(grupo, [0, -tam * 0.3, tam * 0.75]);
  ponCri(feliz.userData.llave, GC.arco(), trazo, [0, 0, 0], [tam * 0.85, tam * 0.9, tam * 1.6], undefined, 0);
  const apretado = apagableCri(grupo, [0, 0, tam * 0.85]);
  for (const k of [-1, 1]) ponCri(apretado.userData.llave, GEO.caja(), trazo, [0, k * tam * 0.32, 0], [tam * 1.5, tam * 0.34, tam * 0.3], [0, 0, l * k * 0.5], 0);
  feliz.visible = apretado.visible = false;
  grupo.userData = { abierto, feliz, apretado, parpado, lado: l };
  P.ojos.push(grupo);
  return grupo;
}

function cejasCri(cabeza, P, x, y, z, color, tam = 1, gorda = 1) {
  P.cejas = [-1, 1].map((lado) => {
    const c = eje(cabeza, [lado * x, y, z], [-0.35, lado * 0.25, 0]);
    ponCri(c, GC.bola(), mateCri(color), [0, 0, 0], [0.07 * tam, 0.02 * tam * gorda, 0.022 * gorda], undefined, 0.006);
    c.userData = { lado, y };
    return c;
  });
}

/** Boca y lengua: las abre `gesticular`. */
function bocaCri(cabeza, P, p, ancho, { color = '#4c0f1c', hondo = 0.05, lengua = null } = {}) {
  P.boca = apagableCri(cabeza, p);
  P.boca.scale.set(ancho, 0.02, hondo);
  ponCri(P.boca.userData.llave, GC.bola(), luzCri(color), [0, 0, 0], 1, undefined, 0);
  P.boca.visible = false;
  if (lengua) {
    P.lengua = apagableCri(cabeza, lengua, [0.35, 0, 0]);
    P.lengua.scale.set(ancho * 0.62, 0.02, hondo * 1.1);
    ponCri(P.lengua.userData.llave, GC.bola(), mateCri('#ff7486'), [0, 0, 0], 1, undefined, 0);
    P.lengua.visible = false;
  }
}

/** Oreja articulada a cada lado, con la misma escultura en espejo. */
function orejasCri(cabeza, P, p, r, poner) {
  for (const l of [-1, 1]) {
    const e = eje(cabeza, [l * p[0], p[1], p[2]], [r[0], l * r[1], l * r[2]]);
    poner(e, l);
    if (l < 0) P.orejaI = e; else P.orejaD = e;
  }
}

/** Vueltas de estambre del hechizo. Quedan sueltas para poder desenredarlas. */
function hilosCri(P, centro, radio, vueltas) {
  for (let i = 0; i < vueltas; i++) {
    const a = (i / vueltas) * Math.PI, m = toon('#b45cff', { brillo: 0.7, emisivo: '#7b2cc9' });
    m.transparent = true;
    const geo = unaVezCri(`hilo${radio}${i}`, () => {
      // Un aro inclinado que se ajusta al cuerpo sin aplastar el grosor del hilo.
      const g = new THREE.TorusGeometry(1, 0.05, 5, 32), q = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
      const giro = new THREE.Euler(Math.PI / 2 + Math.sin(a * 2.3 + 0.5) * 0.5, a * 0.35, Math.cos(a * 1.7) * 0.55), R = new THREE.Vector3(...radio).multiplyScalar(1.04 + (i % 2) * 0.03), grosor = Math.cbrt(radio[0] * radio[1] * radio[2]);
      for (let j = 0; j < q.count; j++) {
        v.fromBufferAttribute(q, j);
        c.set(v.x, v.y, 0).normalize();
        v.sub(c).applyEuler(giro).multiplyScalar(grosor);
        v.add(c.applyEuler(giro).multiply(R));
        q.setXYZ(j, v.x, v.y, v.z);
      }
      return g;
    });
    P.hilos.push(pieza(P.cuerpo, geo, m, { p: centro, borde: 0, sombra: false }));
  }
}

/** Una flor de cempasúchil. */
function florCri(padre, p, r, tam, color = '#ff9a1f') {
  const f = ponCri(padre, GC.cempa(), unaVezCri(`cempa${color}`, () => { const m = toon(color); m.vertexColors = true; m.userData.lote = 'liso'; return m; }), p, tam, r, 0);
  f.castShadow = true;
  const o = new THREE.Mesh(GC.bola(), CONTORNO_CRI);
  o.scale.set(1.1 + 0.008 / tam, 0.72, 1.1 + 0.008 / tam);
  o.position.y = 0.2;
  o.userData.esBorde = true;
  f.add(o);
  return f;
}

/**
 * Amarra: junta todas las piezas en una piel por tipo de material (mate, luz,
 * contorno y lo que traiga material propio). Cada articulación mueve sus
 * vértices, así que sigue siendo la misma marioneta de siempre.
 */
function amarrarCri(raiz, clave, datos) {
  const P = raiz.userData.partes, sueltas = new Set(P.hilos), lotes = new Map(), huesos = [], turno = new Map(), quitar = [];
  raiz.updateMatrixWorld(true);
  raiz.traverse((n) => {
    if (!n.isMesh || sueltas.has(n)) return;
    let h = n.parent;
    while (h.isMesh) h = h.parent;
    if (!turno.has(h)) { turno.set(h, huesos.length); huesos.push(h); }
    const k = n.userData.esBorde ? 'borde' : n.material.userData.lote || n.material.uuid;
    if (!lotes.has(k)) lotes.set(k, []);
    lotes.get(k).push([n, turno.get(h)]);
    quitar.push(n);
  });
  const receta = unaVezCri(`piel-${clave}`, () => ({
    inversas: huesos.map((h) => h.matrixWorld.clone().invert()),
    geos: [...lotes].map(([k, lista]) => juntarCri(lista, k === 'liso' || k === 'luz')),
    caja: P.cabeza ? cajaCri(P.cabeza) : null,
  }));
  const propios = [...lotes].map(([k, lista]) => (k === 'borde' ? CONTORNO_CRI : k === 'liso' ? toon('#ffffff') : k === 'luz' ? plano('#ffffff') : lista[0][0].material));
  for (const n of quitar) n.removeFromParent();
  const esqueleto = new THREE.Skeleton(huesos, receta.inversas), mallas = [];
  const amarrada = (geo, mat) => {
    const m = new THREE.SkinnedMesh(geo, mat);
    m.bind(esqueleto, unaVezCri('identidad', () => new THREE.Matrix4()));
    m.boundingSphere = geo.boundingSphere;
    m.customDepthMaterial = SOMBRA_CRI;
    return m;
  };
  [...lotes.keys()].forEach((k, i) => {
    const mat = propios[i], m = amarrada(receta.geos[i], mat);
    if (k === 'liso' || k === 'luz') mat.vertexColors = true;
    m.castShadow = k !== 'borde' && k !== 'luz' && !mat.transparent;
    m.receiveShadow = k !== 'borde';
    m.userData.esBorde = k === 'borde';
    // La silueta (conSilueta) cuelga una copia de la malla: que también se doble.
    m.add = (hija) => {
      if (hija.geometry !== m.geometry || hija.isSkinnedMesh) return THREE.Object3D.prototype.add.call(m, hija);
      const s = amarrada(m.geometry, hija.material);
      s.renderOrder = hija.renderOrder;
      Object.assign(s.userData, hija.userData);
      return THREE.Object3D.prototype.add.call(m, s);
    };
    mallas.push(m);
    eje(raiz).add(m);
  });
  mallas.find((m) => m.material.isMeshToonMaterial)?.material.addEventListener('dispose', () => esqueleto.dispose());
  // Para encuadrar retratos: la cabeza ya no lleva mallas, pero sí su medida.
  if (receta.caja) { const c = eje(P.cabeza); c.geometry = receta.caja; }
  const llaves = [];
  raiz.traverse((n) => { if (n.userData.llave) llaves.push(n); });
  for (const n of llaves) alternarCri(n, (v) => n.userData.llave.scale.setScalar(v ? 1 : 1e-4));
  alternarCri(P.cuerpo, (v) => { for (const m of mallas) m.visible = v; });
  Object.assign(raiz.userData, datos);
  return compactar(raiz);
}
function alternarCri(n, poner) {
  let v = n.visible;
  Object.defineProperty(n, 'visible', { configurable: true, enumerable: true, get: () => v, set: (x) => { if (x !== v) { v = x; poner(x); } } });
  poner(v);
}
function cajaCri(cabeza) {
  const inv = cabeza.matrixWorld.clone().invert(), caja = new THREE.Box3(), otra = new THREE.Box3();
  cabeza.traverse((n) => {
    if (!n.isMesh || n.userData.esBorde) return;
    n.geometry.computeBoundingBox();
    caja.union(otra.copy(n.geometry.boundingBox).applyMatrix4(n.matrixWorld).applyMatrix4(inv));
  });
  const g = new THREE.BufferGeometry();
  g.boundingBox = caja;
  return g;
}
function juntarCri(lista, conColor) {
  let nv = 0, ni = 0;
  for (const [m] of lista) { const k = m.material.userData.doble && !m.userData.esBorde ? 2 : 1; nv += m.geometry.attributes.position.count * k; ni += m.geometry.index.count * k; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = conColor ? new Float32Array(nv * 3) : null;
  const quien = new Uint16Array(nv * 4), peso = new Float32Array(nv * 4), ind = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const v = new THREE.Vector3(), N3 = new THREE.Matrix3();
  let a = 0, b = 0;
  for (const [m, hueso] of lista) {
    const G = m.geometry, A = G.attributes, I = G.index, c = m.material.color, n = A.position.count;
    N3.getNormalMatrix(m.matrixWorld);
    const espejo = m.matrixWorld.determinant() < 0;
    for (const cara of m.material.userData.doble && !m.userData.esBorde ? [1, -1] : [1]) {
      for (let i = 0; i < n; i++) {
        const q = a + i;
        v.fromBufferAttribute(A.position, i).applyMatrix4(m.matrixWorld).toArray(pos, q * 3);
        v.fromBufferAttribute(A.normal, i).applyMatrix3(N3).normalize().multiplyScalar(cara).toArray(nor, q * 3);
        if (A.uv) { uv[q * 2] = A.uv.getX(i); uv[q * 2 + 1] = A.uv.getY(i); }
        if (col) { const C = m.material.vertexColors ? A.color : null; col[q * 3] = c.r * (C ? C.getX(i) : 1); col[q * 3 + 1] = c.g * (C ? C.getY(i) : 1); col[q * 3 + 2] = c.b * (C ? C.getZ(i) : 1); }
        quien[q * 4] = hueso; peso[q * 4] = 1;
      }
      const voltea = espejo !== cara < 0;
      for (let i = 0; i < I.count; i += 3) {
        ind[b++] = a + I.getX(i); ind[b++] = a + I.getX(i + (voltea ? 2 : 1)); ind[b++] = a + I.getX(i + (voltea ? 1 : 2));
      }
      a += n;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(quien, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(peso, 4));
  g.setIndex(new THREE.BufferAttribute(ind, 1));
  g.computeBoundingSphere();
  // Holgura para saltos, zancadas y brazos abiertos.
  g.boundingSphere.radius = g.boundingSphere.radius * 1.5 + 0.4;
  return g;
}

/** Cola de varios tramos que se enciman; `tramos` son [radio, largo, color]. */
function colaCri(P, p, r, tramos, avance = 0.24) {
  let e = eje(P.cuerpo, p, r);
  P.cola.push(e);
  tramos.forEach(([radio, largo, color], i) => {
    ponCri(e, GC.redonda(), mateCri(color), [0, largo * 0.5, 0], [radio, largo * 1.05, radio], undefined, 0.013);
    if (i < tramos.length - 1) { e = eje(e, [0, largo, 0], [avance, 0, 0]); P.cola.push(e); }
  });
}

const patasCri = (P, sitios, poner) => { for (const [x, y, z] of sitios) { const c = eje(P.cuerpo, [x, y, z]); poner(c, Math.sign(x), z > 0); P.patas.push(c); } };
const cabezaCri = (P, p, inclina, escala) => { P.cabeza = eje(P.cuerpo, p); const c = eje(P.cabeza, [0, 0, 0], [inclina, 0, 0]); c.scale.setScalar(escala); return c; };
const narizCri = (cabeza, p, s, color = '#120a0b') => { ponCri(cabeza, GC.redonda(), luzCri(color), p, s, undefined, 0); ponCri(cabeza, GC.tapita(), luzCri('#b9a9a8'), [p[0] - s[0] * 0.3, p[1] + s[1] * 0.35, p[2] + s[2] * 0.72], [s[0] * 0.32, s[1] * 0.25, s[2] * 0.3], undefined, 0); };

// ───────────────────────────── El bosque ────────────────────────────────────

/** Bruma, el lobo. Hechizado también sirve de enemigo de manada. `enredado`: color natural con estambre, para desenredarlo. */
export function crearLobo({ hechizado = false, enredado = false, tam = 1 } = {}) {
  const { raiz, cuerpo, P } = iniciarCri(tam);
  bastoCri = hechizado ? 1.68 : 1;
  const pelo = hechizado ? '#76688f' : '#7389a8', lomo = hechizado ? '#3b2f55' : '#3f506d', claro = hechizado ? '#cdbfe0' : '#eef3f7', pata = hechizado ? '#4b3d66' : '#566a88';
  tallaCri(cuerpo, 'lobo-t', [
    { p: [0, 0.6, 0.17], s: [0.25, 0.28, 0.27] },
    { p: [0, 0.59, -0.18], s: [0.19, 0.2, 0.36], k: 0.12 },
    { p: [0.11, 0.54, -0.38], s: [0.13, 0.21, 0.18], par: true, k: 0.08 },
    { p: [0.15, 0.5, 0.2], s: [0.11, 0.2, 0.14], par: true, k: 0.08 },
    { p: [0, 0.84, 0.3], s: [0.19, 0.22, 0.19], k: 0.12 },
  ], pelo, [
    { p: [0, 0.8, -0.2], s: [0.15, 0.16, 0.5], c: lomo, b: 0.45, arriba: true },
    { p: [0, 0.36, 0], s: [0.2, 0.14, 0.5], c: claro, b: 0.4 },
    { p: [0, 0.55, 0.45], s: [0.18, 0.28, 0.16], c: claro, b: 0.35 },
  ], { paso: 0.048 });
  // Melena: tres coronas de mechones que nacen del cuello y apuntan hacia atrás.
  const abrigo = mezclaCri(pelo, claro, 0.3);
  ponCri(cuerpo, GC.redonda(), mateCri(pelo), [0, 0.85, 0.2], [0.235, 0.235, 0.2], undefined, 0.012);
  (hechizado ? [[0.28, 10, 0.21, 0.26, 0.4], [0.1, 8, 0.22, 0.3, 1.0]] : [[0.3, 10, 0.21, 0.24, 0.35], [0.17, 9, 0.23, 0.27, 0.75], [0.03, 7, 0.2, 0.25, 1.3]]).forEach(([z, n, radio, largo, atras], f) => {
    for (let k = 0; k < n; k++) {
      const a = Math.PI / 2 + ((k + f * 0.5) / n) * TAU, x = Math.cos(a), y = Math.sin(a), l = largo * (k % 2 ? 0.86 : 1.06);
      const c = y > 0.45 ? (k % 2 ? lomo : mezclaCri(lomo, pelo, 0.4)) : y < -0.35 ? claro : (k + f) % 2 ? abrigo : pelo;
      const m = ponCri(cuerpo, GC.mechon(), mateCri(c), [x * radio * 0.85, 0.85 + y * radio * 0.8 - (1 - y) * f * 0.03, z], [0.085, l, 0.055], undefined, 0.012);
      m.quaternion.setFromUnitVectors(ARRIBA_CRI, new THREE.Vector3(x, y * 0.9, -atras).normalize());
    }
  });
  for (const [x, y, l] of [[0, 0.74, 0.27], [-0.1, 0.76, 0.22], [0.1, 0.76, 0.22]]) ponCri(cuerpo, GC.mechon(), mateCri(claro), [x, y, 0.39], [0.085, l, 0.05], [Math.PI + 0.18, 0, -x * 2], 0.011);
  patasCri(P, [[-0.15, 0.48, 0.24], [0.15, 0.48, 0.24], [-0.15, 0.48, -0.36], [0.15, 0.48, -0.36]], (c) => tallaCri(c, 'lobo-p', [
    { p: [0, -0.07, 0], s: [0.085, 0.18, 0.1] }, { p: [0, -0.27, -0.01], s: [0.058, 0.16, 0.062], k: 0.07 },
    { p: [0, -0.425, 0.04], s: [0.088, 0.058, 0.13], k: 0.05 }, { p: [0.04, -0.43, 0.14], s: [0.036, 0.04, 0.045], par: true, k: 0.018 },
  ], pata, [{ p: [0, -0.46, 0.06], s: [0.2, 0.12, 0.22], c: claro, b: 0.3 }, { p: [0, 0.05, 0], s: [0.2, 0.2, 0.2], c: pelo, b: 0.5 }], { paso: 0.05, grosor: 0.012, ralo: 1.25 }));
  colaCri(P, [0, 0.66, -0.5], [-1.95, 0, 0], [[0.085, 0.12, pelo], [0.108, 0.13, mezclaCri(pelo, lomo, 0.6)], [0.122, 0.14, lomo], [0.115, 0.14, mezclaCri(lomo, claro, 0.35)], [0.09, 0.14, claro]], 0.2);

  const cabeza = cabezaCri(P, [0, 1.12, 0.42], -0.2, 1.22);
  tallaCri(cabeza, 'lobo-c', [
    { p: [0, 0.03, -0.02], s: [0.27, 0.215, 0.23] },
    { p: [0.23, -0.07, -0.02], s: [0.13, 0.05, 0.07], par: true, r: [0, 0, -0.35], k: 0.05 },
    { p: [0.21, -0.15, 0], s: [0.12, 0.045, 0.06], par: true, r: [0, 0, -0.75], k: 0.045 },
    { p: [0.12, 0.13, 0.13], s: [0.11, 0.05, 0.08], par: true, r: [0, 0, 0.3], k: 0.06 },
    { p: [0, -0.02, 0.22], s: [0.1, 0.09, 0.14], k: 0.08 },
    { p: [0, -0.07, 0.37], s: [0.083, 0.063, 0.15], k: 0.05 },
    { p: [0, -0.14, 0.29], s: [0.063, 0.04, 0.145], k: 0.025 },
  ], pelo, [
    { p: [0, 0.22, -0.02], s: [0.11, 0.17, 0.24], c: lomo, b: 0.5 },
    { p: [0, -0.02, 0.3], s: [0.045, 0.07, 0.2], c: lomo, b: 0.7, a: 0.75 },
    { p: [0.075, -0.1, 0.34], s: [0.08, 0.075, 0.2], c: claro, b: 0.35, par: true },
    { p: [0.23, -0.12, 0.05], s: [0.17, 0.11, 0.17], c: claro, b: 0.35, par: true },
    { p: [0.12, 0.15, 0.17], s: [0.065, 0.032, 0.08], c: claro, b: 0.5, par: true, a: 0.9 },
    { p: [0.13, 0.03, 0.2], s: [0.12, 0.075, 0.08], c: hechizado ? '#2a1a44' : lomo, b: 0.4, par: true, a: 0.85 },
    // La luna del Bosque Hondo en la frente.
    ...(hechizado ? [] : [{ p: [0, 0.185, 0.17], s: [0.052, 0.058, 0.09], c: '#fff2c4', b: 0.12 }, { p: [0.024, 0.2, 0.17], s: [0.04, 0.046, 0.1], c: lomo, b: 0.12 }]),
  ], { paso: 0.0305 });
  narizCri(cabeza, [0, -0.035, 0.51], [0.052, 0.038, 0.032]);
  for (const l of [-1, 1]) ponCri(cabeza, GC.punta(), luzCri('#fffdf5'), [l * 0.045, -0.128, 0.44], [0.013, hechizado ? 0.075 : 0.04, 0.012], [Math.PI, 0, 0], 0.004);
  // La cicatriz que le cruza el ojo.
  ponCri(cabeza, GC.bolita(), mateCri('#f2c3bb'), [0.14, 0.165, 0.185], [0.013, 0.052, 0.02], [-0.55, 0.3, 0.3], 0.004);
  ponCri(cabeza, GC.bolita(), mateCri('#f2c3bb'), [0.175, -0.055, 0.21], [0.012, 0.045, 0.016], [0.15, 0.3, 0.3], 0.004);
  bocaCri(cabeza, P, [0, -0.125, 0.33], 0.06, { hondo: 0.09, lengua: [0, -0.145, 0.38] });
  if (!hechizado) for (const l of [-1, 1]) {
    ponCri(cabeza, GC.arco(), luzCri('#2a1a2c'), [l * 0.078, -0.082, 0.33], [0.085, 0.045, 0.06], [Math.PI, l * 1.25, 0], 0);
    for (const k of [0, 1]) ponCri(cabeza, GC.bolita(), luzCri('#4a5570'), [l * 0.07, -0.062 - k * 0.022, 0.42 - k * 0.03], 0.0065, undefined, 0);
  }
  for (const x of [-0.128, 0.128]) ojoCri(cabeza, P, x, 0.045, 0.17, { tam: 0.074, iris: hechizado ? '#c94dff' : '#ffb01f', brasa: hechizado ? 1.6 : 0, piel: tonoCri(pelo, 0.8), giro: 0.18, mira: 0.25, pupila: hechizado ? 'rendija' : 'redonda' });
  cejasCri(cabeza, P, 0.13, 0.135, 0.215, tonoCri(lomo, 0.55), 0.85, 1.2);
  orejasCri(cabeza, P, [0.165, 0.18, -0.05], [0.05, 0, -0.2], (e, l) => tallaCri(e, 'lobo-o', [
    { p: [0, 0.02, 0], s: [0.095, 0.07, 0.055] }, { p: [0, 0.12, 0], s: [0.068, 0.11, 0.038], k: 0.05 }, { p: [0.005, 0.22, 0], s: [0.036, 0.09, 0.024], k: 0.04 },
    { p: [0, 0.09, 0.055], s: [0.05, 0.11, 0.032], quita: true, k: 0.02 },
  ], pelo, [{ p: [0, 0.09, 0.05], s: [0.05, 0.12, 0.04], c: hechizado ? '#b57fd0' : '#e8b9b0', b: 0.3 }, { p: [0, 0.27, 0], s: [0.08, 0.08, 0.06], c: lomo, b: 0.4 }], { paso: 0.031, ralo: 1.15, s: [l, 1, 1] }));
  if (hechizado || enredado) hilosCri(P, [0, 0.62, -0.08], [0.31, 0.3, 0.48], 3);
  if (!hechizado) {
    // Pañuelo de hojas del Bosque Hondo.
    const verdes = ['#4fa04c', '#2f7d45', '#8cc152'];
    for (let i = 0; i < 13; i++) {
      const a = Math.PI / 2 + ((i % 2 ? 1 : -1) * Math.ceil(i / 2)) / 13 * TAU, x = Math.cos(a), z = Math.sin(a), frente = z > 0.2 ? 1.25 : 1;
      ponCri(cuerpo, GC.bola(), mateCri(verdes[i % 3]), [x * 0.275, 0.83 - z * 0.09, 0.27 + z * 0.24], [0.07 * frente, 0.022, 0.12 * frente], [0.95, Math.PI / 2 - a, 0], 0.01);
    }
    ponCri(cuerpo, GC.bolita(), mateCri('#e2483d'), [0.06, 0.8, 0.53], 0.034, undefined, 0.008);
    ponCri(cuerpo, GC.bolita(), mateCri('#e2483d'), [-0.01, 0.78, 0.545], 0.03, undefined, 0.008);
    // Dos plumas de Vela detrás de la oreja, y cinta de cuero en la pata.
    for (const [c, g, l] of [['#f2b63d', -0.5, 0.17], ['#2fa99b', -0.85, 0.2]]) { ponCri(cabeza, GC.bola(), mateCri(c), [0.225, 0.2, -0.1], [0.034, l, 0.012], [-0.5, 0, g], 0.009); }
    ponCri(cabeza, GC.bolita(), mateCri('#e2483d'), [0.2, 0.13, -0.04], 0.028, undefined, 0.008);
    for (const [y, c] of [[-0.2, '#b5532f'], [-0.235, '#f2b63d']]) ponCri(P.patas[1], GC.dona(), mateCri(c), [0, y, -0.005], [0.066, 0.07, 0.07], [Math.PI / 2, 0, 0], 0.007);
  }
  bastoCri = 1;
  raiz.userData.partes = P;
  return amarrarCri(raiz, `lobo${hechizado}${enredado}`, { tipo: 'cuadrupedo', especie: 'lobo', hechizado, alturaCabeza: 1.55 * tam });
}

/** Don Roble: el oso más grande y más bueno del Bosque Hondo. */
export function crearOso({ hechizado = false, enredado = false, tam = 1 } = {}) {
  const { raiz, cuerpo, P } = iniciarCri(1.72 * tam);
  const pelo = hechizado ? '#6f527c' : '#87512f', hondo = hechizado ? '#3f2b52' : '#55301c', claro = hechizado ? '#b69ac4' : '#dfb07a';
  tallaCri(cuerpo, 'oso-t', [
    { p: [0, 0.47, -0.08], s: [0.38, 0.35, 0.44] },
    { p: [0, 0.56, 0.17], s: [0.36, 0.36, 0.28], k: 0.12 },
    { p: [0, 0.8, 0.06], s: [0.24, 0.16, 0.22], k: 0.14 },
    { p: [0.2, 0.36, -0.28], s: [0.2, 0.24, 0.22], par: true, k: 0.1 },
    { p: [0.23, 0.42, 0.22], s: [0.15, 0.24, 0.17], par: true, k: 0.08 },
  ], pelo, [
    { p: [0, 0.3, 0.15], s: [0.28, 0.24, 0.42], c: claro, b: 0.4, a: 0.7 },
    { p: [0, 0.6, 0.46], s: [0.2, 0.075, 0.14], c: claro, b: 0.3, r: [0.3, 0, 0] },
    { p: [0, 0.34, 0.3], s: [0.25, 0.2, 0.26], c: claro, b: 0.35 },
    { p: [0, 0.5, -0.5], s: [0.4, 0.3, 0.16], c: hondo, b: 0.7, a: 0.5 },
    // Musgo: años y años de siestas bajo el mismo árbol.
    { p: [-0.13, 0.93, 0.0], s: [0.2, 0.12, 0.19], c: '#6fa04a', b: 0.16, arriba: true },
    { p: [0.12, 0.84, -0.26], s: [0.19, 0.13, 0.16], c: '#5a8c40', b: 0.16, arriba: true },
    { p: [-0.1, 0.8, -0.42], s: [0.12, 0.1, 0.12], c: '#7fb052', b: 0.18, arriba: true },
  ], { paso: 0.048, grosor: 0.01 });
  patasCri(P, [[-0.23, 0.32, 0.25], [0.23, 0.32, 0.25], [-0.22, 0.32, -0.29], [0.22, 0.32, -0.29]], (c) => {
    tallaCri(c, 'oso-p', [
      { p: [0, -0.07, 0], s: [0.135, 0.19, 0.14] }, { p: [0, -0.255, 0.03], s: [0.14, 0.066, 0.17], k: 0.08 },
    ], pelo, [{ p: [0, -0.3, 0.05], s: [0.22, 0.13, 0.26], c: hondo, b: 0.4 }], { paso: 0.050, grosor: 0.01, ralo: 1.3 });
    for (const x of [-0.075, 0, 0.075]) ponCri(c, GC.punta(), mateCri('#f0dfc0'), [x, -0.275, 0.2 - Math.abs(x) * 0.25], [0.018, 0.07, 0.018], [Math.PI / 2 + 0.35, 0, 0], 0.005);
  });
  P.cola.push(eje(cuerpo, [0, 0.52, -0.52]));
  ponCri(P.cola[0], GC.bola(), mateCri(pelo), [0, 0, 0], 0.085);
  const cabeza = cabezaCri(P, [0, 0.93, 0.36], -0.26, 1.06);
  tallaCri(cabeza, 'oso-c', [
    { p: [0, 0.04, -0.03], s: [0.36, 0.285, 0.29] },
    { p: [0.22, -0.09, 0.05], s: [0.17, 0.15, 0.17], par: true, k: 0.09 },
    { p: [0.12, 0.13, 0.17], s: [0.12, 0.06, 0.09], par: true, k: 0.07 },
    { p: [0, -0.06, 0.25], s: [0.155, 0.12, 0.14], k: 0.06 },
    { p: [0, -0.15, 0.2], s: [0.12, 0.07, 0.12], k: 0.05 },
  ], pelo, [
    { p: [0, -0.08, 0.32], s: [0.165, 0.135, 0.18], c: claro, b: 0.18 },
    { p: [0, 0.27, 0], s: [0.16, 0.1, 0.24], c: hondo, b: 0.7, a: 0.5 },
    { p: [0.27, -0.12, 0.17], s: [0.09, 0.07, 0.1], c: '#e2855a', b: 0.8, par: true, a: hechizado ? 0 : 0.38 },
    { p: [0.14, 0.055, 0.26], s: [0.1, 0.09, 0.1], c: hondo, b: 0.5, par: true, a: 0.7 },
  ], { paso: 0.032, grosor: 0.01 });
  narizCri(cabeza, [0, -0.005, 0.385], [0.082, 0.055, 0.042], '#23120e');
  ponCri(cabeza, GC.palo(), luzCri('#23120e'), [0, -0.075, 0.39], [0.007, 0.06, 0.007], undefined, 0);
  ponCri(cabeza, GC.arco(), luzCri('#23120e'), [0, -0.095, 0.365], [0.07, 0.035, 0.06], [Math.PI, 0, 0], 0);
  bocaCri(cabeza, P, [0, -0.15, 0.33], 0.075, { hondo: 0.05, lengua: [0, -0.165, 0.34] });
  for (const x of [-0.145, 0.145]) ojoCri(cabeza, P, x, 0.06, 0.232, { tam: 0.07, iris: hechizado ? '#c94dff' : '#7a3f16', brasa: hechizado ? 1.6 : 0, piel: tonoCri(pelo, 0.85), mira: 0.2 });
  cejasCri(cabeza, P, 0.155, 0.2, 0.235, hondo, 1.15, 1.55);
  orejasCri(cabeza, P, [0.265, 0.235, -0.05], [0, 0.15, -0.35], (e) => {
    ponCri(e, GC.redonda(), mateCri(pelo), [0, 0.03, 0], [0.105, 0.1, 0.06], undefined, 0.012);
    ponCri(e, GC.bola(), mateCri(hechizado ? '#b57fd0' : '#e0a377'), [0, 0.028, 0.036], [0.064, 0.06, 0.035], undefined, 0);
  });
  // Pelo que se sale: cachetes, copete, pecho y cola.
  mechonesCri(cabeza, pelo, [[0.33, -0.12, 0.0, 0.13, [1, -0.35, 0.1]], [0.3, -0.2, 0.03, 0.12, [0.8, -0.8, 0.15]], [0, 0.29, 0.06, 0.13, [0.1, 1, 0.5]], [0.06, 0.28, 0.02, 0.1, [0.5, 1, 0.25]]], 0.05);
  // Bolitas de musgo y el retoño que le salió en el lomo.
  if (!hechizado) {
    bufandaCri(cuerpo, P, [0, 0.78, 0.17], [0.27, 0.255], ['#2a9d8f', '#fff1d0', '#e9573f'], { gordo: 0.21, gira: 0.32, cae: [-0.62, 0.86], largo: 0.36 });
    // Parche de colcha que le cosió alguien con mucho cariño.
    for (const [x, y, z, c] of [[0.375, 0.5, -0.2, '#f2b63d'], [0.385, 0.42, -0.13, '#e9573f'], [0.38, 0.41, -0.25, '#2a9d8f']]) ponCri(cuerpo, GC.bola(), mateCri(c), [-x, y, z], [0.02, 0.062, 0.062], [0, 0.35, 0], 0.008);
    // Margarita en la oreja.
    const m0 = eje(cabeza, [-0.25, 0.3, 0.06], [0.9, 0, 0.45]);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; ponCri(m0, GC.bola(), mateCri('#fffaf0'), [Math.cos(a) * 0.062, 0, Math.sin(a) * 0.062], [0.046, 0.016, 0.03], [0, -a, 0], 0.007); }
    ponCri(m0, GC.bolita(), mateCri('#ffc22e'), [0, 0.014, 0], [0.034, 0.024, 0.034], undefined, 0.006);
    // Una abeja que lo sigue a todos lados por la miel.
    const ab = eje(cuerpo, [0.5, 1.2, 0.2]);
    P.extra.abeja = ab;
    for (const [z, c] of [[-0.035, '#ffc22e'], [-0.005, '#3a2418'], [0.025, '#ffc22e']]) ponCri(ab, GC.bola(), mateCri(c), [0, 0, z], [0.036, 0.036, 0.026], undefined, 0.007);
    ponCri(ab, GC.bolita(), mateCri('#3a2418'), [0, 0.004, 0.058], 0.026, undefined, 0.006);
    P.extra.alitas = [-1, 1].map((l) => { const w = eje(ab, [0, 0.03, 0]); ponCri(w, GC.bola(), luzCri('#e9fbff'), [l * 0.045, 0.02, -0.01], [0.045, 0.008, 0.026], [0, 0, l * 0.4], 0.004); return w; });
    for (const [x, y, z, t] of [[-0.2, 0.86, 0.1, 0.055], [-0.06, 0.945, -0.05, 0.06], [-0.2, 0.86, -0.08, 0.045], [0.2, 0.78, -0.24, 0.055], [0.06, 0.85, -0.3, 0.05], [0.12, 0.8, -0.38, 0.045]]) ponCri(cuerpo, GC.bolita(), mateCri('#7cab4c'), [x, y, z], [t, t * 0.6, t], undefined, 0.007);
    const brote = eje(cuerpo, [-0.05, 0.95, -0.1], [-0.2, 0, 0.1]);
    P.extra.brote = brote;
    ponCri(brote, GC.palo(), mateCri('#7a9a3c'), [0, 0.09, 0], [0.014, 0.2, 0.014], undefined, 0.006);
    for (const l of [-1, 1]) ponCri(brote, GC.bola(), mateCri(l > 0 ? '#9ad24f' : '#79b842'), [l * 0.085, 0.22, 0.01], [0.095, 0.018, 0.055], [0.35, 0, l * 0.5], 0.008);
    // Morral con su olla de miel.
    ponCri(cuerpo, GC.dona(), mateCri('#a8743c'), [0, 0.55, 0.02], [0.395, 0.4, 0.12], [0, 0.35, -0.55], 0.006);
    const m = eje(cuerpo, [0.4, 0.43, 0.02], [0, 0, 0.12]);
    P.extra.morral = m;
    ponCri(m, GC.redonda(), mateCri('#c98f4e'), [0, 0, 0], [0.125, 0.15, 0.16], undefined, 0.01);
    ponCri(m, GC.tubo(), mateCri('#f3e2bd'), [0.01, 0.14, 0], [0.105, 0.09, 0.105], undefined, 0.009);
    ponCri(m, GC.bola(), mateCri('#ffb41f'), [0.01, 0.18, 0], [0.1, 0.045, 0.1], undefined, 0);
    for (const [a, l] of [[0.1, 0.09], [1.2, 0.055], [-1.1, 0.07]]) ponCri(m, GC.bolita(), mateCri('#ffb41f'), [0.01 + Math.cos(a) * 0.105, 0.17 - l * 0.6, Math.sin(a) * 0.105], [0.022, l, 0.03], undefined, 0);
    varaCri(m, [0, 0.16, 0], [0.06, 0.36, -0.05], 0.014, mateCri('#a8743c'), 0.006);
    ponCri(m, GC.bola(), mateCri('#d9a45c'), [0.065, 0.375, -0.055], [0.035, 0.045, 0.035], undefined, 0.006);
  }
  if (hechizado || enredado) hilosCri(P, [0, 0.5, -0.05], [0.43, 0.41, 0.52], 3);
  raiz.userData.partes = P;
  return amarrarCri(raiz, `oso${hechizado}${enredado}`, { tipo: 'cuadrupedo', especie: 'oso', hechizado, alturaCabeza: 2.2 * tam });
}

/** Doña Vela, la búho que lee de noche. */
export function crearBuho() {
  const { raiz, cuerpo, P } = iniciarCri(1);
  const pluma = '#94683f', hondo = '#5d3b24', crema = '#f7e3bd';
  tallaCri(cuerpo, 'buho-t', [
    { p: [0, 0.5, 0], s: [0.36, 0.42, 0.32] }, { p: [0, 0.32, 0.04], s: [0.34, 0.25, 0.31], k: 0.1 }, { p: [0, 0.3, -0.33], s: [0.17, 0.08, 0.2], r: [-0.5, 0, 0], k: 0.1 },
  ], pluma, [
    { p: [0, 0.42, 0.28], s: [0.26, 0.33, 0.2], c: crema, b: 0.14 },
    ...[[0, 0.55], [-0.1, 0.46], [0.1, 0.46], [0, 0.37], [-0.13, 0.31], [0.13, 0.31], [0, 0.22]].map(([x, y]) => ({ p: [x, y, 0.33], s: [0.035, 0.022, 0.14], c: '#c98d4f', b: 0.35 })),
    { p: [0, 0.5, -0.3], s: [0.3, 0.4, 0.14], c: hondo, b: 0.5, a: 0.7 },
  ], { paso: 0.048 });
  for (const l of [-1, 1]) {
    const c = eje(cuerpo, [l * 0.14, 0.1, 0.08]);
    for (const d of [-0.055, 0, 0.055]) ponCri(c, GC.bola(), mateCri('#f2a037'), [d, -0.065, 0.1 - Math.abs(d) * 0.6], [0.032, 0.035, 0.085], [0, d * 5, 0], 0.01);
    P.patas.push(c);
  }
  const alaB = [{ p: [0, -0.17, 0], s: [0.075, 0.27, 0.17] }, { p: [0.01, -0.4, -0.04], s: [0.045, 0.12, 0.075], k: 0.05, r: [0.2, 0, 0] }, { p: [0.01, -0.36, 0.05], s: [0.045, 0.1, 0.06], k: 0.04 }];
  P.alas = [-1, 1].map((l) => {
    const a = eje(cuerpo, [l * 0.33, 0.72, 0.02], [l > 0 ? -0.75 : 0, 0, l * 0.18]);
    tallaCri(a, 'buho-a', alaB, '#7c5533', [0, 1, 2].map((i) => ({ p: [0.06, -0.2 - i * 0.1, 0], s: [0.09, 0.028, 0.2], c: '#d9a869', b: 0.45 })), { paso: 0.048, ralo: 1.25, s: [l, 1, 1] });
    return a;
  });
  // Chal vino con orilla mostaza y flecos.
  const tela = unaVezCri('t-buho', () => cortarTela([[0.2, 0.12], [0.41, 0.03], [0.475, -0.11], [0.5, -0.25]], { ondas: 9, vuelo: 0.05, abre: 0.04, fondo: 1.0, lados: 36 }));
  pieza(cuerpo, tela, mateCri('#a32f45', true), { p: [0, 0.76, -0.01], borde: 0.012 });
  ponCri(cuerpo, GC.aro(), mateCri('#f2b63d'), [0, 0.575, -0.01], [0.488, 0.488, 0.35], [Math.PI / 2, 0, 0], 0);
  for (let i = 0; i < 16; i++) { const a = Math.PI / 2 + 0.3 + (i / 15) * (TAU - 0.6); ponCri(cuerpo, GC.punta(), mateCri(i % 2 ? '#f2b63d' : '#a32f45'), [Math.cos(a) * 0.495, 0.475, Math.sin(a) * 0.495 - 0.01], [0.026, 0.1, 0.026], [Math.PI, 0, 0], 0.006); }
  ponCri(cuerpo, GC.bola(), mateCri('#ffcf4a'), [0, 0.7, 0.44], [0.055, 0.055, 0.03], undefined, 0.009);
  ponCri(cuerpo, GC.bolita(), luzCri('#39c4b4'), [0, 0.7, 0.468], [0.028, 0.028, 0.016], undefined, 0);
  // Estrellas bordadas en el chal.
  for (let i = 0; i < 12; i++) { const a = Math.PI / 2 + 0.36 + (i / 11) * (TAU - 0.72), alta = i % 2; ponCri(cuerpo, GC.gema(), luzCri(alta ? '#ffe39a' : '#ffb9a0'), [Math.cos(a) * (alta ? 0.445 : 0.485), alta ? 0.74 : 0.655, Math.sin(a) * (alta ? 0.445 : 0.485) - 0.01], [0.026, 0.032, 0.026], undefined, 0); }
  // Su libro favorito, siempre bajo el ala.
  const libro = eje(cuerpo, [-0.4, 0.34, 0.24], [0.1, -0.5, 0.22]);
  ponCri(libro, GEO.caja(), mateCri('#2f7f86'), [0, 0, 0], [0.09, 0.27, 0.21], undefined, 0.011);
  ponCri(libro, GEO.caja(), mateCri('#fff4dc'), [0.004, 0, 0.012], [0.066, 0.25, 0.205], undefined, 0);
  ponCri(libro, GC.gema(), luzCri('#ffd45e'), [-0.05, 0.02, 0], [0.012, 0.055, 0.045], undefined, 0);
  ponCri(libro, GEO.caja(), mateCri('#e2483d'), [0.0, -0.15, 0.05], [0.012, 0.08, 0.035], undefined, 0.005);

  const cabeza = cabezaCri(P, [0, 1.0, 0.05], -0.22, 1.08);
  tallaCri(cabeza, 'buho-c', [
    { p: [0, 0.02, -0.02], s: [0.4, 0.3, 0.29] },
    { p: [0.15, 0.03, 0.17], s: [0.19, 0.19, 0.13], par: true, k: 0.05 },
    { p: [0.25, 0.27, -0.01], s: [0.07, 0.17, 0.07], par: true, r: [0, 0, -0.6], k: 0.09 },
    { p: [0, 0.16, 0.2], s: [0.06, 0.11, 0.07], k: 0.06 },
  ], pluma, [
    { p: [0.155, 0.02, 0.24], s: [0.175, 0.185, 0.16], c: crema, b: 0.12, par: true },
    { p: [0.155, 0.02, 0.24], s: [0.13, 0.135, 0.16], c: '#e8b978', b: 0.3, par: true, a: 0.8 },
    { p: [0, 0.25, 0.1], s: [0.1, 0.16, 0.2], c: hondo, b: 0.4 },
    { p: [0.32, 0.36, 0], s: [0.1, 0.1, 0.12], c: hondo, b: 0.4, par: true },
    { p: [0, 0.1, -0.25], s: [0.36, 0.3, 0.13], c: hondo, b: 0.5, a: 0.6 },
  ], { paso: 0.036 });
  ponCri(cabeza, GC.punta(), mateCri('#f2a037'), [0, -0.06, 0.325], [0.052, 0.15, 0.06], [Math.PI - 0.35, 0, 0], 0.011);
  bocaCri(cabeza, P, [0, -0.13, 0.27], 0.04);
  for (const x of [-0.152, 0.152]) {
    ojoCri(cabeza, P, x, 0.03, 0.262, { tam: 0.108, iris: '#f59a1c', piel: '#a87749', mira: 0.08 });
    ponCri(cabeza, GC.aro(), mateCri('#e8b74a'), [x, 0.03, 0.35], [0.142, 0.142, 0.13], [-0.08, Math.sign(x) * 0.08, 0], 0.005);
  }
  ponCri(cabeza, GC.palo(), mateCri('#e8b74a'), [0, 0.045, 0.375], [0.012, 0.05, 0.012], [0, 0, Math.PI / 2], 0.004);
  cejasCri(cabeza, P, 0.17, 0.2, 0.28, '#fff3da', 1.5, 1.5);
  // Penachos con plumas de tres tonos y una horquilla de estrella.
  mechonesCri(cabeza, hondo, [[0.3, 0.33, 0.02, 0.17, [0.75, 1, -0.1]], [0.34, 0.27, 0.0, 0.14, [1, 0.6, -0.1]]], 0.05);
  mechonesCri(cabeza, '#d9a869', [[0.27, 0.32, 0.05, 0.13, [0.55, 1, 0.1]]], 0.045);
  for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + (k / 5) * TAU; ponCri(cabeza, GC.bola(), mateCri('#ffd45e'), [0.27 + Math.cos(a) * 0.045, 0.24 + Math.sin(a) * 0.045, 0.2], [0.04, 0.02, 0.016], [-0.4, 0.5, a], 0.007); }
  // La vela con la que alumbra sus libros.
  const vela = eje(cuerpo, [0.3, 0.52, 0.42]);
  P.extra.vela = vela;
  ponCri(vela, GC.tubo(), mateCri('#d9a441'), [0, -0.07, 0], [0.11, 0.025, 0.11], undefined, 0.01);
  ponCri(vela, GC.dona(), mateCri('#d9a441'), [0.12, -0.05, 0], [0.035, 0.035, 0.04], undefined, 0.006);
  ponCri(vela, GC.tubo(), mateCri('#fff4dc'), [0, 0.05, 0], [0.05, 0.23, 0.05], undefined, 0.01);
  ponCri(vela, GC.bolita(), mateCri('#fff4dc'), [0.045, 0.09, 0.02], [0.018, 0.05, 0.018], undefined, 0);
  const llama = eje(vela, [0, 0.2, 0]);
  P.extra.llama = llama;
  ponCri(llama, GC.bola(), luzCri('#ff9a2b', 1.5), [0, 0.03, 0], [0.036, 0.06, 0.036], undefined, 0);
  ponCri(llama, GC.punta(), luzCri('#ff9a2b', 1.5), [0, 0.1, 0], [0.03, 0.09, 0.03], undefined, 0);
  ponCri(llama, GC.bolita(), luzCri('#fff0a8', 1.7), [0, 0.02, 0.012], [0.024, 0.036, 0.03], undefined, 0);
  raiz.userData.partes = P;
  return amarrarCri(raiz, 'buho', { tipo: 'ave', especie: 'buho', alturaCabeza: 1.45 });
}

// ───────────────────────────── La costa ─────────────────────────────────────

/** Capitana Concha: carga su propio faro para nunca perderse. */
export function crearTortuga() {
  const { raiz, cuerpo, P } = iniciarCri(1);
  const piel = '#6fb98a', hondo = '#3f8468', claro = '#f3eab8';
  const escudos = [[0, 0.8, 0, 0.17], [0, 0.72, 0.32, 0.15], [0, 0.72, -0.32, 0.15], [0.3, 0.68, 0.16, 0.14], [0.3, 0.68, -0.16, 0.14], [0.24, 0.6, 0.42, 0.1], [0.24, 0.6, -0.42, 0.1], [0.44, 0.52, 0, 0.11]];
  tallaCri(cuerpo, 'tortuga-t', [
    { p: [0, 0.4, -0.06], s: [0.5, 0.36, 0.56] }, { p: [0, 0.32, -0.06], s: [0.57, 0.085, 0.64], k: 0.05 }, { p: [0, 0.36, -0.06], s: [0.8, 0.012, 0.8], quita: true, k: 0.03 },
  ], '#6b4126', [
    ...escudos.map(([x, y, z, t]) => ({ p: [x, y, z - 0.06], s: [t, 0.24, t], c: '#c9853f', b: 0.1, par: x > 0 })),
    ...escudos.map(([x, y, z, t]) => ({ p: [x, y, z - 0.06], s: [t * 0.55, 0.24, t * 0.55], c: '#eab160', b: 0.35, par: x > 0 })),
    { p: [0, 0.3, -0.06], s: [0.7, 0.065, 0.8], c: '#e8c27a', b: 0.15 },
    { p: [0, 0.16, -0.06], s: [0.5, 0.12, 0.6], c: claro, b: 0.2 },
  ], { paso: 0.048 });
  // Placas del caparazón, en relieve.
  const placa = unaVezCri('g-placa', () => new THREE.CylinderGeometry(0.72, 1, 1, 6));
  for (const [x, , z, t] of escudos) for (const l of x ? [-1, 1] : [1]) {
    const px = l * x, y = 0.4 + 0.36 * Math.sqrt(Math.max(0.05, 1 - (px / 0.5) ** 2 - (z / 0.56) ** 2));
    const n = new THREE.Vector3(px / 0.25, (y - 0.4) / 0.13, z / 0.3136).normalize();
    for (const [k, g, c] of [[0.98, 0.035, '#b8763a'], [0.62, 0.062, '#eab765']]) ponCri(cuerpo, placa, mateCri(c), [px, y, z - 0.06], [t * k, g, t * k], undefined, k > 0.7 ? 0.009 : 0).quaternion.setFromUnitVectors(ARRIBA_CRI, n);
  }
  const manchas = (n, s) => Array.from({ length: n }, (_, i) => ({ p: [0.1 + i * 0.12, 0.05, (i % 2 ? 0.045 : -0.04) - i * 0.03], s: [0.05, 0.1, 0.035], c: s, b: 0.25 }));
  patasCri(P, [[-0.4, 0.24, 0.34], [0.4, 0.24, 0.34], [-0.36, 0.22, -0.5], [0.36, 0.22, -0.5]], (c, l, delante) => tallaCri(c, delante ? 'tortuga-a' : 'tortuga-p', delante
    ? [{ p: [0.1, 0, 0], s: [0.16, 0.075, 0.12] }, { p: [0.3, -0.06, -0.06], s: [0.24, 0.045, 0.115], r: [0, 0.35, -0.3], k: 0.08 }, { p: [0.47, -0.14, -0.17], s: [0.13, 0.035, 0.07], r: [0, 0.7, -0.3], k: 0.06 }]
    : [{ p: [0.06, -0.04, -0.04], s: [0.13, 0.06, 0.12] }, { p: [0.16, -0.12, -0.14], s: [0.13, 0.04, 0.1], r: [0, 0.8, -0.3], k: 0.06 }],
  piel, manchas(delante ? 4 : 2, hondo), { paso: 0.045, ralo: 1.2, s: [l, 1, 1] }));
  P.cola.push(eje(cuerpo, [0, 0.27, -0.66]));
  ponCri(P.cola[0], GC.punta(), mateCri(piel), [0, 0, -0.06], [0.06, 0.18, 0.045], [-Math.PI / 2 - 0.2, 0, 0]);

  const cabeza = cabezaCri(P, [0, 0.62, 0.62], -0.24, 1.18);
  tallaCri(cabeza, 'tortuga-c', [
    { p: [0, 0.02, 0], s: [0.265, 0.24, 0.25] }, { p: [0.14, -0.08, 0.06], s: [0.14, 0.11, 0.15], par: true, k: 0.08 },
    { p: [0, -0.05, 0.2], s: [0.13, 0.1, 0.11], k: 0.07 }, { p: [0, -0.2, -0.14], s: [0.15, 0.17, 0.2], k: 0.12 },
  ], piel, [
    { p: [0, -0.15, 0.16], s: [0.24, 0.085, 0.22], c: claro, b: 0.22 }, { p: [0, -0.3, -0.02], s: [0.15, 0.14, 0.16], c: claro, b: 0.3 },
    ...[[0.2, 0.09, -0.08, 0.05], [0.24, -0.02, -0.06, 0.04], [0.16, 0.18, -0.1, 0.045]].map(([x, y, z, t]) => ({ p: [x, y, z], s: t, c: hondo, b: 0.25, par: true })),
    { p: [0.19, -0.065, 0.19], s: [0.055, 0.04, 0.07], c: '#ff9b86', b: 0.6, par: true, a: 0.8 },
  ], { paso: 0.032 });
  for (const l of [-1, 1]) ponCri(cabeza, GC.bolita(), luzCri('#234a3c'), [l * 0.028, -0.015, 0.303], [0.011, 0.014, 0.01], undefined, 0);
  ponCri(cabeza, GC.arco(), luzCri('#234a3c'), [0, -0.075, 0.275], [0.09, 0.045, 0.07], [Math.PI + 0.1, 0, 0], 0);
  bocaCri(cabeza, P, [0, -0.13, 0.25], 0.07);
  for (const x of [-0.128, 0.128]) ojoCri(cabeza, P, x, 0.055, 0.17, { tam: 0.09, iris: '#2f7fb8', piel: hondo, mira: 0.25 });
  cejasCri(cabeza, P, 0.13, 0.155, 0.215, '#2f6350', 0.85);
  bufandaCri(cuerpo, P, [0, 0.5, 0.55], [0.2, 0.19], ['#e2483d', '#fff4dc'], { gordo: 0.2, gira: 0.75, vueltas: 2, cae: [0.75, 0.5], largo: 0.26 });
  // Recuerdos del mar pegados al caparazón, y su catalejo de latón.
  const estrella = (x, y, z, g, c, t) => { const e = eje(cuerpo, [x, y, z], g); for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; ponCri(e, GC.bola(), mateCri(c), [Math.cos(a) * t, 0, Math.sin(a) * t], [t * 1.05, t * 0.38, t * 0.5], [0, -a, 0], 0.007); } };
  estrella(0.45, 0.5, 0.2, [0.25, 0, -1.05], '#ff8a5c', 0.05);
  estrella(-0.36, 0.6, -0.34, [-0.5, 0, 0.75], '#ffd257', 0.045);
  for (const [x, y, z, t] of [[-0.47, 0.47, 0.13, 0.045], [-0.43, 0.5, 0.21, 0.036], [0.3, 0.55, -0.45, 0.042]]) ponCri(cuerpo, GC.punta(), mateCri('#f3ead6'), [x, y, z], [t, t * 1.7, t], [z * 1.2, 0, -x * 2], 0.007);
  const cata = eje(cuerpo, [-0.56, 0.42, 0.02], [Math.PI / 2 - 0.12, 0, 0.12]);
  for (const [y, t, l, c] of [[-0.12, 0.05, 0.16, '#d9a441'], [0.02, 0.042, 0.14, '#8a4a2c'], [0.14, 0.034, 0.12, '#d9a441']]) ponCri(cata, GC.tubo(), mateCri(c), [0, y, 0], [t, l, t], undefined, 0.009);
  // Gorra de capitana.
  const gorra = eje(cabeza, [0, 0.205, -0.03], [-0.16, 0, 0.06]);
  P.extra.gorra = gorra;
  ponCri(gorra, GC.tubo(), mateCri('#24406e'), [0, 0.02, 0], [0.205, 0.085, 0.2], undefined, 0.012);
  ponCri(gorra, GC.redonda(), mateCri('#fdf8ec'), [0, 0.1, -0.01], [0.275, 0.075, 0.27], [-0.1, 0, 0], 0.013);
  ponCri(gorra, GC.redonda(), mateCri('#1a2b4a'), [0, -0.01, 0.17], [0.17, 0.02, 0.11], [0.35, 0, 0], 0.011);
  ponCri(gorra, GC.aro(), mateCri('#ffcf4a'), [0, 0.0, 0], [0.208, 0.203, 0.14], [Math.PI / 2, 0, 0], 0);
  ponCri(gorra, GC.bola(), mateCri('#ffcf4a'), [0, 0.07, 0.235], [0.05, 0.05, 0.02], [-0.2, 0, 0], 0.008);
  // El farito.
  const faro = eje(cuerpo, [0, 0.72, -0.12], [-0.05, 0, 0]);
  P.extra.faro = faro;
  for (let i = 0; i < 4; i++) ponCri(faro, GC.tubo(), mateCri(i % 2 ? '#fdf8ec' : '#e2483d'), [0, 0.05 + i * 0.088, 0], [0.135 - i * 0.012, 0.09, 0.135 - i * 0.012], undefined, 0.011);
  ponCri(faro, GC.tubo(), mateCri('#24406e'), [0, 0.375, 0], [0.135, 0.026, 0.135], undefined, 0.01);
  P.extra.luz = eje(faro, [0, 0.445, 0]);
  ponCri(P.extra.luz, GC.tubo(), luzCri('#ffdf7a', 1.5), [0, 0, 0], [0.072, 0.12, 0.072], undefined, 0);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; ponCri(faro, GC.palo(), mateCri('#24406e'), [Math.cos(a) * 0.078, 0.445, Math.sin(a) * 0.078], [0.009, 0.12, 0.009], undefined, 0); }
  ponCri(faro, GC.tubo(), mateCri('#24406e'), [0, 0.51, 0], [0.1, 0.018, 0.1], undefined, 0.008);
  ponCri(faro, GEO.cono(), mateCri('#e2483d'), [0, 0.575, 0], [0.105, 0.12, 0.105], undefined, 0.011);
  ponCri(faro, GC.bolita(), mateCri('#ffcf4a'), [0, 0.65, 0], 0.024, undefined, 0.007);
  ponCri(faro, GEO.caja(), mateCri('#7a4a2a'), [0, 0.07, 0.13], [0.065, 0.11, 0.02], undefined, 0.006);
  raiz.userData.partes = P;
  return amarrarCri(raiz, 'tortuga', { tipo: 'cuadrupedo', especie: 'tortuga', alturaCabeza: 1.35 });
}

/** Pelayo, pescador: sombrero de palma, paliacate y su red de aro. */
export function crearPelicano() {
  const { raiz, cuerpo, P } = iniciarCri(1.05);
  const blanco = '#f8f2e6', gris = '#5c6b7d', naranja = '#f59331';
  tallaCri(cuerpo, 'pelicano-t', [
    { p: [0, 0.52, -0.06], s: [0.3, 0.28, 0.4] }, { p: [0, 0.58, 0.16], s: [0.24, 0.25, 0.22], k: 0.1 }, { p: [0, 0.55, -0.44], s: [0.14, 0.06, 0.18], r: [0.25, 0, 0], k: 0.09 },
    { p: [0, 0.82, 0.2], s: [0.13, 0.2, 0.13], k: 0.1 }, { p: [0, 1.0, 0.16], s: [0.11, 0.14, 0.11], k: 0.08 },
  ], blanco, [{ p: [0, 0.54, -0.56], s: [0.2, 0.12, 0.17], c: gris, b: 0.4 }, { p: [0, 0.58, 0.36], s: [0.15, 0.2, 0.1], c: '#ffe3a6', b: 0.6 },
    // Camiseta de marinero.
    ...[0.68, 0.58, 0.48, 0.38].map((y) => ({ p: [0, y, 0.2], s: [0.5, 0.032, 0.36], c: '#2f6fb3', b: 0.05 }))], { paso: 0.04 });
  for (const l of [-1, 1]) {
    const c = eje(cuerpo, [l * 0.13, 0.3, 0.02]);
    ponCri(c, GC.palo(), mateCri(naranja), [0, -0.14, 0], [0.034, 0.22, 0.034], undefined, 0.01);
    ponCri(c, GC.bola(), mateCri(naranja), [l * 0.01, -0.27, 0.07], [0.105, 0.026, 0.13], undefined, 0.011);
    for (const d of [-0.07, 0, 0.07]) ponCri(c, GC.bolita(), mateCri('#e07a1c'), [l * 0.01 + d, -0.262, 0.14 - Math.abs(d) * 0.4], [0.02, 0.028, 0.07], [0, d * 5, 0], 0.007);
    P.patas.push(c);
  }
  P.alas = [-1, 1].map((l) => {
    const a = eje(cuerpo, [l * 0.27, 0.68, 0.06], [0.35, 0, l * 0.12]);
    tallaCri(a, 'pelicano-a', [{ p: [0, -0.1, -0.1], s: [0.06, 0.18, 0.24] }, { p: [0.01, -0.18, -0.32], s: [0.045, 0.1, 0.2], r: [-0.3, 0, 0], k: 0.06 }, { p: [0.01, -0.24, -0.2], s: [0.04, 0.1, 0.16], r: [-0.2, 0, 0], k: 0.04 }],
      blanco, [{ p: [0, -0.24, -0.4], s: [0.2, 0.17, 0.24], c: gris, b: 0.25 }, { p: [0, -0.3, -0.1], s: [0.2, 0.05, 0.3], c: gris, b: 0.4, a: 0.7 }], { paso: 0.048, ralo: 1.2, s: [l, 1, 1] });
    return a;
  });
  // Paliacate rojo.
  for (const [y, k, c] of [[0.79, 1, '#d8392f'], [0.75, 1.08, '#a8261f']]) ponCri(cuerpo, GC.dona(), mateCri(c), [0, y, 0.2], [0.15 * k, 0.15 * k, 0.22], [Math.PI / 2 - 0.15, 0, 0], 0.011);
  ponCri(cuerpo, GC.punta(), mateCri('#d8392f'), [0, 0.68, 0.38], [0.11, 0.17, 0.035], [Math.PI + 0.25, 0, 0], 0.011);
  for (const [x, y] of [[-0.03, 0.72], [0.035, 0.71], [0, 0.66]]) ponCri(cuerpo, GC.bolita(), luzCri('#fff3da'), [x, y, 0.415 - (0.72 - y) * 0.4], 0.011, undefined, 0);

  const cabeza = cabezaCri(P, [0, 1.16, 0.2], -0.1, 1.22);
  tallaCri(cabeza, 'pelicano-c', [{ p: [0, 0.01, 0], s: [0.23, 0.2, 0.21] }, { p: [0.11, -0.06, 0.06], s: [0.12, 0.1, 0.12], par: true, k: 0.07 }, { p: [0, -0.03, 0.17], s: [0.1, 0.08, 0.1], k: 0.06 }],
    blanco, [{ p: [0.12, 0.03, 0.15], s: [0.12, 0.1, 0.1], c: '#ffd98a', b: 0.35, par: true }, { p: [0.17, -0.07, 0.13], s: 0.055, c: '#ff9b86', b: 0.6, par: true, a: 0.8 }], { paso: 0.035 });
  // Pico larguísimo; abajo cuelga la bolsa, que se infla al hablar.
  tallaCri(cabeza, 'pelicano-pi', [{ p: [0, -0.03, 0.24], s: [0.085, 0.05, 0.16] }, { p: [0, -0.075, 0.48], s: [0.066, 0.03, 0.26], r: [0.16, 0, 0], k: 0.05 }, { p: [0, -0.135, 0.72], s: [0.034, 0.05, 0.03], r: [0.3, 0, 0], k: 0.03 }],
    '#ffb13d', [{ p: [0, -0.13, 0.74], s: [0.08, 0.08, 0.08], c: '#e2562d', b: 0.4 }, { p: [0, 0.02, 0.4], s: [0.022, 0.08, 0.4], c: '#f07f26', b: 0.6 }], { paso: 0.035, ralo: 1.15 });
  const bolsa = eje(cabeza, [0, -0.07, 0.16]);
  P.extra.bolsa = bolsa;
  tallaCri(bolsa, 'pelicano-bo', [{ p: [0, -0.06, 0.13], s: [0.095, 0.11, 0.15] }, { p: [0, -0.06, 0.33], s: [0.06, 0.055, 0.2], r: [0.12, 0, 0], k: 0.08 }], '#f7834a', [{ p: [0, -0.15, 0.14], s: [0.1, 0.07, 0.16], c: '#ffb27a', b: 0.6 }], { paso: 0.042, ralo: 1.2 });
  bocaCri(cabeza, P, [0, -0.095, 0.4], 0.03, { hondo: 0.17 });
  for (const x of [-0.118, 0.118]) ojoCri(cabeza, P, x, 0.045, 0.142, { tam: 0.078, iris: '#3b7fc4', piel: '#e9d9bd', mira: 0.32 });
  cejasCri(cabeza, P, 0.12, 0.135, 0.185, '#8a96a5', 0.95, 1.4);
  mechonesCri(cabeza, '#ffe3a6', [[0, 0.1, -0.2, 0.16, [0, -0.2, -1]], [0.05, 0.05, -0.2, 0.14, [0.2, -0.5, -1]]], 0.04);
  const sombrero = eje(cabeza, [0, 0.15, -0.06], [-0.34, 0, 0.08]);
  P.extra.sombrero = sombrero;
  pieza(sombrero, unaVezCri('t-palma', () => cortarTela([[0.16, 0.05], [0.28, 0.025], [0.4, 0.05]], { ondas: 5, vuelo: 0.05, lados: 30 })), mateCri('#ecd08a', true), { borde: 0.016 });
  for (const [r, y, c] of [[0.23, 0.045, '#c99f52'], [0.31, 0.045, '#c99f52'], [0.395, 0.055, '#b98a3e']]) ponCri(sombrero, GC.aro(), mateCri(c), [0, y, 0], [r, r, 0.1], [Math.PI / 2, 0, 0], 0);
  ponCri(sombrero, GC.redonda(), mateCri('#ecd08a'), [0, 0.09, 0], [0.17, 0.17, 0.17], undefined, 0.013);
  for (const [r, y] of [[0.15, 0.165], [0.1, 0.225]]) ponCri(sombrero, GC.aro(), mateCri('#c99f52'), [0, y, 0], [r, r, 0.1], [Math.PI / 2, 0, 0], 0);
  // Anzuelo con mosca y un cangrejito que viaja de polizón.
  ponCri(sombrero, GC.bola(), mateCri('#2fa99b'), [0.13, 0.13, 0.1], [0.02, 0.07, 0.03], [0.4, 0, -0.5], 0.007);
  ponCri(sombrero, GC.bola(), mateCri('#ffd257'), [0.15, 0.12, 0.08], [0.018, 0.055, 0.025], [0.4, 0, -0.95], 0.007);
  const poli = eje(sombrero, [-0.27, 0.075, 0.16], [0, -0.6, 0]);
  P.extra.polizon = poli;
  ponCri(poli, GC.bola(), mateCri('#f0643a'), [0, 0.03, 0], [0.065, 0.04, 0.048], undefined, 0.009);
  for (const l of [-1, 1]) {
    ponCri(poli, GC.bolita(), luzCri('#fffaf0'), [l * 0.024, 0.085, 0.028], 0.02, undefined, 0.006);
    ponCri(poli, GC.bolita(), luzCri('#1d1016'), [l * 0.024, 0.087, 0.043], 0.011, undefined, 0);
    ponCri(poli, GC.bola(), mateCri('#f0643a'), [l * 0.085, 0.055, 0.03], [0.028, 0.035, 0.022], undefined, 0.007);
  }
  ponCri(sombrero, GC.dona(), mateCri('#d8392f'), [0, 0.075, 0], [0.155, 0.155, 0.14], [Math.PI / 2, 0, 0], 0.006);
  // Red de aro terciada en el lomo, con la pesca del día.
  const red = eje(cuerpo, [-0.12, 0.72, -0.24], [-0.5, 0, 0.55]);
  P.extra.red = red;
  ponCri(red, GC.palo(), mateCri('#9a6231'), [0, 0.02, 0], [0.02, 0.8, 0.02], undefined, 0.009);
  const aroR = eje(red, [0, 0.6, 0]);
  ponCri(aroR, GC.aro(), mateCri('#c98a4a'), [0, 0, 0], [0.19, 0.19, 0.2], undefined, 0.009);
  const hebra = mateCri('#e9f3f2');
  for (const [r, z] of [[0.17, -0.07], [0.125, -0.15], [0.06, -0.21]]) ponCri(aroR, GC.aro(), hebra, [0, 0, z], [r, r, 0.07], undefined, 0);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, x = Math.cos(a), y = Math.sin(a); varaCri(aroR, [x * 0.19, y * 0.19, 0], [x * 0.125, y * 0.125, -0.15], 0.007, hebra, 0); varaCri(aroR, [x * 0.125, y * 0.125, -0.15], [0, 0, -0.23], 0.007, hebra, 0); }
  ponCri(aroR, GC.bola(), mateCri('#4aa9d8'), [0.02, -0.02, -0.08], [0.11, 0.06, 0.045], [0, 0, 0.6], 0.009);
  ponCri(aroR, GC.punta(), mateCri('#2f7fb0'), [-0.085, -0.095, -0.08], [0.06, 0.08, 0.02], [0, 0, -0.95], 0.008);
  raiz.userData.partes = P;
  return amarrarCri(raiz, 'pelicano', { tipo: 'ave', especie: 'pelicano', alturaCabeza: 1.6 });
}

/** Xochi, la ajolote del manglar. */
export function crearAjolote() {
  const { raiz, cuerpo, P } = iniciarCri(1);
  const piel = '#ff9fb8', hondo = '#e8658f', claro = '#ffe2e6';
  tallaCri(cuerpo, 'ajolote-t', [
    { p: [0, 0.36, -0.02], s: [0.26, 0.23, 0.36] }, { p: [0, 0.4, 0.2], s: [0.24, 0.22, 0.2], k: 0.1 }, { p: [0, 0.34, -0.32], s: [0.16, 0.16, 0.2], k: 0.1 },
    { p: [0, 0.6, -0.16], s: [0.022, 0.08, 0.28], k: 0.05 },
  ], piel, [{ p: [0, 0.22, 0.1], s: [0.2, 0.18, 0.4], c: claro, b: 0.4 }, { p: [0, 0.68, -0.18], s: [0.06, 0.09, 0.34], c: hondo, b: 0.5 }, ...[[0.16, 0.5, -0.05], [0.19, 0.44, -0.2], [0.1, 0.55, 0.06]].map((p) => ({ p, s: 0.03, c: hondo, b: 0.5, par: true, a: 0.6 }))], { paso: 0.045 });
  patasCri(P, [[-0.2, 0.24, 0.2], [0.2, 0.24, 0.2], [-0.19, 0.24, -0.24], [0.19, 0.24, -0.24]], (c, l) => {
    ponCri(c, GC.redonda(), mateCri(piel), [l * 0.03, -0.08, 0], [0.075, 0.14, 0.08], [0, 0, l * 0.25], 0.012);
    for (const d of [-0.055, 0, 0.055]) ponCri(c, GC.bola(), mateCri('#ffb9cb'), [l * 0.06 + d, -0.205, 0.07 - Math.abs(d) * 0.4], [0.028, 0.03, 0.065], [0, d * 6, 0], 0.009);
  });
  // Cola de renacuajo con su aleta.
  let e = eje(cuerpo, [0, 0.33, -0.44]);
  P.cola.push(e);
  [[0.11, 0.13, 0.2], [0.08, 0.12, 0.19], [0.05, 0.1, 0.17], [0.03, 0.07, 0.15]].forEach(([x, y, z], i) => {
    ponCri(e, GC.redonda(), mateCri(piel), [0, 0, -z * 0.45], [x, y * 0.8, z * 0.8], undefined, 0.012);
    ponCri(e, GC.bola(), mateCri('#ff7fa6'), [0, 0.02, -z * 0.5], [0.018, y * 1.65, z * 0.8], undefined, 0.009);
    if (i < 3) { e = eje(e, [0, 0, -z * 0.85]); P.cola.push(e); }
  });
  const cabeza = cabezaCri(P, [0, 0.7, 0.32], -0.3, 1.08);
  tallaCri(cabeza, 'ajolote-c', [
    { p: [0, 0.03, -0.02], s: [0.4, 0.25, 0.28] }, { p: [0.17, -0.05, 0.08], s: [0.22, 0.16, 0.19], par: true, k: 0.1 }, { p: [0, -0.06, 0.16], s: [0.24, 0.14, 0.15], k: 0.1 },
  ], piel, [
    { p: [0, -0.16, 0.16], s: [0.34, 0.09, 0.24], c: claro, b: 0.35 }, { p: [0.28, -0.045, 0.19], s: [0.085, 0.055, 0.09], c: '#ff5f8d', b: 0.55, par: true, a: 0.85 },
    ...[[0.07, 0.25, 0.06], [0.13, 0.22, 0.0], [0.04, 0.2, 0.16]].map((p) => ({ p, s: 0.026, c: hondo, b: 0.5, par: true, a: 0.7 })),
  ], { paso: 0.035 });
  for (const l of [-1, 1]) ponCri(cabeza, GC.bolita(), luzCri('#b23a63'), [l * 0.035, 0.0, 0.31], [0.009, 0.012, 0.008], undefined, 0);
  // La sonrisa de oreja a oreja.
  ponCri(cabeza, GC.arco(), luzCri('#8c2348'), [0, -0.05, 0.285], [0.16, 0.07, 0.1], [Math.PI + 0.12, 0, 0], 0);
  bocaCri(cabeza, P, [0, -0.115, 0.285], 0.11, { color: '#8c2348', lengua: [0, -0.13, 0.3] });
  for (const x of [-0.215, 0.215]) ojoCri(cabeza, P, x, 0.065, 0.19, { tam: 0.108, iris: '#4a2a63', blanco: '#3a2048', piel: '#ff8fae', mira: 0.32 });
  cejasCri(cabeza, P, 0.2, 0.225, 0.165, '#d1487a', 0.55);
  // Branquias: tres plumeros a cada lado.
  P.branquias = [];
  const plumero = [{ p: [0, 0.13, 0], s: [0.034, 0.17, 0.034] }];
  for (let i = 0; i < 5; i++) for (const l of [-1, 1]) plumero.push({ p: [l * (0.07 - i * 0.006), 0.09 + i * 0.05, 0], s: [0.06 - i * 0.005, 0.021, 0.03], r: [0, 0, l * 0.75], k: 0.02 });
  for (const l of [-1, 1]) [[0.25, 0.2, -0.45, 1.05], [0.35, 0.09, -1.05, 1.15], [0.36, -0.04, -1.65, 0.95]].forEach(([x, y, g, t], i) => {
    const b = eje(cabeza, [l * x, y, -0.07], [-0.15, 0, l * g]);
    tallaCri(b, 'ajolote-b', plumero, '#ff5c93', [{ p: [0, 0.02, 0], s: [0.05, 0.12, 0.08], c: piel, b: 0.6 }, { p: [0, 0.34, 0], s: [0.2, 0.16, 0.1], c: '#d92f74', b: 0.7 }], { paso: 0.034, ralo: 1.15, grosor: 0.012, s: t });
    b.userData = { lado: l, z: l * g, i };
    P.branquias.push(b);
  });
  // Collar de chaquira y flores, y una faldita de hojas de nenúfar.
  for (let i = 0; i < 15; i++) { const a = Math.PI / 2 + (i / 15) * TAU, x = Math.cos(a), z = Math.sin(a); if (i % 5 === 0) florCri(cuerpo, [x * 0.265, 0.5 - z * 0.12, 0.22 + z * 0.2], [1.1 * z + 0.2, 0, -1.1 * x], 0.075, ['#ffd257', '#7fe0ff', '#fff7ea'][i / 5]); else ponCri(cuerpo, GC.bolita(), mateCri(['#2cc4bb', '#ffd257', '#fff7ea', '#7a5cff'][i % 4]), [x * 0.255, 0.5 - z * 0.12, 0.22 + z * 0.19], 0.032, undefined, 0.007); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, x = Math.cos(a), y = Math.sin(a); ponCri(cuerpo, GC.bola(), mateCri(i % 2 ? '#57b56a' : '#2f8f5a'), [x * 0.235, 0.36 + y * 0.205, -0.2], [0.075, 0.018, 0.13], [0, 0, a - Math.PI / 2], 0.009).rotateX(0.35); }
  // Pinceladas de color en los cachetes y la frente.
  for (const l of [-1, 1]) for (const k of [0, 1, 2]) ponCri(cabeza, GC.bolita(), luzCri('#ffffff'), [l * (0.3 + k * 0.022), 0.0 - k * 0.035, 0.175 - k * 0.012], 0.011, undefined, 0);
  // Su flor: Xochi quiere decir «flor».
  const flor = eje(cabeza, [0.13, 0.27, 0.07], [0.35, 0, -0.35]);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; ponCri(flor, GC.bola(), mateCri('#fff7ea'), [Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07], [0.055, 0.018, 0.04], [0, -a, 0.2], 0.008); }
  ponCri(flor, GC.bolita(), mateCri('#ffc93d'), [0, 0.018, 0], [0.034, 0.024, 0.034], undefined, 0.006);
  raiz.userData.partes = P;
  return amarrarCri(raiz, 'ajolote', { tipo: 'cuadrupedo', especie: 'ajolote', alturaCabeza: 1.1 });
}

/** Cangrejo de la costa: camina de lado y amenaza con la tenaza grande. */
export function crearCangrejo({ hechizado = true, tam = 1 } = {}) {
  const { raiz, cuerpo, P } = iniciarCri(tam);
  const base = hechizado ? '#a8527f' : '#f0643a', hondo = hechizado ? '#5e2a63' : '#b5361f', claro = hechizado ? '#e3a8d0' : '#ffc08a';
  tallaCri(cuerpo, 'cangrejo-t', [
    { p: [0, 0.44, -0.02], s: [0.46, 0.22, 0.33] }, { p: [0, 0.4, 0.12], s: [0.38, 0.17, 0.24], k: 0.08 },
    ...[0.12, 0.28, 0.41].map((x, i) => ({ p: [x, 0.56 - i * 0.06, 0.22 - i * 0.1], s: [0.045, 0.045, 0.06], par: true, k: 0.04 })),
  ], base, [
    { p: [0, 0.27, 0.05], s: [0.4, 0.12, 0.36], c: claro, b: 0.3 }, { p: [0, 0.68, -0.12], s: [0.32, 0.1, 0.2], c: hondo, b: 0.4, a: 0.75 },
    ...[[0.14, 0.65, 0.02, 0.05], [0.26, 0.6, -0.1, 0.045], [0.08, 0.66, -0.18, 0.04], [0.34, 0.56, 0.02, 0.03]].map(([x, y, z, t]) => ({ p: [x, y, z], s: t, c: claro, b: 0.25, par: true })),
  ], { paso: 0.050 });
  for (const l of [-1, 1]) for (const [x, y, z, g] of [[0.45, 0.47, 0.06, 1.25], [0.45, 0.46, -0.09, 1.7], [0.38, 0.47, -0.22, 2.2]]) ponCri(cuerpo, GC.punta(), mateCri(hondo), [l * x, y, z], [0.045, 0.15, 0.035], [0, l * (g - 1.25), l * -1.35], 0.01);
  // Se le pegaron una estrella y unas balanos.
  if (!hechizado) for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; ponCri(cuerpo, GC.bolita(), mateCri('#ffd257'), [-0.2 + Math.cos(a) * 0.045, 0.655, -0.1 + Math.sin(a) * 0.045], [0.05, 0.02, 0.024], [0, -a, 0], 0.006); }
  for (const [x, z, t] of [[0.17, -0.2, 0.045], [0.1, -0.26, 0.035], [0.25, -0.24, 0.032]]) ponCri(cuerpo, GC.punta(), mateCri('#efe6d2'), [x, 0.62 - (z + 0.2) * -0.4, z], [t, t * 1.6, t], undefined, 0.007);
  // La cabeza son los ojos: van en sus tallitos y giran juntos.
  P.cabeza = eje(cuerpo, [0, 0.52, 0.2]);
  const cab = eje(P.cabeza, [0, 0, 0], [-0.42, 0, 0]);
  for (const x of [-0.13, 0.13]) {
    varaCri(cab, [x * 0.8, 0, 0], [x, 0.2, 0.03], 0.034, mateCri(base), 0.011);
    ojoCri(cab, P, x, 0.27, 0.03, { tam: 0.098, iris: hechizado ? '#c94dff' : '#2f8f6a', brasa: hechizado ? 1.6 : 0, piel: hondo, pupila: hechizado ? 'rendija' : 'redonda' });
  }
  cejasCri(cab, P, 0.135, 0.392, 0.06, hondo, 1.05, 1);
  bocaCri(cuerpo, P, [0, 0.38, 0.35], 0.09);
  ponCri(cuerpo, GC.arco(), luzCri('#4a1220'), [0, 0.395, 0.335], [0.09, 0.035, 0.12], [hechizado ? 0 : Math.PI, 0, 0], 0);
  P.tenazas = [-1, 1].map((l) => {
    const t = l > 0 ? 1.6 : 1.12, hombro = eje(cuerpo, [l * 0.38, 0.42, 0.18], [0, l * -0.35, 0]);
    varaCri(hombro, [0, 0, 0], [l * 0.17, 0.03, 0.1], 0.055, mateCri(base), 0.012);
    const mano = eje(hombro, [l * 0.2, 0.06, 0.14], [0, l * -0.3, 0]);
    mano.scale.setScalar(t);
    tallaCri(mano, 'cangrejo-m', [{ p: [0, 0, 0.08], s: [0.14, 0.1, 0.15] }, { p: [0.09, 0.0, 0.26], s: [0.055, 0.055, 0.14], r: [0, -0.3, 0], k: 0.05 }], base, [{ p: [0.06, 0, 0.38], s: [0.12, 0.12, 0.1], c: '#fff0dc', b: 0.35 }, { p: [0, -0.1, 0.1], s: [0.16, 0.06, 0.2], c: claro, b: 0.4 }], { paso: 0.051, ralo: 1.2, s: [l, 1, 1] });
    const dedo = eje(mano, [l * -0.06, 0, 0.16]);
    tallaCri(dedo, 'cangrejo-d', [{ p: [0, 0, 0.08], s: [0.05, 0.05, 0.12], r: [0, 0.35, 0] }], base, [{ p: [0, 0, 0.18], s: [0.12, 0.12, 0.08], c: '#fff0dc', b: 0.4 }], { paso: 0.044, ralo: 1.15, s: [l, 1, 1] });
    return { hombro, mano, dedo, lado: l };
  });
  for (const l of [-1, 1]) for (let i = 0; i < 3; i++) {
    const c = eje(cuerpo, [l * 0.34, 0.34, 0.06 - i * 0.14], [0, l * (0.15 + i * 0.32), 0]);
    varaCri(c, [0, 0, 0], [l * 0.2, 0.05, 0], 0.042, mateCri(base), 0.011);
    varaCri(c, [l * 0.2, 0.06, 0], [l * 0.33, -0.31, 0], 0.045, mateCri(hondo), 0.011, unaVezCri('g-punta-', () => new THREE.ConeGeometry(1, 1, 7)));
    ponCri(c, GC.bolita(), mateCri(base), [l * 0.2, 0.05, 0], 0.05, undefined, 0.011);
    c.userData = { lado: l, i, y: l * (0.15 + i * 0.32) };
    P.patas.push(c);
  }
  if (hechizado) hilosCri(P, [0, 0.44, 0], [0.48, 0.27, 0.38], 2);
  raiz.userData.partes = P;
  return amarrarCri(raiz, `cangrejo${hechizado}`, { tipo: 'cangrejo', especie: 'cangrejo', hechizado, alturaCabeza: 1.0 * tam });
}

// ───────────────────────────── El valle ─────────────────────────────────────

/** Izel, el xoloitzcuintle que guía a las ánimas con su farolito. */
export function crearXolo() {
  const { raiz, cuerpo, P } = iniciarCri(1);
  const piel = '#727b8c', hondo = '#464d5c', claro = '#a5aebf';
  tallaCri(cuerpo, 'xolo-t', [
    { p: [0, 0.6, 0.15], s: [0.205, 0.25, 0.23] }, { p: [0, 0.62, -0.16], s: [0.15, 0.165, 0.3], k: 0.11 }, { p: [0.1, 0.57, -0.33], s: [0.115, 0.18, 0.15], par: true, k: 0.07 },
    { p: [0.13, 0.52, 0.18], s: [0.085, 0.17, 0.115], par: true, k: 0.07 }, { p: [0, 0.84, 0.25], s: [0.125, 0.22, 0.13], r: [0.35, 0, 0], k: 0.1 },
  ], piel, [
    { p: [0, 0.8, -0.15], s: [0.09, 0.14, 0.42], c: hondo, b: 0.6, arriba: true }, { p: [0, 0.5, 0.36], s: [0.13, 0.22, 0.12], c: claro, b: 0.5 },
    { p: [0.16, 0.62, -0.05], s: [0.05, 0.12, 0.2], c: claro, b: 0.8, par: true, a: 0.35 },
    // Pintada como alebrije: soles, puntos y grecas de colores.
    { p: [0.21, 0.62, 0.2], s: [0.06, 0.066, 0.066], c: '#ff8a1c', b: 0.08, par: true }, { p: [0.21, 0.62, 0.2], s: [0.06, 0.036, 0.036], c: '#ffe07a', b: 0.1, par: true },
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ p: [0.21, 0.62 + Math.sin(i * 0.785) * 0.1, 0.2 + Math.cos(i * 0.785) * 0.1], s: [0.06, 0.017, 0.017], c: i % 2 ? '#ff5fa2' : '#3fd8cc', b: 0.12, par: true })),
    { p: [0.2, 0.58, -0.36], s: [0.07, 0.055, 0.055], c: '#ff5fa2', b: 0.08, par: true }, { p: [0.2, 0.58, -0.36], s: [0.07, 0.028, 0.028], c: '#fff3c4', b: 0.1, par: true },
    ...[0, 1, 2, 3, 4, 5].map((i) => ({ p: [0.2, 0.58 + Math.sin(i * 1.047) * 0.085, -0.36 + Math.cos(i * 1.047) * 0.085], s: [0.07, 0.015, 0.015], c: '#ffc02e', b: 0.12, par: true })),
  ], { paso: 0.032 });
  // Sarape de rayas con flecos.
  const capaS = unaVezCri('g-sarape', () => new THREE.CylinderGeometry(1, 1.06, 1, 16, 1, true, -1.75, 3.5).rotateX(Math.PI / 2).rotateZ(Math.PI));
  ['#d8345f', '#ffc02e', '#1fa79a', '#fff3dc', '#1fa79a', '#ffc02e', '#d8345f'].forEach((c, i) => ponCri(cuerpo, capaS, mateCri(c, true), [0, 0.625, 0.02 - i * 0.05], [0.185, 0.19, 0.0505], undefined, i % 6 ? 0 : 0.011));
  for (let i = 0; i < 7; i++) for (const l of [-1, 1]) ponCri(cuerpo, GC.punta(), mateCri(i % 2 ? '#ffc02e' : '#fff3dc'), [l * 0.196, 0.565, 0.02 - i * 0.05], [0.014, 0.07, 0.014], [Math.PI, 0, l * -0.12], 0.005);
  patasCri(P, [[-0.125, 0.48, 0.21], [0.125, 0.48, 0.21], [-0.13, 0.48, -0.33], [0.13, 0.48, -0.33]], (c) => tallaCri(c, 'xolo-p', [
    { p: [0, -0.07, 0], s: [0.07, 0.17, 0.085] }, { p: [0, -0.28, -0.005], s: [0.045, 0.16, 0.05], k: 0.06 }, { p: [0, -0.435, 0.035], s: [0.07, 0.046, 0.11], k: 0.04 },
  ], piel, [{ p: [0, -0.46, 0.05], s: [0.2, 0.1, 0.2], c: hondo, b: 0.4 }, { p: [0, -0.2, 0], s: [0.2, 0.02, 0.2], c: '#3fd8cc', b: 0.12 }, { p: [0, -0.26, 0], s: [0.2, 0.017, 0.2], c: '#ff8a1c', b: 0.12 }, { p: [0, -0.31, 0], s: [0.2, 0.014, 0.2], c: '#ff5fa2', b: 0.12 }], { paso: 0.036, grosor: 0.012, ralo: 1.2 }));
  colaCri(P, [0, 0.7, -0.42], [-1.5, 0, 0], [[0.045, 0.13, piel], [0.038, 0.13, piel], [0.032, 0.13, hondo], [0.026, 0.12, hondo], [0.028, 0.1, '#c98a5a']], 0.24);
  const cabeza = cabezaCri(P, [0, 1.12, 0.34], -0.2, 1.24);
  tallaCri(cabeza, 'xolo-c', [
    { p: [0, 0.03, -0.02], s: [0.235, 0.2, 0.22] }, { p: [0.12, -0.05, 0.05], s: [0.12, 0.1, 0.13], par: true, k: 0.08 },
    { p: [0, -0.03, 0.2], s: [0.092, 0.08, 0.14], k: 0.07 }, { p: [0, -0.06, 0.33], s: [0.072, 0.056, 0.1], k: 0.05 }, { p: [0, -0.125, 0.25], s: [0.055, 0.032, 0.11], k: 0.025 },
    { p: [0.1, 0.12, 0.13], s: [0.08, 0.04, 0.06], par: true, k: 0.05 },
  ], piel, [
    { p: [0, -0.09, 0.32], s: [0.12, 0.075, 0.16], c: claro, b: 0.5 }, { p: [0, 0.18, 0.05], s: [0.05, 0.14, 0.24], c: hondo, b: 0.6 },
    { p: [0.12, 0.13, 0.17], s: [0.05, 0.028, 0.07], c: '#e8a45c', b: 0.5, par: true }, { p: [0.125, 0.03, 0.17], s: [0.11, 0.08, 0.09], c: hondo, b: 0.4, par: true, a: 0.7 },
    { p: [0, 0.225, 0.12], s: [0.026, 0.05, 0.09], c: '#ff8a1c', b: 0.12 },
    ...[[0.055, 0.21, 0.12, '#3fd8cc'], [0.1, 0.185, 0.11, '#ff5fa2'], [0.2, -0.055, 0.14, '#ffc02e'], [0.215, -0.02, 0.11, '#3fd8cc'], [0.19, -0.09, 0.15, '#ff5fa2']].map(([x, y, z, c]) => ({ p: [x, y, z], s: 0.017, c, b: 0.12, par: true })),
    // Arruguitas de la frente.
    ...[0.13, 0.165].map((y) => ({ p: [0, y, 0.18], s: [0.06, 0.009, 0.1], c: hondo, b: 0.6 })),
  ], { paso: 0.029 });
  narizCri(cabeza, [0, -0.03, 0.425], [0.046, 0.034, 0.028]);
  bocaCri(cabeza, P, [0, -0.11, 0.3], 0.05, { hondo: 0.08, lengua: [0, -0.13, 0.35] });
  for (const l of [-1, 1]) ponCri(cabeza, GC.arco(), luzCri('#241a22'), [l * 0.066, -0.075, 0.3], [0.07, 0.036, 0.05], [Math.PI, l * 1.2, 0], 0);
  for (const x of [-0.12, 0.12]) ojoCri(cabeza, P, x, 0.042, 0.158, { tam: 0.08, iris: '#ffc02e', piel: '#565d6b', mira: 0.25, giro: 0.08 });
  cejasCri(cabeza, P, 0.12, 0.13, 0.205, '#2a2f39', 0.8);
  // Copete ralo color cobre, seña de los xolos.
  for (const [x, y, z, g, a] of [[0, 0.25, 0.08, 0.7, 0], [-0.03, 0.27, 0.02, 0.35, 0.3], [0.03, 0.27, 0.02, 0.35, -0.3], [0, 0.28, -0.05, 0, 0.1], [0, 0.25, -0.12, -0.5, -0.1]]) ponCri(cabeza, GC.punta(), mateCri('#c98a5a'), [x, y, z], [0.028, 0.15, 0.028], [g, 0, a], 0.008);
  orejasCri(cabeza, P, [0.165, 0.15, -0.05], [0.05, -0.12, -0.36], (e, l) => tallaCri(e, 'xolo-o', [
    { p: [0, 0.03, 0], s: [0.085, 0.08, 0.05] }, { p: [0.01, 0.17, 0], s: [0.105, 0.16, 0.034], k: 0.05 }, { p: [0.015, 0.33, 0], s: [0.05, 0.1, 0.022], k: 0.05 },
    { p: [0.008, 0.16, 0.05], s: [0.07, 0.15, 0.034], quita: true, k: 0.02 },
  ], piel, [{ p: [0.008, 0.16, 0.045], s: [0.078, 0.17, 0.045], c: '#dd9a90', b: 0.22 }, { p: [0.015, 0.41, 0], s: [0.09, 0.07, 0.06], c: hondo, b: 0.5 }], { paso: 0.034, ralo: 1.15, s: [l, 1, 1] }));
  // Collar de cempasúchil.
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + Math.PI / 2, x = Math.cos(a), z = Math.sin(a); florCri(cuerpo, [x * 0.185, 0.835 - z * 0.075, 0.27 + z * 0.17], [1.15 * z + 0.25, 0, -1.15 * x], i ? 0.072 : 0.09, i % 2 ? '#ffb52e' : '#ff8a1c'); }
  const farol = eje(cuerpo, [0, 0.72, 0.5]);
  P.extra.farol = farol;
  ponCri(farol, GC.aro(), mateCri('#d9a441'), [0, -0.03, 0], 0.035, undefined, 0.005);
  ponCri(farol, GC.punta(), mateCri('#d9a441'), [0, -0.085, 0], [0.085, 0.07, 0.085], undefined, 0.009);
  P.extra.luz = eje(farol, [0, -0.18, 0]);
  ponCri(P.extra.luz, GC.bola(), luzCri('#ffb545', 1.6), [0, 0, 0], [0.066, 0.076, 0.066], undefined, 0);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; ponCri(farol, GC.palo(), mateCri('#a8742c'), [Math.cos(a) * 0.066, -0.18, Math.sin(a) * 0.066], [0.009, 0.14, 0.009], undefined, 0.003); }
  ponCri(farol, GC.tubo(), mateCri('#d9a441'), [0, -0.262, 0], [0.078, 0.028, 0.078], undefined, 0.009);
  raiz.userData.partes = P;
  return amarrarCri(raiz, 'xolo', { tipo: 'cuadrupedo', especie: 'xolo', alturaCabeza: 1.55 });
}

/** Papel picado: tres banderitas por vuelta, caladas de verdad. */
function papelPicadoCri() {
  return unaVezCri('papel', () => lienzoTextura(512, 128, (c, w, h) => {
    ['#ff3f8e', '#22b8b0', '#ffb52e', '#f4632a'].forEach((col, i) => {
      const x = i * 128;
      c.fillStyle = col;
      c.fillRect(x, 0, 128, h);
      c.globalCompositeOperation = 'destination-out';
      // Ruedo de picos, rombos y una calaverita al centro.
      for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x + k * 32 - 6, h); c.lineTo(x + k * 32, h - 26); c.lineTo(x + k * 32 + 6, h); c.fill(); }
      const hoyo = (px, py, rx, ry = rx) => { c.beginPath(); c.ellipse(x + px, py, rx, ry, 0, 0, TAU); c.fill(); };
      for (const px of [22, 106]) { c.beginPath(); c.moveTo(x + px, 34); c.lineTo(x + px + 11, 58); c.lineTo(x + px, 82); c.lineTo(x + px - 11, 58); c.fill(); }
      hoyo(52, 54, 9, 11); hoyo(76, 54, 9, 11); hoyo(64, 72, 4, 5);
      for (const px of [48, 58.5, 69.5, 80]) c.fillRect(x + px - 3, 84, 6, 10);
      for (let k = 0; k < 6; k++) hoyo(12 + k * 21, 18, 4.5);
      c.globalCompositeOperation = 'source-over';
    });
  }));
}
function faldaPicadaCri(padre, perfil, opciones, mat, p) {
  const lados = 40, G = unaVezCri(`falda${JSON.stringify(perfil)}`, () => {
    const g = cortarTela(perfil, { lados, ...opciones }), uv = [];
    for (let j = 0; j < perfil.length; j++) for (let i = 0; i <= lados; i++) uv.push((i / lados) * 3, 1 - j / (perfil.length - 1));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return g;
  });
  return pieza(padre, G, mat, { p, borde: 0 });
}

/** Doña Cempa, gata calaca de azúcar: la anfitriona del panteón de fiesta. */
export function crearCalaca() {
  const { raiz, cuerpo, P } = iniciarCri(1.06);
  const pelo = '#2b2733', azucar = '#fffaf0', rosa = '#ff4f94', turq = '#2cc4bb', oro = '#ffb52e';
  const hueso = (p, s, r) => ({ p, s, r, c: azucar, b: 0.22 });
  tallaCri(cuerpo, 'calaca-t', [
    { p: [0, 0.43, -0.06], s: [0.26, 0.23, 0.39] }, { p: [0, 0.48, 0.18], s: [0.25, 0.25, 0.19], k: 0.1 }, { p: [0.14, 0.38, -0.28], s: [0.16, 0.21, 0.19], par: true, k: 0.09 }, { p: [0, 0.64, 0.18], s: [0.17, 0.17, 0.15], k: 0.1 },
  ], pelo, [hueso([0, 0.45, 0.38], [0.03, 0.16, 0.12]), ...[0.54, 0.46, 0.38].map((y, i) => hueso([0.09, y, 0.36], [0.085 - i * 0.01, 0.017, 0.12], [0, 0, -0.3]) && { ...hueso([0.09, y, 0.36], [0.085 - i * 0.01, 0.017, 0.12], [0, 0, -0.3]), par: true }),
    ...[-0.36, -0.24, -0.12, 0].map((z) => hueso([0, 0.68, z], [0.07, 0.09, 0.028]))], { paso: 0.05 });
  patasCri(P, [[-0.15, 0.32, 0.22], [0.15, 0.32, 0.22], [-0.16, 0.32, -0.28], [0.16, 0.32, -0.28]], (c) => tallaCri(c, 'calaca-p', [
    { p: [0, -0.06, 0], s: [0.08, 0.18, 0.085] }, { p: [0, -0.265, 0.03], s: [0.09, 0.056, 0.12], k: 0.06 },
  ], pelo, [hueso([0, -0.1, 0.1], [0.022, 0.09, 0.07]), hueso([0, 0.0, 0.1], [0.04, 0.026, 0.08]), hueso([0, -0.19, 0.1], [0.04, 0.026, 0.08]), ...[-0.045, 0, 0.045].map((x) => hueso([x, -0.24, 0.13], [0.013, 0.05, 0.08]))], { paso: 0.042, grosor: 0.012, ralo: 1.35 }));
  colaCri(P, [0, 0.5, -0.45], [-1.35, 0, 0], [pelo, azucar, pelo, azucar, pelo, azucar].map((c, i) => [i % 2 ? 0.055 : 0.068, 0.115, c]));
  const cabeza = cabezaCri(P, [0, 0.86, 0.24], -0.24, 1.18);
  tallaCri(cabeza, 'calaca-c', [
    { p: [0, 0.03, -0.02], s: [0.33, 0.27, 0.27] }, { p: [0.19, -0.08, 0.05], s: [0.14, 0.12, 0.15], par: true, k: 0.09 }, { p: [0.056, -0.09, 0.23], s: [0.08, 0.064, 0.07], par: true, k: 0.035 },
    { p: [0, -0.15, 0.18], s: [0.085, 0.055, 0.08], k: 0.04 }, { p: [0.14, 0.035, 0.29], s: [0.09, 0.085, 0.06], par: true, quita: true, k: 0.05 }, { p: [0.31, -0.09, 0], s: [0.1, 0.03, 0.05], par: true, r: [0, 0, -0.35], k: 0.05 },
  ], pelo, [
    // Calavera de azúcar pintada sobre la cara.
    { p: [0, 0.07, 0.22], s: [0.275, 0.21, 0.2], c: azucar, b: 0.06 }, { p: [0, -0.1, 0.24], s: [0.17, 0.12, 0.16], c: azucar, b: 0.07 },
    { p: [0.135, 0.035, 0.26], s: [0.12, 0.115, 0.14], c: '#17121d', b: 0.12, par: true },
  ], { paso: 0.0305 });
  // Pétalos alrededor de cada ojo.
  for (const l of [-1, 1]) for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.2, x = l * 0.137 + Math.cos(a) * 0.122, y = 0.037 + Math.sin(a) * 0.117;
    ponCri(cabeza, GC.tapita(), luzCri(i % 3 === 0 ? oro : i % 3 === 1 ? rosa : turq), [x, y, 0.262 - Math.max(0, Math.abs(x) - 0.12) * 0.62 - Math.max(0, y - 0.05) * 0.22], [0.03, 0.03, 0.022], [0, l * 0.35, 0], 0);
  }
  ponCri(cabeza, GC.gema(), luzCri(rosa), [0, 0.195, 0.262], [0.032, 0.042, 0.02], [-0.5, 0, 0], 0);
  for (const l of [-1, 1]) {
    ponCri(cabeza, GC.tapita(), luzCri(turq), [l * 0.055, 0.21, 0.248], [0.017, 0.017, 0.02], [-0.5, 0, 0], 0);
    ponCri(cabeza, GC.bolita(), luzCri('#17121d'), [l * 0.016, -0.04, 0.303], [0.016, 0.026, 0.012], [0, 0, l * 0.45], 0);
    for (const k of [-1, 0, 1]) ponCri(cabeza, GC.palo(), luzCri('#e9dcff'), [l * 0.24, -0.1 + k * 0.026, 0.225], [0.005, 0.18, 0.005], [0, l * 0.35, Math.PI / 2 + l * k * 0.16], 0);
  }
  // Sonrisa cosida de calavera.
  ponCri(cabeza, GC.arco(), luzCri('#17121d'), [0, -0.1, 0.262], [0.115, 0.04, 0.05], [Math.PI + 0.1, 0, 0], 0);
  for (let i = -3; i <= 3; i++) ponCri(cabeza, GEO.caja(), luzCri('#17121d'), [i * 0.03, -0.135 + i * i * 0.0032, 0.302 - Math.abs(i) * 0.009], [0.007, 0.042, 0.012], [0, 0, i * 0.06], 0);
  bocaCri(cabeza, P, [0, -0.145, 0.275], 0.055, { color: '#7a1238' });
  for (const x of [-0.137, 0.137]) ojoCri(cabeza, P, x, 0.036, 0.212, { tam: 0.092, iris: '#ff9d1f', pupila: 'rendija', brasa: 1.15, piel: '#3b3447', linea: '#ffb52e' });
  cejasCri(cabeza, P, 0.14, 0.185, 0.24, '#17121d', 0.8);
  orejasCri(cabeza, P, [0.2, 0.2, -0.05], [0, 0, -0.3], (e, l) => tallaCri(e, 'calaca-o', [
    { p: [0, 0.02, 0], s: [0.11, 0.07, 0.055] }, { p: [0.005, 0.1, 0], s: [0.08, 0.1, 0.04], k: 0.06 }, { p: [0.015, 0.19, 0], s: [0.04, 0.085, 0.026], k: 0.05 }, { p: [0, 0.08, 0.06], s: [0.055, 0.1, 0.035], quita: true, k: 0.03 },
  ], pelo, [{ p: [0, 0.08, 0.05], s: [0.06, 0.12, 0.045], c: rosa, b: 0.3 }], { paso: 0.035, ralo: 1.15, s: [l, 1, 1] }));
  // Corona de cempasúchil.
  const corona = eje(cabeza, [0, 0.235, -0.01], [-0.12, 0, 0]);
  P.extra.corona = corona;
  for (let i = 0; i < 9; i++) {
    const a = Math.PI / 2 + (i - 4) * 0.52, x = Math.cos(a), z = Math.sin(a), t = 0.105 - Math.abs(i - 4) * 0.009;
    florCri(corona, [x * 0.225, 0.02 + z * 0.045, z * 0.19 - 0.01], [z * 0.75, 0, -x * 0.75], t, i % 2 ? '#ffbe2e' : '#ff851a');
  }
  for (const [x, z, a] of [[-0.29, 0.05, 0.9], [0.29, 0.05, -0.9], [-0.2, 0.19, 0.5], [0.2, 0.19, -0.5]]) ponCri(corona, GC.bola(), mateCri('#3f9a4a'), [x, 0.0, z], [0.04, 0.016, 0.085], [0.2, x * 4, a * 0.3], 0.007);
  // Vestido de papel picado: tres holanes calados.
  const mPapel = toon('#ffffff', { mapa: papelPicadoCri() });
  mPapel.side = THREE.DoubleSide;
  mPapel.alphaTest = 0.5;
  P.extra.falda = eje(cuerpo, [0, 0.5, -0.12]);
  faldaPicadaCri(P.extra.falda, [[0.28, 0.02], [0.45, -0.05], [0.56, -0.19]], { ondas: 9, vuelo: 0.05, fondo: 1.12 }, mPapel, [0, 0, 0]);
  faldaPicadaCri(P.extra.falda, [[0.24, 0.12], [0.37, 0.08], [0.46, -0.02]], { ondas: 9, vuelo: 0.06, fondo: 1.12 }, mPapel, [0, 0, 0]);
  faldaPicadaCri(cuerpo, [[0.15, 0.06], [0.26, 0.02], [0.345, -0.09]], { ondas: 9, vuelo: 0.06, fondo: 1.05 }, mPapel, [0, 0.67, 0.14]);
  ponCri(P.extra.falda, GC.aro(), mateCri(rosa), [0, 0.1, 0], [0.265, 0.3, 0.3], [Math.PI / 2, 0, 0], 0.008);
  florCri(cuerpo, [0, 0.62, 0.42], [1.2, 0, 0], 0.075);
  raiz.userData.partes = P;
  return amarrarCri(raiz, 'calaca', { tipo: 'cuadrupedo', especie: 'calaca', alturaCabeza: 1.4 });
}

/** Ánima: gato de neblina bajo su velo. No pisa el suelo. */
export function crearAnima({ hechizado = true, tam = 1 } = {}) {
  const { raiz, cuerpo, P } = iniciarCri(tam);
  const velo = hechizado ? '#cfc4ea' : '#d5ece8', hondo = hechizado ? '#7d6cae' : '#79aeb4', brasa = hechizado ? '#c94dff' : '#ffc23d';
  // Velo: cabeza y hombros de una pieza, con las orejas empujando la tela.
  const cabeza = cabezaCri(P, [0, 0.98, 0.04], -0.2, 1.05);
  tallaCri(cabeza, 'anima-c', [
    { p: [0, 0, 0], s: [0.37, 0.32, 0.32] }, { p: [0, -0.2, -0.02], s: [0.36, 0.2, 0.31], k: 0.12 },
    { p: [0.23, 0.29, -0.02], s: [0.075, 0.17, 0.06], par: true, r: [0, 0, -0.32], k: 0.13 },
    { p: [0.14, -0.005, 0.32], s: [0.115, 0.13, 0.11], par: true, quita: true, k: 0.05 }, { p: [0, -0.17, 0.33], s: [0.06, 0.075, 0.08], quita: true, k: 0.04 },
  ], velo, [
    { p: [0.14, -0.005, 0.27], s: [0.115, 0.13, 0.12], c: '#1b1430', b: 0.16, par: true }, { p: [0, -0.17, 0.28], s: [0.055, 0.07, 0.1], c: '#1b1430', b: 0.2 },
    { p: [0, -0.4, 0], s: [0.6, 0.2, 0.6], c: hondo, b: 0.6, a: 0.6 }, { p: [0.29, 0.44, 0], s: [0.1, 0.1, 0.1], c: '#ffffff', b: 0.7, par: true },
    ...[[0.2, 0.15, 0.24, 0.6], [0.05, 0.22, 0.24, 0.1], [0.3, -0.12, 0.15, 0.4]].map(([x, y, z, g]) => ({ p: [x, y, z], s: [0.012, 0.1, 0.12], r: [0, 0, g], c: hondo, b: 0.7, par: true, a: 0.45 })),
  ], { paso: 0.038 });
  // Ojos encendidos en lo hondo de los huecos.
  for (const x of [-0.14, 0.14]) {
    const g = eje(cabeza, [x, -0.005, 0.225]), l = Math.sign(x);
    const abierto = apagableCri(g), A = abierto.userData.llave;
    ponCri(A, GC.redonda(), luzCri(brasa, 1.5), [0, 0, 0], [0.066, 0.08, 0.045], undefined, 0);
    ponCri(A, GC.bola(), luzCri('#fff6d8', 1.4), [0, -0.012, 0.022], [0.034, 0.044, 0.035], undefined, 0);
    const feliz = apagableCri(g, [0, -0.02, 0.04]);
    ponCri(feliz.userData.llave, GC.arco(), luzCri(brasa, 1.5), [0, 0, 0], [0.06, 0.065, 0.12], undefined, 0);
    const apretado = apagableCri(g, [0, 0, 0.05]);
    for (const k of [-1, 1]) ponCri(apretado.userData.llave, GEO.caja(), luzCri(brasa, 1.5), [0, k * 0.025, 0], [0.1, 0.022, 0.02], [0, 0, l * k * 0.5], 0);
    const parpado = apagableCri(g);
    feliz.visible = apretado.visible = false;
    g.userData = { abierto, feliz, apretado, parpado, lado: l };
    P.ojos.push(g);
  }
  // Tres telas, una dentro de otra, que se adelgazan hacia el ruedo.
  P.telas = [];
  const capas = [[[[0.2, 0.12], [0.35, 0.0], [0.4, -0.2], [0.47, -0.42], [0.53, -0.58]], velo, 9, 0.16], [[[0.18, 0.06], [0.32, -0.1], [0.36, -0.36], [0.41, -0.6], [0.36, -0.78]], hondo, 7, 0.2], [[[0.13, 0.0], [0.22, -0.2], [0.22, -0.5], [0.16, -0.78], [0.04, -0.94]], mezclaCri(hondo, '#1b1430', 0.45), 5, 0.22]];
  capas.forEach(([perfil, color, ondas, vuelo], i) => {
    const e = eje(cuerpo, [0, 0.86, 0]);
    pieza(e, unaVezCri(`t-anima${i}`, () => cortarTela(perfil, { ondas, vuelo, lados: 36, fondo: 0.92 })), mateCri(color, true), { borde: i < 2 ? 0.018 : 0 });
    P.telas.push(e);
  });
  // Neblina que arrastra: medio transparente.
  const mNiebla = new THREE.MeshBasicMaterial({ color: hechizado ? '#b79af0' : '#bfeee8', transparent: true, opacity: 0.32, depthWrite: false });
  P.extra.niebla = eje(cuerpo, [0, 0.12, -0.02]);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; ponCri(P.extra.niebla, GC.bola(), mNiebla, [Math.cos(a) * 0.27, (i % 3) * 0.035, Math.sin(a) * 0.27], [0.2, 0.085, 0.2], undefined, 0); }
  // Patitas de neblina que asoman del velo.
  for (const l of [-1, 1]) {
    const c = eje(cuerpo, [l * 0.35, 0.68, 0.16], [-1.0, 0, l * 0.35]);
    pieza(c, unaVezCri('t-manga', () => cortarTela([[0.05, 0.04], [0.1, -0.1], [0.14, -0.24]], { ondas: 5, vuelo: 0.18, lados: 18 })), mateCri(velo, true), { borde: 0.016 });
    ponCri(c, GC.redonda(), mateCri('#3a3354'), [0, -0.22, 0], [0.075, 0.1, 0.075], undefined, 0.012);
    for (const d of [-0.035, 0, 0.035]) ponCri(c, GC.punta(), luzCri('#ffffff'), [d, -0.32, 0.02], [0.012, 0.06, 0.012], [Math.PI, 0, 0], 0);
    P.patas.push(c);
  }
  // Cola: un hilo de humo rizado.
  colaCri(P, [0, 0.42, -0.38], [-1.5, 0, 0], [[0.085, 0.13, hondo], [0.075, 0.13, velo], [0.062, 0.12, velo], [0.045, 0.11, '#ffffff']], 0.42);
  if (hechizado) hilosCri(P, [0, 0.62, 0], [0.42, 0.33, 0.4], 2);
  raiz.userData.partes = P;
  return amarrarCri(raiz, `anima${hechizado}`, { tipo: 'anima', especie: 'anima', hechizado, alturaCabeza: 1.55 * tam });
}

// ───────────────────────────── El Descosido ─────────────────────────────────

const MUSLO_DES = 0.74, ESPINILLA_DES = 0.74, PIE_DES = 0.07;

/** Hilera de puntadas gruesas, una por punto. */
const puntadasCri = (padre, mat, lista, s) => { for (const [p, r, k = 1] of lista) ponCri(padre, GEO.caja(), mat, p, [s[0] * k, s[1], s[2]], r, 0.005); };
/** Parche cosido: retazo cuadrado con puntadas en las orillas. */
function parcheCri(padre, p, r, t, color, hilo) {
  const e = eje(padre, p, r);
  ponCri(e, GEO.caja(), mateCri(color), [0, 0, 0], [t, t * 1.1, 0.02], undefined, 0.006);
  for (const [x, y, g] of [[-0.5, 0.25, 0], [-0.5, -0.25, 0.2], [0.5, 0.2, -0.1], [0.5, -0.3, 0], [-0.2, 0.55, 1.5], [0.25, 0.55, 1.7], [0, -0.55, 1.6]]) ponCri(e, GEO.caja(), hilo, [x * t, y * t, 0.012], [t * 0.32, 0.013, 0.014], [0, 0, g], 0);
}

/**
 * El Descosido. No se le puede pegar: solo correr hasta la luz de una ofrenda.
 * Se mueve con `moverCriatura(m, { estado, t, andar, boca })`.
 */
export function crearDescosido() {
  const { raiz, cuerpo, P } = iniciarCri(1);
  const negro = '#2b272b', carbon = '#443d40', gris = '#8b8071', hueso = '#e6dabf', oxido = '#94492c';
  const hilo = mateCri('#d9ccb0'), hiloO = mateCri('#a8552f');
  // Cadera: un bulto de trapo del que cuelgan jirones.
  tallaCri(cuerpo, 'des-k', [{ p: [0, 0, 0], s: [0.17, 0.13, 0.13] }, { p: [0.1, -0.06, 0], s: [0.09, 0.11, 0.1], par: true, k: 0.05 }], negro, [{ p: [0.12, 0, 0.1], s: [0.1, 0.1, 0.1], c: gris, b: 0.1 }], { paso: 0.056 });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, l = 0.24 + (i * 7 % 5) * 0.06; ponCri(cuerpo, GC.punta(), mateCri([negro, carbon, '#6b6257'][i % 3]), [Math.cos(a) * 0.16, -0.05 - l * 0.4, Math.sin(a) * 0.13], [0.06, l, 0.018], [Math.PI - Math.sin(a) * 0.2, Math.PI / 2 - a, Math.cos(a) * 0.2], 0.009); }

  const columna = eje(cuerpo, [0, 0.08, 0]);
  P.columna = columna;
  tallaCri(columna, 'des-c', [{ p: [0, 0.2, 0], s: [0.105, 0.26, 0.09] }, { p: [0, 0.42, 0], s: [0.14, 0.12, 0.11], k: 0.08 }], carbon, [{ p: [-0.08, 0.2, 0.05], s: [0.09, 0.13, 0.1], c: gris, b: 0.08, r: [0, 0, 0.3] }, { p: [0, 0.02, 0], s: [0.2, 0.09, 0.2], c: negro, b: 0.1 }], { paso: 0.048 });
  puntadasCri(columna, hilo, Array.from({ length: 6 }, (_, i) => [[0.012 * (i % 2 ? 1 : -1), 0.05 + i * 0.075, 0.093], [0, 0, i % 2 ? 0.35 : -0.25]]), [0.1, 0.019, 0.022]);
  const pecho = eje(columna, [0, 0.46, 0]);
  P.pecho = pecho;
  tallaCri(pecho, 'des-p', [
    { p: [0, 0.18, -0.02], s: [0.2, 0.25, 0.145] }, { p: [0.17, 0.37, -0.03], s: [0.115, 0.085, 0.095], par: true, k: 0.07 }, { p: [0, 0.38, -0.1], s: [0.15, 0.13, 0.12], k: 0.09 },
    // Costillas que se marcan bajo la tela.
    ...[0.08, 0.17, 0.26].map((y, i) => ({ p: [0.1, y, 0.1], s: [0.09, 0.017, 0.04], r: [0, 0.5, 0.25], par: true, k: 0.03 - i * 0.004 })),
  ], negro, [
    { p: [0.13, 0.27, 0.1], s: [0.11, 0.12, 0.16], c: gris, b: 0.07, r: [0, 0, 0.2] }, { p: [-0.14, 0.09, 0.1], s: [0.12, 0.1, 0.16], c: '#5f564e', b: 0.07, r: [0, 0, -0.25] },
    { p: [-0.18, 0.4, 0], s: [0.1, 0.09, 0.2], c: hueso, b: 0.07 }, { p: [0.05, 0.36, -0.2], s: [0.13, 0.12, 0.1], c: gris, b: 0.08 }, { p: [-0.08, 0.15, -0.16], s: [0.12, 0.13, 0.1], c: carbon, b: 0.08 },
  ], { paso: 0.057 });
  puntadasCri(pecho, hilo, Array.from({ length: 6 }, (_, i) => [[0.015 * (i % 2 ? 1 : -1), 0.0 + i * 0.065, 0.13 - Math.abs(i - 2.5) * 0.007], [0, 0, i % 2 ? 0.3 : -0.35]]), [0.13, 0.021, 0.024]);
  puntadasCri(pecho, hilo, Array.from({ length: 5 }, (_, i) => [[0.0, 0.1 + i * 0.075, -0.165 - Math.max(0, i - 1) * 0.018], [0, 0, i % 2 ? 0.25 : -0.3]]), [0.13, 0.021, 0.024]);
  parcheCri(pecho, [-0.1, 0.24, 0.135], [-0.05, -0.3, 0.2], 0.12, oxido, hilo);
  // Alfileres clavados en el hombro.
  for (const [x, z, a, b] of [[-0.22, 0.0, 0.5, 0.2], [-0.16, -0.08, 0.2, -0.4], [0.2, -0.07, -0.45, -0.2]]) { const e = eje(pecho, [x, 0.42, z], [b, 0, a]); ponCri(e, GC.palo(), mateCri('#c7c2b8'), [0, 0.07, 0], [0.007, 0.17, 0.007], undefined, 0.003); ponCri(e, GC.bolita(), mateCri(oxido), [0, 0.16, 0], 0.022, undefined, 0.005); }

  // Brazos larguísimos: hombro, codo y muñeca con cuatro agujas oxidadas.
  P.brazos = [-1, 1].map((l) => {
    const hombro = eje(pecho, [l * 0.24, 0.36, -0.02], [0, 0, l * 0.12]);
    tallaCri(hombro, `des-b${l}`, [{ p: [0, -0.02, 0], s: [0.085, 0.08, 0.08] }, { p: [0, -0.38, 0], s: [0.056, 0.4, 0.056], k: 0.06 }], l < 0 ? carbon : negro,
      [{ p: [0, -0.24, 0], s: [0.2, 0.13, 0.2], c: l < 0 ? negro : gris, b: 0.06 }, { p: [0, -0.62, 0], s: [0.2, 0.1, 0.2], c: l < 0 ? hueso : carbon, b: 0.06 }], { paso: 0.054, ralo: 1.2 });
    puntadasCri(hombro, hilo, [-0.11, -0.37, -0.52, -0.72].flatMap((y) => [[[l * 0.05, y, 0.03], [0, l * 0.9, 1.57 + 0.2]], [[l * -0.012, y, 0.057], [0, 0, 1.57 - 0.15]]]), [0.095, 0.014, 0.018]);
    const codo = eje(hombro, [0, -0.78, 0]);
    tallaCri(codo, `des-f${l}`, [{ p: [0, 0, 0], s: [0.072, 0.07, 0.07] }, { p: [0, -0.36, 0], s: [0.046, 0.37, 0.046], k: 0.05 }], l < 0 ? negro : carbon,
      [{ p: [0, -0.3, 0], s: [0.2, 0.12, 0.2], c: l < 0 ? gris : hueso, b: 0.06 }, { p: [0, -0.62, 0], s: [0.2, 0.12, 0.2], c: l < 0 ? carbon : negro, b: 0.06 }], { paso: 0.052, ralo: 1.2 });
    puntadasCri(codo, l < 0 ? hiloO : hilo, [-0.02, -0.18, -0.43].flatMap((y) => [[[l * 0.03, y, 0.05], [0, l * 0.5, 1.6]], [[l * -0.03, y, 0.05], [0, l * -0.5, 1.45]]]), [0.095, 0.014, 0.018]);
    const mano = eje(codo, [0, -0.72, 0]);
    ponCri(mano, GC.redonda(), mateCri(hueso), [0, -0.04, 0.01], [0.075, 0.085, 0.05], undefined, 0.011);
    ponCri(mano, GC.dona(), mateCri(negro), [0, 0.02, 0], [0.05, 0.05, 0.09], [Math.PI / 2, 0, 0], 0.008);
    const dedos = [[-0.058, 0.0, -0.3, 0.36], [-0.02, 0.0, -0.1, 0.44], [0.022, 0.0, 0.08, 0.46], [0.06, 0.0, 0.28, 0.38], [l * -0.06, 0.05, l * -0.55, 0.24]].map(([x, z, g, largo], i) => {
      const d = eje(mano, [x, -0.08, z], [i === 4 ? -0.5 : 0, 0, g]);
      ponCri(d, GC.palo(), mateCri(i % 2 ? '#a65a36' : oxido), [0, -largo * 0.38, 0], [0.0145, largo * 0.76, 0.0145], undefined, 0.007);
      ponCri(d, GC.punta(), mateCri('#d8c7ae'), [0, -largo * 0.87, 0], [0.0145, largo * 0.24, 0.0145], [Math.PI, 0, 0], 0.006);
      ponCri(d, GC.bolita(), mateCri('#5e2d1d'), [0, -0.01, 0], 0.026, undefined, 0.007);
      d.userData = { g, x: i === 4 ? -0.5 : 0 };
      return d;
    });
    return { lado: l, hombro, codo, mano, dedos };
  });
  P.piernas = [-1, 1].map((l) => {
    const cadera = eje(cuerpo, [l * 0.12, -0.06, 0]);
    tallaCri(cadera, `des-m${l}`, [{ p: [0, -0.36, 0], s: [0.066, 0.39, 0.066] }], l < 0 ? negro : carbon, [{ p: [0, -0.4, 0], s: [0.2, 0.13, 0.2], c: l < 0 ? carbon : gris, b: 0.06 }], { paso: 0.054, ralo: 1.2 });
    puntadasCri(cadera, hilo, [-0.27, -0.53].flatMap((y) => [[[0.02, y, 0.058], [0, 0.3, 1.75]], [[-0.035, y, 0.05], [0, -0.5, 1.4]]]), [0.095, 0.014, 0.018]);
    const rodilla = eje(cadera, [0, -MUSLO_DES, 0]);
    tallaCri(rodilla, `des-e${l}`, [{ p: [0, 0, 0], s: [0.075, 0.075, 0.075] }, { p: [0, -0.36, 0], s: [0.046, 0.38, 0.046], k: 0.05 }], l < 0 ? gris : negro, [{ p: [0, -0.45, 0], s: [0.2, 0.17, 0.2], c: l < 0 ? negro : '#6b6257', b: 0.06 }], { paso: 0.053, ralo: 1.2 });
    puntadasCri(rodilla, hiloO, [[[0, 0, 0.073], [0, 0, 0.7]], [[0, 0, 0.075], [0, 0, -0.7]]], [0.11, 0.02, 0.02]);
    puntadasCri(rodilla, hilo, [-0.28, -0.62].map((y) => [[0, y, 0.045], [0, 0, 1.4]]), [0.095, 0.014, 0.018]);
    const pie = eje(rodilla, [0, -ESPINILLA_DES, 0]);
    ponCri(pie, GC.redonda(), mateCri(l < 0 ? hueso : carbon), [0, -0.02, 0.08], [0.066, 0.048, 0.17], undefined, 0.011);
    puntadasCri(pie, hilo, [[[0, 0.02, 0.12], [0.25, 0, 0]], [[0, 0.01, 0.18], [0.4, 0, 0]]], [0.095, 0.014, 0.018]);
    return { lado: l, cadera, rodilla, pie };
  });

  // Cuello: un cordón retorcido; la cabeza le queda grande.
  const cuello = eje(pecho, [0, 0.42, 0.03]);
  P.cuello = cuello;
  for (let i = 0; i < 4; i++) ponCri(cuello, GC.dona(), mateCri(i % 2 ? hueso : gris), [0, 0.02 + i * 0.05, i * 0.012], [0.058, 0.058, 0.16], [Math.PI / 2, 0.25, 0], 0.008);
  P.cabeza = eje(cuello, [0, 0.2, 0.05]);
  const cabeza = eje(P.cabeza);
  cabeza.scale.setScalar(1.22);
  const trapo = '#ddd1b8', sucio = '#a3947c';
  tallaCri(cabeza, 'des-h', [
    { p: [0, 0.25, -0.01], s: [0.265, 0.31, 0.245] }, { p: [0.17, 0.12, 0.05], s: [0.1, 0.09, 0.13], par: true, k: 0.08 }, { p: [-0.09, 0.44, 0.02], s: [0.14, 0.11, 0.15], k: 0.07 },
    // El trapo se junta y se amarra arriba.
    { p: [0.03, 0.57, -0.02], s: [0.05, 0.06, 0.05], k: 0.09 }, { p: [0.095, 0.655, -0.03], s: [0.095, 0.042, 0.075], r: [0, 0, -0.35], k: 0.03 },
    { p: [0, 0.03, 0.12], s: [0.3, 0.115, 0.25], quita: true, k: 0.02 },
    { p: [0.115, 0.3, 0.23], s: [0.085, 0.09, 0.055], quita: true, k: 0.04 },
  ], trapo, [
    { p: [0, 0.03, 0.1], s: [0.3, 0.12, 0.25], c: '#160c0b', b: 0.07 },
    { p: [0.115, 0.3, 0.23], s: [0.085, 0.09, 0.07], c: '#120a0a', b: 0.12 },
    { p: [-0.12, 0.3, 0.24], s: [0.13, 0.14, 0.12], c: '#6d5f50', b: 0.6, a: 0.75 }, { p: [0.13, 0.3, 0.2], s: [0.14, 0.15, 0.14], c: '#6d5f50', b: 0.6, a: 0.75 },
    { p: [-0.17, 0.48, 0.05], s: [0.15, 0.11, 0.2], c: sucio, b: 0.08, r: [0, 0, 0.3] }, { p: [0.2, 0.45, -0.1], s: [0.12, 0.16, 0.18], c: '#7e7264', b: 0.08 }, { p: [0, 0.25, -0.24], s: [0.2, 0.24, 0.12], c: '#6b6257', b: 0.1 },
    { p: [-0.11, 0.17, 0.25], s: [0.03, 0.09, 0.08], c: '#5a4a3e', b: 0.8, a: 0.8 }, { p: [0.12, 0.16, 0.25], s: [0.03, 0.09, 0.08], c: '#3b2c26', b: 0.8, a: 0.9 },
  ], { paso: 0.038 });
  ponCri(cabeza, GC.dona(), hiloO, [0.035, 0.6, -0.022], [0.06, 0.06, 0.1], [Math.PI / 2, 0.3, 0], 0.007);
  puntadasCri(cabeza, hilo, Array.from({ length: 7 }, (_, i) => { const a = -0.15 + i * 0.27; return [[0.012 * (i % 2 ? 1 : -1), 0.25 + Math.cos(a) * 0.315, Math.sin(a) * 0.25 - 0.01], [a - Math.PI / 2, 0, i % 2 ? 0.3 : -0.3]]; }).slice(1, 5), [0.075, 0.018, 0.022]);
  // Hocico de sombra: la mandíbula se descuelga y deja ver los alfileres.
  ponCri(cabeza, GC.redonda(), luzCri('#070303'), [0, 0.0, 0.0], [0.23, 0.2, 0.17], undefined, 0);
  P.extra.brasa = eje(cabeza, [0, 0.03, 0.1]);
  ponCri(P.extra.brasa, GC.tapa(), luzCri('#3a0d05'), [0, 0, 0.055], [0.15, 0.07, 0.03], undefined, 0);
  ponCri(P.extra.brasa, GC.tapa(), luzCri('#93290d'), [0, -0.005, 0.068], [0.085, 0.036, 0.024], undefined, 0);
  const quijada = eje(cabeza, [0, 0.07, -0.06]);
  P.quijada = quijada;
  tallaCri(quijada, 'des-q', [
    { p: [0, -0.06, 0.06], s: [0.238, 0.16, 0.225] }, { p: [0, -0.16, 0.17], s: [0.1, 0.06, 0.08], k: 0.07 },
    { p: [0, 0.115, 0.13], s: [0.4, 0.125, 0.25], r: [0.12, 0, 0], quita: true, k: 0.015 }, { p: [0, 0.03, 0.03], s: [0.19, 0.12, 0.17], quita: true, k: 0.02 },
  ], trapo, [{ p: [0, 0.03, 0.03], s: [0.205, 0.135, 0.185], c: '#160c0b', b: 0.05 }, { p: [-0.12, -0.12, 0.2], s: [0.1, 0.08, 0.12], c: sucio, b: 0.1 }, { p: [0, -0.2, 0], s: [0.24, 0.08, 0.2], c: '#6b6257', b: 0.4 }], { paso: 0.04, ralo: 1.2 });
  // Dientes de alfiler, disparejos.
  const alfiler = mateCri('#dcd8cc');
  for (let i = 0; i < 13; i++) {
    const a = (i - 6) * 0.2, x = Math.sin(a) * 0.205, z = Math.cos(a) * 0.19, l = 0.085 + ((i * 5) % 4) * 0.02;
    ponCri(cabeza, GC.punta(), alfiler, [x, 0.115 + a * a * 0.05 - l / 2, z + 0.0], [0.0105, l, 0.0105], [Math.PI, 0, a * 0.15], 0.004);
    if (i % 12) ponCri(quijada, GC.punta(), alfiler, [x * 0.97, -0.03 + a * a * 0.045 + l * 0.35, z + 0.045], [0.0105, l * 0.9, 0.0105], [0.1, 0, -a * 0.2], 0.004);
  }
  // Sonrisa: la orilla del trapo y puntadas que se estiran al abrir.
  P.puntadas = [];
  const labio = luzCri('#1a0d0b');
  let antes = null;
  for (let i = 0; i <= 16; i++) {
    const a = (i - 8) * 0.172, q = [Math.sin(a) * 0.272, 0.052 + a * a * 0.072, Math.cos(a) * 0.252 - 0.004];
    if (antes) varaCri(cabeza, antes, q, 0.0125, labio, 0);
    antes = q;
    if (i % 2 === 1) {
      const e = eje(cabeza, q, [0, a, 0]);
      ponCri(eje(e, [0, 0, 0], [0, 0, (i % 4 === 1 ? 0.22 : -0.18)]), GEO.caja(), hiloO, [0, 0, 0.012], [0.02, 0.1, 0.018], undefined, 0.006);
      e.userData = { a, y: q[1], z: q[2] };
      P.puntadas.push(e);
    }
  }
  // Ojo de botón bueno.
  const boton = (padre, t) => {
    ponCri(padre, GC.tubo(), mateCri('#1b1719'), [0, 0, 0], [t, 0.03, t], [Math.PI / 2, 0, 0], 0.009);
    ponCri(padre, GC.aro(), mateCri('#5b5154'), [0, 0, 0.018], [t * 0.82, t * 0.82, t * 0.9], undefined, 0);
    for (const x of [-1, 1]) for (const y of [-1, 1]) ponCri(padre, GC.tapita(), luzCri('#e8541f', 1.1), [x * t * 0.27, y * t * 0.27, 0.015], [t * 0.14, t * 0.14, 0.008], undefined, 0);
    for (const g of [0.78, -0.78]) ponCri(padre, GEO.caja(), hilo, [0, 0, 0.024], [t * 0.95, 0.014, 0.012], [0, 0, g], 0);
  };
  const ojoB = eje(cabeza, [-0.115, 0.31, 0.236], [-0.12, -0.4, 0.15]);
  P.extra.ojoBoton = ojoB;
  boton(ojoB, 0.092);
  // El otro cuelga de su hilo; en el hueco quedó una brasita.
  P.extra.cuenca = eje(cabeza, [0.112, 0.3, 0.19]);
  ponCri(P.extra.cuenca, GC.tapita(), luzCri('#ff6a24', 1.4), [0, 0, 0], [0.02, 0.02, 0.012], undefined, 0);
  const cuelga = eje(cabeza, [0.115, 0.255, 0.255], [-0.12, 0, 0]);
  P.extra.cuelga = cuelga;
  varaCri(cuelga, [0, 0.03, -0.02], [0.004, -0.17, 0.02], 0.008, hilo, 0.003);
  const bot2 = eje(cuelga, [0.004, -0.23, 0.028], [0.1, 0.35, 0.3]);
  boton(bot2, 0.074);
  // Estambre lacio y ralo que le cae por los lados, nunca sobre la sonrisa.
  for (let i = 0; i < 13; i++) {
    const a = 0.75 + (i / 12) * (TAU - 1.5), x = Math.sin(a), z = Math.cos(a), l = 0.3 + ((i * 7) % 5) * 0.075, y = 0.5 - ((i * 3) % 4) * 0.035;
    varaCri(cabeza, [x * 0.17, y, z * 0.16], [x * 0.3, y - 0.13, z * 0.285], 0.017, mateCri(negro), 0.006, GC.hebra());
    varaCri(cabeza, [x * 0.3, y - 0.12, z * 0.285], [x * (0.31 + (i % 3) * 0.03), y - 0.12 - l, z * 0.3 + 0.02], 0.019, mateCri(i % 4 ? negro : '#5a5049'), 0.006, GC.punta());
  }

  // Hilos que arrastra: cadenas de cinco tramos.
  P.hebras = [];
  const hebra = (padre, p, tramo, n, mat, tipo) => {
    const H = { tipo, nudos: [], fase: P.hebras.length * 1.7 };
    let e = padre;
    for (let i = 0; i < n; i++) {
      e = eje(e, i ? [0, -tramo, 0] : p);
      ponCri(e, GC.hebra(), mat, [0, -tramo / 2, 0], [0.0105, tramo * 1.04, 0.0105], undefined, 0.005);
      H.nudos.push(e);
    }
    ponCri(e, GC.punta(), mat, [0, -tramo - 0.03, 0], [0.028, 0.09, 0.028], undefined, 0.005);
    P.hebras.push(H);
  };
  hebra(cuerpo, [0.1, -0.02, -0.1], 0.36, 6, hilo, 'cadera');
  hebra(cuerpo, [-0.12, -0.02, -0.08], 0.34, 6, hiloO, 'cadera');
  hebra(cuerpo, [0.0, -0.02, -0.12], 0.35, 7, mateCri('#6b6257'), 'cadera');
  hebra(pecho, [-0.16, 0.36, -0.1], 0.22, 5, hilo, 'espalda');
  hebra(pecho, [0.18, 0.34, -0.09], 0.24, 5, hiloO, 'espalda');
  for (const b of P.brazos) hebra(b.codo, [b.lado * 0.03, -0.1, -0.03], 0.16, 4, b.lado > 0 ? hilo : hiloO, 'brazo');

  raiz.userData.partes = P;
  amarrarCri(raiz, 'descosido', { tipo: 'descosido', especie: 'descosido', alturaCabeza: 3.2 });
  moverDescosido(raiz, { estado: 'acecha', t: 0, andar: 0 });
  return raiz;
}

// ───────────────────────────── Animación ────────────────────────────────────

const azarCri = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

/** Poses del Descosido como una lista de ángulos, para pasar de una a otra sin brincos. */
function poseDescosido(estado, a) {
  const t = a.t, s = Math.sin, r = {};
  if (estado === 'corre') {
    // Zancadas a cuatro extremidades: los codos quedan por encima del lomo.
    const f = a.andar, c = Math.cos(f), w = s(f);
    Object.assign(r, { y: 0.98 + w * 0.12, z: 0, gira: c * 0.05, columna: 0.62 - c * 0.14, pecho: 0.5 - c * 0.12, cuello: -0.55, cx: -0.72 + c * 0.12, cy: s(f * 0.5) * 0.18, cz: 0.32 + w * 0.08, alza: 0.18 });
    for (const [k, l, d] of [['I', -1, 0], ['D', 1, 0.75]]) {
      const g = f + d, m = Math.cos(g), sube = Math.max(0, s(g));
      r[`hx${k}`] = -1.45 - m * 0.72 - sube * 0.25; r[`hz${k}`] = l * (1.02 + sube * 0.2); r[`co${k}`] = 0.35 + m * 0.42 - sube * 0.5; r[`cz${k}`] = -l * (0.98 + sube * 0.1); r[`mu${k}`] = -0.5 + sube * 0.7; r[`de${k}`] = 1.35;
      const h = f + Math.PI * 0.95 + d * 0.7, n = Math.cos(h), salta = Math.max(0, s(h));
      r[`pi${k}`] = -0.72 - n * 0.78 - salta * 0.35; r[`ro${k}`] = 1.35 + n * 0.25 + salta * 0.75; r[`pz${k}`] = l * 0.28;
    }
  } else if (estado === 'atrapa') {
    // Se levanta entero, con los brazos abiertos encima de uno.
    const v = s(t * 23) * 0.02;
    Object.assign(r, { y: null, z: 0.05, gira: 0, columna: -0.16 + v, pecho: 0.1, cuello: 0.05, cx: 0.2, cy: s(t * 31) * 0.04, cz: 0.2 + s(t * 27) * 0.05, alza: 0 });
    for (const [k, l] of [['I', -1], ['D', 1]]) Object.assign(r, { [`hx${k}`]: -0.45, [`hz${k}`]: l * (2.05 + s(t * 2 + l) * 0.05), [`co${k}`]: -0.85, [`cz${k}`]: l * 0.35, [`mu${k}`]: -0.55, [`de${k}`]: 1.9, [`pi${k}`]: l * 0.1, [`ro${k}`]: 0.04, [`pz${k}`]: l * 0.14 });
  } else if (estado === 'busca') {
    // Agachado, tanteando el aire con los dedos.
    const q = a.andar || 0, w = s(q);
    Object.assign(r, { y: null, z: 0, gira: s(t * 0.8) * 0.18, columna: 0.42 + s(t * 1.3) * 0.05, pecho: 0.42, cuello: -0.25, cx: -0.3, cy: 0, cz: 0.3, alza: 0 });
    for (const [k, l] of [['I', -1], ['D', 1]]) { const p = s(t * 1.7 + l * 1.4); Object.assign(r, { [`hx${k}`]: -1.35 + p * 0.38, [`hz${k}`]: l * (0.42 + s(t * 1.1 + l) * 0.22), [`co${k}`]: -0.5 - p * 0.3, [`cz${k}`]: 0, [`mu${k}`]: 0.35 + p * 0.3, [`de${k}`]: 1.45 + s(t * 6 + l) * 0.25, [`pi${k}`]: -0.42 + l * w * 0.42, [`ro${k}`]: 0.72 - l * Math.min(0, w * l) * 0.3, [`pz${k}`]: l * 0.12 }); }
  } else {
    // Acecha: quieto como percha, los brazos colgando casi hasta el piso.
    const q = a.andar || 0, w = a.moviendo ? s(q) : 0;
    Object.assign(r, { y: null, z: 0, gira: s(t * 0.5) * 0.03, columna: 0.22 + s(t * 0.9) * 0.015, pecho: 0.4, cuello: 0.12, cx: -0.88, cy: 0, cz: 0.42, alza: 0 });
    for (const [k, l] of [['I', -1], ['D', 1]]) Object.assign(r, { [`hx${k}`]: -0.6 + l * 0.05 + l * w * 0.2, [`hz${k}`]: l * (0.1 + s(t * 0.7 + l) * 0.02), [`co${k}`]: -0.1, [`cz${k}`]: 0, [`mu${k}`]: 0.12, [`de${k}`]: 1 + s(t * 2.3 + l * 2) * 0.12, [`pi${k}`]: -0.22 + l * 0.05 + l * w * 0.4, [`ro${k}`]: 0.36 - Math.min(0, l * w) * 0.5, [`pz${k}`]: l * 0.07 });
  }
  return r;
}

function moverDescosido(m, a) {
  const U = m.userData, P = U.partes, t = a.t || 0, estado = a.estado || 'acecha';
  const dt = U.tDes === undefined ? 1 : clamp(t - U.tDes, 0, 0.1);
  U.tDes = t;
  const meta = poseDescosido(estado, { ...a, t, andar: a.andar || 0 });
  // De una pose a otra se pasa rápido y sin aviso; dentro de la carrera se obedece al paso.
  U.corre = clamp((U.corre ?? 0) + (estado === 'corre' ? dt : -dt) * 5, 0, 1);
  const rapidez = estado === 'atrapa' ? 13 : estado === 'corre' ? 10 + U.corre * 40 : 7;
  const k = dt >= 1 ? 1 : 1 - Math.exp(-dt * rapidez);
  // Con los pies en el piso la altura sale de lo que miden las piernas dobladas.
  const altoDe = (c, r) => MUSLO_DES * Math.cos(c) + ESPINILLA_DES * Math.cos(c + r) + PIE_DES + 0.06;
  if (meta.y === null) meta.y = Math.max(altoDe(meta.piI, meta.roI), altoDe(meta.piD, meta.roD));
  const q = U.pose || (U.pose = { ...meta });
  for (const n in meta) q[n] += (meta[n] - q[n]) * k;

  // Sacudidas: la cabeza cambia de golpe, a destiempo, y se queda clavada.
  let jx = 0, jy = 0, jz = 0;
  const calma = a.calma ? 0.25 : 1;
  if (estado === 'acecha' || estado === 'busca') {
    const reloj = t * (estado === 'busca' ? 0.75 : 0.62), n = Math.floor(reloj), fase = reloj - n, corte = 0.25 + azarCri(n) * 0.45;
    const cual = (i) => (azarCri(i * 3.1) - 0.5) * 2;
    const paso = suaveCri((fase - corte) / 0.045), rango = estado === 'busca' ? 2.3 : 0.5;
    jy = (cual(n) + (cual(n + 1) - cual(n)) * paso) * rango;
    jz = (cual(n + 40) + (cual(n + 41) - cual(n + 40)) * paso) * (estado === 'busca' ? 0.35 : 0.38);
    // De pronto, un temblor cortísimo.
    if (azarCri(n + 7) > 0.45 && fase > corte + 0.12 && fase < corte + 0.3) { jz += Math.sin(t * 74) * 0.16 * calma; jx += Math.sin(t * 61) * 0.1 * calma; }
  }
  P.cuerpo.position.set(0, q.y, q.z);
  P.cuerpo.rotation.set(0, q.gira, 0);
  P.columna.rotation.set(q.columna, 0, 0);
  P.pecho.rotation.set(q.pecho, q.gira * 0.6, 0);
  P.cuello.rotation.set(q.cuello, jy * 0.25, 0);
  P.cabeza.rotation.set(q.cx + jx, q.cy + jy * 0.75, q.cz + jz, 'YXZ');
  P.brazos.forEach((b) => {
    const n = b.lado < 0 ? 'I' : 'D';
    b.hombro.rotation.set(q[`hx${n}`], 0, q[`hz${n}`]);
    b.codo.rotation.set(q[`co${n}`], 0, q[`cz${n}`]);
    b.mano.rotation.set(q[`mu${n}`], 0, 0);
    b.dedos.forEach((d, i) => { d.rotation.set(d.userData.x + Math.sin(t * 3.1 + i * 1.3 + b.lado) * 0.06, 0, d.userData.g * q[`de${n}`]); });
  });
  P.piernas.forEach((b) => {
    const n = b.lado < 0 ? 'I' : 'D';
    b.cadera.rotation.set(q[`pi${n}`], 0, q[`pz${n}`]);
    b.rodilla.rotation.set(q[`ro${n}`], 0, -q[`pz${n}`] * 0.6);
    b.pie.rotation.set(-(q[`pi${n}`] + q[`ro${n}`]) * (estado === 'corre' ? 0.5 : 1), 0, 0);
  });

  // Boca: sola respira apenas; al atrapar se abre toda.
  const pide = a.boca ?? (estado === 'atrapa' ? 1 : estado === 'corre' ? 0.42 + Math.sin((a.andar || 0) * 2) * 0.12 : 0);
  U.boca = (U.boca ?? 0) + (pide - (U.boca ?? 0)) * (dt >= 1 ? 1 : 1 - Math.exp(-dt * 14));
  const abre = clamp(U.boca, 0, 1);
  P.quijada.rotation.x = abre * 0.9;
  P.quijada.position.y = 0.07 - abre * 0.1;
  P.quijada.scale.y = 1 + abre * 0.18;
  for (const e of P.puntadas) {
    // Las de en medio se estiran más: siguen unidas a los dos labios.
    const centro = Math.cos(e.userData.a), baja = abre * 0.28 * Math.max(0, centro);
    e.scale.y = 1 + (baja / 0.1) * 1.02;
    e.scale.x = 1 - abre * 0.55;
    e.position.y = e.userData.y - baja * 0.5;
    e.rotation.x = abre * centro * 0.16;
  }
  P.extra.brasa.position.y = 0.03 - abre * 0.07;
  P.extra.brasa.scale.setScalar(0.35 + abre * 1.0 + Math.sin(t * 5) * 0.05 * abre);
  P.extra.cuenca.scale.setScalar(1 + Math.sin(t * 2.1) * 0.18 + abre * 0.6);
  P.extra.cuelga.rotation.set(-q.cx - (q.columna + q.pecho + q.cuello) + U.corre * 0.5 + Math.sin(t * 2.3) * 0.06 + (estado === 'corre' ? Math.sin(a.andar * 2) * 0.3 : 0), 0, -(q.cz + jz) * 0.9 + Math.sin(t * 1.9) * 0.08);

  // Hilos: cuelgan a plomo y arrastran; en la carrera ondean hacia atrás.
  const inclina = { cadera: 0, espalda: q.columna + q.pecho, brazo: q.columna + q.pecho };
  const viento = U.corre;
  for (const H of P.hebras) {
    let suma = inclina[H.tipo] + (H.tipo === 'brazo' ? (H === P.hebras.at(-1) ? q.hxD + q.coD : q.hxI + q.coI) : 0);
    let y = H.tipo === 'cadera' ? q.y - 0.02 : 9;
    const largo = H.tipo === 'cadera' ? 0.35 : 0.2;
    H.nudos.forEach((e, i) => {
      const onda = Math.sin(t * (2 + viento * 9) - i * 0.95 + H.fase) * (0.05 + viento * 0.3);
      let quiero = 0.1 + viento * (1.05 + i * 0.09) + onda;
      // Al tocar el piso se acuesta y se arrastra.
      if (y - largo * Math.cos(quiero) < 0.03) quiero = Math.acos(clamp((y - 0.03) / largo, -0.12, 1));
      y -= largo * Math.cos(quiero);
      e.rotation.x = quiero - suma;
      e.rotation.z = Math.sin(t * (1.3 + viento * 6) - i * 0.8 + H.fase * 2) * (0.04 + viento * 0.13);
      suma = quiero;
    });
  }
}

/** Aves de dos patas (búho y pelícano): se bambolean y aletean de gusto. */
function moverAveCri(m, a) {
  const U = m.userData, P = U.partes, C = P.cuerpo;
  if (U.base === undefined) { U.base = C.scale.x; U.t = a.t; U.marcha = 0; U.vuela = 0; }
  const dt = clamp(a.t - U.t, 0, 0.1);
  U.t = a.t;
  U.marcha += ((a.moviendo ? 1 : 0) - U.marcha) * Math.min(1, dt * 14);
  U.vuela += ((a.contento || a.feliz || a.salto > 0.05 ? 1 : 0) - U.vuela) * Math.min(1, dt * 9);
  const mov = U.marcha, s = Math.sin(a.andar || 0), t = a.t + (a.desfase || 0), respira = Math.sin(t * 2.3), atk = clamp(1 - (a.ataque || 0), 0, 1), pica = a.ataque ? Math.sin(atk * Math.PI) : 0, dolor = a.golpe || 0;
  const alto = 1 + clamp((a.estira || 0) * 0.12, -0.28, 0.32) - (a.agacho || 0) * 0.13 + respira * 0.014 + mov * (Math.abs(s) - 0.5) * 0.08, ancho = 1 / Math.sqrt(alto);
  C.position.set(0, (a.salto || 0) + mov * Math.abs(s) * 0.07 + U.vuela * Math.abs(Math.sin(t * 7)) * 0.05, pica * 0.12 - dolor * 0.14);
  C.rotation.set(mov * 0.06 + pica * 0.25 - dolor * 0.2, mov * Math.cos(a.andar || 0) * 0.08, (a.inclina || 0) + mov * s * 0.14);
  C.scale.set(U.base * ancho, U.base * alto, U.base * ancho);
  P.patas.forEach((p, i) => { const w = Math.sin((a.andar || 0) + i * Math.PI); p.rotation.x = mov * w * 0.75; p.position.y = (p.userData.y ??= p.position.y) + mov * Math.max(0, Math.cos((a.andar || 0) + i * Math.PI)) * 0.06; });
  P.alas.forEach((al, i) => {
    const l = i ? 1 : -1, r0 = al.userData.r0 ??= [al.rotation.x, al.rotation.z], suelta = P.extra.vela && l > 0 ? 0.12 : 1;
    al.rotation.x = r0[0] + mov * s * l * 0.12 * suelta;
    al.rotation.z = r0[1] + l * suelta * (U.vuela * (0.95 + Math.sin(t * 14) * 0.55) + mov * 0.12 + dolor * 0.6 + respira * 0.03);
  });
  const K = P.cabeza, buho = U.especie === 'buho';
  // Gestos de ave: acicalarse las plumas, sacudirse, ladear la cabeza y estirar las alas.
  const libre = !a.moviendo && !a.contento && !a.serio && !dolor && !a.ataque, reloj = t / 5.2, turno = Math.floor(reloj), kg = (reloj - turno - 0.62) / 0.38;
  U.ocio = clamp((U.ocio || 0) + (libre ? dt * 2.5 : -dt * 9), 0, 1);
  const cual = ['acicala', 'sacude', 'ladea', 'aletea'][Math.abs(Math.floor(Math.sin(turno * 12.9 + (a.desfase || 0) * 7) * 437.5)) % 4];
  const wg = kg > 0 ? suaveCri(kg / 0.16) * suaveCri((1 - kg) / 0.2) * U.ocio : 0, es = (n) => (cual === n ? wg : 0);
  if (wg < 0.05) U.gestoYa = false;
  else if (!U.gestoYa && wg > 0.3) { U.gestoYa = true; if (GESTOS_HECHOS.length < 12) GESTOS_HECHOS.push({ cual, especie: U.especie, cachorro: false, x: m.position.x, z: m.position.z }); }
  C.rotation.z += es('sacude') * Math.sin(t * 38) * 0.1;
  C.position.y += es('aletea') * Math.abs(Math.sin(t * 9)) * 0.06;
  P.alas.forEach((al, i) => { al.rotation.z += (i ? 1 : -1) * (es('aletea') * (0.9 + Math.sin(t * 18) * 0.45) + es('sacude') * (0.35 + Math.sin(t * 38) * 0.12)) * (P.extra.vela && i ? 0.15 : 1); });
  // El búho voltea la cabeza entera, de golpe y con calma; el pelícano cabecea.
  const vira = buho && !a.moviendo ? suaveCri(Math.sin(t * 0.7) * 3 - 1.6) * 1.15 - suaveCri(-Math.sin(t * 0.7) * 3 - 1.9) * 0.9 : Math.sin(t * 0.9) * 0.14 * (1 - mov);
  K.rotation.set(-C.rotation.x * 0.5 + respira * 0.025 + (buho ? 0 : mov * Math.abs(s) * 0.12) + pica * 0.3 - dolor * 0.3, vira, -C.rotation.z * 0.7 + (buho ? vira * 0.12 : 0) + Math.sin(t * 1.1) * 0.04);
  K.rotation.z += es('ladea') * (turno % 2 ? 0.5 : -0.5) + es('sacude') * Math.sin(t * 38) * -0.25;
  if (es('acicala')) { const e = es('acicala'), l = turno % 2 ? 1 : -1; K.rotation.y = K.rotation.y * (1 - e) + l * e * (buho ? 1.5 : 1.2); K.rotation.x += e * (0.5 + Math.sin(t * 16) * 0.09); }
  const habla = a.habla ? a.habla * clamp(0.5 + Math.sin(t * 17) * 0.42 + Math.sin(t * 27) * 0.24, 0, 1) : 0;
  K.rotation.x -= habla * 0.08;
  if (P.extra.polizon) P.extra.polizon.position.y = 0.075 + Math.abs(Math.sin(t * 5)) * 0.012 + mov * Math.abs(s) * 0.03;
  const X = P.extra;
  if (X.llama) { X.llama.scale.set(1 + Math.sin(t * 13) * 0.1, 1 + Math.sin(t * 17) * 0.16, 1); X.llama.rotation.x = -mov * 0.4 + Math.sin(t * 9) * 0.08; }
  if (X.bolsa) X.bolsa.scale.set(1 + habla * 0.35 + (a.feliz ? 0.25 : 0.05) * Math.abs(Math.sin(t * 5)), 1 + habla * 0.5 + (a.feliz ? 0.35 : 0.06) * Math.abs(Math.sin(t * 5)) + mov * Math.abs(s) * 0.15, 1);
  if (X.red) X.red.rotation.z = 0.55 + mov * s * 0.05;
  const guino = t % 4.1 < 0.14 ? 0.1 : 1;
  gesticular(P, a.mareado || dolor > 0.35 ? { ojos: 'apretado', ceja: -0.8 } : a.contento ? { ojos: 'feliz', alza: 1, boca: 0.5 } : es('acicala') > 0.4 || es('sacude') > 0.4 ? { ojos: 'feliz' } : { parpado: guino, alza: (a.feliz ? 0.7 : 0) + es('ladea') * 0.8 + habla * 0.4, ceja: pica, boca: Math.max(pica, habla, a.feliz && !a.habla ? 0.3 : 0) });
}

function moverCangrejo(m, a) {
  const U = m.userData, P = U.partes, C = P.cuerpo, s = Math.sin, t = a.t + (a.desfase || 0), f = a.andar || 0;
  if (U.base === undefined) { U.base = C.scale.x; U.t = a.t; U.marcha = 0; }
  const dt = clamp(a.t - U.t, 0, 0.1);
  U.t = a.t;
  U.marcha += ((a.moviendo ? 1 : 0) - U.marcha) * Math.min(1, dt * 14);
  const mov = U.marcha, carga = a.carga || 0, dolor = a.golpe || 0, golpe = a.ataque ? s(clamp(1 - a.ataque, 0, 1) * Math.PI) : 0;
  const alto = 1 + clamp((a.estira || 0) * 0.12, -0.28, 0.32) - (a.agacho || 0) * 0.13 + s(t * 3) * 0.02 - carga * 0.1;
  C.position.set(0, (a.salto || 0) + mov * Math.abs(s(f * 2)) * 0.05 + carga * 0.03, golpe * 0.2 - carga * 0.1 - dolor * 0.16);
  C.rotation.set(-carga * 0.2 + golpe * 0.2 - dolor * 0.25, 0, (a.inclina || 0) + mov * s(f) * 0.09);
  C.scale.set(U.base / Math.sqrt(alto), U.base * alto, U.base / Math.sqrt(alto));
  for (const p of P.patas) {
    const { lado, i, y } = p.userData, w = f * 1.6 + i * 2.1 + (lado > 0 ? Math.PI : 0);
    p.rotation.set(0, y + mov * Math.cos(w) * 0.38, lado * (mov * Math.max(0, s(w)) * 0.45));
  }
  for (const c of P.tenazas) {
    const l = c.lado, g = l > 0 ? 1 : 0.55;
    c.hombro.rotation.set(-carga * 1.1 * g - (a.contento ? 0.9 + s(t * 9 + l) * 0.25 : 0) - s(t * 2 + l) * 0.07 - golpe * 0.1, l * (-0.35 - golpe * 0.75 * g + carga * 0.25), 0);
    c.dedo.rotation.y = l * -(0.12 + Math.abs(s(t * 2.2 + l)) * 0.12 + carga * 0.6 + (a.contento ? Math.abs(s(t * 12)) * 0.5 : 0) - golpe * 0.1);
  }
  P.cabeza.rotation.set(s(t * 1.4) * 0.06 + dolor * 0.4 - mov * 0.05, s(t * 0.8) * 0.2 * (1 - mov), -C.rotation.z + s(t * 1.9) * 0.04);
  gesticular(P, a.mareado || dolor > 0.35 ? { ojos: 'apretado', ceja: -0.8, boca: dolor } : a.contento ? { ojos: 'feliz', alza: 1, boca: 0.5 } : { parpado: t % 3.3 < 0.13 ? 0.1 : 1 - carga * 0.25, ceja: Math.max(U.hechizado ? 1 : 0, carga, golpe), boca: golpe });
}

function moverAnima(m, a) {
  const U = m.userData, P = U.partes, C = P.cuerpo, s = Math.sin, t = a.t + (a.desfase || 0);
  if (U.base === undefined) { U.base = C.scale.x; U.t = a.t; U.marcha = 0; }
  const dt = clamp(a.t - U.t, 0, 0.1);
  U.t = a.t;
  U.marcha += ((a.moviendo ? 1 : 0) - U.marcha) * Math.min(1, dt * 6);
  const mov = U.marcha, carga = a.carga || 0, dolor = a.golpe || 0, golpe = a.ataque ? s(clamp(1 - a.ataque, 0, 1) * Math.PI) : 0;
  const alto = 1 + clamp((a.estira || 0) * 0.12, -0.28, 0.32) - (a.agacho || 0) * 0.1 + s(t * 2.2) * 0.025 - carga * 0.12 + golpe * 0.12;
  C.position.set(s(t * 1.1) * 0.05, 0.16 + s(t * 2.2) * 0.07 + (a.salto || 0) + carga * 0.12, golpe * 0.28 - carga * 0.15 - dolor * 0.2);
  C.rotation.set(mov * 0.3 + golpe * 0.35 - carga * 0.22 - dolor * 0.35, 0, (a.inclina || 0) + s(t * 1.3) * 0.06);
  C.scale.set(U.base / Math.sqrt(alto), U.base * alto, U.base / Math.sqrt(alto));
  P.cabeza.rotation.set(-C.rotation.x * 0.7, s(t * 0.9) * 0.15 * (1 - mov), s(t * 1.7) * 0.07 + dolor * 0.3);
  // Cada capa del velo llega un poco más tarde que la de afuera.
  P.telas.forEach((e, i) => { e.rotation.set(mov * (0.22 + i * 0.16) + s(t * 2.6 - i * 0.8) * 0.06, s(t * 1.2 - i) * 0.12, s(t * 2.1 - i * 0.9) * 0.07); e.scale.y = 1 + s(t * 2.2 - 0.9 - i * 0.5) * 0.05; });
  P.patas.forEach((c, i) => { const l = i ? 1 : -1; c.rotation.set(-0.95 - carga * 1.0 + golpe * 0.5 + s(t * 2.4 + i) * 0.14, 0, l * (0.35 + carga * 0.45 - golpe * 0.4)); });
  P.cola.forEach((e, i) => { if (i) e.rotation.set(0.42 - mov * 0.3, 0, s(t * 3.2 - i * 0.9) * 0.3); });
  const N = P.extra.niebla;
  N.rotation.y = t * 0.5;
  N.position.y = -C.position.y / U.base + 0.12;
  N.scale.setScalar(1 + s(t * 1.8) * 0.08);
  gesticular(P, a.mareado || dolor > 0.35 ? { ojos: 'apretado' } : a.contento ? { ojos: 'feliz' } : {});
  for (const o of P.ojos) o.scale.set(1 + golpe * 0.3, (t % 3.9 < 0.12 ? 0.15 : 1) * (1 + golpe * 0.4 - carga * 0.3), 1);
}

/** Lo que cada cuadrúpedo agrega después de `posar`. */
const EXTRAS_CRI = {
  oso(P, a, t, mov) {
    if (P.extra.abeja) {
      const w = t * 1.3;
      P.extra.abeja.position.set(Math.cos(w) * 0.5, 1.22 + Math.sin(t * 2.7) * 0.09, 0.25 + Math.sin(w) * 0.4);
      P.extra.abeja.rotation.set(0, -w, Math.sin(t * 5) * 0.15);
      P.extra.alitas.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * Math.sin(t * 60) * 0.7; });
    }
    if (P.extra.brote) P.extra.brote.rotation.set(-0.2 - mov * 0.35 + Math.sin(t * 2.2) * 0.1, 0, 0.1 + Math.sin(t * 1.7) * 0.12);
    if (P.extra.morral) P.extra.morral.rotation.set(mov * Math.sin(a.andar || 0) * 0.22, 0, 0.12 + mov * Math.abs(Math.sin(a.andar || 0)) * 0.12);
  },
  xolo(P, a, t, mov) {
    P.extra.farol.rotation.set(-P.cuerpo.rotation.x + Math.sin(t * 2.4) * 0.1 - mov * 0.25, 0, Math.sin(t * 1.9 + (a.andar || 0) * mov) * (0.12 + mov * 0.25));
    P.extra.luz.scale.setScalar(1 + Math.sin(t * 9) * 0.05 + Math.sin(t * 5.3) * 0.05);
  },
  calaca(P, a, t, mov) {
    P.extra.falda.scale.set(1 + mov * 0.05, 1 + mov * Math.abs(Math.sin(a.andar || 0)) * 0.35, 1 + mov * 0.05);
    P.extra.falda.rotation.set(Math.sin(t * 1.9) * 0.02, Math.sin(t * 1.3) * 0.05 + mov * Math.sin(a.andar || 0) * 0.12, Math.sin(t * 2.3) * 0.03);
  },
  tortuga(P, a, t, mov) {
    // Rema: las aletas van de adelante atrás, no como patas.
    P.patas.forEach((p, i) => {
      const l = i % 2 ? 1 : -1, w = Math.sin((a.andar || 0) + (i === 0 || i === 3 ? 0 : Math.PI)), saluda = a.contento && i === 1 ? 1 : 0;
      p.rotation.set(0, l * -w * mov * 0.55, l * (Math.max(0, Math.cos((a.andar || 0) + (i === 0 || i === 3 ? 0 : Math.PI))) * mov * 0.35 + Math.sin(t * 1.6 + i) * 0.03 + saluda * (0.9 + Math.sin(t * 9) * 0.35)));
      p.scale.y = 1;
    });
    P.extra.luz.scale.set(1 + Math.sin(t * 3) * 0.08, 1, 1 + Math.sin(t * 3) * 0.08);
    P.extra.faro.rotation.z = -P.cuerpo.rotation.z * 0.6 + Math.sin(t * 1.4) * 0.015;
  },
  ajolote(P, a, t, mov) {
    P.cola.forEach((e, i) => e.rotation.set(i ? 0.02 : 0.1, Math.sin(t * (2.4 + mov * 7) - i * 0.8) * (0.2 + mov * 0.16), 0));
    for (const b of P.branquias) {
      const { lado, z, i } = b.userData;
      b.rotation.set(-0.15 - mov * 0.35 + Math.sin(t * 2.6 - i * 0.7) * 0.1, 0, z + lado * (Math.sin(t * 2.1 - i * 0.6 + lado) * 0.08 + (a.contento || a.feliz ? Math.sin(t * 10 + i) * 0.13 : 0)));
    }
  },
};

/**
 * Mueve cualquier criatura de este módulo.
 * Recibe la misma pose que `posar`; El Descosido usa además
 * `{ estado: 'acecha'|'corre'|'busca'|'atrapa', t, andar, boca, calma }`.
 */
export function moverCriatura(m, a) {
  const U = m.userData, e = U.especie;
  if (e === 'descosido') { moverDescosido(m, a); return; }
  const p = { andar: 0, moviendo: false, estira: 0, agacho: 0, orejaI: 0, orejaD: 0, cola: 0, golpe: 0, t: 0, ...a };
  if (e === 'buho' || e === 'pelicano') { moverAveCri(m, p); return; }
  if (e === 'cangrejo') { moverCangrejo(m, p); return; }
  if (e === 'anima') { moverAnima(m, p); return; }
  // Lobo, xolo y calaca galopan como felinos, pero el lobo y el xolo muerden de frente.
  const galopa = e === 'calaca' || ((e === 'lobo' || e === 'xolo') && (U.marcha > 0.5 || p.moviendo));
  U.especie = galopa ? 'gato' : 'pug';
  posar(m, p);
  U.especie = e;
  EXTRAS_CRI[e]?.(U.partes, p, p.t + (p.desfase || 0), U.marcha);
}
