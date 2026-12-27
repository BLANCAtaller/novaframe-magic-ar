import { test } from "node:test";
import assert from "node:assert/strict";
import { describeCameraError, isRevealing } from "../src/lib/magic/magic-rules.js";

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
