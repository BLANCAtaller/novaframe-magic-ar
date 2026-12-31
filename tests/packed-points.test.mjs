import assert from "node:assert/strict";
import test from "node:test";
import { packPoints, POINT_BYTES, unpackPoints } from "../src/lib/magic/packed-points.js";

const point = { x: 34.5, y: 25.25, scale: 2, angle: -0.75, descriptors: Array.from({ length: 21 }, (_, i) => 4294967295 - i) };

test("los puntos salen igual que entraron, también si el archivo no empieza en un múltiplo de cuatro", () => {
  const packed = packPoints([point, { ...point, x: 1 }]);
  assert.equal(packed.length, 2 * POINT_BYTES);
  const shifted = new Uint8Array(packed.length + 3);
  shifted.set(packed, 3);
  assert.deepEqual(unpackPoints(shifted.subarray(3)), [point, { ...point, x: 1 }]);
});
