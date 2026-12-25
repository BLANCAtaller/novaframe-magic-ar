/**
 * Las orillas de los caminos y el aire de cada mundo abierto: piedras
 * encaladas, farolitos, cuerdas de muelle, veladoras, letreros de madera,
 * rayos de sol y sombras de nubes.
 *
 * Solo es adorno: nada de esto choca ni tapa el paso. Se acomoda solo, leyendo
 * los caminos del mapa y esquivando lo que ya está puesto. Cada adorno se arma
 * una vez y se repite, así que todo junto cuesta una docena de mallas.
 */

import * as THREE from 'three';
import { clamp, TAU } from './datos.js';
import { GEO, toon, plano, pieza, fusionar, lienzoTextura } from './modelos.js';

const matsOrilla = new Map();
const tintaOrilla = (c) => { if (!matsOrilla.has(c)) matsOrilla.set(c, toon(c)); return matsOrilla.get(c); };
const luzOrilla = (c) => { const k = `*${c}`; if (!matsOrilla.has(k)) matsOrilla.set(k, plano(c)); return matsOrilla.get(k); };
const azarOrilla = (n) => () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; };

// ───────────────────────────── Adornos ──────────────────────────────────────

const ADORNOS = {
  /** Piedra encalada, como las que marcan los caminos de pueblo. */
  encalada(o) {
    pieza(o, GEO.ico(), tintaOrilla('#fbf3e2'), { p: [0, 0.1, 0], s: [0.24, 0.17, 0.19], r: [0.2, 0.4, 0], borde: 0.022 });
    pieza(o, GEO.ico(), tintaOrilla('#e2574c'), { p: [0, 0.035, 0], s: [0.235, 0.08, 0.19], r: [0, 0.4, 0], borde: 0, sombra: false });
  },
  /** Matita de flores al pie del camino. */
  florecita(o, az) {
    for (let i = 0; i < 5; i++) { const a = i * 1.26, r = 0.13; pieza(o, GEO.conoBajo(), tintaOrilla(i % 2 ? '#4f9a42' : '#76b84a'), { p: [Math.cos(a) * r, 0.13, Math.sin(a) * r], s: [0.06, 0.3, 0.03], r: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], borde: 0 }); }
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + 0.4, x = Math.cos(a) * 0.15, z = Math.sin(a) * 0.15, y = 0.3 + az() * 0.12, c = ['#ff6f9f', '#ffc94d', '#fff6e6', '#ff8a3d'][i];
      for (let k = 0; k < 5; k++) { const b = (k / 5) * TAU; pieza(o, GEO.esferaBaja(), tintaOrilla(c), { p: [x + Math.cos(b) * 0.05, y, z + Math.sin(b) * 0.05], s: [0.042, 0.018, 0.042], borde: 0, sombra: false }); }
      pieza(o, GEO.ico(), tintaOrilla(i === 1 ? '#e2574c' : '#ffb52e'), { p: [x, y + 0.02, z], s: 0.028, borde: 0, sombra: false });
    }
  },
  /** Piedra con musgo y honguitos que alumbran. */
  musgosa(o) {
    pieza(o, GEO.ico(), tintaOrilla('#7d8a80'), { p: [0, 0.13, 0], s: [0.34, 0.24, 0.27], r: [0.1, 0.7, 0.1], borde: 0.022 });
    pieza(o, GEO.ico(), tintaOrilla('#6fae4c'), { p: [-0.03, 0.25, -0.02], s: [0.27, 0.12, 0.21], r: [0, 0.7, 0.1], borde: 0, sombra: false });
    for (const [x, z, t] of [[0.27, 0.16, 1], [0.38, 0.05, 0.7], [0.17, 0.27, 0.62]]) {
      pieza(o, GEO.cilindroBajo(), tintaOrilla('#e9f6df'), { p: [x, 0.09 * t, z], s: [0.028 * t, 0.18 * t, 0.028 * t], borde: 0.01 });
      pieza(o, GEO.esferaBaja(), luzOrilla('#8ff5dc'), { p: [x, 0.19 * t, z], s: [0.095 * t, 0.06 * t, 0.095 * t], borde: 0.012 });
    }
  },
  /** Bastón torcido con un frasco de luciérnagas. */
  frasco(o) {
    const m = tintaOrilla('#6b4630');
    pieza(o, GEO.cilindroBajo(), m, { p: [0, 0.62, 0], s: [0.055, 1.28, 0.055], r: [0, 0, 0.07], borde: 0.018 });
    pieza(o, GEO.cilindroBajo(), m, { p: [0.12, 1.32, 0], s: [0.042, 0.42, 0.042], r: [0, 0, -1.05], borde: 0.016 });
    pieza(o, GEO.cilindroBajo(), tintaOrilla('#c9a46a'), { p: [0.3, 1.3, 0], s: [0.012, 0.2, 0.012], borde: 0 });
    pieza(o, GEO.cilindroBajo(), luzOrilla('#ffe58a'), { p: [0.3, 1.05, 0], s: [0.1, 0.22, 0.1], borde: 0.02 });
    pieza(o, GEO.cilindroBajo(), tintaOrilla('#b5532f'), { p: [0.3, 1.19, 0], s: [0.085, 0.06, 0.085], borde: 0.014 });
    for (const [x, y, g] of [[-0.06, 0.45, 0.8], [0.05, 0.8, -0.7]]) pieza(o, GEO.esferaBaja(), tintaOrilla('#79b842'), { p: [x, y, 0.05], s: [0.09, 0.02, 0.05], r: [0.4, 0, g], borde: 0.01 });
    pieza(o, GEO.ico(), tintaOrilla('#7d8a80'), { p: [0.05, 0.05, 0.08], s: [0.16, 0.1, 0.13], borde: 0.016 });
  },
  /** Poste de muelle con su cuerda enrollada. */
  poste(o) {
    pieza(o, GEO.cilindroBajo(), tintaOrilla('#a4713f'), { p: [0, 0.36, 0], s: [0.085, 0.76, 0.085], borde: 0.018 });
    pieza(o, GEO.cilindroBajo(), tintaOrilla('#fff4dc'), { p: [0, 0.71, 0], s: [0.095, 0.09, 0.095], borde: 0.016 });
    for (const y of [0.52, 0.575]) pieza(o, GEO.toroBajo(), tintaOrilla('#e9cf98'), { p: [0, y, 0], s: [0.1, 0.1, 0.28], r: [Math.PI / 2, 0, 0], borde: 0, sombra: false });
  },
  /** Antorcha de bambú con flama. */
  antorcha(o) {
    for (let i = 0; i < 4; i++) pieza(o, GEO.cilindroBajo(), tintaOrilla(i % 2 ? '#cfa04f' : '#dfb768'), { p: [0, 0.17 + i * 0.33, 0], s: [0.05, 0.32, 0.05], borde: 0.015 });
    pieza(o, GEO.conoBajo(), tintaOrilla('#8a5a34'), { p: [0, 1.42, 0], s: [0.14, 0.28, 0.14], r: [Math.PI, 0, 0], borde: 0.018 });
    pieza(o, GEO.conoBajo(), luzOrilla('#ff8a2b'), { p: [0, 1.7, 0], s: [0.095, 0.34, 0.095], borde: 0, sombra: false });
    pieza(o, GEO.conoBajo(), luzOrilla('#ffe38a'), { p: [0, 1.65, 0.03], s: [0.055, 0.2, 0.055], borde: 0, sombra: false });
  },
  /** Conchas y estrella medio enterradas. */
  conchas(o) {
    for (let i = 0; i < 5; i++) pieza(o, GEO.esferaBaja(), tintaOrilla(i % 2 ? '#ffb8a0' : '#fff0dc'), { p: [(i - 2) * 0.05, 0.1, 0], s: [0.04, 0.17 - Math.abs(i - 2) * 0.03, 0.04], r: [-0.4, 0, (2 - i) * 0.3], borde: 0.012 });
    for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; pieza(o, GEO.esferaBaja(), tintaOrilla('#ff8a5c'), { p: [0.32 + Math.cos(a) * 0.08, 0.035, 0.12 + Math.sin(a) * 0.08], s: [0.085, 0.03, 0.04], r: [0, -a, 0], borde: 0.012 }); }
    pieza(o, GEO.ico(), tintaOrilla('#e8dcc4'), { p: [-0.26, 0.05, 0.12], s: [0.12, 0.08, 0.1], borde: 0.014 });
  },
  /** Veladoras de colores con pétalos. */
  veladoras(o) {
    for (const [x, z, h, c] of [[0, 0, 0.3, '#e8486f'], [0.17, 0.08, 0.2, '#fff1d8'], [-0.15, 0.1, 0.23, '#1fa79a']]) {
      pieza(o, GEO.cilindroBajo(), tintaOrilla(c), { p: [x, h / 2, z], s: [0.075, h, 0.075], borde: 0.015 });
      pieza(o, GEO.conoBajo(), luzOrilla('#ffc24d'), { p: [x, h + 0.09, z], s: [0.036, 0.15, 0.036], borde: 0, sombra: false });
    }
    for (let i = 0; i < 9; i++) { const a = i * 0.7; pieza(o, GEO.esferaBaja(), tintaOrilla(i % 2 ? '#ff9a24' : '#ffc02e'), { p: [Math.cos(a) * 0.32, 0.02, Math.sin(a) * 0.26], s: [0.07, 0.022, 0.05], r: [0, a, 0], borde: 0, sombra: false }); }
  },
  /** Calaverita de azúcar sobre su piedra. */
  calaverita(o) {
    pieza(o, GEO.ico(), tintaOrilla('#5f7488'), { p: [0, 0.08, 0], s: [0.26, 0.14, 0.2], r: [0, 0.5, 0], borde: 0.02 });
    pieza(o, GEO.esferaBaja(), tintaOrilla('#fffaf0'), { p: [0, 0.33, 0], s: [0.17, 0.155, 0.155], borde: 0.018 });
    pieza(o, GEO.caja(), tintaOrilla('#fffaf0'), { p: [0, 0.22, 0.06], s: [0.15, 0.09, 0.13], borde: 0.014 });
    for (const l of [-1, 1]) { pieza(o, GEO.esferaBaja(), tintaOrilla(l > 0 ? '#ff4f94' : '#2cc4bb'), { p: [l * 0.065, 0.34, 0.125], s: [0.058, 0.058, 0.03], borde: 0, sombra: false }); pieza(o, GEO.esferaBaja(), luzOrilla('#1d1426'), { p: [l * 0.065, 0.34, 0.145], s: [0.034, 0.034, 0.02], borde: 0, sombra: false }); }
    for (let i = -2; i <= 2; i++) pieza(o, GEO.caja(), luzOrilla('#1d1426'), { p: [i * 0.028, 0.215, 0.127], s: [0.008, 0.05, 0.01], borde: 0, sombra: false });
    for (let i = 0; i < 5; i++) { const a = Math.PI * (0.15 + i * 0.175); pieza(o, GEO.ico(), tintaOrilla(i % 2 ? '#ffc02e' : '#ff851a'), { p: [Math.cos(a) * 0.15, 0.36 + Math.sin(a) * 0.12, 0.03], s: 0.052, borde: 0.01 }); }
  },
  /** Losa de piedra para pisar. */
  losa(o) { pieza(o, GEO.cilindro(), tintaOrilla('#a9ab94'), { p: [0, 0.0, 0], s: [0.42, 0.07, 0.33], borde: 0.02, sombra: false }); pieza(o, GEO.cilindro(), tintaOrilla('#c3c4a8'), { p: [-0.03, 0.03, -0.02], s: [0.33, 0.03, 0.25], borde: 0, sombra: false }); },
  /** Tablón de andador de playa. */
  tablon(o) { pieza(o, GEO.caja(), tintaOrilla('#d8ab70'), { p: [0, 0.03, 0], s: [1.9, 0.07, 0.4], borde: 0.018, sombra: false }); for (const x of [-0.8, 0.8]) pieza(o, GEO.cilindroBajo(), tintaOrilla('#7a4a2c'), { p: [x, 0.068, 0], s: [0.03, 0.02, 0.03], borde: 0, sombra: false }); },
};

