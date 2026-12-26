/**
 * Los enemigos con cuerpo propio (cuervo, nudo, jefes 2 a 7) y las cosas de la
 * sala con las que se juega: barreras, redes, luces por encender y el círculo
 * de un amigo.
 *
 * Cada modelo trae `userData.anima(dato, t, dt)`: la escena la llama en cada
 * cuadro con el estado del motor. Aquí no se decide nada del juego.
 */

import * as THREE from 'three';
import { ARENA, TAU, clamp, semilla } from './datos.js';
import { GEO, toon, pieza, eje, fusionar } from './modelos.js';
import { charcoDeLuz } from './plaza.js';
import { crearVelo } from './pueblo-natura.js';

const v3 = (a) => new THREE.Vector3(...a);
/** Materiales propios de un modelo: así solo él destella cuando le pegan. */
function paleta() {
  const mats = [];
  const usar = (c, brillo = 0) => { const m = toon(c, brillo ? { brillo, emisivo: c } : {}); mats.push(m); return m; };
  return { mats, usar };
}
function vara(padre, a, b, r, mat, borde = 0.022) {
  const A = v3(a), d = v3(b).sub(A), m = pieza(padre, GEO.cilindroBajo(), mat, { p: A.clone().addScaledVector(d, 0.5).toArray(), s: [r, d.length(), r], borde });
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
}
function brazoRaiz(padre, puntos, r0, r1, mat, n = 6) {
  const c = new THREE.CatmullRomCurve3(puntos.map(v3));
  for (let i = 0; i < n; i++) {
    const r = r0 + (r1 - r0) * (i / n), a = c.getPoint(i / n), b = c.getPoint((i + 1) / n);
    vara(padre, a.toArray(), b.toArray(), r, mat, 0.03);
    pieza(padre, GEO.esferaBaja(), mat, { p: b.toArray(), s: r * 0.96, borde: 0.03 });
  }
}
/** Deja quieto y ligero lo que no se mueve dentro de `padre`. */
function apretar(padre) {
  const lote = new THREE.Group();
  lote.add(...padre.children.filter((n) => n.isMesh && !n.userData.suelta));
  if (lote.children.length > 1) padre.add(...fusionar(lote, { unaSombra: true }).children); else padre.add(...lote.children);
}
/** Ojo de monstruo: hueco oscuro, brasa y ceja. `k` 0 cerrado … 1 abierto. */
function ojoMonstruo(padre, p, tam, color, P) {
  const o = eje(padre, p);
  pieza(o, GEO.esfera(), P.usar('#160d1c'), { s: [tam, tam * 1.1, tam * 0.4], borde: 0.02, sombra: false });
  const luz = eje(o, [0, 0, tam * 0.32]);
  pieza(luz, GEO.esfera(), P.usar(color, 1.7), { s: [tam * 0.62, tam * 0.7, tam * 0.2], borde: 0, sombra: false });
  pieza(luz, GEO.esferaBaja(), P.usar('#1a0f22'), { p: [0, 0, tam * 0.17], s: [tam * 0.15, tam * 0.5, tam * 0.1], borde: 0, sombra: false });
  pieza(luz, GEO.esferaBaja(), P.usar('#ffffff', 1), { p: [-tam * 0.2, tam * 0.28, tam * 0.2], s: tam * 0.1, borde: 0, sombra: false });
  o.userData.luz = luz;
  return o;
}
const cerrar = (raiz, P, anima, alto) => {
  raiz.userData = { ...raiz.userData, mats: P.mats, anima, alto, partes: { hilos: [], extra: {} } };
  return raiz;
};
const vara01 = (x) => Math.sin(clamp(x, 0, 1) * Math.PI * 0.5);

// ───────────────────────────── Enemigos ─────────────────────────────────────

