import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { CAMERA, PAUSED_PIECES, SITE_URL, VISIBLE_STOCK, worksWithCamera } from '../src/config/store.js';

test('la cámara abre fuera de la tienda: aquí /magic/ regresa a la página que la explica', () => {
  assert.notEqual(new URL(CAMERA.url).origin, new URL(SITE_URL).origin);
  assert.equal(new URL(CAMERA.url).protocol, 'https:');
});

test('solo anuncia cuadros que se pueden mostrar en la web', () => {
  for (const { slug, name, image, width, height } of CAMERA.pieces) {
    if (slug) assert.ok(VISIBLE_STOCK.includes(slug) && !PAUSED_PIECES.includes(slug), slug);
    assert.ok(name.es && name.en && width && height);
    assert.ok(existsSync(`public${image}`), image);
  }
});

test('mientras no esté publicada, ninguna obra dice que funciona con ella', () => {
  if (!CAMERA.live) assert.ok(VISIBLE_STOCK.every((slug) => !worksWithCamera(slug)));
});
