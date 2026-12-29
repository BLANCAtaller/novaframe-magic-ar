import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { AVAILABLE_STOCK, STOCK_PIECES } from '../src/data/stockPieces.js';
import { toWhatsAppNumber } from '../src/lib/phone.js';

test('hay 14 piezas únicas que suman el total del inventario', () => {
  assert.equal(AVAILABLE_STOCK.length, 14);
  assert.equal(new Set(STOCK_PIECES.map((p) => p.id)).size, 14);
  assert.ok(STOCK_PIECES.every((p) => p.unitsInStock === 1));
  assert.equal(STOCK_PIECES.reduce((sum, p) => sum + p.price, 0), 7239);
});

test('cada pieza tiene su foto', () => {
  for (const p of STOCK_PIECES) assert.ok(existsSync(`public${p.imageUrl}`), p.imageUrl);
});

test('el teléfono siempre queda como 52 + 10 dígitos', () => {
  for (const phone of ['6321059822', '526321059822', '5216321059822', '+52 632 105 9822']) {
    assert.equal(toWhatsAppNumber(phone), '526321059822');
  }
});
