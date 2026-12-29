import { test } from "node:test";
import assert from "node:assert/strict";
import { bubbleAt } from "../src/lib/magic/bubbles.js";

const scene = { aspect: 0.8, area: { x: 0, y: 0, width: 1, height: 1 } };

test("la burbuja sube, y al volver a salir de la espuma es otra", () => {
  const seed = [0.4, 0.15, 0.5];
  const places = Array.from({ length: 300 }, (_, i) => bubbleAt(seed, { ...scene, time: i / 10 }));
  for (let i = 1; i < places.length; i++) {
    const [before, now] = [places[i - 1], places[i]];
    if (now.turn === before.turn) assert.ok(now.y > before.y && now.z > before.z);
    else assert.ok(now.turn === before.turn + 1 && now.y < before.y);
  }
});

test("si la impresión recortó el origen, sale de la orilla", () => {
  const { x } = bubbleAt([0.02, 0.15, 0], { aspect: 0.8, area: { x: 0.1, y: 0, width: 0.8, height: 1 }, time: 0 });
  assert.ok(x >= 0.13 - 0.5 - 0.05);
});
