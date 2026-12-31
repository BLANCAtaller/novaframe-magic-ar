import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { CUSTOM_PIECE, ON_ORDER, PIECES, STOCK, dimensionsOf, findPiece, priceOf } from '../src/data/catalog.js';
import { MAGIC_PIECES } from '../src/config/magic-registry.js';
import { PAUSED_PIECES } from '../src/config/store.js';
import { STOCK_PIECES } from '../src/data/stockPieces.js';
import { addLine, cartTotal, needsDeposit, orderMessage, orderTotal, sanitizeLines, shippingCost } from '../src/lib/cart.js';

test('once piezas impresas y el resto sobre pedido, cada una con sus tres imágenes y precio', () => {
  assert.deepEqual(STOCK.map((p) => p.slug), ['alicia-lego', 'matias-banera', 'mickey-money', 'pato-millonario', 'mickey-grafiti', 'astronauta-wormhole', 'geisha-pop-art', 'cyberpunk-rojo', 'astronauta-espacial', 'astronauta-nubes-rosas', 'estatua-bubblegum']);
  assert.equal(ON_ORDER.length, 30);
  assert.equal(new Set(PIECES.map((p) => p.slug)).size, PIECES.length);
  for (const p of PIECES) {
    assert.ok(existsSync(`public${p.image}`) && existsSync(`public${p.thumb}`) && existsSync(`public/images/compartir/${p.slug}.jpg`), p.slug);
    for (const s of p.sizes) assert.ok(priceOf(p, s) > 0, `${p.slug} ${s}`);
  }
});

test('una pieza en pausa no sale en la tienda ni en la cámara', () => {
  for (const id of PAUSED_PIECES) {
    assert.equal(findPiece(id), null, id);
    assert.ok(!MAGIC_PIECES.some((piece) => piece.id === id), id);
  }
});

test('cada pieza impresa tiene imagen enderezada: activarla es solo agregarla a VISIBLE_STOCK', () => {
  for (const { slug } of STOCK_PIECES) {
    const file = slug.replace('stock-', '');
    assert.ok(existsSync(`public/images/obras/${file}.webp`) && existsSync(`public/images/obras/${file}-600.webp`), file);
  }
});

test('el precio de lista coincide con el del inventario', () => {
  for (const p of STOCK) {
    assert.equal(priceOf(p), STOCK_PIECES.find((s) => s.slug === `stock-${p.slug}`).price, p.slug);
  }
});

test('una pieza única no se puede pedir dos veces', () => {
  const line = { slug: 'astronauta-nubes-rosas', size: '42x82cm' };
  const lines = addLine(addLine([], line), line);
  assert.deepEqual(lines, [{ ...line, quantity: 1 }]);
  assert.equal(cartTotal(lines), 749);
});

test('sobre pedido sí acumula cantidad', () => {
  const line = { slug: 'tu-foto', size: '30x36cm' };
  assert.equal(cartTotal(addLine(addLine([], line), line)), 1098);
});

test('un carrito viejo o dañado no rompe ni cobra precios anteriores', () => {
  for (const bad of [null, {}, 'x', [null], [{ slug: 'boss-bunny', size: '45x60cm', quantity: 1, price: 2450 }],
    [{ slug: 'lego-alice', size: '34x56cm', quantity: 1 }], [{ slug: 'astronauta-nubes-rosas', size: '100x140cm', quantity: 1 }], [{ slug: 'city-reflection', size: '42x82cm', quantity: 1 }], [{ slug: 'el-beso', size: '60x90cm', quantity: 1 }], [{ slug: 'la-noche-estrellada', size: '100x140cm', quantity: 1 }], [{ slug: 'tu-foto', size: '30x36cm', quantity: 'NaN' }], [{ slug: 'matias-bubble-bath', size: '30x36cm', quantity: 1 }], [{ slug: 'mickey-money', size: '50x50cm', quantity: 1 }], [{ slug: 'mario-vitral', size: '34x56cm', quantity: 1 }]]) {
    assert.deepEqual(sanitizeLines(bad), []);
  }
  assert.equal(cartTotal([{ slug: 'astronauta-nubes-rosas', size: '42x82cm', quantity: 1, price: 1 }]), 749);
});

test('las piezas horizontales se miden acostadas', () => {
  assert.deepEqual(dimensionsOf({ landscape: true, sizes: ['60x80cm'] }, '60x80cm'), { width: 80, height: 60 });
});

