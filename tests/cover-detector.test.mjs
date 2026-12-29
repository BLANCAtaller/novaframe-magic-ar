import { test } from "node:test";
import assert from "node:assert/strict";
import { detectCover, smoothGrid } from "../src/lib/magic/cover-detector.js";
import { GRID, matchLight } from "../src/lib/magic/print-detector.js";

const FULL = { x: 0, y: 0, width: 1, height: 1 };
const paint = (u, v) => [120 + 90 * Math.sin(u * 31 + v * 7), 120 + 90 * Math.sin(v * 27 - u * 11), 120 + 90 * Math.cos(u * 17 + v * 23)];
const makeGrid = (color) => {
  const grid = new Float32Array(GRID * GRID * 3);
  for (let row = 0; row < GRID; row++)
    for (let column = 0; column < GRID; column++) grid.set(color((column + 0.5) / GRID, (row + 0.5) / GRID), (row * GRID + column) * 3);
  return grid;
};
const lit = (color) => color.map((c) => c * 0.6 + 15);
const SKIN = [190, 140, 110];
const artwork = makeGrid(paint);
const clear = makeGrid((u, v) => lit(paint(u, v)));

test("un cuadro despejado no tiene nada delante, aunque cambie la luz", () => {
  assert.equal(detectCover(clear, artwork, FULL, null).isCovered, false);
});

test("marca a quien tapa la derecha y respeta el resto", () => {
  const camera = makeGrid((u, v) => (u > 0.7 ? SKIN : lit(paint(u, v))));
  const { cells, isCovered } = detectCover(camera, artwork, FULL, matchLight(clear, artwork));
  assert.equal(isCovered, true);
  const share = (from, to) => {
    let [total, on] = [0, 0];
    for (let i = 0; i < cells.length; i++) if (i % GRID >= from * GRID && i % GRID < to * GRID) { total++; on += cells[i]; }
    return on / total;
  };
  assert.ok(share(0.75, 0.97) > 0.8, `tapado: ${share(0.75, 0.97)}`);
  assert.ok(share(0, 0.65) < 0.02, `libre: ${share(0, 0.65)}`);
});

test("con la luz medida antes funciona aunque tapen casi todo", () => {
  const camera = makeGrid((u, v) => (u > 0.2 ? SKIN : lit(paint(u, v))));
  assert.equal(detectCover(camera, artwork, FULL, matchLight(clear, artwork)).isCovered, true);
});

test("la pared fuera de la impresión no cuenta como alguien delante", () => {
  const camera = makeGrid((u, v) => (u < 0.15 || u > 0.85 ? [150, 160, 165] : lit(paint(u, v))));
  const area = { x: 0.15, y: 0, width: 0.7, height: 1 };
  assert.equal(detectCover(camera, artwork, area, matchLight(clear, artwork)).isCovered, false);
});

test("si el seguimiento va un poco atrasado, el desfase no parece alguien delante", () => {
  const fine = (u, v) => [120 + 90 * Math.sin(u * 60 + v * 7), 120 + 90 * Math.sin(v * 55 - u * 11), 120 + 90 * Math.cos(u * 45 + v * 40)];
  const seen = (du, dv) => smoothGrid(makeGrid((u, v) => lit(fine(u + du / GRID, v + dv / GRID))));
  const print = smoothGrid(makeGrid(fine));
  const light = matchLight(seen(0, 0), print);
  // Sin alinear, más de la mitad de los puntos parecería tapada.
  const late = seen(2.3, -1.4);
  const raw = Array.from({ length: GRID * GRID }, (_, point) => light.errorOf(late, point) > 0.35).filter(Boolean).length;
  assert.ok(raw > (GRID * GRID) / 2);
  assert.equal(detectCover(late, print, FULL, light).isCovered, false);
});

test("una mancha chica, como un reflejo, no enciende el detector de personas", () => {
  const camera = makeGrid((u, v) => (u > 0.45 && u < 0.6 && v > 0.45 && v < 0.6 ? SKIN : lit(paint(u, v))));
  assert.equal(detectCover(camera, artwork, FULL, matchLight(clear, artwork)).isCovered, false);
});
