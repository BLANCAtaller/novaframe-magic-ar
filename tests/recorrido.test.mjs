import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { anyTouch, cameraAt, hangAt, hangFree, pushApart, rowHeight, settle, startView, turn, walk, zoom } from '../src/components/sala/recorrido.js';
import { ROOM_LIST, layoutRow } from '../src/components/sala/rooms.js';
import { EXTRAS } from '../src/components/sala/salaHorneada.js';
import { PIECES, dimensionsOf, needsCheck, sizesToTry } from '../src/data/catalog.js';
import { GAMES } from '../src/data/colecciones.js';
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
    if (piece.own) assert.ok(sizes.length >= 4, piece.slug);
    sizes.forEach((s) => assert.equal(needsCheck(piece, s.size), !s.ready));
  });
});

/** Todas las combinaciones de medidas de un juego. */
const combos = (game) => game.pieces.reduce((all, piece) => all.flatMap((c) => sizesToTry(piece).map(({ size }) => [...c, { piece, size }])), [[]]);
const inWall = (f) => Math.abs(f.x) + f.width / 2 <= 3.2 && f.y + f.height / 2 <= 1.28 && f.y - f.height / 2 >= -1.5;

test('en ninguna combinación de medidas de un juego los cuadros se enciman ni se salen de la pared', () => {
  let seen = 0;
  GAMES.forEach((game) => combos(game).forEach((items) => {
    const frames = layoutRow(items).placed.map((p) => ({ id: p.piece.slug, x: p.x / 100, width: p.width / 100, height: p.height / 100 }));
    Object.values(EXTRAS).forEach(({ solid }) => {
      const y = rowHeight(frames, solid[0][4]);
      const row = frames.map((f) => ({ ...f, y }));
      assert.ok(!anyTouch(row) && row.every(inWall), items.map((i) => i.piece.slug + i.size).join());
    });
    seen += 1;
  }));
  assert.ok(seen > 1000, String(seen));
});

test('si el cliente ya movió los cuadros, al crecer uno los demás le hacen lugar', () => {
  let fit = 0;
  GAMES.forEach((game) => combos(game).forEach((items) => {
    const before = layoutRow(game.pieces.map((piece) => ({ piece, size: piece.sizes[0] }))).placed;
    const frames = items.map(({ piece, size }, i) => {
      const { width, height } = dimensionsOf(piece, size);
      return { id: piece.slug, x: before[i].x / 100 + 0.2, y: i % 2 ? 0.2 : -0.2, width: width / 100, height: height / 100 };
    });
    frames.forEach(({ id }) => {
      const at = pushApart(frames, id);
      if (!at) return;
      fit += 1;
      assert.ok(!anyTouch(at) && at.every(inWall));
    });
  }));
  assert.ok(fit > 1000, String(fit));
});

test('un cuadro que se arrastra encima de otro se queda en el hueco libre más cercano', () => {
  const others = [{ x: 0, y: 0, width: 0.8, height: 1 }, { x: 1, y: 0, width: 0.6, height: 0.6 }];
  for (let x = -3; x <= 3; x += 0.1) {
    const moved = { x, y: 0.1, width: 0.5, height: 0.7 };
    const at = { ...moved, ...hangFree(moved, others) };
    assert.ok(!anyTouch([at, ...others]) && inWall(at), String(x));
  }
  assert.equal(hangFree({ x: 0, y: 0, width: 6, height: 2 }, others), null);
});

test('en todos los cuartos la cámara pasa sobre los muebles y bajo las lámparas', () => {
  const near = ([x0, x1, z0, z1], c) => c.x >= x0 && c.x <= x1 && c.z >= z0 && c.z <= z1;
  Object.entries(EXTRAS).forEach(([id, { solid, hang = [] }]) => {
    for (let x = -3; x <= 3; x += 0.15) for (let z = 0.3; z <= 6; z += 0.15) for (const y of [-1.4, 0, 1.2]) {
      const c = cameraAt({ x, y, z, yaw: 0, pitch: 0, d: 0.05 }, solid, hang);
      solid.filter((s) => near(s, c)).forEach((s) => assert.ok(c.y > -1.5 + Math.min(s[4], 2.4), `${id} mueble ${s}`));
      hang.filter((s) => near(s, c)).forEach((s) => assert.ok(c.y < -1.5 + s[4], `${id} cuelga ${s}`));
    }
  });
});

test('cada cuarto que se ofrece tiene su modelo y su foto', () => {
  ROOM_LIST.forEach((room) => {
    assert.ok(EXTRAS[room.id], room.id);
    assert.ok(existsSync(`public${room.photo}`), room.photo);
    ['dia', 'focos', 'led', 'led2'].forEach((l) => ['muebles', 'cuarto', 'reflejo'].forEach((m) => assert.ok(existsSync(`public/salas3d/${room.id}-${m}-${l}.webp`), `${room.id} ${m} ${l}`)));
  });
});
