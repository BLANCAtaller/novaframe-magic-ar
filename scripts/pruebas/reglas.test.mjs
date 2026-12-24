/** Reglas de las salas sin navegador: partes, ladrón, migas, lupa, hilo y jefe con fases. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { ARENA, DIFICULTADES, MUNDOS } from '../../src/components/villa/datos.js';
import { prepararReglas, abrirActo, avanzarActo, avanzarHabilidades, avanzarLadron, avanzarMundo, bonoDano, progresoObjetivo, ladronLibre } from '../../src/components/villa/reglas-mundo.js';
import { SALAS } from '../../src/components/villa/salas.js';
import { avanzarGranOvillo, GRAN_OVILLO } from '../../src/components/villa/jefes.js';

const muelle = () => ({ v: 0, vel: 0, obj: 0 });
let id = 1;
const heroe = (clave, x, z) => ({ clave, x, z, angulo: -Math.PI / 2, moviendo: false, caido: false, ia: false, vida: 50, vidaMax: 100, rig: { estira: muelle() } });
const DIF = DIFICULTADES.aventura;
function mundo(sala, esJefe = false, m = 0) {
  Object.assign(ARENA, esJefe ? { x: 7.2, z: 10.6 } : { x: 7.4, z: 18 });
  const E = { mundo: m, salaEnMundo: sala, esJefe, estadoSala: 'luchando', fuerza: 0, semilla: 7, reloj: 0, sacudida: 0, puntos: 0, cola: [], enemigos: [], balas: [], disparos: [], obstaculos: [], eventos: [], peligros: [], trampas: [], heroes: [heroe('matias', 0, 5), heroe('gio', 2, 5)] };
  const dicho = [], pistas = [];
  const R = { nuevoId: () => id++, dif: () => DIF, decir() {}, cartel() {}, premioActo: (i) => { E.premiados = [...(E.premiados || []), i]; }, choca: () => false, herir() {}, escupir() {}, liberarTodos: () => { E.enemigos.length = 0; }, congelar() {}, ensuciar() {}, curar: (h, n) => { h.vida += n; }, hablar: (m) => dicho.push(m), pista: (m) => pistas.push(m), rafaga: () => { E.rafagas = (E.rafagas || 0) + 1; } };
  prepararReglas(E, R);
  return { E, R, dicho, pistas };
}
/** Salta a la parte de esa sala que tenga el objetivo pedido. */
function parte(clave, m = 0) {
  for (let sala = 1; sala <= 3; sala++) {
    const i = SALAS[m][sala - 1].findIndex((a) => a.clave === clave);
    if (i < 0) continue;
    const w = mundo(sala, false, m);
    if (i) abrirActo(w.E, w.R, i);
    return { ...w, i };
  }
  throw new Error(`el mundo ${m} no tiene ${clave}`);
}
const gato = (x, z, mas = {}) => ({ id: id++, tipo: 'hechizado', x, z, r: 0.42, vel: 2, hp: 50, hpMax: 50, aparece: 0, aplaste: muelle(), ...mas });

test('cada mundo tiene tres salas de tres partes, y siete mundos', () => {
  assert.equal(MUNDOS.length, 7); assert.equal(SALAS.length, 7);
  for (const m of SALAS) { assert.equal(m.length, 3); for (const sala of m) assert.equal(sala.length, 3); }
});

test('la barrera solo se abre al cumplir, y la tercera parte termina la sala', () => {
  const { E, R } = mundo(1);
  E.objetivo.clave = 'liberar';
  avanzarActo(E, 1 / 60, R);
  assert.equal(E.objetivo.estado, 'luchando');
  const antes = E.tope;
  E.cola.length = 0; avanzarActo(E, 1 / 60, R);
  assert.equal(E.objetivo.estado, 'pasar'); assert.ok(E.tope < antes); assert.equal(E.acto, 0);
  E.heroes[0].z = E.zonas[1].z1 - 2; avanzarActo(E, 1 / 60, R);
  assert.equal(E.acto, 1);
  abrirActo(E, R, 2); E.objetivo.clave = 'liberar'; E.cola.length = 0; avanzarActo(E, 1 / 60, R);
  assert.equal(E.salaLista, true); assert.deepEqual(E.premiados, [0, 2]);
});

test('el círculo solo cuenta con un jugador adentro', () => {
  const { E, R } = parte('circulo');
  for (const h of E.heroes) { h.x = E.circulo.x; h.z = E.circulo.z + 9; }
  for (let i = 0; i < 120; i++) avanzarActo(E, 1 / 60, R);
  assert.equal(E.circulo.t, 0);
  E.heroes[0].z = E.circulo.z;
  for (let t = 0; t < E.circulo.dura + 0.2; t += 1 / 60) avanzarActo(E, 1 / 60, R);
  assert.equal(E.circulo.t, E.circulo.dura);
});

test('la parte del ladrón mete un ladrón en la cola', () => assert.ok(parte('ladron').E.cola.includes('ladron')));