/** Cuervo de la bruja: vuela con las alas abiertas y se lanza en picada. */
function crearCuervo() {
  const raiz = new THREE.Group(), P = paleta(), c = eje(raiz, [0, 1.5, 0]);
  const pluma = P.usar('#2c2546'), clara = P.usar('#463a6c'), punta = P.usar('#6e54a8');
  pieza(c, GEO.esfera(), pluma, { s: [0.27, 0.25, 0.42], borde: 0.03 });
  pieza(c, GEO.esfera(), clara, { p: [0, -0.07, 0.12], s: [0.21, 0.19, 0.28], borde: 0 });
  for (let i = -1; i <= 1; i++) pieza(c, GEO.conoBajo(), i ? pluma : clara, { p: [i * 0.12, 0.02, -0.55], s: [0.09, 0.45, 0.035], r: [-Math.PI / 2, 0, i * 0.3], borde: 0.018 });
  const cab = eje(c, [0, 0.17, 0.36]);
  pieza(cab, GEO.esfera(), pluma, { s: [0.21, 0.2, 0.2], borde: 0.025 });
  for (let i = 0; i < 4; i++) pieza(cab, GEO.conoBajo(), punta, { p: [(i - 1.5) * 0.06, 0.2, -0.06], s: [0.035, 0.17, 0.03], r: [-0.6, 0, -(i - 1.5) * 0.25], borde: 0.01 });
  pieza(cab, GEO.cono(), P.usar('#f0b040'), { p: [0, -0.03, 0.27], s: [0.075, 0.26, 0.06], r: [Math.PI / 2 + 0.2, 0, 0], borde: 0.016 });
  for (const l of [-1, 1]) { pieza(cab, GEO.esferaBaja(), P.usar('#d9ff6a', 1.6), { p: [l * 0.12, 0.05, 0.13], s: [0.055, 0.065, 0.05], borde: 0.012, sombra: false }); pieza(cab, GEO.esferaBaja(), P.usar('#160d1c'), { p: [l * 0.135, 0.05, 0.175], s: [0.015, 0.04, 0.015], borde: 0, sombra: false }); }
  // Bufanda púrpura: también a él lo tiene amarrado el hechizo.
  pieza(c, GEO.toro(), P.usar('#a94df0', 0.5), { p: [0, 0.08, 0.26], s: [0.19, 0.19, 0.24], r: [0.4, 0, 0], borde: 0.012 });
  apretar(c); apretar(cab);
  const alas = [-1, 1].map((l) => {
    const a = eje(c, [l * 0.2, 0.1, 0.04]), b = eje(a, [l * 0.5, 0, 0]);
    pieza(a, GEO.esferaBaja(), clara, { p: [l * 0.27, 0, 0], s: [0.32, 0.05, 0.2], borde: 0.02 });
    for (let i = 0; i < 3; i++) pieza(a, GEO.conoBajo(), pluma, { p: [l * (0.12 + i * 0.17), -0.01, -0.24], s: [0.085, 0.36, 0.022], r: [-Math.PI / 2, 0, 0], borde: 0.015 });
    for (let i = 0; i < 4; i++) pieza(b, GEO.conoBajo(), i % 2 ? pluma : punta, { p: [l * (0.1 + i * 0.12), 0, -0.2 + i * 0.07], s: [0.075, 0.44 - i * 0.03, 0.02], r: [-Math.PI / 2, 0, l * i * 0.33], borde: 0.015 });
    apretar(a); apretar(b);
    return { a, b, l };
  });
  return cerrar(raiz, P, (g, t) => {
    const f = g.vuelo?.fase, pica = f === 'picada', apunta = f === 'apunta';
    const bate = Math.sin(t * (apunta ? 20 : 9) + g.id);
    c.position.y += ((pica ? 0.62 : apunta ? 1.9 : 1.5 + Math.sin(t * 2.4 + g.id) * 0.14) - c.position.y) * 0.25;
    c.rotation.x = pica ? 0.5 : apunta ? -0.5 : 0.06;
    c.rotation.z = Math.sin(t * 1.7 + g.id) * 0.12;
    for (const { a, b, l } of alas) { a.rotation.z = l * (pica ? 0.35 : bate * 0.65 + 0.12); a.rotation.y = l * (pica ? 1.05 : 0); b.rotation.z = l * (pica ? 0 : bate * 0.5 - 0.15); }
    cab.rotation.x = -c.rotation.x * 0.8;
  }, 2.3);
}

/** Nudo de estambre: late, y tiembla cuando va a soltar un gato. */
function crearNudo() {
  const raiz = new THREE.Group(), P = paleta(), c = eje(raiz, [0, 0.78, 0]), base = eje(raiz), az = semilla(31);
  const h = [P.usar('#8a35d8', 0.35), P.usar('#b870ff', 0.55), P.usar('#6420ae', 0.25)];
  pieza(c, GEO.esfera(), h[2], { s: 0.6, borde: 0.045 });
  for (let i = 0; i < 9; i++) pieza(c, GEO.toro(), h[i % 3], { s: [0.5 + az() * 0.14, 0.5 + az() * 0.14, 0.5], r: [az() * 3, az() * 3, 0], borde: 0.022 });
  const luz = pieza(c, GEO.octa(), P.usar('#ffe0ff', 1.8), { p: [0, 0.18, 0.62], s: [0.13, 0.18, 0.09], borde: 0.015, sombra: false }); luz.userData.suelta = true;
  // Hebras tensas que lo amarran al piso.
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; brazoRaiz(base, [[Math.cos(a) * 0.35, 0.65, Math.sin(a) * 0.35], [Math.cos(a) * 0.85, 0.32, Math.sin(a) * 0.85], [Math.cos(a + 0.15) * 1.25, 0.02, Math.sin(a + 0.15) * 1.25]], 0.085, 0.045, h[i % 3], 4); }
  apretar(c); apretar(base);
  return cerrar(raiz, P, (g, t) => {
    const s = 1 + Math.sin(t * 3.2 + g.id) * 0.045 + clamp(g.aplaste.v * -0.03, -0.2, 0.3), dano = 1 - g.hp / g.hpMax;
    c.scale.set(s, 2 - s, s); c.rotation.y = t * 0.5; c.rotation.z = Math.sin(t * 26) * 0.05 * (dano + g.golpe);
    base.scale.y = 1 + Math.sin(t * 3.2 + g.id) * 0.06;
    luz.scale.setScalar(0.13 * (1.1 + Math.sin(t * 6) * 0.3 + dano));
  }, 1.9);
}

// ───────────────────────────── Jefes ────────────────────────────────────────