/** Qué lleva la orilla de cada mundo. `cada` son metros entre piezas; `medio`, media calle. */
const ESTILO_ORILLA = {
  aldea: { medio: 1.55, cada: 1.7, turno: ['encalada', 'encalada', 'florecita'], madera: '#b06c3c', aire: 'nubes', tono: '#5a4470' },
  hondo: { medio: 1.75, cada: 2.7, turno: ['musgosa', 'florecita', 'musgosa', 'frasco'], piso: 'losa', madera: '#7d5236', aire: 'rayos', tono: '#ffeaa0' },
  costa: { medio: 1.75, cada: 2.9, turno: ['poste', 'poste', 'conchas', 'poste', 'antorcha'], piso: 'tablon', soloPiso: 0, madera: '#c08d56', aire: 'nubes', tono: '#8a5a52' },
  medianoche: { medio: 1.75, cada: 3.1, turno: ['veladoras', 'calaverita', 'veladoras'], madera: '#5b5876', aire: 'rayos', tono: '#8fd6ff' },
};

// ───────────────────────────── Letreros ─────────────────────────────────────

/** Poste con una tabla por cada lugar; la punta de la tabla dice hacia dónde. */
function crearLetrero(destinos, madera) {
  const o = new THREE.Group(), fijo = new THREE.Group();
  pieza(fijo, GEO.cilindroBajo(), tintaOrilla(madera), { p: [0, 1.05, 0], s: [0.09, 2.1, 0.09], borde: 0.022 });
  pieza(fijo, GEO.conoBajo(), tintaOrilla('#e2574c'), { p: [0, 2.2, 0], s: [0.17, 0.2, 0.17], borde: 0.02 });
  for (const [x, z, s] of [[0.14, 0.08, 0.17], [-0.13, 0.1, 0.14], [0, -0.13, 0.15]]) pieza(fijo, GEO.ico(), tintaOrilla('#b9ab98'), { p: [x, 0.05, z], s: [s, s * 0.6, s], borde: 0.018 });
  o.add(...fusionar(fijo).children);
  const alto = 116, tex = lienzoTextura(512, alto * 4, (c) => {
    destinos.forEach(({ nombre, dx }, i) => {
      const y = i * alto, der = dx >= 0;
      c.save(); c.translate(256, y + alto / 2); if (!der) c.scale(-1, 1);
      const tabla = (k) => { c.beginPath(); c.moveTo(-232 - k, -44 - k); c.lineTo(182 + k * 0.6, -44 - k); c.lineTo(240 + k * 1.4, 0); c.lineTo(182 + k * 0.6, 44 + k); c.lineTo(-232 - k, 44 + k); c.closePath(); };
      tabla(6); c.fillStyle = '#33191c'; c.fill();
      tabla(0); c.fillStyle = ['#fff1cf', '#ffe2ae', '#f8ebcf', '#ffe9c4'][i]; c.fill(); c.clip();
      c.strokeStyle = 'rgba(150,96,50,0.35)'; c.lineWidth = 3;
      for (const v of [-22, 4, 27]) { c.beginPath(); c.moveTo(-240, v); c.bezierCurveTo(-90, v + 9, 90, v - 9, 250, v + 3); c.stroke(); }
      c.fillStyle = ['#e2574c', '#1fa79a', '#f08a24', '#3f6fc4'][i]; c.fillRect(-240, -44, 26, 88);
      c.restore();
      c.fillStyle = '#33191c'; c.textAlign = 'center'; c.textBaseline = 'middle';
      let t = 50; do { c.font = `700 ${t}px Fredoka, system-ui, sans-serif`; t -= 2; } while (c.measureText(nombre).width > 372 && t > 20);
      c.fillText(nombre, 256 + (der ? -4 : 4), y + alto / 2 + 3);
    });
  });
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
  mat.color.setScalar(0.96);
  const tablas = destinos.map((d, i) => {
    const geo = new THREE.PlaneGeometry(2.1, 0.475), uv = geo.attributes.uv;
    for (let k = 0; k < 4; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / 4);
    const m = new THREE.Mesh(geo, mat);
    // Miran hacia la cámara: un letrero que no se lee no sirve.
    m.position.set(d.dx >= 0 ? 0.2 : -0.2, 1.85 - i * 0.47, 0.13);
    m.rotation.set(-0.42, 0, (i % 2 ? -1 : 1) * 0.035);
    m.castShadow = true;
    o.add(m);
    return geo;
  });
  o.userData.soltar = () => { tex.dispose(); mat.dispose(); for (const x of tablas) x.dispose(); };
  return o;
}

