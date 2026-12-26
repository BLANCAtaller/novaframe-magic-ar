/**
 * Que ninguna sala se quede trabada: todo lo que hay que tocar se alcanza a pie,
 * y si Matías cae jugando solo, el jugador maneja a Gio, lo levanta y sigue.
 *   node --test scripts/pruebas/bloqueos.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const HUECO = `const nada = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : nada), apply: () => nada });
export const crearEscena = () => nada, crearSonido = () => nada, crearVistaAldea = () => nada;`;
registerHooks({ load(url, ctx, next) {
  return /\/villa\/(escena|sonido|aldea-escena)\.js$/.test(url) ? { format: 'module', source: HUECO, shortCircuit: true } : next(url, ctx);
} });
const guardado = new Map();
globalThis.localStorage = { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, String(v)), removeItem: (k) => guardado.delete(k) };
globalThis.window = { addEventListener() {}, removeEventListener() {}, localStorage };
globalThis.ResizeObserver = class { observe() {} disconnect() {} };
globalThis.requestAnimationFrame = () => 0;
globalThis.cancelAnimationFrame = () => {};
const lienzo = { addEventListener() {}, removeEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }) };
const { crearJuego } = await import('../../src/components/villa/motor.js');
const { ARENA, MUNDOS, HEROES } = await import('../../src/components/villa/datos.js');
const { abrirActo, guiaSala } = await import('../../src/components/villa/reglas-mundo.js');
const { crearPiloto } = await import('./piloto.mjs');

const R = { dif: () => ({ cantidad: 1, simultaneos: 6, ritmo: 1 }), decir() {}, cartel() {}, ensuciar() {} };
const entrar = (m, sala, modo = 1) => {
  const J = crearJuego(lienzo, { contenedor: lienzo });
  J.empezar(modo, 'cuento', m);
  J.irAMundo(m, sala);
  for (let i = 0; i < 40 && J.fase() === 'historia'; i++) J.continuar();
  assert.equal(J.fase(), 'jugando', `mundo ${m + 1} sala ${sala}`);
  return J;
};

/** Celdas a las que se llega caminando desde la entrada, sin pasar de `tope`. */
function caminable(E, tope) {
  const P = 0.2, r = HEROES.matias.radio, clave = (i, j) => i * 1000 + j, vistas = new Map();
  const libre = (x, z) => Math.abs(x) <= ARENA.x - r && z >= tope + r && z <= ARENA.z - r && !E.obstaculos.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r);
  const cola = [[0, 0]], z0 = ARENA.z - 2;
  vistas.set(clave(0, 0), [0, z0]);
  while (cola.length) {
    const [i, j] = cola.pop();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = (i + a) * P, z = z0 + (j + b) * P, k = clave(i + a, j + b);
      if (!vistas.has(k) && libre(x, z)) { vistas.set(k, [x, z]); cola.push([i + a, j + b]); }
    }
  }
  return (x, z, alcance) => [...vistas.values()].some((q) => Math.hypot(q[0] - x, q[1] - z) < alcance);
}

test('en las 21 salas se alcanza a pie todo lo que pide cada parte', () => {
  const malos = [];
  for (let m = 0; m < MUNDOS.length; m++) for (let sala = 1; sala <= 3; sala++) {
    const E = entrar(m, sala).estado();
    for (let i = 0; i < E.actos.length; i++) {
      abrirActo(E, R, i);
      const llega = caminable(E, E.tope), donde = `mundo ${m + 1} sala ${sala} parte ${i + 1} (${E.objetivo.clave})`;
      const exige = (que, x, z, r) => { if (!llega(x, z, r)) malos.push(`${donde}: ${que} en ${x.toFixed(1)}, ${z.toFixed(1)}`); };
      for (const l of E.luces) exige('luz', l.x, l.z, 1.1);
      if (E.circulo) exige('círculo', E.circulo.x, E.circulo.z, 2);
      for (const q of E.migas) exige('miga', q.x, q.z, 0.85);
      if (E.pista) exige('pista', E.pista.x, E.pista.z, 1.4);
      for (const c of E.cola) if (c.tipo === 'nudo') { exige('nudo', c.x, c.z, 2.5); if (E.obstaculos.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < o.r)) malos.push(`${donde}: nudo dentro de una piedra`); }
      const sig = E.zonas[i + 1];
      exige('salida', 0, sig ? sig.z1 : -ARENA.z + 0.5, 1.2);
    }
  }
  assert.deepEqual(malos, []);
});