/** La Rama Espinosa: un árbol viejo amarrado, con cara, garras y copa de otoño. */
function crearRama() {
  const raiz = new THREE.Group(), P = paleta(), c = eje(raiz), az = semilla(77);
  const mad = [P.usar('#6a4a3a'), P.usar('#7d5a45'), P.usar('#543a30')], hoja = [P.usar('#3f7f55'), P.usar('#5fa35a'), P.usar('#2f6450')], hilo = P.usar('#a94df0', 0.8), esp = P.usar('#e8d6b8');
  brazoRaiz(c, [[0, -0.2, 0], [0.1, 1.2, 0], [-0.08, 2.4, 0]], 1.12, 0.85, mad[0], 5);
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; vara(c, [Math.cos(a) * 1.05, 0.1, Math.sin(a) * 1.05], [Math.cos(a) * 0.86, 2.5, Math.sin(a) * 0.86], 0.15, mad[i % 3]); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; brazoRaiz(c, [[Math.cos(a) * 0.8, 0.5, Math.sin(a) * 0.8], [Math.cos(a) * 1.6, 0.35, Math.sin(a) * 1.6], [Math.cos(a) * 2.3, -0.1, Math.sin(a) * 2.3]], 0.32, 0.12, mad[i % 3], 4); }
  // Boca torcida con dientes de astilla.
  pieza(c, GEO.esfera(), P.usar('#1b0f1a'), { p: [0, 1.05, 1.02], s: [0.55, 0.24, 0.16], borde: 0.035, sombra: false });
  for (let i = 0; i < 6; i++) pieza(c, GEO.conoBajo(), esp, { p: [-0.42 + i * 0.17, 1.05 + (i % 2 ? 0.13 : -0.13), 1.13], s: [0.06, 0.2, 0.05], r: [i % 2 ? Math.PI : 0, 0, 0], borde: 0.012, sombra: false });
  pieza(c, GEO.cono(), mad[1], { p: [0, 1.48, 1.2], s: [0.17, 0.6, 0.17], r: [1.3, 0, 0.1], borde: 0.03 });
  apretar(c);
  const ojos = [-1, 1].map((l) => ojoMonstruo(c, [l * 0.44, 1.75, 0.94], 0.27, '#d6ff5a', P));
  const cejas = [-1, 1].map((l) => { const e = eje(c, [l * 0.46, 2.12, 1.05]); pieza(e, GEO.capsula(), mad[2], { s: [0.1, 0.2, 0.1], r: [0, 0, Math.PI / 2], borde: 0.02 }); return e; });
  const copa = eje(c, [0, 2.7, 0]);
  for (let i = 0; i < 46; i++) { const a = i * 2.4, k = i / 46, r = Math.sin(0.35 + k * 2.3) * 1.65; pieza(copa, GEO.ico(), hoja[i % 3], { p: [Math.cos(a) * r, k * 2.1 - 0.1, Math.sin(a) * r], s: [0.5 + az() * 0.2, 0.34, 0.5], r: [az() * 3, az() * 3, 0], borde: 0.03 }); }
  for (let i = 0; i < 6; i++) { const r = 2.08 - Math.abs(i - 2) * 0.2; pieza(copa, GEO.toroFino(), hilo, { p: [0, 0.2 + i * 0.36, 0], s: [r, r, 0.8], r: [Math.PI / 2 + (az() - 0.5) * 0.5, (az() - 0.5) * 0.5, 0], borde: 0.012 }); }
  apretar(copa);
  const brazos = [-1, 1].map((l) => {
    const b = eje(c, [l * 0.85, 2.05, 0.1]);
    brazoRaiz(b, [[0, 0, 0], [l * 0.9, 0.55, 0.1], [l * 1.6, 0.35, 0.4], [l * 1.95, -0.25, 0.8]], 0.34, 0.2, mad[1], 6);
    for (let k = 0; k < 4; k++) vara(b, [l * 1.95, -0.25, 0.8], [l * (1.65 + k * 0.24), -0.85 - (k % 2) * 0.12, 1.2], 0.08, mad[k % 3]);
    for (let k = 0; k < 4; k++) pieza(b, GEO.ico(), hoja[k % 3], { p: [l * (0.7 + k * 0.25), 0.75 - k * 0.09, 0.1], s: [0.34, 0.24, 0.34], borde: 0.025 });
    for (let k = 0; k < 3; k++) pieza(b, GEO.conoBajo(), esp, { p: [l * (0.6 + k * 0.4), 0.25, 0.35], s: [0.07, 0.3, 0.07], r: [1.2, 0, 0], borde: 0.015 });
    apretar(b);
    return { b, l };
  });
  return cerrar(raiz, P, (g, t, dt) => {
    const J = g.jefe || {}, cansada = J.fase === 'cansada', k = (raiz.userData.k = (raiz.userData.k || 0) + ((cansada ? 1 : 0) - (raiz.userData.k || 0)) * Math.min(1, dt * 6));
    c.scale.set(1 + g.aplaste.v * -0.012, 1 + Math.sin(t * 1.8) * 0.015 + g.aplaste.v * 0.012, 1);
    c.rotation.x = k * 0.16 + g.cargando * -0.1; c.rotation.z = Math.sin(t * 1.2) * 0.025 * (1 + k * 2);
    copa.rotation.y = Math.sin(t * 0.8) * 0.08; copa.rotation.z = Math.sin(t * (J.fase === 'hojas' ? 17 : 1.6)) * (J.fase === 'hojas' ? 0.09 : 0.03);
    for (const { b, l } of brazos) { b.rotation.z = l * (Math.sin(t * 1.5 + l) * 0.08 + g.cargando * 1.05 - k * 0.65); b.rotation.x = -g.cargando * 0.5 + k * 0.25; }
    for (const o of ojos) { o.userData.luz.scale.y = cansada ? 0.25 + Math.abs(Math.sin(t * 2)) * 0.12 : t % 3.4 < 0.12 ? 0.1 : 1; }
    cejas.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (cansada ? -0.45 : 0.4 + g.cargando * 0.2); e.position.y = 2.12 + k * 0.1; });
  }, 5);
}