/** Cruces de caminos: de dónde salen tres o más brazos, y a qué zona lleva cada uno. */
function crucesDe(mapa) {
  const cruces = [];
  for (const cam of mapa.caminos) for (const p of [cam[0], cam.at(-1), ...cam.slice(1, -1)]) {
    if (cruces.some((q) => Math.hypot(q.x - p[0], q.z - p[1]) < 5)) continue;
    const brazos = [];
    for (const otro of mapa.caminos) {
      const i = otro.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.6);
      if (i < 0) continue;
      if (i < otro.length - 1) brazos.push(otro.slice(i));
      if (i > 0) brazos.push(otro.slice(0, i + 1).reverse());
    }
    if (brazos.length < 3) continue;
    const destinos = [];
    for (const b of brazos) {
      const [fx, fz] = b.at(-1), z = mapa.zonas.map((q) => [Math.hypot(q.x - fx, q.z - fz), q]).sort((u, v) => u[0] - v[0])[0];
      if (z[0] > 9 || Math.hypot(z[1].x - p[0], z[1].z - p[1]) < z[1].r * 0.7 || destinos.some((d) => d.nombre === z[1].nombre)) continue;
      destinos.push({ nombre: z[1].nombre, dx: b[1][0] - p[0], dz: b[1][1] - p[1] });
    }
    if (destinos.length > 1) cruces.push({ x: p[0], z: p[1], destinos: destinos.sort((a, b) => a.dz - b.dz).slice(0, 4) });
  }
  return cruces.slice(0, 3);
}

