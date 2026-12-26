/**
 * Taller de escultura: personajes modelados como plastilina.
 *
 * Una figura se describe con bultos (elipsoides) que se funden entre sí y con
 * manchas de pintura. Aquí se convierte en una sola malla lisa, con el color y
 * la sombra de los pliegues pintados en los vértices. Así un cachete nace de la
 * cara en vez de ser una bola pegada.
 *
 * Bulto:   { p:[x,y,z], s:[radio x, y, z], k: qué tanto se funde, r:[giros], par: a los dos lados, quita: talla en vez de sumar }
 * Mancha:  { p, s, r, c: color, b: borde difuso 0..1, a: opacidad, par, arriba: solo donde mira hacia arriba }
 */

import * as THREE from 'three';

const formas = new Map(), pintadas = new Map();

/** Prepara bultos o manchas: repite los de los dos lados y guarda su giro inverso. */
function preparar(lista) {
  const sale = [];
  for (const b of lista) {
    for (const l of b.par ? [1, -1] : [1]) {
      const r = b.r || [0, 0, 0];
      const m = b.r ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r[0], r[1] * l, r[2] * l)).transpose().elements : null;
      const s = typeof b.s === 'number' ? [b.s, b.s, b.s] : b.s;
      sale.push({ ...b, x: b.p[0] * l, y: b.p[1], z: b.p[2], sx: s[0], sy: s[1], sz: s[2], m, k: b.k ?? 0.06 });
    }
  }
  return sale;
}

/** Distancia aproximada a un elipsoide (negativa adentro). Con `norma`, solo cuántos radios. */
function elipsoide(b, x, y, z, norma) {
  let dx = x - b.x, dy = y - b.y, dz = z - b.z;
  if (b.m) {
    const m = b.m, a = dx, c = dy, d = dz;
    dx = m[0] * a + m[4] * c + m[8] * d; dy = m[1] * a + m[5] * c + m[9] * d; dz = m[2] * a + m[6] * c + m[10] * d;
  }
  const ax = dx / b.sx, ay = dy / b.sy, az = dz / b.sz;
  const k0 = Math.sqrt(ax * ax + ay * ay + az * az);
  if (norma) return k0;
  const bx = ax / b.sx, by = ay / b.sy, bz = az / b.sz;
  return (k0 * (k0 - 1)) / (Math.sqrt(bx * bx + by * by + bz * bz) || 1e-6);
}

function campo(bultos, x, y, z) {
  let d = 1e3;
  for (const b of bultos) {
    const e = elipsoide(b, x, y, z);
    if (b.quita) {
      const h = Math.max(b.k - Math.abs(-e - d), 0) / b.k;
      d = Math.max(d, -e) + h * h * b.k * 0.25;
    } else {
      const h = Math.max(b.k - Math.abs(e - d), 0) / b.k;
      d = Math.min(d, e) - h * h * b.k * 0.25;
    }
  }
  return d;
}

/** Malla lisa de la figura (surface nets): vértices, normales, caras y hondura de pliegues. */
function modelar(bultos, paso) {
  const lo = [1e3, 1e3, 1e3], hi = [-1e3, -1e3, -1e3];
  for (const b of bultos) {
    if (b.quita) continue;
    const R = b.m ? [Math.max(b.sx, b.sy, b.sz), Math.max(b.sx, b.sy, b.sz), Math.max(b.sx, b.sy, b.sz)] : [b.sx, b.sy, b.sz];
    [b.x, b.y, b.z].forEach((c, i) => { lo[i] = Math.min(lo[i], c - R[i]); hi[i] = Math.max(hi[i], c + R[i]); });
  }
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / paso) + 5);
  const o = lo.map((v) => v - paso * 2);
  const [nx, ny, nz] = n, f = new Float32Array(nx * ny * nz);
  for (let k = 0, q = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) f[q] = campo(bultos, o[0] + i * paso, o[1] + j * paso, o[2] + k * paso);
  const ids = new Int32Array(nx * ny * nz).fill(-1), pos = [], ind = [];
  const salto = [1, nx, nx * ny];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = i + j * nx + k * nx * ny;
    let sx = 0, sy = 0, sz = 0, c = 0;
    for (let e = 0; e < 12; e++) {
      const eje = e >> 2, u = (eje + 1) % 3, v = (eje + 2) % 3;
      const a = (e & 1) * salto[u] + ((e >> 1) & 1) * salto[v];
      const f0 = f[q + a], f1 = f[q + a + salto[eje]];
      if (f0 < 0 === f1 < 0) continue;
      const p = [0, 0, 0];
      p[eje] = f0 / (f0 - f1); p[u] = e & 1; p[v] = (e >> 1) & 1;
      sx += p[0]; sy += p[1]; sz += p[2]; c++;
    }
    if (!c) continue;
    ids[q] = pos.length / 3;
    pos.push(o[0] + (i + sx / c) * paso, o[1] + (j + sy / c) * paso, o[2] + (k + sz / c) * paso);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const q = i + j * nx + k * nx * ny;
    for (let eje = 0; eje < 3; eje++) {
      const dentro = f[q] < 0;
      if (dentro === f[q + salto[eje]] < 0) continue;
      const u = salto[(eje + 1) % 3], v = salto[(eje + 2) % 3];
      const [a, b, c, d] = [ids[q - u - v], ids[q - v], ids[q], ids[q - u]];
      if (dentro) ind.push(a, b, c, a, c, d); else ind.push(a, c, b, a, d, c);
    }
  }
  const nv = pos.length / 3, nor = new Float32Array(nv * 3), hueco = new Float32Array(nv), h = paso * 0.7;
  for (let i = 0; i < nv; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    let a = campo(bultos, x + h, y, z) - campo(bultos, x - h, y, z), b = campo(bultos, x, y + h, z) - campo(bultos, x, y - h, z), c = campo(bultos, x, y, z + h) - campo(bultos, x, y, z - h);
    const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
    nor[i * 3] = a; nor[i * 3 + 1] = b; nor[i * 3 + 2] = c;
    // Si a un paso de la piel ya hay otra piel, es un pliegue: ahí va sombra.
    hueco[i] = Math.min(1, Math.max(0, campo(bultos, x + a * 0.075, y + b * 0.075, z + c * 0.075) / 0.075));
  }
  return { pos: new Float32Array(pos), nor, ind, hueco };
}

