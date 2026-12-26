/**
 * Reglas de la bolsa y del catálogo de ropa.
 *   node --test "scripts/pruebas/*.test.mjs"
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

const B = await import('../../src/components/villa/bolsa.js');
const R = await import('../../src/components/villa/ropa.js');
const CLAVE = 'villapug.bolsa.v1';
const guarda = (d) => { almacen.set(CLAVE, typeof d === 'string' ? d : JSON.stringify(d)); B.olvidarBolsa(); };
const de = (hueco, quien = 'matias') => Object.keys(R.PRENDAS).filter((k) => R.PRENDAS[k].hueco === hueco && R.leQueda(k, quien));

beforeEach(() => { almacen.clear(); B.olvidarBolsa(); });

test('comprar cobra una sola vez y queda guardado', () => {
  B.moverGalletas(200);
  const precio = R.PRENDAS.boina.precio;
  assert.equal(R.tienePrenda('boina'), false);
  assert.equal(B.comprarPrenda('boina', precio), true);
  assert.equal(B.comprarPrenda('boina', precio), false);
  B.olvidarBolsa();
  assert.equal(B.leerBolsa().galletas, 200 - precio);
  assert.equal(R.tienePrenda('boina'), true);
});

test('sin galletas suficientes no se compra ni se cobra', () => {
  B.moverGalletas(10);
  assert.equal(B.comprarPrenda('capaReal', R.PRENDAS.capaReal.precio), false);
  assert.equal(B.leerBolsa().galletas, 10);
  assert.equal(B.moverGalletas(-50), -10);
  assert.equal(B.leerBolsa().galletas, 0);
});

test('lo puesto llega a prendasPuestas y null regresa lo de siempre', () => {
  B.moverGalletas(5000);
  for (const [h, k] of [['sombrero', 'charro'], ['lentes', 'sol'], ['huella', 'huellaFlores']]) {
    B.comprarPrenda(k, R.buscarPrenda(k).precio);
    B.ponerPrenda('matias', h, k);
  }
  assert.deepEqual(R.prendasPuestas('matias'), { sombrero: 'charro', lentes: 'sol', huella: 'huellaFlores' });
  assert.deepEqual(R.prendasPuestas('gio'), {});
  B.ponerPrenda('matias', 'sombrero', null);
  assert.equal('sombrero' in R.prendasPuestas('matias'), false);
});

test('una bolsa rota o con prendas raras no viste nada indebido', () => {
  guarda('{esto no es json');
  assert.equal(B.leerBolsa().galletas, 0);
  guarda({ galletas: -4, compras: ['liston', 7, 'noExiste'], puesto: { matias: { sombrero: 'noExiste', lentes: 'gala', cuello: 'boina', espalda: 'alas' }, gio: { sombrero: 'liston' } } });
  assert.equal(B.leerBolsa().galletas, 0);
  assert.deepEqual(R.prendasPuestas('matias'), {}); // no existe, sin pagar, de otro hueco, sin pagar
  assert.deepEqual(R.prendasPuestas('gio'), { sombrero: 'liston' });
});

test('el catálogo tiene lo prometido', () => {
  for (const [h, n] of [['sombrero', 10], ['lentes', 8], ['cuello', 6], ['espalda', 6], ['pelaje', 5]]) assert.ok(de(h).length >= n, `${h}: ${de(h).length}`);
  assert.ok(Object.values(R.HUELLAS_PATA).filter((x) => x.precio > 0).length >= 5);
  assert.ok(Object.values(R.PRENDAS).filter((x) => x.precio && x.quien !== 'matias').length >= 5);
});

test('cada ficha está completa y su precio va con su rareza', () => {
  const fichas = Object.entries({ ...R.PRENDAS, ...R.HUELLAS_PATA });
  const tope = { comun: [0, -1], rara: [0, -1], epica: [0, -1] };
  for (const [k, x] of fichas) {
    assert.ok(x.nombre && x.texto && R.HUECOS_ROPA.includes(x.hueco), k);
    assert.ok(['matias', 'gio', 'ambos'].includes(x.quien), k);
    assert.ok(R.RAREZAS[x.rareza], k);
    assert.ok(x.precio === 0 || (x.precio >= 25 && x.precio <= 600), `${k}: ${x.precio}`);
    if (x.precio) { const t = tope[x.rareza]; t[0] = Math.min(t[0] || 999, x.precio); t[1] = Math.max(t[1], x.precio); }
  }
  assert.ok(tope.comun[1] < tope.rara[0] && tope.rara[1] < tope.epica[0], JSON.stringify(tope));
  for (const x of Object.values(R.HUELLAS_PATA)) assert.ok(x.precio === 0 || (x.colores.length && x.forma && x.signo));
});