/** La Puerta de Raíces: portón redondo con cara de nudo; se abre cuando es débil. */
function crearPuertaJefe() {
  const raiz = new THREE.Group(), P = paleta(), c = eje(raiz);
  const mad = [P.usar('#6d4a34'), P.usar('#85604a'), P.usar('#573b2c')], pd = [P.usar('#b89c70'), P.usar('#cbb084')], hilo = P.usar('#a94df0', 0.7), oro = P.usar('#ffd36a', 1.1);
  for (let i = 0; i <= 16; i++) { const a = -0.35 + (i / 16) * (Math.PI + 0.7); pieza(c, GEO.caja(), pd[i % 2], { p: [Math.cos(a) * 2.25, 2 + Math.sin(a) * 2.25, -0.2], s: [0.75, 0.86, 0.9], r: [0, 0, a], borde: 0.04 }); }
  for (const l of [-1, 1]) for (let k = 0; k < 4; k++) brazoRaiz(c, [[l * (3.4 + k * 0.2), -0.2, 0.9 - k * 0.4], [l * 2.4, 1.1 + k * 0.5, 0.5], [l * (1.7 - k * 0.2), 3.2 + k * 0.32, 0.4], [-l * 0.4, 4.25 + k * 0.13, 0.35]], 0.34, 0.13, mad[k % 3], 8);
  pieza(c, GEO.disco(), P.usar('#fff0c0', 1.6), { p: [0, 1.95, -0.3], s: 1.95, borde: 0, sombra: false });
  apretar(c);
  const hojas = [-1, 1].map((l) => {
    const h = eje(c, [l * 1.85, 1.95, 0.12]);
    for (let i = 0; i < 4; i++) { const x = -l * (0.25 + i * 0.45), alto = 2 * Math.sqrt(Math.max(0.1, 1.86 ** 2 - (1.85 - Math.abs(x)) ** 2)); pieza(h, GEO.caja(), mad[(i + (l > 0 ? 1 : 0)) % 3], { p: [x, 0, 0], s: [0.45, alto, 0.24], borde: 0.028 }); }
    for (const y of [-0.8, 0.8]) pieza(h, GEO.caja(), pd[0], { p: [-l * 0.85, y, 0.15], s: [1.3, 0.16, 0.06], borde: 0.015 });
    pieza(h, GEO.esferaBaja(), mad[2], { p: [-l * 1.15, 0.35, 0.14], s: [0.42, 0.42, 0.12], borde: 0.03 });
    apretar(h);
    const o = ojoMonstruo(h, [-l * 1.15, 0.35, 0.26], 0.29, '#ffb03a', P);
    const boca = eje(h, [-l * 1.5, -0.62, 0.16]);
    pieza(boca, GEO.esfera(), P.usar('#1b0f1a'), { s: [0.38, 0.2, 0.06], borde: 0.025, sombra: false });
    for (let k = 0; k < 3; k++) pieza(boca, GEO.conoBajo(), pd[1], { p: [(k - 1) * 0.2, 0.12, 0.04], s: [0.06, 0.18, 0.04], r: [Math.PI, 0, 0], borde: 0.01, sombra: false });
    return { h, l, o };
  });
  const enredo = eje(c, [0, 1.95, 0.35]);
  for (let i = 0; i < 9; i++) { const a = i * 0.7; vara(enredo, [Math.cos(a) * 1.85, Math.sin(a) * 1.85, 0], [Math.cos(a + 2.6) * 1.85, Math.sin(a + 2.6) * 1.85, 0.1], 0.055, hilo, 0.012); }
  pieza(enredo, GEO.octa(), oro, { p: [0, 0, 0.16], s: [0.24, 0.32, 0.14], borde: 0.025 });
  apretar(enredo);
  return cerrar(raiz, P, (g, t, dt) => {
    const U = raiz.userData, abierto = g.jefe?.fase === 'abierto';
    U.k = (U.k || 0) + ((abierto ? 1 : 0) - (U.k || 0)) * Math.min(1, dt * 7);
    for (const { h, l, o } of hojas) { h.rotation.y = l * U.k * (0.75 + Math.sin(t * 9) * 0.04); o.userData.luz.scale.y = abierto ? 0.35 : t % 4 < 0.12 ? 0.1 : 1; }
    enredo.scale.setScalar(Math.max(0.001, 1 - U.k)); enredo.rotation.z = Math.sin(t * 0.7) * 0.12;
    c.position.x = Math.sin(t * 48) * (g.golpe * 0.05 + g.cargando * 0.04);
    c.scale.y = 1 + g.aplaste.v * 0.01;
  }, 5);
}

