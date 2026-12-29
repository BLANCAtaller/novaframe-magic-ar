import * as THREE from 'three';
import { cloth, contactShadow, createKit, softBox } from './formas';

/** Salas modeladas de verdad: antes el 3D era la foto pegada al muro y al girar se veía plana.
 *  El origen es el punto donde se cuelga el centro de la fila, a 150 cm del piso; el muro es
 *  z = 0 y todo va en metros, así que los cuadros quedan a la misma escala que los muebles. */
export const FLOOR = -1.5;
const CEILING = 1.25;

function builder() {
  const kit = createKit();
  const group = new THREE.Group();
  const add = (geometry, material, [x, y, z], { rot = [0, 0, 0], cast = true, receive = true, to = group } = {}) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.rotation.set(...rot);
    m.castShadow = cast; m.receiveShadow = receive;
    to.add(m);
    return m;
  };
  const box = (w, h, d, material, at, options = {}) => add(softBox(w, h, d, { r: 0.006, seg: 5, ...options.shape }), material, at, options);
  const onFloor = (w, d, x, z, strength) => {
    const s = contactShadow(kit, w, d, strength);
    s.rotation.x = -Math.PI / 2;
    s.position.set(x, FLOOR + 0.022, z);
    group.add(s);
  };
  const onWall = (w, h, x, y, strength) => {
    const s = contactShadow(kit, w, h, strength);
    s.position.set(x, y, 0.004);
    group.add(s);
  };
  const light = (l, at, target) => {
    l.position.set(...at);
    if (target) { l.target.position.set(...target); group.add(l.target); }
    group.add(l);
  };
  const plane = (w, h, material, at, rot, scale) => {
    const g = new THREE.PlaneGeometry(w, h);
    const { uv } = g.attributes;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * w * scale, uv.getY(i) * h * scale);
    return add(g, material, at, { rot, cast: false });
  };
  /** Muro del fondo, piso, techo y zoclo. Las orillas se oscurecen para marcar los rincones. */
  const shell = ({ wall, floor, ceiling, skirting, wallScale, floorScale, x0 = -3.2, x1 = 3.2 }) => {
    const w = x1 - x0; const cx = (x0 + x1) / 2; const h = CEILING - FLOOR; const cy = (CEILING + FLOOR) / 2;
    plane(w, h, wall, [cx, cy, 0], [0, 0, 0], wallScale);
    plane(w, 8, floor, [cx, FLOOR, 4], [-Math.PI / 2, 0, 0], floorScale);
    plane(w, 8, ceiling, [cx, CEILING, 4], [Math.PI / 2, 0, 0], 0.4);
    if (skirting) box(w, 0.09, 0.016, skirting, [cx, FLOOR + 0.045, 0.008]);
    onFloor(w + 1.2, 1.1, cx, 0.06, 0.55);
    onWall(w + 1.2, 0.7, cx, FLOOR, 0.45);
  };
  const side = (x, material, scale) => plane(8, CEILING - FLOOR, material, [x, (CEILING + FLOOR) / 2, 4], [0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0], scale);
  return { kit, group, add, box, onFloor, onWall, light, plane, shell, side };
}

/** Pieza de torno: jarrones, bases de lámpara, tazas. Con `soft` el perfil se curva entre puntos. */
const lathe = (points, { seg = 32, soft = false } = {}) => {
  const profile = points.map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(soft ? new THREE.SplineCurve(profile).getPoints(28).map((p) => p.set(Math.max(0, p.x), p.y)) : profile, seg);
};

/** Ventanal a la izquierda: el paisaje es un degradado, desenfocado como se vería por la cámara. */
function windowWall(b, x, { from, to, panes, frame, sky }) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  sky.forEach(([stop, color]) => g.addColorStop(stop, color));
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 128);
  const map = b.kit.keep(new THREE.CanvasTexture(c));
  map.colorSpace = THREE.SRGBColorSpace;
  const glass = b.kit.keep(new THREE.MeshBasicMaterial({ map }));
  const h = CEILING - FLOOR - 0.2; const y = (CEILING + FLOOR) / 2;
  b.add(new THREE.PlaneGeometry(to - from, h), glass, [x + 0.01, y, (from + to) / 2], { rot: [0, Math.PI / 2, 0], cast: false, receive: false });
  for (let i = 0; i <= panes; i += 1) b.box(0.09, h, 0.055, frame, [x + 0.045, y, from + ((to - from) * i) / panes], { cast: false });
  [y - h / 2, y + h / 2].forEach((yy) => b.box(0.09, 0.06, to - from, frame, [x + 0.045, yy, (from + to) / 2], { cast: false }));
}

