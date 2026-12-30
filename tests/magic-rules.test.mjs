import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  centeredFrame,
  checkTarget,
  collectionsTogether,
  describeCameraError,
  focalLength,
  limitZoom,
  musicLeader,
  nextSegmentation,
  nextSharpness,
  parsePrintSize,
  printedArea,
  recordingCrop,
  scanningMessage,
} from "../src/lib/magic/magic-rules.js";
import { MAGIC_PIECES } from "../src/config/magic-registry.js";
import { groupLayers } from "../src/config/collections.js";
import { CLASSIC_PIECES } from "../src/config/classic-pieces.js";
import { GRAN_OLA, NOCHE_ESTRELLADA, RODANO, TERRAZA } from "../src/lib/magic/taller/aprobadas.js";

test("cada causa de fallo de cámara da una instrucción distinta", () => {
  const causes = ["NotAllowedError", "NotFoundError", "NotReadableError", "UnsupportedBrowser", "CameraEnded"];
  const helps = causes.map((name) => describeCameraError({ name }).help);
  assert.equal(new Set(helps).size, causes.length);
  assert.match(describeCameraError({ name: "NotAllowedError" }).help, /permiso/i);
  assert.match(describeCameraError({ name: "UnsupportedBrowser" }).help, /Safari o Chrome/);
});

test("un error desconocido o vacío también da una salida", () => {
  for (const error of [undefined, null, {}, new Error("x")]) {
    const { title, help } = describeCameraError(error);
    assert.ok(title && help);
  }
});

test("un cuadro más angosto que la obra solo muestra su parte central", () => {
  // La obra 9:16 impresa en 38x78 cm pierde una franja igual a cada lado.
  const area = printedArea({ aspect: 2730 / 1536, print: { width: 38, height: 78 } });
  assert.ok(Math.abs(area.width - 0.8659) < 0.001);
  assert.ok(Math.abs(area.x * 2 + area.width - 1) < 1e-9);
  assert.deepEqual([area.y, area.height], [0, 1]);
});

test("un cuadro más ancho que la obra pierde arriba y abajo", () => {
  const area = printedArea({ aspect: 2730 / 1536, print: { width: 60, height: 80 } });
  assert.deepEqual([area.x, area.width], [0, 1]);
  assert.ok(Math.abs(area.height - 0.75) < 0.001);
  assert.ok(Math.abs(area.y * 2 + area.height - 1) < 1e-9);
});

test("la medida del QR se lee en centímetros", () => {
  assert.deepEqual(parsePrintSize("38x78"), { width: 38, height: 78 });
  assert.deepEqual(parsePrintSize("100X150cm"), { width: 100, height: 150 });
  assert.deepEqual(parsePrintSize("45.5x80"), { width: 45.5, height: 80 });
});

test("una medida ausente o imposible se ignora", () => {
  for (const text of [null, undefined, "", "38", "x78", "0x78", "38x0", "38x9000", "axb", "38x78x2"]) {
    assert.equal(parsePrintSize(text), null, String(text));
  }
});

test("la lente se calcula con el lado largo, con el teléfono vertical u horizontal", () => {
  assert.equal(focalLength(720, 960), focalLength(960, 720));
  assert.ok(Math.abs(focalLength(720, 960) - 753.5) < 1);
});

test("el zoom se queda entre 1 y 4", () => {
  assert.deepEqual([0.3, 1, 2.5, 9].map(limitZoom), [1, 1, 2.5, 4]);
});

test("un archivo que no es de reconocimiento se rechaza", () => {
  assert.throws(() => checkTarget(new TextEncoder().encode("<!DOCTYPE html>").buffer), /dañado/);
});

test("cada pieza trae sus archivos", () => {
  for (const piece of MAGIC_PIECES) {
    for (const file of [piece.artwork, piece.reference, piece.target, piece.video, ...piece.lookalikes].filter(Boolean)) {
      assert.ok(readFileSync(new URL(`../public${file}`, import.meta.url)).length > 0, file);
    }
  }
});

test("un video más ancho que la obra se usa solo en su parte central", () => {
  // Matías (1.21 a 1) dentro de un video 16:9: sobran franjas a los lados.
  const frame = centeredFrame({ aspect: 1874 / 2272, videoAspect: 9 / 16 });
  assert.ok(Math.abs(frame.width - 0.682) < 0.001);
  assert.ok(Math.abs(frame.x * 2 + frame.width - 1) < 1e-9);
  assert.deepEqual([frame.y, frame.height], [0, 1]);
});

test("un video con la misma proporción se usa completo", () => {
  assert.deepEqual(centeredFrame({ aspect: 0.8, videoAspect: 0.8 }), { x: 0, y: 0, width: 1, height: 1 });
});

test("mientras busca, lo que vio la cámara pesa más que el consejo general", () => {
  const nothing = { playing: [], loading: [], failed: [], isDark: false, isUnknown: false };
  const say = (status, rest) => scanningMessage({ status: { ...nothing, ...status }, pieces: MAGIC_PIECES, ...rest });
  assert.match(say({}), /^Apunta/);
  assert.match(say({}, { hasFound: true }), /^Vuelve/);
  assert.match(say({}, { isTakingLong: true, hasFound: true }), /^Acércate/);
  assert.match(say({ isDark: true }, { isTakingLong: true }), /poca luz/);
  const three = { pieces: MAGIC_PIECES.slice(0, 3) };
  assert.match(say({ isUnknown: true, isDark: true }, three), /Alicia Lego, Matías en la bañera o Astronauta Nubes Rosas/);
  assert.match(say({ isUnknown: true }), /Toca Ayuda/, "con muchas piezas, la lista no se alcanza a leer");
  // No tiene caso mandarlo a una pieza que no cargó.
  assert.doesNotMatch(say({ isUnknown: true, failed: ["alice-lego"] }, three), /Alicia/);
  assert.match(say({ loading: ["alice-lego"], isUnknown: true }), /Encontramos Alicia Lego/);
});