/** El Caldero: panzón, con cara de brasa y tapa; hierve y se destapa. */
function crearCalderoJefe() {
  const raiz = new THREE.Group(), P = paleta(), c = eje(raiz, [0, 0.35, 0]);
  const hie = [P.usar('#363246'), P.usar('#48435c'), P.usar('#282536')], oro = P.usar('#d9a441'), caldo = P.usar('#8cff6a', 1.4), hilo = P.usar('#a94df0', 0.7);
  pieza(c, GEO.esfera(), hie[0], { p: [0, 1.1, 0], s: [1.6, 1.25, 1.6], borde: 0.05 });
  pieza(c, GEO.toro(), hie[1], { p: [0, 2.05, 0], s: [1.28, 1.28, 0.95], r: [Math.PI / 2, 0, 0], borde: 0.035 });
  pieza(c, GEO.toroFino(), oro, { p: [0, 1.35, 0], s: [1.6, 1.6, 1.6], r: [Math.PI / 2, 0, 0], borde: 0.015 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; pieza(c, GEO.esferaBaja(), oro, { p: [Math.cos(a) * 1.58, 1.58, Math.sin(a) * 1.58], s: 0.075, borde: 0.012, sombra: false }); }
  for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.52; brazoRaiz(c, [[Math.cos(a) * 0.9, 0.35, Math.sin(a) * 0.9], [Math.cos(a) * 1.35, 0, Math.sin(a) * 1.35], [Math.cos(a) * 1.4, -0.33, Math.sin(a) * 1.4]], 0.23, 0.19, hie[2], 3); }
  for (const l of [-1, 1]) { pieza(c, GEO.toro(), oro, { p: [l * 1.68, 1.5, 0], s: [0.3, 0.36, 0.3], r: [0, 0.2 * l, 0], borde: 0.02 }); }
  // Boca con rejilla: adentro arde.
  pieza(c, GEO.esfera(), P.usar('#ff7a2a', 1.6), { p: [0, 0.72, 1.35], s: [0.66, 0.27, 0.24], borde: 0.04, sombra: false });
  for (let i = -2; i <= 2; i++) pieza(c, GEO.caja(), hie[2], { p: [i * 0.23, 0.72, 1.6 - Math.abs(i) * 0.035], s: [0.075, 0.52, 0.06], borde: 0.012, sombra: false });
  for (const [y, r, gx, gz] of [[0.42, 1.44, 0.16, 0.1], [1.72, 1.42, -0.1, 0.14], [1.86, 1.36, 0.08, -0.12]]) pieza(c, GEO.toroFino(), hilo, { p: [0, y, 0], s: [r, r, 0.8], r: [Math.PI / 2 + gx, gz, 0], borde: 0.012, sombra: false });
  apretar(c);
  const ojos = [-1, 1].map((l) => ojoMonstruo(c, [l * 0.58, 1.42, 1.4], 0.31, '#b6ff5a', P));
  const sopa = eje(c, [0, 2.08, 0]);
  pieza(sopa, GEO.disco(), caldo, { s: 1.2, r: [-Math.PI / 2, 0, 0], borde: 0, sombra: false });
  const burbujas = Array.from({ length: 7 }, (_, i) => { const b = pieza(sopa, GEO.esferaBaja(), caldo, { p: [Math.cos(i * 2.4) * 0.7, 0, Math.sin(i * 2.4) * 0.7], s: 0.2, borde: 0.015, sombra: false }); return b; });
  const tapa = eje(c, [0, 2.2, 0]);
  pieza(tapa, GEO.esfera(), hie[1], { s: [1.25, 0.36, 1.25], borde: 0.04 }); pieza(tapa, GEO.esfera(), oro, { p: [0, 0.45, 0], s: 0.18, borde: 0.025 }); pieza(tapa, GEO.toroFino(), oro, { s: [1.24, 1.24, 1.4], r: [Math.PI / 2, 0, 0], borde: 0 });
  apretar(tapa);
  // Cucharón que se menea.
  const cuchara = eje(c, [0.3, 2.1, -0.3]);
  vara(cuchara, [0, -0.2, 0], [0.7, 1.9, -0.4], 0.085, P.usar('#a5703f')); apretar(cuchara);
  return cerrar(raiz, P, (g, t, dt) => {
    const U = raiz.userData, abierto = g.jefe?.fase === 'abierto';
    U.k = (U.k || 0) + ((abierto ? 1 : 0) - (U.k || 0)) * Math.min(1, dt * 8);
    const hierve = 0.4 + g.cargando + U.k;
    c.scale.set(1 + Math.sin(t * 5) * 0.012 * hierve - g.aplaste.v * 0.01, 1 - Math.sin(t * 5) * 0.012 * hierve + g.aplaste.v * 0.01, 1 + Math.sin(t * 5) * 0.012 * hierve);
    c.rotation.z = Math.sin(t * (abierto ? 11 : 2)) * 0.02 * hierve;
    tapa.position.set(U.k * 1.15, 2.2 + Math.abs(Math.sin(t * 13)) * 0.09 * hierve * (1 - U.k) + U.k * 0.6, 0); tapa.rotation.z = -U.k * 1.15 + Math.sin(t * 17) * 0.03 * hierve;
    cuchara.rotation.y = t * 2.2;
    burbujas.forEach((b, i) => { const q = (t * (0.8 + i * 0.13) + i * 0.37) % 1; b.scale.setScalar(0.24 * Math.sin(q * Math.PI) * hierve + 0.001); b.position.y = q * 0.25; });
    for (const o of ojos) o.userData.luz.scale.y = abierto ? 0.3 + Math.abs(Math.sin(t * 9)) * 0.2 : t % 3.7 < 0.12 ? 0.1 : 1;
  }, 3.6);
}

