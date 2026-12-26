/**
 * Partidas guardadas: lo que alguien ya jugó no se puede perder.
 *   node --test "scripts/pruebas/*.test.mjs"
 * Las muestras son guardados reales de versiones anteriores del juego.
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const almacen = new Map();
globalThis.localStorage = {
  getItem: (k) => (almacen.has(k) ? almacen.get(k) : null),
  setItem: (k, v) => almacen.set(k, String(v)),
  removeItem: (k) => almacen.delete(k),
};
globalThis.window = globalThis;

const D = await import('../../src/components/villa/datos.js');
const { crearAldea } = await import('../../src/components/villa/aldea.js');

beforeEach(() => almacen.clear());

test('sin guardado se empieza limpio', () => {
  assert.equal(D.leerRecord(), 0);
  assert.equal(D.leerProgreso(), 0);
  assert.deepEqual(D.leerArbol(), { xp: 0, nivel: 1, puntos: 0, aprendidas: {} });
});

test('un árbol viejo se conserva y sus bonos siguen valiendo', () => {
  almacen.set('villapug.arbol.v1', '{"xp":900,"nivel":5,"puntos":1,"aprendidas":{"colmillos":2,"ojo":1}}');
  const a = D.leerArbol();
  assert.equal(a.nivel, 5);
  assert.equal(a.aprendidas.colmillos, 2);
  assert.ok(D.bonosArbol(a).dano > 1.15);
});

test('todas las habilidades guardables siguen existiendo', () => {
  for (const k of ['colmillos', 'ojo', 'lupa', 'ladrido', 'patitas', 'reflejos', 'esquiva', 'arranque', 'estambre', 'caldo', 'canasta', 'abrazo', 'unidos', 'levantar', 'generosa', 'fortuna']) {
    assert.ok(D.HABILIDADES[k], `falta la habilidad ${k}`);
  }
});

test('récord y mundo alcanzado se leen y el mundo nunca retrocede', () => {
  almacen.set('villapug.record.v1', '4321');
  almacen.set('villapug.mundo.v1', '3');
  assert.equal(D.leerRecord(), 4321);
  D.guardarProgreso(1);
  assert.equal(D.leerProgreso(), 3);
});

test('un guardado roto no tumba el juego', () => {
  almacen.set('villapug.arbol.v1', '{roto');
  almacen.set('villapug.record.v1', 'xx');
  almacen.set('villapug.aldea.v1', '{roto');
  assert.equal(D.leerArbol().nivel, 1);
  assert.equal(D.leerRecord(), 0);
  assert.ok(crearAldea({ alXp: () => {} }));
});

test('el pueblo retoma la misión en la que se quedó', () => {
  almacen.set('villapug.aldea.v1', '{"mision":4,"paso":"hacer","cuenta":0,"recogidos":[],"x":3,"z":5,"fin":false}');
  const al = crearAldea({ alXp: () => {} });
  al.entrar(D.bonosArbol(D.leerArbol()));
  assert.ok(al.hud().mision.numero >= 5);
});
