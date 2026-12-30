import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createPeopleNet } from "../src/lib/magic/people-net.js";

const folder = new URL("../public/ar/persona/", import.meta.url);
const load = async () => {
  const model = await readFile(new URL("persona.bin", folder));
  return createPeopleNet(await readFile(new URL("persona.wasm", folder)), model.buffer.slice(model.byteOffset, model.byteOffset + model.length));
};

// Una cabeza y un torso sobre una pared clara.
function drawFigure(net) {
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const isHead = Math.hypot((x - 128) / 30, (y - 80) / 40) < 1;
      const isBody = y > 110 && Math.abs(x - 128) < Math.min(80, 14 + (y - 110) * 2);
      const color = isHead ? [204, 153, 128] : isBody ? [51, 76, 153] : [216, 216, 204];
      net.input.set(color.map((value) => value / 255), (y * 256 + x) * 3);
    }
  }
}

test("una pared vacía no tiene personas", async () => {
  const net = await load();
  net.input.fill(0.8);
  assert.ok(net.run().every((value) => value < 0.5));
});

// Los números son los que da MediaPipe con este mismo dibujo.
test("da lo mismo que el detector original, y repetir no cambia nada", async () => {
  const net = await load();
  drawFigure(net);
  const first = net.run().slice();
  assert.ok(Math.abs(first[57 * 256 + 105] - 0.7397) < 0.002, `${first[57 * 256 + 105]}`);
  assert.ok(Math.abs(first[100 * 256 + 128] - 0.35) < 0.002);
  assert.ok(first[20 * 256 + 20] < 0.001, "la pared");
  assert.deepEqual(net.run().slice(), first);
});