/** El Espejo de la bruja: marco de oro con cuervos y un cristal con ojos. */
function crearEspejoJefe() {
  const raiz = new THREE.Group(), P = paleta(), c = eje(raiz, [0, 0.35, 0]);
  const oro = [P.usar('#d9a441'), P.usar('#f0c868'), P.usar('#a8742c')], hilo = P.usar('#a94df0', 0.7), noche = P.usar('#3a2a60');
  pieza(c, GEO.esfera(), noche, { p: [0, 2.2, -0.14], s: [1.6, 2.15, 0.16], borde: 0.04 });
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; pieza(c, i % 2 ? GEO.esfera() : GEO.octa(), oro[i % 3], { p: [Math.cos(a) * 1.68, 2.2 + Math.sin(a) * 2.2, 0.05], s: i % 2 ? 0.2 : [0.24, 0.3, 0.18], r: [0, 0, a], borde: 0.022 }); }
  pieza(c, GEO.toro(), oro[0], { p: [0, 2.2, 0], s: [1.58, 2.1, 0.8], borde: 0.035 });
  // Cresta con cuervo y patas de garra.
  pieza(c, GEO.esfera(), oro[2], { p: [0, 4.6, 0.05], s: [0.36, 0.42, 0.26], borde: 0.03 }); pieza(c, GEO.cono(), oro[1], { p: [0, 4.62, 0.42], s: [0.11, 0.42, 0.11], r: [1.75, 0, 0], borde: 0.02 });
  for (const l of [-1, 1]) {
    pieza(c, GEO.esferaBaja(), P.usar('#7bff6a', 1.5), { p: [l * 0.17, 4.73, 0.25], s: 0.06, borde: 0.01, sombra: false });
    for (let k = 0; k < 4; k++) pieza(c, GEO.conoBajo(), oro[k % 3], { p: [l * (0.55 + k * 0.3), 4.55 - k * 0.24, 0], s: [0.16, 0.95 - k * 0.12, 0.08], r: [0, 0, -l * (0.75 + k * 0.17)], borde: 0.022 });
    brazoRaiz(c, [[l * 0.8, 0.45, 0], [l * 1.4, 0.1, 0.1], [l * 1.7, -0.3, 0.3]], 0.26, 0.15, oro[2], 4);
    for (let k = -1; k <= 1; k++) pieza(c, GEO.conoBajo(), oro[1], { p: [l * (1.7 + k * 0.17), -0.28, 0.52], s: [0.07, 0.35, 0.07], r: [1.5, 0, 0], borde: 0.012 });
  }
  for (let i = 0; i < 4; i++) vara(c, [-1.7, 0.7 + i * 0.95, 0.2], [1.7, 1.2 + i * 0.75, 0.2], 0.035, hilo, 0.01);
  apretar(c);
  const vidrio = crearVelo();
  vidrio.scale.set(1.5, 2.02, 1); vidrio.position.set(0, 2.2, 0.1); vidrio.material.uniforms.tono.value.set('#7a5cff'); c.add(vidrio);
  const reflejo = pieza(c, GEO.disco(), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }), { p: [0, 2.2, 0.12], s: [1.5, 2.02, 1], borde: 0, sombra: false });
  const ojos = [-1, 1].map((l) => ojoMonstruo(c, [l * 0.52, 2.65, 0.16], 0.27, '#ff7ad0', P));
  const grietas = eje(c, [0, 2.2, 0.17]), mG = new THREE.MeshBasicMaterial({ color: '#f4ecff' });
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2, r = 0.7 + (i % 3) * 0.3, m = [Math.cos(a) * r * 0.5 + 0.08, Math.sin(a) * r * 0.6, 0]; vara(grietas, [0, 0, 0], m, 0.028, mG, 0); vara(grietas, m, [Math.cos(a + 0.25) * r, Math.sin(a + 0.25) * r * 1.35, 0], 0.018, mG, 0); }
  return cerrar(raiz, P, (g, t, dt) => {
    const f = g.jefe?.fase, U = raiz.userData;
    U.b = (U.b || 0) + ((f === 'brilla' ? 1 : 0) - (U.b || 0)) * Math.min(1, dt * 7);
    U.k = (U.k || 0) + ((f === 'cuarteado' ? 1 : 0) - (U.k || 0)) * Math.min(1, dt * 7);
    c.position.y = 0.5 + Math.sin(t * 1.6) * 0.14 - U.k * 0.22; c.rotation.z = Math.sin(t * 1.1) * 0.03 + U.k * 0.12 + Math.sin(t * 40) * g.golpe * 0.02; c.rotation.x = -g.cargando * 0.16;
    reflejo.material.opacity = U.b * (0.62 + Math.sin(t * 9) * 0.16);
    grietas.visible = g.hp < g.hpMax * 0.5 || U.k > 0.1; grietas.scale.setScalar(0.55 + U.k * 0.5 + (1 - g.hp / g.hpMax) * 0.4);
    vidrio.material.uniforms.abierto.value = 1 - U.k * 0.6;
    for (const o of ojos) o.userData.luz.scale.y = f === 'cuarteado' ? 0.28 : t % 3 < 0.1 ? 0.1 : 1;
  }, 5.2);
}

const BESTIAS = { cuervo: crearCuervo, nudo: crearNudo, rama: crearRama, puerta: crearPuertaJefe, caldero: crearCalderoJefe, espejo: crearEspejoJefe };
/** Modelo de un enemigo que no es ni gato ni pug, o null. */
export const crearBestia = (tipo) => BESTIAS[tipo]?.() || null;

