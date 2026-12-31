import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { FEATURED, GIFT, HERO, PHONE, ROOM } from '../src/data/portada.js';
import { clipOf } from '../src/data/vivas.js';

test('en el inicio las obras no se repiten, salvo las de la portada', () => {
  const slugs = (...lists) => lists.flat().map((piece) => piece.slug);
  const below = slugs(PHONE, FEATURED, ROOM, GIFT);
  assert.equal(new Set(below).size, below.length);
  for (const { slug } of HERO) assert.ok(!slugs(ROOM, GIFT).includes(slug), slug);
});

test('el teléfono enseña seis obras y la probada del catálogo, cuatro', () => {
  assert.equal(PHONE.length, 6);
  assert.equal(FEATURED.length, 4);
});

test('lo que se mueve en el inicio tiene con qué moverse', () => {
  const scene = readFileSync('src/components/vivo/escena.js', 'utf8');
  for (const { slug } of HERO) assert.ok(scene.includes(`'${slug}': {`), slug);
  for (const { slug } of PHONE) assert.ok(clipOf(slug), slug);
});
