import { test } from "node:test";
import assert from "node:assert/strict";
import { combineReadings, detectPrint, GRID, isBestMatch, sampleGrid } from "../src/lib/magic/print-detector.js";

// Obra inventada con detalle en toda su superficie; `u` y `v` van de 0 a 1.
const paint = (u, v) => [
  120 + 90 * Math.sin(u * 31 + v * 7),
  120 + 90 * Math.sin(v * 27 - u * 11),
  120 + 90 * Math.cos(u * 17 + v * 23),
];
const WALL = [150, 160, 165];

const makeGrid = (color) => {
  const grid = new Float32Array(GRID * GRID * 3);
  for (let row = 0; row < GRID; row++)
    for (let column = 0; column < GRID; column++)
      grid.set(color((column + 0.5) / GRID, (row + 0.5) / GRID), (row * GRID + column) * 3);
  return grid;
};
const artwork = makeGrid(paint);
// Un cuadro real llega más oscuro y amarillento que el archivo.
const lit = ([r, g, b]) => [r * 0.6 + 20, g * 0.55 + 15, b * 0.45 + 10];

test("encuentra el recorte de un cuadro más angosto que la obra, con otra luz", () => {
  const camera = makeGrid((u, v) => (u < 0.125 || u > 0.875 ? WALL : lit(paint(u, v))));
  const { similarity, area } = detectPrint(camera, artwork);
  assert.ok(similarity > 0.95);
  assert.ok(Math.abs(area.x - 0.125) < 0.01 && Math.abs(area.width - 0.75) < 0.02, JSON.stringify(area));
  assert.ok(area.y < 0.01 && area.height > 0.98);
});

test("la medida vertical se da desde abajo, como en Three.js", () => {
  // v crece hacia abajo: aquí se cortó 13% arriba y 11% abajo.
  const camera = makeGrid((u, v) => (v < 0.13 || v > 0.89 ? WALL : lit(paint(u, v))));
  const { area } = detectPrint(camera, artwork);
  assert.ok(Math.abs(area.y - 0.11) < 0.01 && Math.abs(area.height - 0.76) < 0.02, JSON.stringify(area));
});

test("una obra impresa completa no se recorta", () => {
  const { area } = detectPrint(makeGrid((u, v) => lit(paint(u, v))), artwork);
  assert.deepEqual(area, { x: 0, y: 0, width: 1, height: 1 });
});

test("otra obra no se parece", () => {
  const camera = makeGrid((u, v) => paint(1 - v, u * u));
  assert.ok(detectPrint(camera, artwork).similarity < 0.4);
});

test("si las orillas quedan fuera de la cámara no inventa una medida", () => {
  const camera = makeGrid((u, v) => (u < 0.2 || u > 0.8 ? [NaN, NaN, NaN] : lit(paint(u, v))));
  assert.equal(detectPrint(camera, artwork).area, null);
});

test("los puntos fuera de la imagen quedan sin dato", () => {
  const image = { width: 2, height: 2, data: new Uint8ClampedArray(16).fill(200) };
  const grid = sampleGrid(image, (u) => ({ x: u * 4, y: 0 }));
  assert.equal(grid[0], 200);
  assert.ok(Number.isNaN(grid[(GRID - 1) * 3]));
});

test("una lectura mala no cambia el resultado", () => {
  const good = { similarity: 0.9, area: { x: 0.1, y: 0, width: 0.8, height: 1 } };
  const bad = { similarity: 0.1, area: { x: 0.4, y: 0.3, width: 0.1, height: 0.2 } };
  assert.deepEqual(combineReadings([good, bad, good]), good);
  assert.equal(combineReadings([good, { ...good, area: null }, { ...good, area: null }]).area, null);
});

test("un reflejo dentro del cuadro no se confunde con el borde", () => {
  const camera = makeGrid((u, v) => {
    if (u < 0.125 || u > 0.875) return WALL;
    return Math.hypot(u - 0.7, v - 0.4) < 0.12 ? [240, 240, 240] : lit(paint(u, v));
  });
  const { area } = detectPrint(camera, artwork);
  assert.ok(Math.abs(area.x - 0.125) < 0.015 && Math.abs(area.width - 0.75) < 0.03, JSON.stringify(area));
});

test("un reflejo que tapa una orilla obliga a medir otra vez", () => {
  const camera = makeGrid((u, v) => (u > 0.7 ? [240, 240, 240] : lit(paint(u, v))));
  assert.equal(detectPrint(camera, artwork).area, null);
});

test("una pared lisa no se parece a ninguna obra", () => {
  assert.deepEqual(detectPrint(makeGrid(() => WALL), artwork), { similarity: 0, area: null });
});

test("el blanco de la obra es color; el de la cámara, un reflejo", () => {
  const image = { width: 1, height: 1, data: new Uint8ClampedArray(4).fill(255) };
  const project = () => ({ x: 0, y: 0 });
  assert.equal(sampleGrid(image, project)[0], 255);
  assert.ok(Number.isNaN(sampleGrid(image, project, { skipGlare: true })[0]));
});

test("distingue otra versión de la obra con los colores cambiados", () => {
  const recolored = makeGrid((u, v) => {
    const [r, g, b] = paint(u, v);
    return [r * 0.5 + b * 0.5, g, b * 0.6 + g * 0.4];
  });
  const isArtwork = (camera) => isBestMatch(camera, detectPrint(camera, artwork).similarity, [recolored]);
  assert.equal(isArtwork(makeGrid((u, v) => lit(paint(u, v)))), true);
  assert.equal(isArtwork(recolored), false);
});