/** Juega como una persona: si hay un caído, camina hacia él rodeando piedras. */
function persona(J) {
  const base = crearPiloto(J, ARENA);
  return (i) => {
    const E = J.estado(), h = E.heroes[i], o = E.heroes[1 - i];
    if (!o.caido || h.caido) return base(i);
    let dx = o.x - h.x, dz = o.z - h.z; const d = Math.hypot(dx, dz) || 1;
    if (d < 1.3) return { x: 0, z: 0, mag: 0 };
    dx /= d; dz /= d;
    for (const q of E.obstaculos) { const l = (q.x - h.x) * dx + (q.z - h.z) * dz, lat = (q.x - h.x) * -dz + (q.z - h.z) * dx; if (l > 0 && l < q.r + 1.1 && Math.abs(lat) < q.r + 0.5) { const s = lat > 0 ? -1 : 1; [dx, dz] = [-dz * s, dx * s]; break; } }
    return { x: dx, z: dz, mag: 1 };
  };
}

test('solo: Matías cae con una piedra de por medio, Gio obedece, lo levanta y regresa el mando', () => {
  for (let m = 0; m < MUNDOS.length; m++) {
    const J = entrar(m, 1), E = J.estado(), [mat, gio] = E.heroes, o = E.obstaculos[0];
    E.cola.length = 0; E.enemigos.length = 0;
    E.actos = null; E.tope = -ARENA.z; E.cola.push({ tipo: 'nudo', x: 0, z: -ARENA.z + 1 }); // sala sin gatos que estorben
    Object.assign(mat, { x: o.x - o.r - 0.5, z: o.z, vida: 0, caido: true });
    Object.assign(gio, { x: o.x + o.r + 0.5, z: o.z });
    J.adelantar(0.05, () => ({ x: 0, z: 0, mag: 0 }));
    assert.equal(gio.ia, false, 'Gio queda al mando del jugador');
    assert.match(guiaSala(E).texto, /Matías/);
    J.adelantar(8, persona(J));
    assert.equal(mat.caido, false, `mundo ${m + 1}: lo levanta`);
    assert.equal(mat.ia, false); assert.equal(gio.ia, true);
  }
});

test('solo: aunque Matías caiga al empezar cada parte, las salas se terminan', () => {
  const trabados = [];
  for (let m = 0; m < MUNDOS.length; m++) for (let sala = 1; sala <= 3; sala++) {
    const J = entrar(m, sala), piloto = persona(J);
    let acto = -1, t = 0;
    while (J.fase() === 'jugando' && J.estado().salaEnMundo === sala && t++ < 400) {
      const E = J.estado(), [a, b] = E.heroes;
      a.vida = Math.max(a.vida, a.caido ? 0 : 60); b.vida = Math.max(b.vida, 60);
      if (E.acto !== acto && !a.caido) { acto = E.acto; a.vida = 0; a.caido = true; a.revivir = 0; }
      J.adelantar(1, piloto);
    }
    if (J.fase() !== 'carta') trabados.push(`mundo ${m + 1} sala ${sala}: ${J.fase()} parte ${J.estado().acto + 1} ${t}s ${JSON.stringify(J.estado().objetivo)}`);
  }
  assert.deepEqual(trabados, []);
});

test('un gato perdido que nadie toca vuelve cerca del jugador', () => {
  const J = entrar(0, 1), E = J.estado(), [mat, gio] = E.heroes, quieto = () => ({ x: 0, z: 0, mag: 0 });
  J.adelantar(3, quieto);
  E.cola.length = 0; E.enemigos.length = 1;
  const g = E.enemigos[0];
  let antes = false;
  for (let k = 0; k < 40 && !antes; k++) {
    Object.assign(g, { x: 0, z: E.tope + 1, vel: 0, hp: g.hpMax, embiste: null });
    Object.assign(mat, { x: 0, z: ARENA.z - 1, vida: 99, invul: 1, desde: -9 }); Object.assign(gio, { x: 1, z: ARENA.z - 1, vida: 99, invul: 1, desde: -9 });
    E.disparos.length = 0;
    antes = J.adelantar(1, quieto).includes('niebla');
    E.disparos.length = 0;
  }
  assert.ok(antes, 'reaparece');
});

test('la parte del círculo termina aunque nadie pueda quedarse adentro', () => {
  const J = entrar(0, 1), E = J.estado();
  abrirActo(E, R, 2);
  const C = E.circulo, lejos = () => ({ x: 0, z: 0, mag: 0 });
  let t = 0;
  while (E.circulo === C && C.t < C.dura && t++ < 120) {
    for (const [k, h] of E.heroes.entries()) Object.assign(h, { x: (C.x > 0 ? -1 : 1) * (ARENA.x - 0.6), z: ARENA.z - 1 - k, vida: 99, invul: 2 });
    J.adelantar(1, lejos);
  }
  assert.ok(C.t >= C.dura, `se quedó en ${C.t.toFixed(1)} de ${C.dura}`);
});
