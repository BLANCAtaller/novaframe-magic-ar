import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import test from 'node:test';
import { CAMERA } from '../src/config/store.js';
import { PIECES } from '../src/data/catalog.js';
import { clipOf } from '../src/data/vivas.js';

test('solo se mueven las obras que la cámara publicada reconoce', () => {
  for (const { slug } of PIECES) {
    // Al revés no: la cámara reconoce obras que todavía no tienen video para la tienda.
    if (clipOf(slug)) assert.ok(CAMERA.pieces.some((piece) => piece.slug === slug), slug);
  }
  assert.equal(clipOf('el-beso'), null, 'los clásicos sin animación no la prometen');
  assert.equal(clipOf('city-reflection'), null, 'una obra en pausa no se enseña');
});

test('cada video existe y es ligero para datos de teléfono', () => {
  for (const { slug } of PIECES.filter((piece) => clipOf(piece.slug))) {
    const file = `public${clipOf(slug).src}`;
    assert.ok(existsSync(file), file);
    assert.ok(statSync(file).size < 2_000_000, file);
  }
});
