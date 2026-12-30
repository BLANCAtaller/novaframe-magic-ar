import test from 'node:test';
import assert from 'node:assert/strict';
import { addLine, cartTotal, detailLines, lineKey, needsQuote, orderMessage, sanitizeLines } from '../src/lib/cart.js';
import { orderSignature, sameLines } from '../src/lib/pedido.js';
import { deliveryFor, isPostalCode, zoneOf } from '../src/lib/envio.js';

const foto = { slug: 'tu-foto', size: '60x80cm', quantity: 1 };
const unica = { slug: 'astronauta-nubes-rosas', size: '42x82cm', quantity: 1 };
const customer = { name: 'Ana', phone: '614 000 0000', delivery: 'home', zone: 'Centro', notes: '' };

test('el marco y la luz suman $200 cada uno por cuadro y salen con su precio en el mensaje', () => {
  assert.equal(cartTotal([{ ...foto, frame: 'wood' }]), 999);
  assert.equal(cartTotal([{ ...foto, light: 'rgb' }]), 999);
  const lines = [{ ...foto, frame: 'wood', light: 'rgb', quantity: 2 }];
  assert.equal(cartTotal(lines), 2398);
  assert.equal(needsQuote(lines), false);
  const message = orderMessage({ lines, customer, folio: 'NF-1' });
  assert.match(message, /sobre pedido · \$1,598/);
  assert.match(message, /\+ Marco: Madera · \$400/);
  assert.match(message, /\+ Luz LED: Luz de color · \$400/);
  assert.match(message, /\*Total: \$2,398\*/);
});

test('desde 80x100 el marco y la luz van por cotizar; en 70x90 todavía tienen precio', () => {
  for (const size of ['80x100cm', '90x120cm', '100x140cm']) {
    const lines = [{ ...foto, size, frame: 'gold', light: 'app' }];
    assert.equal(cartTotal(lines), cartTotal([{ ...foto, size }]), size);
    const message = orderMessage({ lines, customer, folio: 'NF-1' });
    assert.match(message, /\+ Marco: Oro \(por cotizar\)/);
    assert.match(message, /\+ Luz LED: Desde el celular \(por cotizar\)/);
    assert.match(message, /Total sin lo que está por cotizar/);
  }
  assert.equal(cartTotal([{ ...foto, size: '70x90cm', frame: 'gold' }]), 1149);
});

test('el diseño del regalo sigue por cotizar aunque el marco tenga precio', () => {
  const lines = [{ ...foto, frame: 'gold', gift: { names: 'Ana' } }];
  assert.equal(cartTotal(lines), 999);
  assert.equal(needsQuote(lines), true);
  assert.match(orderMessage({ lines, customer, folio: 'NF-1' }), /\+ Nombres: Ana \(por cotizar\)/);
});

test('un pedido sin acabados se escribe igual que siempre', () => {
  const message = orderMessage({ lines: [foto], customer, folio: 'NF-1' });
  assert.doesNotMatch(message, /cotizar/);
  assert.equal(lineKey(foto), 'tu-foto|60x80cm');
});

test('la misma foto con y sin marco son dos renglones; una pieza única sigue siendo una', () => {
  assert.equal(addLine([foto], { ...foto, frame: 'gold' }).length, 2);
  const lines = addLine([unica], { ...unica, frame: 'gold' });
  assert.equal(lines.length, 1);
  assert.equal(lines[0].quantity, 1);
  assert.equal(lines[0].frame, 'gold');
});

test('cambiar el marco de una pieza única da otro pedido', () => {
  const framed = [{ ...unica, frame: 'gold' }];
  assert.equal(sameLines([unica], framed), false);
  assert.notEqual(orderSignature([unica], customer), orderSignature(framed, customer));
});

test('acabados dañados o inventados se descartan sin perder la pieza', () => {
  const [line] = sanitizeLines([{ ...foto, frame: 'diamante', light: 7, gift: { names: 5, photos: 'x', song: '   ' } }]);
  assert.deepEqual(line, foto);
  assert.equal(sanitizeLines([{ ...unica, gift: { names: 'Ana' } }])[0].gift, undefined);
});

test('el regalo recorta textos largos y llega completo al mensaje', () => {
  const gift = { names: `  Ana  y\nLuis ${'x'.repeat(60)}`, date: '14 feb 2027', song: 'https://open.spotify.com/track/1', photos: 9, video: true };
  const [line] = detailLines([{ ...foto, gift }]);
  assert.equal(line.gift.names.length, 40);
  assert.equal(line.gift.photos, 4);
  const message = orderMessage({ lines: [{ ...foto, gift }], customer, folio: 'NF-1' });
  for (const row of ['Collage de 4 fotos', 'Fecha: 14 feb 2027', 'Canción: https://open.spotify.com/track/1', 'Video que se ve con el celular', 'mis fotos']) assert.ok(message.includes(row), row);
});

test('el código postal decide la entrega', () => {
  for (const cp of ['31000', '31120', ' 31470 ', '31499']) assert.equal(zoneOf(cp), 'city', cp);
  assert.equal(zoneOf('31625'), 'nearby');
  for (const cp of ['01000', '06700', '32000', '30999', '31500', '99999']) assert.equal(zoneOf(cp), 'mexico', cp);
  for (const cp of ['', '3112', '311200', '00999', 'abcde', null]) assert.equal(isPostalCode(cp), false, String(cp));
  assert.equal(deliveryFor('city'), 'home');
  assert.equal(deliveryFor('nearby'), 'shipping');
});
