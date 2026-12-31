import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { FEATURED, GIFT, HERO, PHONE, ROOM } from '../src/data/portada.js';
import { clipOf } from '../src/data/vivas.js';

test('en el inicio ninguna obra sale en dos secciones', () => {
  const all = [HERO, PHONE, FEATURED, ROOM, GIFT].flat().map((piece) => piece.slug);
  assert.equal(new Set(all).size, all.length);
  assert.ok(all.length >= 25);
});

test('lo que se mueve en el inicio tiene con qué moverse', () => {
  const scene = readFileSync('src/components/vivo/escena.js', 'utf8');
  for (const { slug } of HERO) assert.ok(scene.includes(`'${slug}': {`), slug);
  for (const { slug } of PHONE) assert.ok(clipOf(slug), slug);
});
