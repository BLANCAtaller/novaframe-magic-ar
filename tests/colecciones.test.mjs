import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PIECES, defaultSize } from '../src/data/catalog.js';
import { ANIMATED, GAMES, SECTIONS, UNPLACED, gamePrice, layoutOf } from '../src/data/colecciones.js';
import { cartTotal, gameDiscounts, orderMessage, orderTotal, shippingCost } from '../src/lib/cart.js';

const game = (id) => GAMES.find((g) => g.id === id);
const linesOf = (g) => g.pieces.map((p) => ({ slug: p.slug, size: defaultSize(p), quantity: 1 }));

test('cada obra está en una sola sección y ninguna sección queda vacía', () => {
  assert.deepEqual(UNPLACED.map((p) => p.slug), []);
  assert.equal(SECTIONS.reduce((sum, s) => sum + s.pieces.length, 0), PIECES.length);
  assert.ok(SECTIONS.every((s) => s.pieces.length));
});

test('los juegos se venden completos y solo se dice que interactúan si la cámara reconoce todas sus obras', () => {
  assert.deepEqual(GAMES.map((g) => g.id), ['rojo-japon', 'money', 'van-gogh', 'purpura']);
  for (const g of GAMES.filter((x) => x.joint)) assert.ok(g.pieces.every((p) => p.ar), g.id);
  for (const g of GAMES) for (const p of layoutOf(g).places) assert.ok(p.x >= 0 && p.x + p.w <= 1.0001 && p.y + p.h <= 1.0001, g.id);
});

test('el visor trae la animación y los archivos de cada obra que promete', () => {
  const scene = readFileSync('src/components/vivo/animadas.js', 'utf8');
  for (const { slug } of ANIMATED) assert.match(scene, new RegExp(`(^|\\s)'?${slug}'?: \\{`), slug);
  for (const [file] of scene.matchAll(/\/(images|video)\/[\w/-]+\.(webp|mp4)/g)) assert.ok(existsSync(`public${file}`), file);
});

test('el juego completo baja 10%, y sin una de sus obras no baja nada', () => {
  assert.deepEqual(gamePrice(game('rojo-japon')), { apart: 1498, together: 1348 });
  for (const g of GAMES) {
    assert.equal(cartTotal(linesOf(g)), gamePrice(g).together, g.id);
    assert.deepEqual(gameDiscounts(linesOf(g).slice(1)), [], g.id);
  }
});

test('el descuento no toca marco, luz ni envío', () => {
  const lines = linesOf(game('rojo-japon'));
  assert.equal(cartTotal([{ ...lines[0], frame: 'negro', light: 'calida' }, lines[1]]) >= 1348, true);
  assert.equal(gameDiscounts([{ ...lines[0], frame: 'negro' }, lines[1]])[0].amount, 150);
  assert.equal(shippingCost(lines, 'shipping'), 360);
  assert.equal(orderTotal(lines, 'shipping'), 1348 + 360);
});

test('dos juegos iguales descuentan dos veces y una obra suelta de más no', () => {
  const lines = linesOf(game('van-gogh')).map((l) => ({ ...l, quantity: 2 }));
  const [two] = gameDiscounts(lines);
  assert.equal(two.sets, 2);
  assert.equal(two.amount, 2 * (2037 - 1833));
  assert.equal(gameDiscounts([{ ...lines[0], quantity: 3 }, ...lines.slice(1)])[0].amount, two.amount);
});

test('el pedido por WhatsApp explica el descuento', () => {
  const text = orderMessage({ lines: linesOf(game('money')), folio: 'NF-1', customer: { name: 'Ana', phone: '6141234567', delivery: 'home' } });
  assert.match(text, /Por separado: \$1,877/);
  assert.match(text, /Descuento juego Money: -\$188/);
  assert.match(text, /\*Total: \$1,689\*/);
});

test('las obras ya impresas van primero en su sección y La gran ola sigue sobre pedido', () => {
  for (const s of SECTIONS) {
    const types = s.pieces.map((p) => p.type === 'stock');
    assert.equal(types.lastIndexOf(true) < (types.indexOf(false) + 1 || Infinity), true, s.id);
  }
  assert.equal(PIECES.find((p) => p.slug === 'la-gran-ola').type, 'order');
});
