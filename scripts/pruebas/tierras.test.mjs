/** Las tierras nuevas: que todo sea alcanzable, que cada misión se pueda cumplir y que El Descosido sea justo. */
import { test } from 'node:test';
import assert from 'node:assert/strict';

const datos = new Map();
globalThis.window = { localStorage: { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, String(v)) } };
const { TIERRAS } = await import('../../src/components/villa/tierras.js');
const { crearAldea } = await import('../../src/components/villa/aldea.js');
const { leerBolsa, olvidarBolsa } = await import('../../src/components/villa/bolsa.js');
const limpio = () => { datos.clear(); olvidarBolsa(); };
const R = 0.42, PASO = 0.4;

/** Cuadros a los que se llega caminando desde la entrada. */
function alcance(T) {
  const C = T.decor.filter((o) => o.r > 0 || o.caja), n = Math.ceil((T.lado.x - 1.5) / PASO), id = (i, j) => (j + n) * (2 * n + 1) + i + n;
  const choca = (x, z) => C.some((o) => (o.caja ? Math.hypot(Math.max(0, Math.abs(x - o.x) - o.caja[0]), Math.max(0, Math.abs(z - o.z) - o.caja[1])) < R : Math.hypot(x - o.x, z - o.z) < o.r + R));
  const visto = new Set(), cola = [[Math.round(T.inicio[0] / PASO), Math.round(T.inicio[1] / PASO)]];
  visto.add(id(...cola[0]));
  while (cola.length) {
    const [i, j] = cola.pop();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = i + a, z = j + b;
      if (Math.abs(x) > n || Math.abs(z) > n || visto.has(id(x, z)) || choca(x * PASO, z * PASO)) continue;
      visto.add(id(x, z)); cola.push([x, z]);
    }
  }
  return { choca, cerca: (p, r) => { for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const x = Math.round(p.x / PASO) + i, z = Math.round(p.z / PASO) + j; if (visto.has(id(x, z)) && Math.hypot(x * PASO - p.x, z * PASO - p.z) < r) return true; } return false; } };
}

for (const T of Object.values(TIERRAS)) {
  test(`${T.nombre}: se llega a todo`, () => {
    const A = alcance(T);
    assert.ok(!A.choca(...T.inicio), 'inicio');
    for (const [k, v] of Object.entries(T.vecinos)) assert.ok(A.cerca(v, 2), k);
    for (const [k, l] of Object.entries(T.objetos)) for (const o of l) assert.ok(A.cerca(o, 0.9), `${k} ${o.id}`);
    for (const o of T.botones) assert.ok(A.cerca(o, 0.8), `tesoro ${o.id}`);
    for (const o of T.sitios) assert.ok(A.cerca(o, o.r - 0.2), o.clave);
    for (const o of T.luces) assert.ok(A.cerca(o, 1.4), `luz ${o.id}`);
    for (const o of T.pasajes) assert.ok(A.cerca(o, 2), o.a);
    for (const Z of T.zonas) assert.ok(!A.choca(...Z.llega) && A.cerca({ x: Z.llega[0], z: Z.llega[1] }, 0.6), `llegada ${Z.clave}`);
    assert.ok(!A.choca(T.desmayo.x, T.desmayo.z), 'desmayo');
  });
}

