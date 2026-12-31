import assert from "node:assert/strict";
import test from "node:test";
import { AMBITION } from "../src/lib/magic/taller/aprobadas-bazar.js";
import { espacialEdges, marilynEdges, marioEdges, mickeyEdges, moneyEdges, nubesEdges, patoEdges, WORKSHOP_COLLECTIONS, WORKSHOP_PIECES } from "../src/config/workshop-pieces.js";

const near = ({ x, y }, [px, py], height, slack = 8) =>
  assert.ok(Math.abs(x * 900 - px) < slack && Math.abs((1 - y) * height - py) < slack, JSON.stringify([x * 900, (1 - y) * height]));
const animationOf = (wanted) => WORKSHOP_PIECES.find(({ id }) => id === wanted).animation;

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

test("las zonas de Mickey caen sobre el cuadro impreso, que recorta arriba y abajo", () => {
  // La mano izquierda: en la obra completa y en la foto del cuadro.
  near(mickeyEdges({ x: 250 / 900, y: 1 - 700 / 1205 }), [255, 605], 1080, 4);
  assert.equal(animationOf("mickey-grafiti").capas.length, 17, "no se pierde ninguna capa del taller");
});

test("las zonas de Mickey Money caen sobre el cuadro impreso, que recorta los cuatro lados", () => {
  // La boca, junto a la lengua: en la obra completa y en la foto del cuadro.
  near(moneyEdges({ x: 560 / 900, y: 1 - 850 / 1347 }), [542, 943], 1482, 6);
  assert.equal(animationOf("mickey-money").capas.length, 15, "no se pierde ninguna capa del taller");
});

test("Jack Daniel's conserva todas las capas del taller", () => {
  assert.equal(animationOf("jack-daniels-vintage").capas.length, 12, "no se pierde ninguna capa del taller");
});

test("las zonas del Pato caen sobre el cuadro impreso, que recorta los cuatro lados", () => {
  // El sello del sombrero: en la obra completa y en la foto del cuadro.
  near(patoEdges({ x: 545 / 900, y: 1 - 225 / 1072 }), [570, 182], 1114, 5);
  assert.equal(animationOf("pato-millonario").capas.length, 14, "no se pierde ninguna capa del taller");
});

test("las zonas del Astronauta Espacial caen sobre el cuadro impreso, que está estirado", () => {
  // El faro derecho del casco: en el arte limpio y en la foto del cuadro.
  near(espacialEdges({ x: 710 / 900, y: 1 - 160 / 900 }), [709, 178], 951, 5);
  assert.equal(animationOf("astronauta-espacial").capas.length, 14, "no se pierde ninguna capa del taller");
});

test("la Geisha conserva todas las capas del taller", () => {
  assert.equal(animationOf("geisha-pop-art").capas.length, 12);
});

test("Cyberpunk Rojo conserva todas las capas del taller", () => {
  assert.equal(animationOf("cyberpunk-rojo").capas.length, 10);
});

test("la Geisha y Cyberpunk Rojo forman un juego: piezas que existen y una puerta entre las dos", () => {
  const [juego] = WORKSHOP_COLLECTIONS;
  const works = WORKSHOP_PIECES.map(({ obra }) => obra);
  for (const obra of juego.obras) assert.ok(works.includes(obra), obra);
  assert.deepEqual(juego.animacion.puente, { tipo: "puerta", tamano: 50, alcance: 60, color: "#e0202a" });
  assert.equal(juego.animacion.sonido, "destino");
});

test("Llamada al Cielo y Matías rosa conservan todas las capas del taller", () => {
  assert.equal(animationOf("llamada-al-cielo").capas.length, 12);
  assert.equal(animationOf("matias-banera-rosa").capas.length, 8);
});

test("Ambition conserva sus capas y el juego Money une piezas que existen con la tragamonedas", () => {
  assert.equal(animationOf("ambition-money-bunny").capas.length, AMBITION.capas.length);
  const money = WORKSHOP_COLLECTIONS.find(({ id }) => id === "money");
  const works = WORKSHOP_PIECES.map(({ obra }) => obra);
  for (const obra of money.obras) assert.ok(works.includes(obra), obra);
  assert.deepEqual(money.animacion.puente, { tipo: "jackpot", tamano: 50, alcance: 60, color: "#ffc23a" });
  assert.equal(money.animacion.sonido, "fortuna");
});
