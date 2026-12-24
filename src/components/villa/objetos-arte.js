/**
 * Lo que se recoge en el mundo abierto: ovillos, panales, caracolas, retratos,
 * plumas doradas… Cada objeto brilla lo justo para verse desde lejos.
 */

import * as THREE from 'three';
import { TAU } from './datos.js';
import { GEO, pieza, plano, toon, crearHalo, fusionar, lienzoTextura } from './modelos.js';
import { hongoLindo, crearBoton } from './pueblo-arte.js';

let texPataObjeto = null, texPantufla = null;
const dibujoPata = () => (texPataObjeto ||= lienzoTextura(128, 128, (c) => {
  c.fillStyle = '#ffffff';
  c.beginPath(); c.ellipse(64, 82, 26, 22, 0, 0, TAU); c.fill();
  for (const [x, y] of [[30, 50], [50, 30], [78, 30], [98, 50]]) { c.beginPath(); c.ellipse(x, y, 11, 14, 0, 0, TAU); c.fill(); }
}));
const dibujoPantufla = () => (texPantufla ||= lienzoTextura(128, 128, (c) => {
  c.fillStyle = '#ffffff';
  for (const [x, y] of [[40, 74], [88, 50]]) { c.beginPath(); c.ellipse(x, y - 16, 16, 22, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x, y + 22, 13, 13, 0, 0, TAU); c.fill(); }
}));

