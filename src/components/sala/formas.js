import * as THREE from 'three';

/** Piezas para armar las salas en 3D sin descargar modelos ni texturas: todo sale de aquí,
 *  así la sala abre con mala señal y no suma peso a la página. Medidas en metros. */

const hash = (x, y, s) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const smooth = (t) => t * t * (3 - 2 * t);

/** Ruido suave de 0 a 1 que se repite cada `period`, para que la textura no muestre costuras. */
function noise(x, y, period, seed = 0) {
  const x0 = Math.floor(x); const y0 = Math.floor(y);
  const fx = smooth(x - x0); const fy = smooth(y - y0);
  const at = (i, j) => hash(((i % period) + period) % period, ((j % period) + period) % period, seed);
  const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
  const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
  return a + (b - a) * fy;
}
const clouds = (u, v, base, octaves, seed) => {
  let sum = 0; let amp = 0.5; let f = base;
  for (let i = 0; i < octaves; i += 1) { sum += amp * noise(u * f, v * f, f, seed + i); amp /= 2; f *= 2; }
  return sum / (1 - amp * 2);
};

/** Dibuja una textura gris punto por punto; el color lo pone el material. */
function texture(size, shade, repeat = 1) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0, i = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1, i += 4) {
      const g = Math.max(0, Math.min(255, shade(x / size, y / size) * 255));
      img.data[i] = g; img.data[i + 1] = g; img.data[i + 2] = g; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.setScalar(repeat);
  t.anisotropy = 8;
  return t;
}

const TAU = Math.PI * 2;
const weave = (u, v) => {
  const a = Math.sin(u * TAU * 32) * Math.sin(v * TAU * 32);
  return 0.72 + 0.16 * a + 0.24 * (noise(u * 64, v * 64, 64, 3) - 0.5) + 0.12 * (clouds(u, v, 4, 3, 9) - 0.5);
};
const wood = (u, v) => {
  const bend = clouds(u, v, 2, 3, 21) * 0.9;
  const rings = 0.5 + 0.5 * Math.sin((v * 9 + bend) * TAU);
  return 0.62 + 0.2 * rings + 0.3 * (noise(u * 6, v * 128, 128, 5) - 0.5) + 0.12 * (clouds(u, v, 4, 2, 6) - 0.5);
};
const plaster = (u, v) => 0.86 + 0.2 * (clouds(u, v, 3, 5, 31) - 0.5);
const concrete = (u, v) => {
  const joint = Math.min(Math.abs(u - 0.5), u, 1 - u, Math.abs(v - 0.5), v, 1 - v);
  // Los agujeros del molde, cuatro por placa, son lo que hace que se lea como concreto colado.
  const hx = Math.abs(((u * 2) % 1) - 0.5) - 0.36; const hy = Math.abs(((v * 2) % 1) - 0.5) - 0.36;
  const hole = Math.hypot(hx, hy);
  const pores = noise(u * 128, v * 128, 128, 44) > 0.94 ? 0.2 : 0;
  return (0.7 + 0.75 * (clouds(u, v, 3, 6, 41) - 0.5) - pores) * (joint < 0.003 ? 0.35 : 1) * (hole < 0.012 ? 0.3 : 1);
};
const rug = (u, v) => 0.7 + 0.22 * Math.sin(v * TAU * 40) * (0.6 + 0.4 * Math.sin(u * TAU * 40)) + 0.3 * (noise(u * 128, v * 128, 128, 8) - 0.5);
const pile = (u, v) => 0.62 + 0.45 * (noise(u * 128, v * 128, 128, 12) - 0.5) + 0.5 * (clouds(u, v, 3, 4, 13) - 0.5);
const planks = (u, v) => {
  const row = Math.floor(v * 6);
  const end = (u + hash(row, 1, 2)) % 1;
  const gap = (v * 6) % 1 < 0.02 || end < 0.003 ? 0.35 : 1;
  return (0.6 + 0.3 * hash(row, 7, 3) * 0.6 + 0.35 * (noise(u * 6, v * 128, 128, 17) - 0.5)) * gap;
};
const SHADES = { weave, wood, plaster, concrete, rug, pile, planks };

/** Materiales de una sala. Las texturas se comparten entre muebles y se liberan juntas. */
export function createKit() {
  const maps = {};
  const trash = [];
  const keep = (x) => { trash.push(x); return x; };
  const map = (kind) => { maps[kind] ??= keep(texture(kind === 'concrete' || kind === 'plaster' ? 512 : 256, SHADES[kind])); return maps[kind]; };
  const std = (color, options = {}) => keep(new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...options }));
  return {
    keep,
    plain: std,
    surface: (kind, color, { bump = 1, ...options } = {}) => std(color, { map: map(kind), bumpMap: map(kind), bumpScale: bump, ...options }),
    glow: (color) => keep(new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })),
    dispose: () => trash.forEach((x) => x.dispose()),
  };
}

/** Caja blanda: orillas redondas, relleno que abomba, arrugas y, para cojines, puntas.
 *  `uv` va en metros para que la tela se vea del mismo grano en un cojín y en un respaldo. */