function floorLamp(b, x, z, metal, power) {
  const shade = b.kit.keep(new THREE.MeshStandardMaterial({ color: '#f3dfc0', emissive: '#ffb566', emissiveIntensity: 0.85, side: THREE.DoubleSide, roughness: 1 }));
  b.add(new THREE.CylinderGeometry(0.15, 0.16, 0.025, 32), metal, [x, FLOOR + 0.013, z]);
  b.add(new THREE.CylinderGeometry(0.011, 0.011, 1.4, 12), metal, [x, FLOOR + 0.7, z]);
  b.add(new THREE.CylinderGeometry(0.17, 0.2, 0.3, 40, 1, true), shade, [x, FLOOR + 1.5, z], { cast: false, receive: false });
  b.onFloor(0.6, 0.6, x, z, 0.6);
  b.light(new THREE.PointLight('#ffb878', power, 4.5, 2), [x, FLOOR + 1.5, z]);
}

function sala() {
  const b = builder();
  const { kit } = b;
  const wall = kit.surface('plaster', '#5b5b5a', { bump: 0.6, roughness: 0.95 });
  const fabric = kit.surface('weave', '#5f5f61', { bump: 2.2, roughness: 1 });
  const fabricDark = kit.surface('weave', '#343437', { bump: 2.2, roughness: 1 });
  const wool = kit.surface('weave', '#c9b79c', { bump: 3, roughness: 1, side: THREE.DoubleSide });
  const metal = kit.plain('#17171a', { roughness: 0.35, metalness: 0.8 });
  const oak = kit.surface('wood', '#a97a4e', { bump: 0.5, roughness: 0.55 });
  b.shell({
    wall, wallScale: 0.45, floorScale: 0.4,
    floor: kit.surface('plaster', '#9d9890', { bump: 0.2, roughness: 0.38 }),
    ceiling: kit.plain('#b9b4ab'), skirting: kit.plain('#3a3a3a', { roughness: 0.6 }),
  });
  windowWall(b, -3.2, { from: 0.35, to: 5.2, panes: 4, frame: metal, sky: [[0, '#f4f8ff'], [0.45, '#e8efe6'], [0.62, '#8fa47f'], [1, '#5d7450']] });
  b.side(3.2, kit.surface('plaster', '#a08f7c', { bump: 0.4 }), 0.45);

  // Tapete
  b.box(3.1, 0.022, 1.9, kit.surface('rug', '#bcae98', { bump: 2.5, roughness: 1 }), [0, FLOOR + 0.011, 0.98], { shape: { r: 0.01, seg: 8, tile: 2.2 } });

  // Sofá de 220 cm: base, brazos, respaldo y cojines por separado, para que haya rincones con sombra.
  const z = 0.56;
  const sofa = new THREE.Group();
  sofa.position.set(0, FLOOR, z);
  b.group.add(sofa);
  const part = (w, h, d, at, shape, material = fabric, rot) => b.add(softBox(w, h, d, shape), material, at, { to: sofa, rot });
  part(2.16, 0.17, 0.86, [0, 0.235, 0], { r: 0.03 });
  [-1, 1].forEach((s) => {
    part(0.19, 0.42, 0.92, [s * 1.0, 0.36, 0], { r: 0.06, puff: [0.012, 0.012, 0], seg: 16 });
    [-1, 1].forEach((f) => b.add(new THREE.CylinderGeometry(0.014, 0.009, 0.15, 12), metal, [s * 0.98, 0.075, f * 0.36], { to: sofa }));
    part(0.9, 0.17, 0.72, [s * 0.452, 0.4, 0.09], { r: 0.055, puff: [0, 0.03, 0.012], seg: 20, wrinkle: 0.005, seed: s + 3 });
    part(0.88, 0.45, 0.2, [s * 0.45, 0.66, -0.24], { r: 0.075, puff: [0, 0.018, 0.045], seg: 22, wrinkle: 0.007, seed: s + 7 }, fabric, [-0.16, 0, 0]);
    part(0.5, 0.36, 0.17, [s * 0.64, 0.64, -0.045], { r: 0.05, puff: [0, 0, 0.02], seg: 24, pillow: true, wrinkle: 0.006, freq: 11, seed: s + 11 }, s < 0 ? wool : fabricDark, [-0.3, s * -0.16, s * 0.05]);
  });
  part(2.1, 0.52, 0.15, [0, 0.45, -0.37], { r: 0.05 });
  // Manta: baja por el asiento y cuelga al frente.
  b.add(cloth(0.42, [[0.505, -0.12], [0.512, 0.1], [0.51, 0.34], [0.47, 0.485], [0.34, 0.505], [0.17, 0.5]], { folds: 4, depth: (t) => 0.004 + 0.014 * t, seed: 4 }), wool, [0.36, 0.012, 0], { to: sofa });
  b.onFloor(2.7, 1.45, 0, z, 0.85);
  b.onWall(2.5, 1.0, 0, FLOOR + 0.36, 0.5);

  // Mesa lateral con jarrón y libros
  const tx = 1.45; const tz = 0.55;
  b.box(0.46, 0.035, 0.46, oak, [tx, FLOOR + 0.5, tz]);
  [-0.17, 0.17].forEach((dx) => b.box(0.045, 0.48, 0.4, oak, [tx + dx, FLOOR + 0.24, tz]));
  b.onFloor(0.8, 0.8, tx, tz, 0.75);
  const clay = kit.plain('#cfc4b3', { roughness: 0.75 });
  b.add(lathe([[0, 0], [0.05, 0], [0.085, 0.05], [0.09, 0.1], [0.06, 0.16], [0.028, 0.2], [0.026, 0.235], [0.036, 0.25]], { soft: true }), clay, [tx + 0.05, FLOOR + 0.518, tz - 0.05]);
  const twig = kit.plain('#6d5238');
  [[-0.3, 0.1], [0.12, -0.2], [0.35, 0.18], [-0.05, 0.3]].forEach(([rz, rx], i) => {
    const h = 0.34 + i * 0.03;
    const g = new THREE.CylinderGeometry(0.0018, 0.003, h, 5).translate(0, h / 2, 0);
    const stem = b.add(g, twig, [tx + 0.05, FLOOR + 0.74, tz - 0.05], { rot: [rx, 0, rz] });
    for (let k = 0; k < 5; k += 1) b.add(new THREE.SphereGeometry(0.011, 8, 6), wool, [Math.sin(k * 2.4) * 0.016, h * (0.45 + k * 0.13), Math.cos(k * 2.4) * 0.016], { to: stem });
  });
  b.box(0.2, 0.024, 0.14, kit.plain('#7d3b34'), [tx - 0.1, FLOOR + 0.531, tz + 0.12], { rot: [0, 0.3, 0] });
  b.box(0.18, 0.02, 0.13, kit.plain('#ded6c8'), [tx - 0.1, FLOOR + 0.553, tz + 0.12], { rot: [0, 0.12, 0] });
  floorLamp(b, 2.05, 0.42, metal, 2.6);

  b.light(new THREE.SpotLight('#fff1dc', 9, 5, 0.75, 1, 1.6), [0, 1.2, 1.7], [0, 0, 0]);
  return { ...b, sun: { color: '#eef4ff', power: 2.6, at: [-2.6, 1.9, 3.2] }, sky: ['#dfe8f2', '#6b6259', 0.75], back: '#3b3a38' };
}