const FORMAS_OBJETO = {
  ovillo(g, o) {
    const b = new THREE.Group();
    pieza(b, GEO.esfera(), toon(o.color, { brillo: 0.35, emisivo: o.color }), { p: [0, 0.6, 0], s: 0.34, borde: 0.03 });
    const hilo = toon(`#${new THREE.Color(o.color).lerp(new THREE.Color('#ffffff'), 0.55).getHexString()}`, { brillo: 0.3 });
    for (let k = 0; k < 6; k++) pieza(b, GEO.toroFino(), hilo, { p: [0, 0.6, 0], s: [0.345, 0.345, 0.5], r: [k * 0.8, k * 1.25, 0], borde: 0, sombra: false });
    g.add(b);
  },
  hongo(g) { const h = hongoLindo(1, () => 0.3); h.scale.setScalar(1.6); g.add(h); },
  bellota(g) {
    const oro = toon('#f0b13a', { brillo: 0.5, emisivo: '#a8600c' }), gorro = toon('#7a4a24'), b = new THREE.Group();
    pieza(b, GEO.esfera(), oro, { p: [0, 0.5, 0], s: [0.27, 0.34, 0.27], borde: 0.03 });
    pieza(b, GEO.cono(), oro, { p: [0, 0.14, 0], s: [0.09, 0.14, 0.09], r: [Math.PI, 0, 0], borde: 0 });
    pieza(b, GEO.esfera(), gorro, { p: [0, 0.7, 0], s: [0.32, 0.18, 0.32], borde: 0.03 });
    pieza(b, GEO.cilindro(), gorro, { p: [0.03, 0.92, 0], s: [0.045, 0.2, 0.045], r: [0, 0, -0.25], borde: 0.015 });
    g.add(b);
  },
  panal(g) {
    const b = new THREE.Group(), miel = toon('#ffb52e', { brillo: 0.45, emisivo: '#a85a00' }), hueco = toon('#c8780c');
    for (const [x, y] of [[0, 0], [0.26, 0.15], [-0.26, 0.15], [0.26, -0.15], [-0.26, -0.15], [0, 0.3], [0, -0.3]]) {
      pieza(b, new THREE.CylinderGeometry(1, 1, 1, 6), miel, { p: [x, 0.62 + y, 0], s: [0.165, 0.2, 0.165], r: [Math.PI / 2, 0, 0], borde: 0.02 });
      pieza(b, new THREE.CylinderGeometry(1, 1, 1, 6), hueco, { p: [x, 0.62 + y, 0], s: [0.1, 0.212, 0.1], r: [Math.PI / 2, 0, 0], borde: 0, sombra: false });
    }
    pieza(b, GEO.esfera(), miel, { p: [0.12, 0.12, 0.02], s: [0.05, 0.12, 0.05], borde: 0.012 });
    g.add(b);
  },
  luciernaga(g) {
    const b = new THREE.Group();
    pieza(b, GEO.esfera(), toon('#eaff7a', { brillo: 1.6, emisivo: '#d8ff3a' }), { p: [0, 0.8, -0.1], s: [0.15, 0.15, 0.2], borde: 0 });
    pieza(b, GEO.esfera(), toon('#4a3a2c'), { p: [0, 0.83, 0.13], s: [0.1, 0.1, 0.12], borde: 0.015 });
    for (const l of [-1, 1]) pieza(b, GEO.esfera(), plano('#f4ffe0', 0.7), { p: [l * 0.2, 0.96, 0], s: [0.2, 0.02, 0.1], r: [0, l * 0.4, l * 0.5], borde: 0, sombra: false });
    g.add(b);
  },
  caracola(g, o) {
    const b = new THREE.Group(), m = toon('#ffc4ae', { brillo: 0.25 }), m2 = toon('#ff8f7a', { brillo: 0.25 });
    for (let i = 0; i < 7; i++) { const a = i * 0.95, r = 0.2 * (1 - i / 9); pieza(b, GEO.esfera(), i % 2 ? m2 : m, { p: [Math.cos(a) * r * 0.5, 0.36 + i * 0.09, Math.sin(a) * r * 0.5], s: [r * 1.5, r * 1.05, r * 1.5], borde: 0.018 }); }
    pieza(b, GEO.cono(), m, { p: [0, 1.02, 0], s: [0.05, 0.16, 0.05], borde: 0.01 });
    pieza(b, GEO.esfera(), toon('#fff0e4'), { p: [0.14, 0.32, 0.16], s: [0.17, 0.12, 0.12], r: [0, 0.6, 0.3], borde: 0.014 });
    b.rotation.z = 0.35;
    g.add(b); void o;
  },
  botella(g) {
    const b = new THREE.Group();
    pieza(b, GEO.cilindro(), toon('#5fd6b4', { brillo: 0.4, transparente: true }), { p: [0, 0.5, 0], s: [0.17, 0.5, 0.17], borde: 0.02 });
    pieza(b, GEO.cilindro(), toon('#fff3d6', { brillo: 0.3 }), { p: [0, 0.48, 0], s: [0.09, 0.38, 0.09], borde: 0 });
    pieza(b, GEO.cilindro(), toon('#5fd6b4', { brillo: 0.4 }), { p: [0, 0.83, 0], s: [0.07, 0.2, 0.07], borde: 0.014 });
    pieza(b, GEO.cilindro(), toon('#b0793e'), { p: [0, 0.97, 0], s: [0.062, 0.12, 0.062], borde: 0.012 });
    b.rotation.z = -0.35;
    g.add(b);
  },
  perla(g) { const b = new THREE.Group(); pieza(b, GEO.esfera(), toon('#fff6fb', { brillo: 1.1, emisivo: '#ffdcee' }), { p: [0, 0.6, 0], s: 0.27, borde: 0.02 }); pieza(b, GEO.toroFino(), toon('#bff4ff', { brillo: 1 }), { p: [0, 0.6, 0], s: 0.4, r: [1.2, 0.3, 0], borde: 0, sombra: false }); g.add(b); },
  retrato(g) {
    const b = new THREE.Group(), oro = toon('#e0a53a', { brillo: 0.35 });
    pieza(b, GEO.caja(), oro, { p: [0, 0.66, 0], s: [0.56, 0.7, 0.07], borde: 0.022 });
    pieza(b, GEO.caja(), toon('#f6e4c2', { brillo: 0.25 }), { p: [0, 0.66, 0.03], s: [0.42, 0.55, 0.05], borde: 0, sombra: false });
    pieza(b, GEO.esfera(), plano('#4b3a44'), { p: [0, 0.74, 0.06], s: [0.1, 0.12, 0.02], borde: 0, sombra: false });
    pieza(b, GEO.esfera(), plano('#4b3a44'), { p: [0, 0.5, 0.06], s: [0.16, 0.12, 0.02], borde: 0, sombra: false });
    b.rotation.x = -0.2;
    g.add(b);
  },
  ojo(g) { const b = crearBoton(3); b.scale.setScalar(2); b.position.y = 0.8; const c = new THREE.Group(); c.add(b); g.add(c); },
  Pluma(g) {
    const b = new THREE.Group(), oro = toon('#ffd04a', { brillo: 0.6, emisivo: '#b06a00' });
    for (let i = 0; i < 6; i++) for (const l of [-1, 1]) pieza(b, GEO.esfera(), oro, { p: [l * 0.075, i * 0.085, 0], s: [0.1 * (1 - i * 0.1), 0.045, 0.02], r: [0, 0, l * 0.75], borde: 0.01 });
    pieza(b, GEO.cilindro(), toon('#fff3cf'), { p: [0, 0.14, 0], s: [0.014, 0.75, 0.014], borde: 0.006 });
    b.rotation.z = -0.5; g.add(b);
  },
  Estrella(g) {
    const b = new THREE.Group(), m = toon('#ff8a4c', { brillo: 0.45, emisivo: '#a63a10' });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + Math.PI / 2; pieza(b, GEO.cono(), m, { p: [Math.cos(a) * 0.17, Math.sin(a) * 0.17 + 0.1, 0], s: [0.1, 0.28, 0.07], r: [0, 0, a - Math.PI / 2], borde: 0.014 }); }
    pieza(b, GEO.esfera(), m, { p: [0, 0.1, 0], s: [0.15, 0.15, 0.08], borde: 0.012 });
    for (let i = 0; i < 6; i++) pieza(b, GEO.esferaBaja(), toon('#fff0d0'), { p: [Math.cos(i) * 0.09, 0.1 + Math.sin(i) * 0.09, 0.075], s: 0.02, borde: 0, sombra: false });
    g.add(b);
  },
  Vela(g) {
    const b = new THREE.Group();
    pieza(b, GEO.cilindro(), toon('#fff1d6', { brillo: 0.3 }), { p: [0, 0.08, 0], s: [0.1, 0.36, 0.1], borde: 0.014 });
    pieza(b, GEO.esfera(), toon('#ffb52e', { brillo: 2, emisivo: '#ff8a1a' }), { p: [0, 0.37, 0], s: [0.055, 0.11, 0.055], borde: 0, sombra: false });
    g.add(b);
  },
};