export function softBox(w, h, d, { r = 0.03, puff = [0, 0, 0], seg = 14, wrinkle = 0, freq = 7, pillow = false, tile = 4, seed = 0 } = {}) {
  const g = new THREE.BoxGeometry(2, 2, 2, seg, seg, Math.max(4, Math.round(seg * 0.6)));
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  const half = [w / 2, h / 2, d / 2];
  const rad = Math.min(r, ...half);
  const keys = [];
  const n = [0, 0, 0]; const p = [0, 0, 0]; const inner = [0, 0, 0]; const dir = [0, 0, 0];
  const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];

  g.groups.forEach((group, side) => {
    const seen = new Set();
    for (let k = group.start; k < group.start + group.count; k += 1) {
      const i = g.index.getX(k);
      if (!seen.has(i)) { seen.add(i); uv.setXY(i, uv.getX(i) * faces[side][0] * tile, uv.getY(i) * faces[side][1] * tile); }
    }
  });
  g.clearGroups();

  for (let i = 0; i < pos.count; i += 1) {
    keys.push(`${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`);
    // Más vértices cerca de las orillas, que es donde se nota la curva.
    n[0] = Math.sin((pos.getX(i) * Math.PI) / 2); n[1] = Math.sin((pos.getY(i) * Math.PI) / 2); n[2] = Math.sin((pos.getZ(i) * Math.PI) / 2);
    let len = 0;
    for (let a = 0; a < 3; a += 1) {
      const lim = half[a] - rad;
      inner[a] = THREE.MathUtils.clamp(n[a] * half[a], -lim, lim);
      dir[a] = n[a] * half[a] - inner[a];
      len += dir[a] ** 2;
    }
    len = Math.sqrt(len) || 1;
    for (let a = 0; a < 3; a += 1) { dir[a] /= len; p[a] = inner[a] + dir[a] * rad; }
    if (pillow) {
      p[2] *= 0.12 + 0.88 * Math.sqrt(Math.max(0, (1 - n[0] ** 4) * (1 - n[1] ** 4)));
      p[0] *= 1 - 0.07 * (1 - n[1] ** 2);
      p[1] *= 1 - 0.09 * (1 - n[0] ** 2);
    }
    for (let a = 0; a < 3; a += 1) {
      if (puff[a]) p[a] += n[a] * puff[a] * Math.sqrt(Math.max(0, (1 - n[(a + 1) % 3] ** 2) * (1 - n[(a + 2) % 3] ** 2)));
    }
    if (wrinkle) {
      const q = (noise(p[0] * freq + 50, (p[1] + p[2]) * freq + 50, 512, seed) - 0.5) * 2 * wrinkle;
      for (let a = 0; a < 3; a += 1) p[a] += dir[a] * q;
    }
    pos.setXYZ(i, p[0], p[1], p[2]);
  }
  weldNormals(g, keys);
  return g;
}

/** La caja trae sus caras separadas; sin juntar las normales se vería una raya en cada orilla. */
function weldNormals(g, keys) {
  g.computeVertexNormals();
  const nor = g.attributes.normal;
  const sums = new Map();
  keys.forEach((k, i) => {
    const s = sums.get(k) ?? new THREE.Vector3();
    s.x += nor.getX(i); s.y += nor.getY(i); s.z += nor.getZ(i);
    sums.set(k, s);
  });
  sums.forEach((s) => s.normalize());
  keys.forEach((k, i) => { const s = sums.get(k); nor.setXYZ(i, s.x, s.y, s.z); });
}

/** Tela que sigue un perfil: sirve para la manta del sofá y para las cortinas.
 *  `path` son puntos [y, z]; los pliegues crecen con `fold(t)`. */
export function cloth(width, path, { folds = 6, depth = () => 0.01, axis = 'yz', segX = 40, segY = 28, tile = 4, seed = 0 } = {}) {
  const curve = new THREE.CatmullRomCurve3(path.map(([a, b]) => new THREE.Vector3(0, a, b)), false, 'centripetal');
  const length = curve.getLength();
  const g = new THREE.PlaneGeometry(1, 1, segX, segY);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const u = pos.getX(i) + 0.5; const t = 0.5 - pos.getY(i);
    const at = curve.getPointAt(t); const tan = curve.getTangentAt(t);
    const wave = Math.sin((u * folds + 0.35 * noise(u * 5, t * 3, 64, seed)) * TAU) * depth(t, u);
    const x = (u - 0.5) * width + 0.02 * (noise(t * 5, 2, 64, seed + 1) - 0.5);
    const y = at.y - tan.z * wave; const z = at.z + -tan.y * wave;
    if (axis === 'yz') pos.setXYZ(i, x, y, z); else pos.setXYZ(i, z, y, x);
    g.attributes.uv.setXY(i, u * width * tile, t * length * tile);
  }
  g.computeVertexNormals();
  return g;
}

/** Mancha oscura para donde un mueble toca el piso o el muro. La sombra de una sola luz no
 *  llega a esos rincones y sin esto los muebles parecen flotar. */
export function contactShadow(kit, w, h, strength = 0.7) {
  if (!kit.blob) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(128, 128);
    for (let y = 0, i = 0; y < 128; y += 1) {
      for (let x = 0; x < 128; x += 1, i += 4) {
        const edge = (v) => smooth(Math.min(1, (1 - Math.abs(v / 63.5 - 1)) / 0.42));
        img.data[i + 3] = 255 * edge(x) * edge(y);
      }
    }
    ctx.putImageData(img, 0, 0);
    kit.blob = kit.keep(new THREE.CanvasTexture(c));
  }
  const material = kit.keep(new THREE.MeshBasicMaterial({ map: kit.blob, color: '#000000', transparent: true, opacity: strength, depthWrite: false, toneMapped: false }));
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
}
