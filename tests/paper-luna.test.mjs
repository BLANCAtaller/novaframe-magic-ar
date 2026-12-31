import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { PRIVATE_IDS, privatePieces } from "../src/config/private-pieces.js";

const luna = privatePieces().find(({ id }) => id === "cuadro-luna");

test("cada capa de Luna echa su sombra sobre una que ya está puesta y queda más atrás", () => {
  const heights = new Map([["back", -luna.paper.depth]]);
  for (const { id, z, floor } of luna.paper.layers) {
    assert.ok(heights.get(floor) < z, `${id} sobre ${floor}`);
    heights.set(id, z);
  }
});

test("Luna solo sale en la versión privada y tiene todos sus archivos", () => {
  assert.ok(PRIVATE_IDS.includes(luna.id));
  for (const file of [luna.artwork, luna.target, luna.paper.sheet, luna.paper.shadows]) assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), file);
});
