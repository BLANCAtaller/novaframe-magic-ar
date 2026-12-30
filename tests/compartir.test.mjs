import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { SHARE_IMAGE, shareData } from '../src/config/compartir.js';

test('compartir una página siempre lleva imagen, también en Twitter', () => {
  const data = shareData({ title: 'T', description: 'D', url: '/x/' });
  assert.deepEqual(data.openGraph.images, [SHARE_IMAGE]);
  assert.deepEqual(data.twitter.images, [SHARE_IMAGE]);
  assert.ok(existsSync(`public${SHARE_IMAGE.url}`));
});

test('ninguna página de la tienda arma openGraph a mano', () => {
  const pages = readdirSync('src/app', { recursive: true }).filter((f) => /page\.jsx?$/.test(f));
  const loose = pages.filter((f) => /openGraph\s*:/.test(readFileSync(`src/app/${f}`, 'utf8')));
  assert.deepEqual(loose, []);
});
