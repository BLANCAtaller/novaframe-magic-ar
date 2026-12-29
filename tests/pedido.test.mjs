import test from 'node:test';
import assert from 'node:assert/strict';
import { depositAmount, orderMessage } from '../src/lib/cart.js';
import {
  EMPTY_CUSTOMER, orderSignature, parseCustomer, parseOrder, phoneDigits,
  sameLines, toOrderCustomer, validateCustomer, whatsappUrl,
} from '../src/lib/pedido.js';

const customer = { ...EMPTY_CUSTOMER, name: ' Ana  López ', phone: '+52 (614) 123-4567', colonia: 'Centro', ciudad: 'Parral, Chih.' };
const lines = [{ slug: 'geisha-pop-art', size: undefined, quantity: 1 }];
const matias = [{ slug: 'matias-bubble-bath', size: '60x80cm', quantity: 2 }];

test('acepta el teléfono como la gente lo escribe', () => {
  for (const p of ['6141234567', '614 123 4567', '614-123-4567', '+52 614 123 4567', '+52 1 614 123 4567', '(614) 123.4567', ' 526141234567 ']) {
    assert.equal(phoneDigits(p), '6141234567', p);
  }
});

test('rechaza teléfonos incompletos, de otro país o con letras', () => {
  for (const p of ['', '614123456', '61412345678', '+1 915 123 4567', '614 123 4567 ext', 'abc', '0141234567', null]) {
    assert.equal(phoneDigits(p), null, String(p));
  }
});

test('los errores salen en el orden de la pantalla y piden colonia o ciudad según la entrega', () => {
  assert.deepEqual(Object.keys(validateCustomer(EMPTY_CUSTOMER)), ['name', 'phone', 'colonia']);
  assert.deepEqual(Object.keys(validateCustomer({ ...EMPTY_CUSTOMER, delivery: 'shipping' })), ['name', 'phone', 'ciudad']);
  assert.deepEqual(validateCustomer(customer), {});
});

test('la colonia no se manda como ciudad de envío', () => {
  assert.equal(toOrderCustomer(customer).zone, 'Centro');
  assert.equal(toOrderCustomer({ ...customer, delivery: 'shipping' }).zone, 'Parral, Chih.');
  assert.equal(toOrderCustomer(customer).name, 'Ana López');
  assert.equal(toOrderCustomer(customer).phone, '614 123 4567');
});

test('datos guardados dañados no rompen el formulario', () => {
  for (const raw of [null, '', '{', 'null', '[]', '5', '{"name":5,"delivery":"x"}']) assert.deepEqual(parseCustomer(raw), EMPTY_CUSTOMER, String(raw));
  assert.equal(parseCustomer(JSON.stringify({ name: 'Ana', phone: {} })).name, 'Ana');
});

test('un pedido guardado dañado se ignora y uno bueno se recupera', () => {
  const good = { folio: 'NF-ABC12', lines: matias, customer: toOrderCustomer(customer), saved: 'sent' };
  assert.deepEqual(parseOrder(JSON.stringify(good)), good);
  for (const bad of ['{', '{}', JSON.stringify({ ...good, folio: '<b>' }), JSON.stringify({ ...good, lines: [] }), JSON.stringify({ ...good, customer: { name: 'x' } })]) {
    assert.equal(parseOrder(bad), null, bad);
  }
});

test('la firma cambia solo cuando cambia el pedido', () => {
  const c = toOrderCustomer(customer);
  assert.equal(orderSignature(matias, c), orderSignature([...matias], { ...c }));
  assert.notEqual(orderSignature(matias, c), orderSignature([{ ...matias[0], quantity: 3 }], c));
  assert.notEqual(orderSignature(matias, c), orderSignature(matias, { ...c, notes: 'x' }));
  assert.equal(sameLines(matias, lines), false);
});

test('una foto acostada y una vertical son pedidos distintos, y el mensaje dice la medida girada', () => {
  const c = toOrderCustomer(customer);
  const vertical = [{ slug: 'tu-foto', size: '90x120cm', quantity: 1 }];
  const acostada = [{ ...vertical[0], landscape: true }];
  assert.notEqual(orderSignature(vertical, c), orderSignature(acostada, c));
  assert.equal(sameLines(vertical, acostada), false);
  const saved = parseOrder(JSON.stringify({ folio: 'NF-1', lines: acostada, customer: c }));
  assert.match(orderMessage({ ...saved }), /120 × 90 cm/);
  assert.equal(depositAmount(acostada), 745);
  assert.match(orderMessage({ lines: acostada, customer: toOrderCustomer(customer), folio: 'NF-1' }), /Anticipo del 50% de las piezas grandes: \$745/);
});

test('el anticipo es la mitad de las piezas grandes, no de todo el carrito', () => {
  assert.equal(depositAmount([...matias, { slug: 'tu-foto', size: '90x120cm', quantity: 1 }]), 745);
  assert.equal(depositAmount(matias), 0);
});

test('el enlace conserva acentos, saltos y emojis, y no falla con un emoji cortado', () => {
  const text = 'Matías ×2\n& "ñ" 🎨 #1';
  assert.equal(new URL(whatsappUrl('526321059822', text)).searchParams.get('text'), text);
  assert.doesNotThrow(() => whatsappUrl('526321059822', '🎨'.slice(0, 1)));
});