const paso = (a, dir = null, n = 1) => { for (let i = 0; i < n; i++) { a.avanzar(1 / 60, [dir, null], false); a.A.eventos.length = 0; } };
/** Cumple una tierra completa, teletransportándose a cada objetivo. */
function completar(T) {
  limpio();
  let xp = 0;
  const a = crearAldea({ mapa: T, alXp: (n) => { xp += n; } });
  a.entrar({ dano: 30 });
  const ir = (x, z) => { a.teletransportar(x, z); a.A.heroe.vida = 100; };
  for (let g = 0; g < 60000 && !a.progreso().fin; g++) {
    const P = a.progreso(), M = T.misiones[P.mision];
    if (a.A.charla) { a.cerrarCharla(); continue; }
    if (a.A.desmayo > 0) { paso(a); continue; }
    if (P.paso === 'dar' || P.paso === 'entregar') { const v = a.A.vecinos[P.paso === 'dar' ? M.da : M.entrega]; assert.ok(a.presente(v.clave), `${M.clave}: falta ${v.clave}`); ir(v.x + 1, v.z); if (a.A.descosido) a.A.descosido.estado = 'lejos'; a.interactuar(); paso(a); continue; }
    const o = a.objetivo();
    if (M.tipo === 'canasta') { ir(o.x + 1, o.z); assert.deepEqual(a.interactuar(), { abrir: 'canasta', nivel: M.nivel }); a.ganoCanasta(); }
    else if (M.tipo === 'huir') { const D = a.A.descosido; D.espera = Math.min(D.espera, 1); if (D.estado === 'corre') ir(T.luces[1].x, T.luces[1].z); else if (D.estado === 'lejos') ir(8, 0); paso(a); }
    else if (M.tipo === 'encender') { ir(o.x, o.z); a.interactuar(); paso(a); }
    else if (o) { if (M.tipo === 'liberar') { if (g % 40 === 0) ir(o.x + 2.5, o.z); } else ir(o.x, o.z); paso(a); } else paso(a);
  }
  return { P: a.progreso(), xp };
}
for (const k of ['hondo', 'costa', 'medianoche']) test(`${TIERRAS[k].nombre}: la historia se termina`, () => {
  const { P, xp } = completar(TIERRAS[k]);
  assert.ok(P.fin, `se quedó en ${TIERRAS[k].misiones[P.mision]?.clave} (${P.paso}, ${P.cuenta})`);
  assert.ok(xp > 1000 && leerBolsa().galletas > 200, `xp ${xp}, galletas ${leerBolsa().galletas}`);
});

test('las tierras se abren con la historia y todo lo del pueblo sigue guardado aparte', () => {
  limpio();
  const a = crearAldea({});
  a.entrar({});
  assert.deepEqual(['costa', 'hondo', 'medianoche'].map(a.pasajeAbierto), [false, false, false]);
  a.saltar(3);
  assert.deepEqual(['costa', 'hondo', 'medianoche'].map(a.pasajeAbierto), [true, false, false]);
  a.progreso().fin = true;
  assert.ok(['costa', 'hondo', 'medianoche'].every(a.pasajeAbierto));
});

/** Persecución limpia: Matías huye en línea recta desde cierta distancia. */
function persecucion(dist, quieto) {
  limpio();
  const T = TIERRAS.medianoche, a = crearAldea({ mapa: T });
  a.entrar({}); a.saltar(3); a.A.enemigos.length = 0;
  a.progreso().encendidas = [0];
  a.teletransportar(1.3, 14 - 26);
  const D = a.A.descosido;
  Object.assign(D, { estado: 'corre', x: 1.3, z: 14 - 26 - dist, t: 0, corrida: 0, enredo: 0, usado: true });
  for (let i = 0; i < 60 * 12; i++) { a.A.enemigos.length = 0; paso(a, quieto ? null : { x: 0, z: 1, mag: 1 }); if (D.estado !== 'corre') return D.estado; }
  return 'nada';
}
test('El Descosido alcanza a quien se queda, y quien corre a la luz se salva', () => {
  assert.equal(persecucion(7, true), 'atrapa');
  assert.equal(persecucion(6, false), 'busca');
});
test('que te alcance cuesta galletas pero nunca más de 15, y despiertas en la luz', () => {
  limpio();
  datos.set('villapug.bolsa.v1', JSON.stringify({ galletas: 9 }));
  const a = crearAldea({ mapa: TIERRAS.medianoche });
  a.entrar({}); a.saltar(3); a.progreso().encendidas = [3];
  a.teletransportar(8, 0);
  Object.assign(a.A.descosido, { estado: 'corre', x: 8.3, z: 0, t: 0, enredo: 0 });
  paso(a);
  assert.equal(leerBolsa().galletas, 0);
  paso(a, null, 60 * 3);
  assert.ok(Math.hypot(a.A.heroe.x - 0, a.A.heroe.z + 1.6) < 3 && a.A.heroe.vida > 0);
});
