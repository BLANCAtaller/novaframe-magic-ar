import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { AVAILABLE_STOCK, STOCK_PIECES } from '../src/data/stockPieces.js';
import { PIECES } from '../src/data/catalog.js';
import { PUBLIC_CATALOG } from '../src/data/catalogo-publico.js';
import { problemsOf } from '../scripts/actualizar-catalogo.mjs';
import { toWhatsAppNumber } from '../src/lib/phone.js';

test('las 12 piezas impresas suman el total de la lista', () => {
  assert.equal(AVAILABLE_STOCK.length, 12);
  assert.equal(new Set(STOCK_PIECES.map((p) => p.id)).size, 12);
  assert.ok(STOCK_PIECES.every((p) => p.unitsInStock === 1));
  assert.equal(STOCK_PIECES.reduce((sum, p) => sum + p.price, 0), 8398);
});

test('cada pieza tiene su foto', () => {
  for (const p of PIECES) assert.ok(existsSync(`public${p.photo ?? p.image}`), p.slug);
});

test('el teléfono siempre queda como 52 + 10 dígitos', () => {
  for (const phone of ['6321059822', '526321059822', '5216321059822', '+52 632 105 9822']) {
    assert.equal(toWhatsAppNumber(phone), '526321059822');
  }
});

test('los datos públicos son válidos y no dejan pasar costos ni márgenes', () => {
  assert.deepEqual(problemsOf(PUBLIC_CATALOG), []);
  const [first, ...rest] = PUBLIC_CATALOG.pieces;
  const withPiece = (piece) => problemsOf({ ...PUBLIC_CATALOG, pieces: [piece, ...rest] });
  assert.match(withPiece({ ...first, costo: 1 }).join(), /costo.*no es público/);
  assert.match(problemsOf({ ...PUBLIC_CATALOG, margen: 1 }).join(), /margen.*no es público/);
  assert.equal(withPiece({ ...first, units: -1 }).length, 1);
  assert.equal(withPiece({ ...first, size: '99x99cm' }).length, 1);
  assert.equal(withPiece(rest[0]).length, 1);
  assert.notEqual(problemsOf(null).length, 0);
});
