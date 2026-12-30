import test from 'node:test';
import assert from 'node:assert/strict';
import { songLink, waveOf } from '../src/components/regalos/onda.js';

test('la onda es la misma para la misma canción y cabe en su espacio', () => {
  assert.deepEqual(waveOf('Perfect'), waveOf('Perfect'));
  assert.notDeepEqual(waveOf('Perfect'), waveOf('Contigo'));
  for (const bar of waveOf('')) assert.ok(bar > 0 && bar <= 1);
});

test('solo una dirección web se vuelve código', () => {
  assert.equal(songLink(' https://open.spotify.com/track/1 '), 'https://open.spotify.com/track/1');
  for (const bad of ['Perfect de Ed Sheeran', 'javascript:alert(1)', '', null]) assert.equal(songLink(bad), null, String(bad));
});
