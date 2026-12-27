import { test } from "node:test";
import assert from "node:assert/strict";
import { describeCameraError, isRevealing, parsePrintSize, printedArea } from "../src/lib/magic/magic-rules.js";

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

test("los ladrillos entran al empezar y se retiran antes de que acabe el video", () => {
  assert.equal(isRevealing({ time: 0, duration: 8 }), true);
  assert.equal(isRevealing({ time: 6, duration: 8 }), true);
  assert.equal(isRevealing({ time: 7.5, duration: 8 }), false);
});

test("sin duración conocida el video se queda visible", () => {
  // En iOS `duration` es NaN hasta que cargan los metadatos.
  assert.equal(isRevealing({ time: 0, duration: NaN }), true);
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
