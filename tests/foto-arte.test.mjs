import test from 'node:test';
import assert from 'node:assert/strict';
import { addLine, cartCount, cartTotal, depositAmount, detailLines, orderMessage, sanitizeLines, shippingCost } from '../src/lib/cart.js';
import { priceOf, CUSTOM_PIECE } from '../src/data/catalog.js';
import { newPhotoId } from '../src/config/foto-arte.js';
import { bestSize, repeatsOf, splitCrop } from '../src/components/obras/encuadre.js';

const foto = { slug: 'tu-foto', size: '50x70cm', quantity: 1 };
const customer = { name: 'Ana', phone: '614 000 0000', delivery: 'home', zone: 'Centro', notes: '' };
const list = priceOf(CUSTOM_PIECE, '50x70cm');

test('el estilo no cambia el precio; partida en tres cuesta, pesa y se manda como tres', () => {
  assert.equal(cartTotal([{ ...foto, style: 'oleo' }]), list);
  const split = [{ ...foto, panels: 3, frame: 'wood' }];
  assert.equal(cartTotal(split), 3 * (list + 200));
  assert.equal(cartCount(split), 3);
  assert.equal(shippingCost([{ ...foto, size: '30x40cm', panels: 3 }], 'shipping'), 540);
  const big = [{ ...foto, size: '100x140cm', panels: 3 }];
  assert.equal(depositAmount(big), cartTotal(big) / 2);
});

test('el mensaje dice estilo, partición y qué foto es, sin poner por cotizar lo que va incluido', () => {
  const text = orderMessage({ lines: [{ ...foto, style: 'pop', panels: 3, photo: 'AB23', frame: 'wood' }], customer, folio: 'NF-1' });
  assert.match(text, /\+ En 3 cuadros\n/);
  assert.match(text, /\+ Estilo: Pop\n/);
  assert.match(text, /\+ Marco: Madera · \$600/);
  assert.match(text, /\n {3}Foto AB23\n/);
  assert.doesNotMatch(text, /por cotizar/);
});

test('dos fotos distintas son dos renglones; la misma suma', () => {
  const lines = addLine(addLine(addLine([], { ...foto, photo: 'AB23' }), { ...foto, photo: 'CD45' }), { ...foto, photo: 'AB23' });
  assert.deepEqual(detailLines(lines).map((l) => [l.photo, l.quantity]), [['AB23', 2], ['CD45', 1]]);
});

test('lo inventado se descarta y las obras no llevan estilo', () => {
  assert.deepEqual(sanitizeLines([{ ...foto, style: 'x', panels: 7, photo: '<b>' }]), [foto]);
  assert.equal(sanitizeLines([{ slug: 'los-girasoles', size: '60x80cm', quantity: 1, style: 'oleo', panels: 3 }])[0].panels, undefined);
  for (let i = 0; i < 50; i += 1) assert.match(newPhotoId(), /^[A-Z2-9]{4}$/);
});

test('la medida recomendada es la más grande que se ve nítida, y baja con fotos chicas', () => {
  const at = { x: 0.5, y: 0.5, zoom: 1 };
  const size = (width, height, panels) => bestSize({ width, height }, { landscape: width > height, position: at, panels });
  assert.equal(size(300, 400), null);
  const medium = size(1500, 2000);
  const large = size(6000, 8000);
  assert.ok(CUSTOM_PIECE.sizes.indexOf(medium) < CUSTOM_PIECE.sizes.indexOf(large));
  assert.equal(large, '100x140cm');
});

test('los tres cuadros juntos son el recorte completo', () => {
  const parts = splitCrop({ x: 10, y: 5, width: 90, height: 40 }, 3);
  assert.deepEqual(parts.map((p) => p.x), [10, 40, 70]);
  assert.ok(parts.every((p) => p.width === 30 && p.height === 40 && p.y === 5));
  assert.equal(splitCrop({ x: 0, y: 0, width: 9, height: 4 }, 1).length, 1);
});

test('el pop en tres repite la foto entera en vez de partirla', () => {
  assert.equal(repeatsOf('pop', 3), 3);
  assert.equal(repeatsOf('oleo', 3), 1);
  assert.equal(repeatsOf('pop', 1), 1);
});