/** Objeto de misión. `userData.plana`: pintado en el suelo, no gira. */
export function crearObjetoMision(o) {
  const g = new THREE.Group(), pata = o.tipo === 'huella', suelo = pata || o.tipo === 'pantufla';
  const luz = pata ? '#c05cff' : o.color && o.tipo !== 'ovillo' ? o.color : '#ffe9a8';
  if (suelo) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: pata ? dibujoPata() : dibujoPantufla(), color: pata ? '#c05cff' : '#ffd98a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.set(-Math.PI / 2, 0, o.rot || 0);
    m.position.y = 0.07;
    g.add(m);
    g.userData.plana = true;
  } else FORMAS_OBJETO[o.tipo](g, o);
  const halo = crearHalo(luz, 0.5);
  halo.position.y = 0.6;
  // Columna de luz: se ve desde lejos.
  const rayo = new THREE.Mesh(GEO.cilindro(), new THREE.MeshBasicMaterial({ color: luz, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending }));
  rayo.scale.set(0.35, 6, 0.35);
  rayo.position.y = 3;
  g.add(halo, rayo);
  g.position.set(o.x, 0, o.z);
  g.userData.luz = luz;
  return g;
}

/** El tesoro escondido de cada tierra: botón, pluma, estrella o vela. */
export function crearTesoro(cual, id) {
  if (cual === 'Botón') { const b = crearBoton(id); b.scale.setScalar(1.25); return b; }
  const g = new THREE.Group();
  FORMAS_OBJETO[cual](g);
  const o = fusionar(g);
  o.scale.setScalar(1.35);
  return o;
}
