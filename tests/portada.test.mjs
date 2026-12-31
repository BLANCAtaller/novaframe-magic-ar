import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { FEATURED, GIFT, HERO, PHONE, ROOM } from '../src/data/portada.js';
import { clipOf } from '../src/data/vivas.js';

test('en el inicio las obras no se repiten, salvo las animadas entre portada y teléfono', () => {
  const slugs = (...lists) => lists.flat().map((piece) => piece.slug);
  for (const all of [slugs(HERO, FEATURED, ROOM, GIFT), slugs(PHONE, FEATURED, ROOM, GIFT)]) assert.equal(new Set(all).size, all.length);
});

test('el teléfono y la probada del catálogo enseñan seis obras', () => {
  assert.equal(PHONE.length, 6);
  assert.equal(FEATURED.length, 6);
});

test('lo que se mueve en el inicio tiene con qué moverse', () => {
  const scene = readFileSync('src/components/vivo/escena.js', 'utf8');
  for (const { slug } of HERO) assert.ok(scene.includes(`'${slug}': {`), slug);
  for (const { slug } of PHONE) assert.ok(clipOf(slug), slug);
});