/** El arbusto en el que se esconde un gato acechador. */
export function crearArbusto() {
  const o = new THREE.Group(), P = paleta(), az = semilla(12), h = [P.usar('#3f8a55'), P.usar('#5fa85c'), P.usar('#2f6e4c')];
  for (let i = 0; i < 17; i++) { const a = i * 2.4, r = Math.sqrt(i / 17) * 0.55; pieza(o, GEO.ico(), h[i % 3], { p: [Math.cos(a) * r, 0.62 - r * 0.6 + az() * 0.12, Math.sin(a) * r], s: 0.27 + az() * 0.08, r: [az() * 3, az() * 3, 0], borde: 0.028 }); }
  for (let i = 0; i < 5; i++) pieza(o, GEO.esferaBaja(), P.usar('#e2435a'), { p: [Math.cos(i * 1.3) * 0.5, 0.5 + (i % 2) * 0.2, Math.sin(i * 1.3) * 0.5], s: 0.06, borde: 0.012 });
  const f = fusionar(o);
  // Dos ojitos que se asoman: quien se fija, lo descubre.
  const ojos = eje(f, [0, 0.5, 0.52]);
  for (const l of [-1, 1]) pieza(ojos, GEO.esferaBaja(), toon('#e6a8ff', { brillo: 1.8, emisivo: '#c05cff' }), { p: [l * 0.13, 0, 0], s: [0.06, 0.08, 0.04], borde: 0, sombra: false });
  f.userData.ojos = ojos;
  return f;
}

// ───────────────────────────── Cosas de la sala ─────────────────────────────

/** Barrera de estambre de lado a lado. Se deshila cuando se cumple la parte. */
export function crearBarrera(z) {
  const o = new THREE.Group(), q = new THREE.Group(), X = ARENA.x, az = semilla(Math.abs(Math.round(z)) + 5);
  const h = [toon('#8a35d8', { brillo: 0.5, emisivo: '#8a35d8' }), toon('#c78bff', { brillo: 0.8, emisivo: '#c78bff' })], mad = toon('#6d4a34');
  const n = 5;
  for (let i = 0; i <= n; i++) { const x = -X + 0.2 + (i / n) * (X * 2 - 0.4); pieza(q, GEO.cilindroBajo(), mad, { p: [x, 0.55, 0], s: [0.11, 1.15, 0.11], r: [0, 0, (az() - 0.5) * 0.12], borde: 0.022 }); pieza(q, GEO.octa(), h[1], { p: [x, 1.24, 0], s: [0.12, 0.19, 0.12], borde: 0.016 }); }
  const hebras = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const a = -X + 0.2 + (i / n) * (X * 2 - 0.4), b = a + (X * 2 - 0.4) / n;
    for (const [y0, y1] of [[0.2, 1], [1, 0.2], [0.6, 0.62], [0.95, 0.95]]) vara(hebras, [a, y0, 0], [b, y1, 0], 0.036, h[i % 2], 0.012);
    pieza(hebras, GEO.toroFino(), h[1], { p: [(a + b) / 2, 0.6, 0], s: [0.3, 0.3, 0.5], borde: 0, sombra: false });
  }
  const H = fusionar(hebras);
  o.add(fusionar(q), H);
  o.position.z = z;
  o.userData = { hebras: H, cae: 0 };
  return o;
}

/** Red de estambre del trampero (o charco de estofado de Darwin). */
export function crearRed(bueno, r) {
  const o = new THREE.Group();
  if (bueno) {
    for (let i = 0; i < 6; i++) pieza(o, GEO.cilindro(), toon(i ? '#d9762e' : '#e8903e', { brillo: 0.15 }), { p: [Math.cos(i) * r * 0.42 * (i ? 1 : 0), 0.03 + i * 0.002, Math.sin(i) * r * 0.42 * (i ? 1 : 0)], s: [r * (i ? 0.5 : 0.72), 0.03, r * (i ? 0.42 : 0.7)], borde: 0, sombra: false });
    for (let i = 0; i < 6; i++) pieza(o, GEO.caja(), toon(i % 2 ? '#ffb04a' : '#6fae4a'), { p: [Math.cos(i * 1.9) * r * 0.5, 0.1, Math.sin(i * 1.9) * r * 0.5], s: 0.16, r: [i, i, 0], borde: 0.015 });
  } else {
    const h = toon('#b562f0', { brillo: 0.6, emisivo: '#a040e8' });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; vara(o, [0, 0.07, 0], [Math.cos(a) * r, 0.03, Math.sin(a) * r], 0.03, h, 0.01); }
    for (const k of [0.32, 0.63, 0.95]) for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, b = ((i + 1) / 8) * TAU; vara(o, [Math.cos(a) * r * k, 0.05, Math.sin(a) * r * k], [Math.cos(b) * r * k, 0.05, Math.sin(b) * r * k], 0.024, h, 0); }
  }
  return fusionar(o);
}