function recamara() {
  const b = builder();
  const { kit } = b;
  const linen = kit.surface('weave', '#77777b', { bump: 1.4, roughness: 1, side: THREE.DoubleSide });
  const sheet = kit.surface('weave', '#a5a3a2', { bump: 1.2, roughness: 1 });
  const velvet = kit.surface('weave', '#56565b', { bump: 1.6, roughness: 1 });
  const walnut = kit.surface('wood', '#6b4a33', { bump: 0.6, roughness: 0.6 });
  const metal = kit.plain('#1b1a1a', { roughness: 0.35, metalness: 0.8 });
  b.shell({
    wall: kit.surface('plaster', '#55565c', { bump: 0.6, roughness: 0.95 }), wallScale: 0.45, floorScale: 0.5,
    floor: kit.surface('planks', '#7a5b42', { bump: 0.7, roughness: 0.5 }),
    ceiling: kit.plain('#77726c'), skirting: kit.plain('#2f3034', { roughness: 0.6 }),
  });
  windowWall(b, -3.2, { from: 1.1, to: 4.6, panes: 3, frame: metal, sky: [[0, '#8fa3c4'], [0.6, '#5a6a88'], [1, '#2c3648']] });
  b.side(3.2, walnut, 0.7);
  const drape = kit.surface('weave', '#6c6a6b', { bump: 1.6, roughness: 1, side: THREE.DoubleSide });
  b.add(cloth(1.3, [[1.2, 0], [0, 0.01], [-1.48, 0]], { folds: 9, depth: (t) => 0.045 + 0.01 * t, axis: 'xy', segX: 110, segY: 10, seed: 5 }), drape, [-3.02, 0, 0.75], { cast: false });

  b.box(3.6, 0.03, 2.6, kit.surface('pile', '#8b8b90', { bump: 4, roughness: 1 }), [0, FLOOR + 0.015, 1.65], { shape: { r: 0.012, seg: 8, tile: 1.4 } });

  // Cama king: cabecera de dos paños, base, colchón y edredón que cae a los lados.
  const bed = new THREE.Group();
  bed.position.set(0, FLOOR, 0);
  b.group.add(bed);
  const part = (w, h, d, at, shape, material, rot) => b.add(softBox(w, h, d, shape), material, at, { to: bed, rot });
  [-1, 1].forEach((s) => part(0.99, 0.66, 0.11, [s * 0.5, 0.72, 0.075], { r: 0.045, puff: [0, 0, 0.03], seg: 18 }, velvet));
  part(2.06, 0.26, 2.12, [0, 0.17, 1.17], { r: 0.012, seg: 6, tile: 1.2 }, walnut);
  part(1.93, 0.24, 2.0, [0, 0.4, 1.14], { r: 0.07, puff: [0, 0.01, 0] }, sheet);
  part(2.02, 0.2, 1.5, [0, 0.475, 1.44], { r: 0.085, puff: [0, 0.035, 0.01], seg: 44, wrinkle: 0.018, freq: 5, seed: 3 }, linen);
  part(1.99, 0.09, 0.34, [0, 0.585, 0.78], { r: 0.042, puff: [0, 0.012, 0], seg: 30, wrinkle: 0.012, freq: 6, seed: 8 }, sheet);
  [-1, 1].forEach((s) => {
    part(0.8, 0.46, 0.2, [s * 0.47, 0.7, 0.22], { r: 0.07, puff: [0, 0, 0.03], seg: 26, pillow: true, wrinkle: 0.009, freq: 9, seed: s + 5 }, sheet, [-0.38, 0, s * 0.03]);
    part(0.68, 0.4, 0.19, [s * 0.42, 0.68, 0.37], { r: 0.07, puff: [0, 0, 0.03], seg: 26, pillow: true, wrinkle: 0.009, freq: 9, seed: s + 9 }, linen, [-0.46, s * -0.06, s * -0.04]);
  });
  part(0.56, 0.3, 0.16, [0, 0.66, 0.52], { r: 0.05, puff: [0, 0, 0.02], seg: 24, pillow: true, wrinkle: 0.007, freq: 11, seed: 2 }, velvet, [-0.55, 0, 0]);
  b.onFloor(2.7, 2.8, 0, 1.2, 0.85);
  b.onWall(2.4, 1.25, 0, FLOOR + 0.52, 0.5);

  // Burós y lámparas
  const shade = kit.keep(new THREE.MeshStandardMaterial({ color: '#f0d7b4', emissive: '#ff9f4a', emissiveIntensity: 1, side: THREE.DoubleSide }));
  const ceramic = kit.plain('#26262a', { roughness: 0.25 });
  [-1, 1].forEach((s) => {
    const x = s * 1.36;
    b.box(0.52, 0.4, 0.42, walnut, [x, FLOOR + 0.26, 0.26]);
    b.box(0.46, 0.006, 0.01, metal, [x, FLOOR + 0.3, 0.472], { cast: false });
    b.onFloor(0.85, 0.8, x, 0.28, 0.75);
    b.add(lathe([[0, 0], [0.06, 0], [0.075, 0.03], [0.095, 0.1], [0.07, 0.17], [0.02, 0.21], [0.014, 0.27]], { soft: true }), ceramic, [x, FLOOR + 0.46, 0.24]);
    b.add(new THREE.CylinderGeometry(0.11, 0.15, 0.2, 40, 1, true), shade, [x, FLOOR + 0.8, 0.24], { cast: false, receive: false });
    b.light(new THREE.PointLight('#ff9d52', 1.7, 3.2, 2), [x, FLOOR + 0.82, 0.26]);
  });
  b.box(0.19, 0.024, 0.13, kit.plain('#c9c0b0'), [-1.23, FLOOR + 0.472, 0.4], { rot: [0, 0.4, 0] });

  // Cajillo con luz indirecta: ilumina el muro desde arriba, como en la foto.
  b.add(new THREE.PlaneGeometry(6.4, 0.05), kit.glow('#ffc98d'), [0, CEILING - 0.04, 0.05], { cast: false, receive: false });
  b.light(new THREE.SpotLight('#ffd9ad', 9, 5, 0.85, 1, 1.6), [0, 1.2, 1.6], [0, 0, 0]);
  return { ...b, sun: { color: '#dfe6ff', power: 1.7, at: [-2.2, 2.1, 3.4] }, sky: ['#aab4cc', '#4a3c33', 0.6], back: '#232326' };
}