// ───────────────────────────── Armado ───────────────────────────────────────

/** `{ raiz, avanzar(t, x, z, calma), recortar(x, z, medio), soltar() }` */
export function crearOrillas(mapa) {
  const E = ESTILO_ORILLA[mapa.clave] || ESTILO_ORILLA.aldea, raiz = new THREE.Group(), az = azarOrilla(77 + mapa.clave.length * 31), propias = [];
  const quietos = [...mapa.pasajes.map((p) => [p.x, p.z, 3.2]), ...mapa.portales.map((p) => [p.x, p.z, 3]), ...Object.values(mapa.vecinos).map((v) => [v.x, v.z, 1.6]), ...Object.values(mapa.objetos || {}).flat().map((o) => [o.x, o.z, 1]),
    ...(mapa.botones || []).map((o) => [o.x, o.z, 1]), ...mapa.sitios.map((o) => [o.x, o.z, 1.6]), ...mapa.luces.map((o) => [o.x, o.z, 2.6])];
  const alCamino = (x, z) => {
    let d = 1e9;
    for (const c of mapa.caminos) for (let i = 1; i < c.length; i++) {
      const [ax, bz] = c[i - 1], vx = c[i][0] - ax, vz = c[i][1] - bz, k = clamp(((x - ax) * vx + (z - bz) * vz) / (vx * vx + vz * vz || 1), 0, 1);
      d = Math.min(d, Math.hypot(x - ax - vx * k, z - bz - vz * k));
    }
    return d;
  };
  const enAgua = (x, z) => {
    if (mapa.orilla && z < mapa.orilla(x) + 2) return true;
    const R = mapa.rio?.puntos;
    if (R) for (let i = 1; i < R.length; i++) if (x >= R[i - 1][0] - 0.5 && x <= R[i][0] + 0.5) { const k = clamp((x - R[i - 1][0]) / (R[i][0] - R[i - 1][0]), 0, 1); if (Math.abs(z - R[i - 1][1] - (R[i][1] - R[i - 1][1]) * k) < mapa.rio.ancho + 1.6) return true; }
    return false;
  };
  const empedrado = (x, z) => mapa.zonas.some((q) => (mapa.clave === 'aldea' ? ['plaza', 'callejon'].includes(q.clave) : q.segura) && Math.hypot(q.x - x, q.z - z) < q.r + 0.6);
  const cabe = (x, z, aire = 0.35) => Math.abs(x) < mapa.lado.x && Math.abs(z) < mapa.lado.z && !enAgua(x, z) && !empedrado(x, z) && !quietos.some(([a, b, m]) => Math.hypot(a - x, b - z) < m)
    && !mapa.decor.some((o) => {
      if (o.tipo === 'matadeflor' || o.tipo === 'pasto') return false;
      if (o.caja) return Math.max(Math.abs(o.x - x) - o.caja[0], Math.abs(o.z - z) - o.caja[1]) < aire;
      if (o.w && o.d) return Math.max(Math.abs(o.x - x) - o.w / 2, Math.abs(o.z - z) - o.d / 2) < aire;
      return Math.hypot(o.x - x, o.z - z) < (o.r || 0.4) + aire;
    });

  // Dónde va cada pieza.
  const sitios = {}, pon = (tipo, x, z, giro, tam = 1) => { (sitios[tipo] ||= []).push([x, z, giro, tam]); }, cuerdas = [];
  let turno = 0;
  mapa.caminos.forEach((cam, nc) => {
    const ultimo = { '-1': null, 1: null };
    for (let i = 1; i < cam.length; i++) {
      const [ax, bz] = cam[i - 1], [cx, cz] = cam[i], largo = Math.hypot(cx - ax, cz - bz), ux = (cx - ax) / largo, uz = (cz - bz) / largo, giro = Math.atan2(ux, uz);
      for (let l = E.cada / 2; l < largo; l += E.cada) for (const lado of [-1, 1]) {
        const x = ax + ux * l + uz * lado * E.medio, z = bz + uz * l - ux * lado * E.medio, tipo = E.turno[turno++ % E.turno.length];
        if (alCamino(x, z) < E.medio - 0.12 || !cabe(x, z)) { ultimo[lado] = null; continue; }
        // Del lado de la cámara no va nada alto: taparía a Matías.
        const alta = tipo === 'frasco' || tipo === 'antorcha';
        pon(alta && uz * lado === 0 && ux * lado < 0 ? E.turno[0] : tipo, x + (az() - 0.5) * 0.15, z + (az() - 0.5) * 0.15, tipo === 'poste' || alta || tipo === 'calaverita' ? 0 : az() * TAU, 0.9 + az() * 0.3);
        if (tipo === 'poste') { const p = sitios.poste?.at(-1); if (p && ultimo[lado] && Math.hypot(p[0] - ultimo[lado][0], p[1] - ultimo[lado][1]) < 3.6) cuerdas.push([ultimo[lado], p]); ultimo[lado] = p; } else ultimo[lado] = null;
      }
      if (E.piso && (E.soloPiso === undefined || E.soloPiso === nc)) {
        const paso = E.piso === 'tablon' ? 0.52 : 1.05;
        for (let l = paso / 2, k = 0; l < largo; l += paso, k++) {
          const corre = E.piso === 'losa' ? (k % 2 ? 0.42 : -0.42) + (az() - 0.5) * 0.25 : 0, x = ax + ux * l + uz * corre, z = bz + uz * l - ux * corre;
          if (enAgua(x, z) || empedrado(x, z) || Math.abs(z) > mapa.lado.z || quietos.slice(0, mapa.pasajes.length).some(([a, b]) => Math.hypot(a - x, b - z) < 2) || (E.piso === 'losa' && sitios.losa?.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.85))) continue;
          pon(E.piso, x, z, E.piso === 'losa' ? az() * TAU : giro + (az() - 0.5) * 0.06, E.piso === 'losa' ? 0.8 + az() * 0.35 : 1);
        }
      }
    }
  });

  // Cada adorno se arma una vez y se repite.
  const repetidas = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), arriba = new THREE.Vector3(0, 1, 0);
  for (const [tipo, lista] of Object.entries(sitios)) {
    const molde = new THREE.Group();
    ADORNOS[tipo](molde, azarOrilla(5));
    for (const m of fusionar(molde).children) {
      const I = new THREE.InstancedMesh(m.geometry, m.material, lista.length);
      I.castShadow = m.castShadow; I.receiveShadow = m.receiveShadow; I.frustumCulled = false;
      const base = lista.map(([x, z, g, t]) => M.compose(new THREE.Vector3(x, 0, z), Q.setFromAxisAngle(arriba, g), new THREE.Vector3(t, t, t)).toArray());
      base.forEach((b, i) => I.setMatrixAt(i, M.fromArray(b)));
      raiz.add(I);
      repetidas.push({ I, base });
      propias.push(m.geometry, I);
    }
  }
  if (cuerdas.length) {
    const g = new THREE.Group();
    for (const [a, b] of cuerdas) {
      const A = new THREE.Vector3(a[0], 0.55, a[1]), B = new THREE.Vector3(b[0], 0.55, b[1]), C = A.clone().lerp(B, 0.5).setY(0.18);
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, C, B), 8, 0.03, 4), tintaOrilla('#e9cf98'));
      m.castShadow = true; g.add(m);
    }
    for (const m of fusionar(g).children) { raiz.add(m); propias.push(m.geometry); }
    g.traverse((n) => n.geometry?.dispose());
  }

  // Letreros en los cruces.
  const letreros = [];
  for (const c of crucesDe(mapa)) {
    const lugar = [[2.3, -2], [-2.3, -2], [2.6, 2], [-2.6, 2], [3, -3], [-3, -3], [0, -3], [3.6, 0], [-3.6, 0]].map(([a, b]) => [c.x + a, c.z + b]).find(([x, z]) => alCamino(x, z) > 1.7 && cabe(x, z, 0.7));
    if (!lugar) continue;
    const m = crearLetrero(c.destinos, E.madera);
    m.position.set(lugar[0], 0, lugar[1]);
    raiz.add(m); letreros.push(m);
  }

  // Aire: sombras de nubes que pasan, o rayos que se cuelan entre las copas.
  const nubes = [], rayos = [];
  let texAire = null, matAire = null, geoAire = null;
  if (E.aire === 'nubes') {
    texAire = lienzoTextura(128, 128, (c) => { const a = azarOrilla(9); for (let i = 0; i < 22; i++) { const x = 64 + (a() - 0.5) * 62, y = 64 + (a() - 0.5) * 34, r = 14 + a() * 18, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,0.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); } });
    matAire = new THREE.MeshBasicMaterial({ map: texAire, color: E.tono, transparent: true, opacity: 0.3, depthWrite: false, fog: false });
    geoAire = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(geoAire, matAire); m.scale.set(20 + az() * 10, 1, 13 + az() * 6); m.position.set((az() - 0.5) * 80, 0.09, (i / 6 - 0.5) * 74); m.renderOrder = 1; raiz.add(m); nubes.push(m); }
  } else {
    texAire = lienzoTextura(64, 128, (c) => { for (let x = 0; x < 64; x++) { const k = Math.sin((x / 63) * Math.PI) ** 1.6 * (0.65 + 0.35 * Math.sin(x * 0.55)), g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.35, `rgba(255,255,255,${k})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x, 0, 1, 128); } });
    geoAire = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    const centros = [...mapa.zonas.filter((q) => !q.segura).map((q) => [q.x, q.z]), ...mapa.caminos.slice(0, 5).map((c) => { const a = c[1], b = c[2] || c[0]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; })];
    for (const [x, z] of centros) for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(geoAire, new THREE.MeshBasicMaterial({ map: texAire, color: E.tono, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      m.position.set(x + (az() - 0.5) * 9, 0, z - 1 + (az() - 0.5) * 6);
      m.scale.set(1.7 + az() * 1.5, 8.5, 1); m.rotation.set(-0.35, 0, 0.42 + az() * 0.1); m.renderOrder = 5;
      m.userData.fase = az() * TAU;
      raiz.add(m); rayos.push(m); propias.push(m.material);
    }
  }

  return {
    raiz,
    avanzar(t, x, z, calma) {
      const pasa = calma ? 0 : t;
      nubes.forEach((m, i) => { m.position.x = ((i * 17 + pasa * (0.7 + i * 0.05)) % 96) - 48; });
      for (const m of rayos) { m.visible = Math.abs(m.position.x - x) < 24 && Math.abs(m.position.z - z) < 26; if (m.visible) m.material.opacity = 0.17 + Math.sin(t * 0.6 + m.userData.fase) * 0.07; }
    },
    recortar(x, z, medio) {
      for (const { I, base } of repetidas) {
        let k = 0;
        for (const b of base) if (Math.abs(b[12] - x) < medio && b[14] - z > -38 && b[14] - z < 20) { I.instanceMatrix.array.set(b, k * 16); k++; }
        I.count = k; I.visible = k > 0; I.instanceMatrix.needsUpdate = true;
      }
    },
    soltar() { for (const x of [...propias, texAire, matAire, geoAire]) x?.dispose(); for (const l of letreros) { l.userData.soltar(); l.children.forEach((m) => m.geometry?.dispose()); } },
  };
}
