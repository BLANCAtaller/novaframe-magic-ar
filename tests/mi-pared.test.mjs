import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCm, roomFromPhoto } from '../src/components/sala/escala.js';

test('la escala sale de lo que el cliente midió', () => {
  // Una puerta de 80 cm que ocupa un cuarto de la foto de 1024 puntos.
  const room = roomFromPhoto('blob:x', { a: 0.5, b: 0.25, cm: 80, x: 0.5, y: 0.4 });
  assert.equal(room.pxPerCm, 3.2);
  assert.ok(Math.abs(room.usableCm - 320 * 0.98) < 0.001);
});

test('cerca de la orilla solo cuenta el lado corto', () => {
  const room = roomFromPhoto('blob:x', { a: 0, b: 0.25, cm: 80, x: 0.25, y: 0.4 });
  assert.ok(Math.abs(room.usableCm - 160 * 0.98) < 0.001);
});

test('acepta centímetros escritos a mano y rechaza lo que no sirve', () => {
  assert.equal(parseCm(' 80 '), 80);
  assert.equal(parseCm('27,9 cm'), 27.9);
  for (const bad of ['', '0', '4', '900', 'ochenta', '-20', '1e2']) assert.equal(parseCm(bad), null, bad);
});