const entre = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/**
 * Geometría lista para usarse. `forma` y `pinta` son nombres para no esculpir
 * dos veces lo mismo. Devuelve `{ geo, borde }`; `borde` es la misma piel
 * inflada parejo, para el contorno.
 */
export function esculpir(forma, bultos, pinta, base, manchas = [], { paso = 0.026, grosor = 0.013 } = {}) {
  const id = `${forma}|${pinta}`;
  if (pintadas.has(id)) return pintadas.get(id);
  if (!formas.has(forma)) formas.set(forma, modelar(preparar(bultos), paso));
  const F = formas.get(forma), nv = F.pos.length / 3;
  const col = new Float32Array(nv * 3), fuera = new Float32Array(nv * 3);
  const M = preparar(manchas).map((m) => ({ ...m, c: new THREE.Color(m.c) }));
  const c = new THREE.Color(), B = new THREE.Color(base), frio = new THREE.Color();
  for (let i = 0; i < nv; i++) {
    const x = F.pos[i * 3], y = F.pos[i * 3 + 1], z = F.pos[i * 3 + 2], ny = F.nor[i * 3 + 1];
    c.copy(B);
    for (const m of M) {
      const b = m.b ?? 0.18, k = elipsoide(m, x, y, z, true);
      if (k > 1 + b) continue;
      c.lerp(m.c, (1 - entre(1 - b, 1 + b, k)) * (m.a ?? 1) * (m.arriba ? entre(0, 0.5, ny) : 1));
    }
    // Sombra de los pliegues y de la panza, hacia un tono más cálido y profundo.
    const luz = (0.62 + 0.38 * F.hueco[i]) * (0.86 + 0.14 * entre(-0.9, 0.3, ny));
    frio.copy(c).multiply(SOMBRA);
    c.lerp(frio, 1 - luz);
    // Vetas de pelo muy suaves: rompen el plástico.
    const veta = 1 + 0.045 * Math.sin(x * 61 + Math.sin(z * 37) * 2) * Math.sin(y * 43 + z * 29);
    c.multiplyScalar(veta).toArray(col, i * 3);
    for (let e = 0; e < 3; e++) fuera[i * 3 + e] = F.pos[i * 3 + e] + F.nor[i * 3 + e] * grosor;
  }
  const armar = (p) => {
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(p, 3));
    G.setAttribute('normal', new THREE.BufferAttribute(F.nor, 3));
    G.setIndex(F.ind);
    return G;
  };
  const geo = armar(F.pos);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sale = { geo, borde: armar(fuera) };
  pintadas.set(id, sale);
  return sale;
}
const SOMBRA = new THREE.Color('#8a4a4c');

/**
 * Tela que cuelga: capas, faldas y túnicas. `perfil` son pares [radio, altura]
 * de arriba abajo; `ondas` mueve el ruedo; `abre` deja una abertura al frente.
 */
export function cortarTela(perfil, { ondas = 9, vuelo = 0.06, abre = 0, fondo = 1, lados = 48 } = {}) {
  const pos = [], ind = [], F = perfil.length;
  for (let j = 0; j < F; j++) {
    const k = j / (F - 1), [r, y] = perfil[j];
    for (let i = 0; i <= lados; i++) {
      const a = Math.PI / 2 + abre / 2 + (i / lados) * (Math.PI * 2 - abre);
      const R = r * (1 + Math.sin(a * ondas) * vuelo * k * k);
      pos.push(Math.cos(a) * R, y + Math.cos(a * ondas) * vuelo * 0.35 * k * k, Math.sin(a) * R * fondo);
    }
  }
  const w = lados + 1;
  for (let j = 0; j < F - 1; j++) for (let i = 0; i < lados; i++) {
    const a = j * w + i;
    ind.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  G.setIndex(ind);
  G.computeVertexNormals();
  return G;
}