/** Algo que se enciende al quedarse cerca. `anima(l, t)` con l.k 0…1 y l.hecha. */
export function crearLuz(cosa) {
  const o = new THREE.Group(), q = new THREE.Group(), color = { farol: '#ffc45a', hongo: '#6ff0e0', vela: '#ffc46a', runa: '#ffd36a', ancla: '#9affb0' }[cosa];
  const luz = toon(color, { brillo: 0.05, emisivo: color }), oscuro = toon('#3a3346'), piedra = toon('#8d84a0');
  if (cosa === 'farol') {
    pieza(q, GEO.cilindroBajo(), oscuro, { p: [0, 0.12, 0], s: [0.3, 0.24, 0.3] }); pieza(q, GEO.cilindroBajo(), oscuro, { p: [0, 0.85, 0], s: [0.07, 1.5, 0.07], borde: 0.018 });
    pieza(q, GEO.caja(), luz, { p: [0, 1.8, 0], s: [0.3, 0.42, 0.3], borde: 0, sombra: false });
    for (const x of [-1, 1]) for (const z of [-1, 1]) pieza(q, GEO.caja(), oscuro, { p: [x * 0.17, 1.8, z * 0.17], s: [0.05, 0.46, 0.05], borde: 0.01 });
    pieza(q, GEO.conoBajo(), oscuro, { p: [0, 2.16, 0], s: [0.36, 0.28, 0.36], borde: 0.02 }); pieza(q, GEO.caja(), oscuro, { p: [0, 1.55, 0], s: [0.42, 0.07, 0.42], borde: 0.015 });
  } else if (cosa === 'hongo') {
    for (const [x, z, s] of [[0, 0, 1], [0.42, 0.2, 0.55], [-0.34, 0.28, 0.42]]) {
      pieza(q, GEO.cilindroBajo(), toon('#efe4d2'), { p: [x, 0.42 * s, z], s: [0.16 * s, 0.86 * s, 0.16 * s], borde: 0.022 }); pieza(q, GEO.esfera(), luz, { p: [x, 0.9 * s, z], s: [0.55 * s, 0.34 * s, 0.55 * s], borde: 0.03 });
      for (let i = 0; i < 5; i++) pieza(q, GEO.esferaBaja(), toon('#eaffff', { brillo: 0.3 }), { p: [x + Math.cos(i * 1.3) * 0.34 * s, 1.1 * s, z + Math.sin(i * 1.3) * 0.34 * s], s: 0.07 * s, borde: 0, sombra: false });
    }
  } else if (cosa === 'vela') {
    pieza(q, GEO.cilindro(), oscuro, { p: [0, 0.3, 0], s: [0.42, 0.6, 0.42] }); pieza(q, GEO.cilindro(), toon('#d9a441'), { p: [0, 0.63, 0], s: [0.5, 0.07, 0.5], borde: 0.02 });
    for (const [x, z, h] of [[0, 0, 0.75], [0.25, 0.14, 0.45], [-0.23, 0.16, 0.34]]) { pieza(q, GEO.cilindroBajo(), toon('#f6ead2'), { p: [x, 0.66 + h / 2, z], s: [0.12, h, 0.12], borde: 0.016 }); pieza(q, GEO.octa(), luz, { p: [x, 0.8 + h, z], s: [0.09, 0.19, 0.09], borde: 0, sombra: false }); }
  } else if (cosa === 'runa') {
    pieza(q, GEO.cilindro(), piedra, { p: [0, 0.1, 0], s: [0.72, 0.2, 0.72], borde: 0.03 }); pieza(q, GEO.caja(), piedra, { p: [0, 0.85, 0], s: [0.62, 1.4, 0.32], borde: 0.035 }); pieza(q, GEO.cilindro(), piedra, { p: [0, 1.55, 0], s: [0.31, 0.32, 0.31], r: [Math.PI / 2, 0, 0], borde: 0.03 });
    pieza(q, GEO.esferaBaja(), luz, { p: [0, 0.92, 0.17], s: [0.16, 0.13, 0.05], borde: 0, sombra: false });
    for (const [x, y] of [[-0.19, 1.1], [-0.07, 1.22], [0.07, 1.22], [0.19, 1.1]]) pieza(q, GEO.esferaBaja(), luz, { p: [x, y, 0.17], s: [0.055, 0.07, 0.04], borde: 0, sombra: false });
  } else {
    // Ancla del portal: una aguja clavada con su lazo.
    pieza(q, GEO.cilindro(), piedra, { p: [0, 0.06, 0], s: [0.6, 0.12, 0.6], borde: 0.025 }); vara(q, [0, 0, 0], [0.1, 1.7, 0], 0.06, toon('#e8d2a8')); pieza(q, GEO.esfera(), luz, { p: [0.1, 1.78, 0], s: 0.18, borde: 0.022 });
    for (let i = 0; i < 3; i++) pieza(q, GEO.toro(), luz, { p: [0.05, 0.55 + i * 0.26, 0], s: 0.18, r: [Math.PI / 2 + 0.3, 0, 0], borde: 0, sombra: false });
  }
  o.add(fusionar(q));
  const charco = charcoDeLuz(color, 2.6, 0); charco.position.y = 0.025; o.add(charco);
  const aro = new THREE.Mesh(GEO.anillo(), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false })); aro.rotation.x = -Math.PI / 2; aro.position.y = 0.04; aro.scale.setScalar(1.25); o.add(aro);
  o.userData.anima = (l, t) => {
    const k = l.hecha ? 1 : l.k * 0.6;
    luz.emissiveIntensity = 0.05 + k * (1.5 + Math.sin(t * 7 + l.x) * 0.2);
    charco.material.opacity = k * 0.55;
    aro.visible = !l.hecha; aro.material.opacity = 0.35 + Math.sin(t * 4) * 0.2; aro.scale.setScalar(1.25 + Math.sin(t * 4) * 0.05);
    o.scale.setScalar(1 + (l.hecha ? 0 : l.k * 0.08 * Math.abs(Math.sin(t * 16))));
  };
  return o;
}

/** Proyección del paso: 0…1 suavizado (lo usa la escena para entrar y salir). */
export const suavizar = vara01;