test("el permiso negado se explica según el teléfono", () => {
  const steps = (agent) => describeCameraError({ name: "NotAllowedError" }, agent).steps.join(" ");
  assert.match(steps("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0)"), /Ajustes/);
  assert.match(steps("Mozilla/5.0 (Linux; Android 16)"), /Permisos/);
});

test("una colección se cumple solo con el mínimo de cuadros a la vista", () => {
  const collection = { obras: ["a", "b", "c"], minimo: 2 };
  assert.deepEqual(collectionsTogether([collection], ["a", "x"]), []);
  assert.deepEqual(collectionsTogether([collection], ["c", "a"]), [collection]);
});

test("el video siempre sale en 9:16, sin salirse de la pantalla", () => {
  for (const [width, height] of [[390, 844], [390, 664], [844, 390], [360, 640]]) {
    const crop = recordingCrop({ width, height });
    assert.ok(Math.abs(crop.width / crop.height - 9 / 16) < 1e-9);
    assert.ok(crop.x >= -1e-9 && crop.y >= -1e-9 && crop.x + crop.width <= width + 1e-6 && crop.y + crop.height <= height + 1e-6);
  }
});

test("si separar a la persona tarda demasiado varias veces, se quita; una sola vez, no", () => {
  let pace = { slow: 0 };
  for (let i = 0; i < 4; i++) pace = nextSegmentation(pace, 400);
  assert.equal(pace.isTooSlow, false);
  assert.equal(nextSegmentation(pace, 400).isTooSlow, true);
  assert.equal(nextSegmentation(nextSegmentation(pace, 20), 400).isTooSlow, false);
});

test("las capas de una colección llegan a sus obras, y las que nombran una obra solo a esa", () => {
  const collections = [{ obras: ["a", "b"], animacion: { capas: [{ id: "luz" }, { id: "zona", obra: "b" }] } }];
  assert.deepEqual(groupLayers("a", collections), [{ id: "luz", conjunto: true }]);
  assert.deepEqual(groupLayers("b", collections).map(({ id }) => id), ["luz", "zona"]);
  assert.deepEqual(groupLayers("c", collections), []);
});

test("las animaciones aprobadas llegan completas al motor", () => {
  // El motor descarta lo que no conoce sin avisar; así se nota si su copia se queda atrás del taller.
  const approved = { "noche-estrellada": NOCHE_ESTRELLADA, "noche-rodano": RODANO, "terraza-cafe": TERRAZA, "gran-ola": GRAN_OLA };
  assert.deepEqual(CLASSIC_PIECES.map(({ id }) => id), Object.keys(approved));
  for (const { id, animation } of CLASSIC_PIECES) {
    const { capas, ...settings } = approved[id];
    const own = animation.capas.filter(({ conjunto }) => !conjunto);
    assert.deepEqual(own.map(({ tipo }) => tipo), capas.map(({ tipo }) => tipo));
    own.forEach((capa, i) => assert.deepEqual({ ...capa.params, ...capas[i].params }, capa.params, `${id}: ${capa.id}`));
    for (const [name, value] of Object.entries(settings)) assert.equal(animation[name], value, `${id}: ${name}`);
  }
});

test("la nitidez baja por pasos solo si el teléfono va lento de forma sostenida", () => {
  const run = (state, ...frames) => frames.flatMap(([ms, times]) => Array(times).fill(ms)).reduce(nextSharpness, state);
  const start = { ratio: 2, frames: 0, slow: 0 };
  assert.equal(run(start, [30, 400]).ratio, 2);
  assert.equal(run(start, [30, 25], [300, 15]).ratio, 2, "un tropiezo no cuenta");
  assert.equal(run(start, [80, 40]).ratio, 1.65);
  assert.equal(run(start, [80, 400]).ratio, 1.3, "no baja de 1.3");
  assert.equal(run({ ...start, ratio: 0.8 }, [80, 40]).ratio, 0.8, "nunca la sube");
});

test("con varios cuadros, la música la lleva uno solo", () => {
  const wormhole = { id: "wormhole" }, statue = { id: "estatua" };
  const first = musicLeader(null, [wormhole]);
  assert.deepEqual(first, { id: "wormhole", clock: "wormhole" });
  assert.equal(musicLeader(first, [statue, wormhole]).id, "wormhole", "no salta al entrar otro cuadro");
  assert.equal(musicLeader(first, [statue]).id, "estatua", "la toma otro cuando el primero sale");
  const group = musicLeader(first, [wormhole, statue, { id: "van-gogh-noche", members: ["noche", "rodano"] }]);
  assert.deepEqual(group, { id: "van-gogh-noche", clock: "noche" }, "la colección va antes que sus cuadros");
  assert.equal(musicLeader(group, [{ id: "van-gogh-noche", members: ["terraza", "noche"] }]).clock, "noche", "el compás no cambia de cuadro sin motivo");
  assert.equal(musicLeader(group, []), null);
});