test('la foto horizontal del cliente se pide acostada y no se mezcla con la vertical', () => {
  const line = { slug: 'tu-foto', size: '90x120cm' };
  const lines = addLine(addLine([], line), { ...line, landscape: true });
  assert.equal(lines.length, 2);
  const message = orderMessage({ lines, customer: { name: 'Ana', phone: '6141234567', delivery: 'home' }, folio: 'NF-1' });
  assert.ok(message.includes('90 × 120 cm') && message.includes('120 × 90 cm'));
});

test('el mensaje del pedido lleva pieza, medida, total y entrega', () => {
  const message = orderMessage({
    lines: [{ slug: 'astronauta-nubes-rosas', size: '42x82cm', quantity: 1 }, { slug: CUSTOM_PIECE.slug, size: '90x120cm', quantity: 1 }],
    customer: { name: ' Ana ', phone: '6141234567', delivery: 'shipping', zone: 'Delicias' },
    folio: 'NF-ABCDE',
  });
  for (const text of ['Astronauta Nubes Rosas', '42 × 82 cm', '$2,539', 'Envío: $360', '*Total: $2,899*', 'Nombre: Ana', 'Delicias', 'NF-ABCDE', 'mando mi foto']) {
    assert.ok(message.includes(text), text);
  }
  assert.ok(!message.includes('admin'));
  assert.ok(needsDeposit([{ size: '90x120cm' }]));
});

test('el envío cuesta $180 por pieza y es gratis solo arriba de $3,000', () => {
  const photo = (size, quantity) => [{ slug: 'tu-foto', size, quantity }];
  assert.equal(shippingCost(photo('50x70cm', 1), 'shipping'), 180);
  assert.equal(shippingCost(photo('50x70cm', 2), 'shipping'), 360);
  assert.equal(orderTotal(photo('50x70cm', 2), 'shipping'), 679 * 2 + 360);
  assert.equal(shippingCost(photo('50x70cm', 2), 'home'), 0);
  // 599 × 5 = 2,995 todavía paga; 2,190 + 849 = 3,039 ya no.
  assert.equal(shippingCost(photo('42x52cm', 5), 'shipping'), 900);
  const big = [...photo('100x140cm', 1), ...photo('60x90cm', 1)];
  assert.equal(shippingCost(big, 'shipping'), 0);
  const customer = { name: 'Ana', phone: '6141234567', zone: 'Delicias' };
  assert.ok(orderMessage({ lines: big, customer: { ...customer, delivery: 'shipping' }, folio: 'NF-1' }).includes('Envío: gratis'));
  assert.ok(!orderMessage({ lines: big, customer: { ...customer, delivery: 'home' }, folio: 'NF-1' }).includes('Envío'));
});

test('una obra en otra medida se pide a precio de lista, con cantidad y por confirmar', () => {
  const other = { slug: 'astronauta-nubes-rosas', size: '60x90cm' };
  const lines = addLine(addLine(addLine([], other), other), { slug: 'astronauta-nubes-rosas', size: findPiece('astronauta-nubes-rosas').sizes[0] });
  assert.deepEqual(lines.map((l) => l.quantity), [2, 1]);
  const message = orderMessage({ lines, customer: { name: 'Ana', phone: '6141234567', delivery: 'home' }, folio: 'NF-1' });
  assert.ok(message.includes('60 × 90 cm · otra medida, por confirmar · $1,998') && message.includes('lista para entregar'));
});

test('la subida del 30-dic va en las obras; «Tu foto» conserva la lista anterior', () => {
  assert.deepEqual(['42x82cm', '50x70cm'].map((size) => priceOf(findPiece('astronauta-nubes-rosas'), size)), [749, null]);
  assert.deepEqual(findPiece('la-noche-estrellada').sizes.map((s) => priceOf(findPiece('la-noche-estrellada'), s)), [549, 679, 949]);
  assert.deepEqual(findPiece('la-gran-ola').sizes.map((s) => priceOf(findPiece('la-gran-ola'), s)), [699, 799, 999, 2490]);
  assert.deepEqual(['30x40cm', '42x52cm', '100x140cm'].map((s) => priceOf(CUSTOM_PIECE, s)), [569, 599, 2190]);
});
