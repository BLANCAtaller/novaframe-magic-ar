import test from 'node:test';
import assert from 'node:assert/strict';
import { cameraAt, hangAt, settle, startView, turn, walk, zoom } from '../src/components/sala/recorrido.js';
import { sizesToTry } from '../src/data/catalog.js';
import { PIECES } from '../src/data/catalog.js';
import { PRICE_LIST } from '../src/config/store.js';

const start = startView({ width: 1, height: 0.82, focus: 2.3, aspect: 0.5 });
const inside = ({ x, y, z }) => Math.abs(x) <= 3.2 && y >= -1.5 && y <= 1.28 && z >= 0 && z <= 6.4;

test('la cámara nunca sale del cuarto, se mueva como se mueva', () => {
  let v = start;
  let n = 7;
  const random = () => { n = (n * 16807) % 2147483647; return n / 2147483647 - 0.5; };
  for (let i = 0; i < 4000; i += 1) {
    v = [() => walk(v, random() * 2, random() * 2), () => turn(v, random() * 2, random()), () => zoom(v, 1 + random(), { x: random() * 4, y: random() })][i % 3]();
    const c = cameraAt(v, [[-1.2, 1.2, 0, 1.05, 0.95]]);
    assert.ok(inside(c) && Object.values(c).every(Number.isFinite), JSON.stringify({ v, c }));
  }
});

test('la cámara pasa por encima del sofá y no por dentro', () => {
  const c = cameraAt(settle({ x: 0, y: -1, z: 0, yaw: 0, pitch: 0, d: 0.6 }), [[-1.2, 1.2, 0, 1.05, 0.95]]);
  assert.ok(c.y > -1.5 + 0.95);
});

test('avanzar acerca a la pared y retroceder regresa', () => {
  const near = walk(start, 1, 0);
  assert.ok(cameraAt(near).z < cameraAt(start).z - 0.8);
  assert.ok(Math.abs(cameraAt(walk(near, -1, 0)).z - cameraAt(start).z) < 0.1);
});

test('caminar de lado mueve a la derecha', () => {
  assert.ok(cameraAt(walk({ ...start, yaw: 0 }, 0, 1)).x > cameraAt({ ...start, yaw: 0 }).x + 0.9);
});

test('en medio del cuarto se puede dar la vuelta completa', () => {
  assert.ok(Math.abs(turn({ ...start, z: 2.5 }, 3).yaw - (start.yaw + 3)) < 1e-9);
});

test('un cuadro no se sale de la pared y se alinea con el vecino', () => {
  const a = hangAt({ x: 9, y: 9, width: 0.8, height: 1 });
  assert.ok(a.x + 0.4 <= 3.2 && a.y + 0.5 <= 1.28);
  assert.equal(hangAt({ x: 1, y: 0.02, width: 0.4, height: 0.6 }, [{ x: 0, y: 0, width: 0.4, height: 0.8 }]).y, 0);
});

test('las medidas para probar salen de la lista de precios, con su precio, y traen la que se vende', () => {
  PIECES.forEach((piece) => {
    const sizes = sizesToTry(piece);
    sizes.forEach((s) => assert.equal(s.price, PRICE_LIST[s.size]));
    piece.sizes.forEach((size) => assert.ok(sizes.some((s) => s.size === size && s.ready)));
    if (piece.type === 'stock') assert.equal(sizes.length >= 2, piece.otherSizes?.length !== 0, piece.slug);
  });
});
