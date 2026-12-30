import assert from "node:assert/strict";
import test from "node:test";
import { createContactDetector } from "../src/lib/magic/contact.js";
import { aim, createPiece, findShoulder, movePiece } from "../src/lib/magic/loose-pieces.js";

const SIZE = 256;
const ASPECT = 0.75;
// Un cuerpo de bordes rectos, en fracciones de la imagen.
function bodyAt(left, top, right, bottom, version = 1) {
  const pixels = new Uint8Array(SIZE * SIZE);
  for (let r = Math.floor(top * SIZE); r < bottom * SIZE; r++) pixels.fill(255, r * SIZE + Math.floor(left * SIZE), r * SIZE + Math.floor(right * SIZE));
  return { pixels, size: SIZE, version };
}
const still = { vx: 0, vy: 0, size: 0.03, shade: null, spin: 0 };
function run(piece, seconds, body, step = 1 / 20) {
  for (let t = 0; t < seconds; t += step) if (!movePiece(piece, step, body, ASPECT)) return false;
  return true;
}

test("un ladrillo que cae se queda sobre el hombro, y sin nadie sigue de largo", () => {
  const body = bodyAt(0.3, 0.5, 0.7, 1);
  const piece = createPiece("bricks", { x: 0.375, y: 0.1, ...still });
  assert.ok(run(piece, 3, body));
  assert.ok(Math.abs(piece.y - 0.5) < 0.02, `quedó en ${piece.y}`);
  assert.equal(run(createPiece("bricks", { x: 0.375, y: 0.1, ...still }), 3, null), false);
});

test("si la persona se quita, el ladrillo cae", () => {
  const piece = createPiece("bricks", { x: 0.375, y: 0.3, ...still });
  run(piece, 2, bodyAt(0.3, 0.5, 0.7, 1));
  const resting = piece.y;
  run(piece, 0.5, null);
  assert.ok(piece.y > resting + 0.1);
});

test("la burbuja truena al tocar a la persona", () => {
  const piece = createPiece("bubbles", { x: 0.1, y: 0.7, ...still, vx: 0.5 });
  assert.equal(run(piece, 3, bodyAt(0.4, 0.3, 0.8, 1)), false);
  assert.notEqual(piece.poppedAt, null);
});

test("lo que lanza el cuadro cae donde apunta", () => {
  for (const kind of ["bricks", "stars", "drops", "bubbles"]) {
    const [from, to] = [{ x: 0.1, y: 0.4 }, { x: 0.6, y: 0.5 }];
    const piece = createPiece(kind, { ...still, ...from, ...aim(kind, from, to, 1) });
    for (let i = 0; i < 100; i++) movePiece(piece, 0.01, null, ASPECT);
    assert.ok(Math.hypot(piece.x - to.x, piece.y - to.y) < 0.02, `${kind}: ${piece.x}, ${piece.y}`);
  }
});

test("apunta a la cabeza o los hombros, y no inventa si no hay nadie", () => {
  const { y } = findShoulder(bodyAt(0.5, 0.4, 0.9, 1), ASPECT, () => 0.5);
  assert.ok(Math.abs(y - 0.4) < 0.02);
  assert.equal(findShoulder(bodyAt(0, 0, 0, 0), ASPECT), null);
});

test("avisa una vez cuando la mano llega al cuadro, no mientras se queda quieta", () => {
  const project = (u, v) => ({ x: 0.1 + u * 0.5, y: 0.2 + v * 0.6 });
  const contacts = createContactDetector();
  assert.equal(contacts.check("a", 0, bodyAt(0.8, 0.3, 1, 1, 1), project), null, "a un lado");
  const touch = contacts.check("a", 100, bodyAt(0.5, 0.45, 1, 0.55, 2), project);
  assert.ok(touch.u > 0.75 && Math.abs(touch.v - 0.5) < 0.1, JSON.stringify(touch));
  assert.equal(contacts.check("a", 5000, bodyAt(0.5, 0.45, 1, 0.55, 3), project), null, "quieta");
  assert.ok(contacts.check("a", 9000, bodyAt(0.3, 0.45, 1, 0.55, 4), project), "sigue avanzando");
});