test('el ladrón nunca se sale de la arena y al final escapa', () => {
  const { E, R, dicho } = parte('ladron');
  const g = gato(3, -5, { tipo: 'ladron', vel: 4.1 }); E.enemigos.push(g);
  let vivo = true, quieto = 0;
  for (let t = 0; t < 30 && vivo; t += 1 / 60) {
    const h = E.heroes[0]; h.x += Math.sign(g.x - h.x) * 3 / 60; h.z += Math.sign(g.z - h.z) * 3 / 60;
    const v = avanzarLadron(E, g, 1 / 60, h, R);
    if (!v) { vivo = false; break; }
    // Igual que el motor: la orilla lo detiene.
    g.x = Math.max(-ARENA.x + g.r, Math.min(ARENA.x - g.r, g.x + v.vx / 60)); g.z = Math.max(E.tope + g.r, Math.min(ARENA.z - g.r, g.z + v.vz / 60));
    if (Math.hypot(v.vx, v.vz) < 0.05) quieto++;
  }
  assert.equal(vivo, false); assert.equal(E.enemigos.length, 0); assert.equal(E.objetivo.hecho, 'mal');
  assert.ok(quieto < 60, 'se queda atorado'); assert.deepEqual(dicho, ['ladron-escapo']);
});

test('liberar al ladrón suelta galletas que curan', () => {
  const { E, R } = parte('ladron');
  ladronLibre(E, gato(0, 4), R);
  assert.equal(E.galletas.length, 6);
  // Matías pasa por donde cayó cada una (caen al azar).
  for (let i = 0; i < 660; i++) { const q = E.galletas[0]; if (q) { E.heroes[0].x = q.x; E.heroes[0].z = q.z; } avanzarMundo(E, 1 / 60, R); }
  assert.ok(E.heroes[0].vida > 50); assert.equal(E.objetivo.hecho, 'bien');
});

test('las migas están dentro de la arena y llevan a la pista', () => {
  const { E, R, pistas } = parte('migas');
  for (const m of [...E.migas, E.pista]) assert.ok(Math.abs(m.x) < ARENA.x - 0.3 && Math.abs(m.z) < ARENA.z - 0.3);
  for (const m of [...E.migas, E.pista]) { E.heroes[0].x = m.x; E.heroes[0].z = m.z; avanzarMundo(E, 1 / 60, R); }
  assert.deepEqual(pistas, [0]); assert.equal(progresoObjetivo(E), 'Pista encontrada');
});

test('Matías firme pega más y su lupa devuelve un hilo de frente, no uno de espaldas', () => {
  const { E, R } = mundo(1);
  for (let i = 0; i < 120; i++) avanzarHabilidades(E, 1 / 60, R);
  assert.equal(bonoDano(E, 'matias', {}), 1.5);
  E.balas.push({ x: 0, z: 5.7, r: 0.2 }); avanzarHabilidades(E, 1 / 60, R);
  assert.equal(E.disparos.length, 0);
  E.balas.push({ x: 0, z: 4.2, r: 0.2 }); avanzarHabilidades(E, 1 / 60, R);
  assert.equal(E.disparos.length, 1); assert.ok(E.disparos[0].vz < 0);
});

test('Gio corre entre gatos, frena y los junta', () => {
  const { E, R } = mundo(1);
  E.tope = -ARENA.z; const gio = E.heroes[1]; E.enemigos.push(gato(-3, 2), gato(0, 0), gato(3, 2), gato(0, -8));
  gio.moviendo = true;
  for (let i = 0; i <= 60; i++) { gio.x = -3 + i * 0.1; gio.z = 1; avanzarHabilidades(E, 1 / 60, R); }
  gio.moviendo = false;
  for (let i = 0; i < 25; i++) avanzarHabilidades(E, 1 / 60, R);
  const presos = E.enemigos.filter((g) => g.enredado > 0);
  assert.equal(presos.length, 3); assert.ok(presos.every((g) => Math.hypot(g.x, g.z - 1) < 1.5));
});

test('el jefe acecha, avisa, rueda y se marea; con una maceta se marea más', () => {
  for (const maceta of [false, true]) {
    const { E, R } = mundo(4, true);
    E.obstaculos = maceta ? [{ id: 1, x: 0, z: 1, r: 0.6 }] : [];
    const g = gato(0, -3.5, { tipo: 'guardian', r: 1.15, vel: 0.95, hp: 500, hpMax: 500 });
    const fases = []; let mareo = 0;
    for (let t = 0; t < 14; t += 1 / 60) {
      const v = avanzarGranOvillo(E, g, 1 / 60, E.heroes[0], R);
      g.x = Math.max(-ARENA.x + g.r, Math.min(ARENA.x - g.r, g.x + v.vx / 60)); g.z = Math.max(-ARENA.z + g.r, Math.min(ARENA.z - g.r, g.z + v.vz / 60));
      if (fases.at(-1) !== g.jefe.fase) { fases.push(g.jefe.fase); if (g.jefe.fase === 'mareado' && !mareo) mareo = g.jefe.t; }
    }
    assert.deepEqual(fases.slice(0, 5), ['acecha', 'enrolla', 'rueda', 'mareado', 'acecha']);
    assert.equal(mareo, maceta ? GRAN_OVILLO.mareoMaceta : GRAN_OVILLO.mareo);
    if (maceta) assert.equal(E.obstaculos.length, 0);
  }
});
