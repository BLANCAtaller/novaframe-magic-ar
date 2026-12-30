import assert from "node:assert/strict";
import test from "node:test";
import { privatePieces, toPrintEdges } from "../src/config/private-pieces.js";

test("las zonas de Nubes Rosas caen sobre el cuadro enderezado", () => {
  // El casco: medido en la foto del taller y en la del cuadro.
  const helmet = toPrintEdges({ x: 440 / 900, y: 1 - 775 / 1826 });
  assert.ok(Math.abs(helmet.x * 900 - 432) < 6 && Math.abs((1 - helmet.y) * 1826 - 735) < 8, JSON.stringify(helmet));
  const { animation } = privatePieces().find(({ id }) => id === "astronauta-nubes-rosas");
  assert.equal(animation.capas.length, 18, "no se pierde ninguna capa del taller");
});
