import assert from "node:assert/strict";
import test from "node:test";
import { marilynEdges, marioEdges, nubesEdges, privatePieces } from "../src/config/private-pieces.js";

const near = ({ x, y }, [px, py], height, slack = 8) =>
  assert.ok(Math.abs(x * 900 - px) < slack && Math.abs((1 - y) * height - py) < slack, JSON.stringify([x * 900, (1 - y) * height]));
const animationOf = (wanted) => privatePieces().find(({ id }) => id === wanted).animation;

test("las zonas de Nubes Rosas caen sobre el cuadro enderezado", () => {
  // El casco: medido en la foto del taller y en la del cuadro.
  near(nubesEdges({ x: 440 / 900, y: 1 - 775 / 1826 }), [432, 735], 1826);
  assert.equal(animationOf("astronauta-nubes-rosas").capas.length, 18, "no se pierde ninguna capa del taller");
});

test("el beso de Marilyn sale de los labios del cuadro impreso", () => {
  // Centro de los labios, medido en la foto del cuadro.
  near(marilynEdges({ x: 0.505, y: 0.728 }), [450, 448], 1757, 14);
  assert.equal(animationOf("marilyn-pop-art").capas.length, 18, "no se pierde ninguna capa del taller");
});

test("las zonas de Mario caen sobre el cuadro impreso, que está estirado", () => {
  // La punta de abajo de la eme de la gorra, en el arte limpio y en la foto del cuadro.
  near(marioEdges({ x: 544.6 / 900, y: 1 - 471.5 / 1357 }), [588, 544], 1757, 12);
  assert.equal(animationOf("mario-vitral").capas.length, 19, "no se pierde ninguna capa del taller");
});