function oficina() {
  const b = builder();
  const { kit } = b;
  const steel = kit.plain('#1a1b1d', { roughness: 0.4, metalness: 0.75 });
  const oak = kit.surface('wood', '#9a6a41', { bump: 0.6, roughness: 0.5 });
  b.shell({
    wall: kit.surface('concrete', '#a39c92', { bump: 2.4, roughness: 0.95 }), wallScale: 0.5, floorScale: 0.4,
    floor: kit.surface('plaster', '#b3aea6', { bump: 0.2, roughness: 0.35 }),
    ceiling: kit.plain('#4d4b49'),
  });
  windowWall(b, -3.2, { from: 0.5, to: 5, panes: 6, frame: steel, sky: [[0, '#ffffff'], [0.5, '#e6edf5'], [0.75, '#a9b6c2'], [1, '#7f8a94']] });
  b.side(3.2, kit.surface('plaster', '#6f6a64', { bump: 0.5 }), 0.45);

  // Escritorio de 180 cm con cajones y patas de acero
  const z = 0.42; const top = FLOOR + 0.75;
  b.box(1.8, 0.04, 0.64, oak, [0, top - 0.02, z], { shape: { r: 0.006, seg: 5, tile: 1.1 } });
  [-0.45, 0.45].forEach((x) => { b.box(0.86, 0.1, 0.58, oak, [x, top - 0.09, z], { shape: { r: 0.004, seg: 5, tile: 1.1 } }); b.box(0.16, 0.01, 0.014, steel, [x, top - 0.09, z + 0.297], { cast: false }); });
  [-0.86, 0.86].forEach((x) => {
    [-0.28, 0.28].forEach((dz) => b.box(0.035, 0.71, 0.035, steel, [x, FLOOR + 0.355, z + dz]));
    b.box(0.035, 0.035, 0.56, steel, [x, FLOOR + 0.018, z]);
  });
  b.onFloor(2.3, 1.1, 0, z, 0.6);
  b.onWall(2.1, 0.4, 0, top - 0.12, 0.45);

  // Laptop abierta
  const alu = kit.plain('#8d9095', { roughness: 0.35, metalness: 0.7 });
  b.box(0.33, 0.014, 0.23, alu, [0.02, top + 0.008, z + 0.05], { rot: [0, -0.15, 0] });
  b.box(0.29, 0.002, 0.1, kit.plain('#1c1d20'), [0.025, top + 0.0165, z + 0.02], { rot: [0, -0.15, 0], cast: false });
  const lid = new THREE.Group();
  lid.position.set(0.037, top + 0.012, z - 0.065); lid.rotation.set(-0.3, -0.15, 0, 'YXZ');
  b.group.add(lid);
  b.box(0.33, 0.215, 0.007, alu, [0, 0.107, 0], { to: lid });
  b.add(new THREE.PlaneGeometry(0.31, 0.19), kit.plain('#0b0d12', { roughness: 0.6 }), [0, 0.108, 0.0042], { to: lid, cast: false });

  // Taza, libreta y suculenta
  const white = kit.plain('#e9e6df', { roughness: 0.4, side: THREE.DoubleSide });
  b.add(lathe([[0, 0], [0.034, 0], [0.038, 0.01], [0.04, 0.09], [0.036, 0.09], [0.034, 0.02], [0, 0.015]]), white, [0.44, top, z + 0.06]);
  b.add(new THREE.TorusGeometry(0.024, 0.005, 10, 24), white, [0.485, top + 0.048, z + 0.06]);
  b.box(0.15, 0.014, 0.21, kit.plain('#20242b'), [0.62, top + 0.007, z + 0.08], { rot: [0, -0.35, 0] });
  b.add(lathe([[0, 0], [0.055, 0], [0.068, 0.02], [0.074, 0.115], [0.066, 0.115], [0.062, 0.095], [0, 0.095]]), white, [-0.64, top, z - 0.02]);
  const leaf = kit.plain('#5f8a5a', { roughness: 0.55 });
  for (let i = 0; i < 26; i += 1) {
    const ring = i / 26; const a = i * 2.4;
    const g = new THREE.SphereGeometry(0.024, 10, 8).scale(0.62, 2.1, 0.34).translate(0, 0.045, 0);
    b.add(g, leaf, [-0.64, top + 0.1, z - 0.02], { rot: [ring * 1.25, a, 0] }).rotation.order = 'YXZ';
  }

  // Silla
  const chair = new THREE.Group();
  chair.position.set(-0.28, FLOOR, 1.08); chair.rotation.y = Math.PI - 0.45;
  b.group.add(chair);
  const leather = kit.surface('plaster', '#7a4a2c', { bump: 1.2, roughness: 0.5 });
  b.add(softBox(0.46, 0.075, 0.44, { r: 0.035, puff: [0, 0.014, 0], seg: 16 }), leather, [0, 0.46, 0], { to: chair });
  b.add(softBox(0.43, 0.25, 0.05, { r: 0.024, puff: [0, 0, 0.012], seg: 16 }), leather, [0, 0.72, -0.21], { to: chair, rot: [-0.14, 0, 0] });
  [-1, 1].forEach((s) => {
    b.add(new THREE.CylinderGeometry(0.011, 0.011, 0.8, 10), steel, [s * 0.2, 0.4, -0.2], { to: chair, rot: [-0.07, 0, 0] });
    b.add(new THREE.CylinderGeometry(0.011, 0.011, 0.44, 10), steel, [s * 0.2, 0.22, 0.18], { to: chair });
  });
  b.onFloor(0.85, 0.85, -0.28, 1.08, 0.65);

  // Riel de focos: los mismos que alumbran los cuadros
  b.box(2.6, 0.025, 0.035, steel, [0, CEILING - 0.05, 1.1], { cast: false });
  [-0.8, 0, 0.8].forEach((x) => {
    b.add(new THREE.CylinderGeometry(0.035, 0.04, 0.12, 20), steel, [x, CEILING - 0.13, 1.08], { rot: [0.7, 0, 0], cast: false });
    b.light(new THREE.SpotLight('#ffe0b8', 4.2, 5, 0.5, 1, 1.5), [x, CEILING - 0.14, 1.06], [x, -0.05, 0]);
  });
  return { ...b, sun: { color: '#f2f6ff', power: 2.4, at: [-2.7, 1.7, 3] }, sky: ['#dfe7f0', '#5c554d', 0.6], back: '#33312f' };
}

const BUILD = { sala, recamara, oficina };

export const isModeled = (room) => room.id in BUILD;

/** Arma la sala. Quien la pide la libera con `dispose`. */
export function buildRoom(id) {
  const { kit, group, sun, sky, back } = BUILD[id]();
  group.add(new THREE.HemisphereLight(...sky));
  return {
    group, sun, back,
    dispose: () => { group.traverse((o) => { o.geometry?.dispose(); o.dispose?.(); }); kit.dispose(); },
  };
}
