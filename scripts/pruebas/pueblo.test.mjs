/** El acomodo del pueblo: se puede llegar a todo y nada quedó dentro de una pared. */
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = { localStorage: { getItem: () => null, setItem() {} } };
const M = await import('../../src/components/villa/aldea.js');

const N = 0.4, R = 0.42;
const llega = new Set(['-28,32']);
for (const pila = [[-28, 32]]; pila.length;) {
  const [i, j] = pila.pop();
  for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
    const x = a * N, z = b * N, k = `${a},${b}`;
    if (Math.abs(x) > M.ALDEA.x - 1.5 || Math.abs(z) > M.ALDEA.z - 1.5 || llega.has(k) || M.chocaEnAldea(x, z, R)) continue;
    llega.add(k);
    pila.push([a, b]);
  }
}
const cerca = (p, r) => [...llega].some((s) => { const [a, b] = s.split(',').map((v) => v * N); return Math.hypot(a - p.x, b - p.z) < r; });

test('se llega a vecinos, portales, lugares, objetos y botones', () => {
  for (const [k, v] of Object.entries(M.VECINOS)) { assert.ok(cerca(v, 1.6), k); assert.ok(!M.chocaEnAldea(v.x, v.z, 0.3), `${k} dentro de algo`); }
  for (const p of M.PORTALES_ALDEA) assert.ok(cerca(p, 1), `portal ${p.mundo}`);
  for (const s of M.SITIOS) assert.ok(cerca(s, s.r - 0.1), s.clave);
  for (const [k, l] of Object.entries(M.OBJETOS_ALDEA)) for (const o of l) assert.ok(cerca(o, 0.9), `${k} ${o.id}`);
  for (const b of M.BOTONES) assert.ok(cerca(b, 0.8), `botón ${b.id}`);
  for (const z of M.ZONAS_ALDEA) assert.ok(!M.chocaEnAldea(...z.llega, R), `llegada a ${z.clave}`);
});

test('una partida vieja guardada dentro de una casa nueva sale a la calle', () => {
  window.localStorage.getItem = (k) => (k === 'villapug.aldea.v1' ? JSON.stringify({ mision: 3, paso: 'objetivo', cuenta: 1, recogidos: ['hu0'], x: -19, z: 11.2, fin: false }) : null);
  const a = M.crearAldea({});
  a.entrar({});
  assert.ok(!M.chocaEnAldea(a.A.heroe.x, a.A.heroe.z, 0.4));
  assert.equal(a.progreso().mision, 3);
  assert.deepEqual(a.progreso().recogidos, ['hu0']);
  assert.deepEqual(a.progreso().botones, []);
  window.localStorage.getItem = () => null;
});

test('los vecinos pasean sin alejarse y el botón se recoge una sola vez', () => {
  let xp = 0;
  const a = M.crearAldea({ alXp: (n) => { xp += n; } });
  a.entrar({});
  a.teletransportar(24, 14);
  for (let i = 0; i < 60 * 60; i++) { a.avanzar(1 / 60, [null, null], false); a.A.eventos.length = 0; }
  for (const v of Object.values(a.A.vecinos)) assert.ok(Math.hypot(v.x - M.VECINOS[v.clave].x, v.z - M.VECINOS[v.clave].z) < 4, v.clave);
  a.teletransportar(M.BOTONES[0].x, M.BOTONES[0].z);
  for (let i = 0; i < 20; i++) a.avanzar(1 / 60, [null, null], false);
  assert.deepEqual(a.progreso().botones, [0]);
  assert.equal(xp, 30);
});

test('viajar solo a lugares visitados', () => {
  const a = M.crearAldea({});
  a.entrar({});
  assert.equal(a.viajar('cristal'), false);
  a.teletransportar(0, 6.4);
  a.avanzar(1 / 60, [null, null], false);
  a.teletransportar(24, 14);
  assert.equal(a.viajar('plaza'), true);
  assert.ok(Math.hypot(a.A.heroe.x, a.A.heroe.z) < 8);
});
