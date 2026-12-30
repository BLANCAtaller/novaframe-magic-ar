import assert from "node:assert/strict";
import test from "node:test";
import { fillDisc, fillQuad, readBody } from "../src/lib/magic/people-mask.js";

const SIZE = 40;
// Pinta rectángulos [x, y, ancho, alto] con un valor sobre un fondo.
function draw(Type, base, value, ...boxes) {
  const out = new Type(SIZE * SIZE).fill(base);
  for (const [x, y, w, h] of boxes) for (let r = y; r < y + h; r++) out.fill(value, r * SIZE + x, r * SIZE + x + w);
  return out;
}
const outside = draw(Uint8Array, 255, 0, [5, 5, 20, 30]); // el cuadro
const at = (body, x, y) => body[y * SIZE + x];

test("la mano que entra desde afuera tapa el cuadro, y un hueco suelto no", () => {
  const confidence = draw(Float32Array, 0, 0.95, [28, 10, 12, 30], [20, 20, 8, 4], [8, 10, 6, 6]);
  const covered = draw(Uint8Array, 0, 255, [18, 18, 7, 8], [8, 10, 6, 6]);
  const body = new Uint8Array(SIZE * SIZE);
  assert.equal(readBody(confidence, outside, covered, SIZE, body), true);
  assert.ok(at(body, 32, 20) > 200, "la persona, afuera");
  assert.ok(at(body, 21, 21) > 200, "su mano, sobre el cuadro");
  assert.equal(at(body, 10, 12), 0, "la cara pintada");
});

test("sin nadie afuera no hay persona, aunque la pintada parezca tapada", () => {
  const face = [8, 10, 10, 12];
  const body = new Uint8Array(SIZE * SIZE).fill(9);
  assert.equal(readBody(draw(Float32Array, 0, 0.95, face), outside, draw(Uint8Array, 0, 255, face), SIZE, body), false);
  assert.ok(body.every((value) => value === 0));
});

test("con el cuadro llenando la pantalla, entra por la orilla de la imagen", () => {
  const arm = [30, 20, 10, 6];
  const body = new Uint8Array(SIZE * SIZE);
  assert.equal(readBody(draw(Float32Array, 0, 0.95, arm), draw(Uint8Array, 0, 0), draw(Uint8Array, 0, 255, arm), SIZE, body), true);
  assert.ok(at(body, 31, 22) > 200);
});

test("rellena cuadros inclinados y círculos, también los que se salen", () => {
  const area = (values) => values.reduce((total, value) => total + value, 0);
  const quad = new Uint8Array(SIZE * SIZE);
  fillQuad(quad, SIZE, [[20, 5], [35, 20], [20, 35], [5, 20]], 1);
  assert.ok(Math.abs(area(quad) - 450) < 35, `${area(quad)}`);
  const disc = new Uint8Array(SIZE * SIZE);
  fillDisc(disc, SIZE, [20, 20], 8, 1);
  assert.ok(Math.abs(area(disc) - Math.PI * 64) < 10, `${area(disc)}`);
  fillDisc(disc, SIZE, [-3, 50], 20, 1);
  fillQuad(quad, SIZE, [[-50, -50], [90, -50], [90, 90], [-50, 90]], 1);
  assert.equal(area(quad), SIZE * SIZE);
});
