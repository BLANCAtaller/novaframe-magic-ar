import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { findOrderPiece } from "../src/config/orders.js";
import { MAGIC_PIECES } from "../src/config/magic-registry.js";

test("el código de muestra abre Luna con sus recuerdos", () => {
  for (const code of ["MUESTRA", " muestra "]) {
    const piece = findOrderPiece(code);
    assert.equal(piece.id, "cuadro-luna");
    for (const file of [piece.memories.video, piece.memories.cards]) assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), file);
  }
});

test("un código que no existe no abre ningún pedido", () => {
  for (const code of [null, "", "  ", "NO-EXISTE", "toString", "__proto__"]) assert.equal(findOrderPiece(code), null);
});

test("sin código, Luna sale sin recuerdos", () => {
  assert.equal(MAGIC_PIECES.find(({ id }) => id === "cuadro-luna").memories, undefined);
});
