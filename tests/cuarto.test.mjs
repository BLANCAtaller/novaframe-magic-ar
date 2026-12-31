import test from 'node:test';
import assert from 'node:assert/strict';
import { FINISHES, LIGHTS, NATURAL, START, THEMES, chosen, clean, lookOf, themed } from '../src/components/sala/cuarto.js';

const HEX = /^#[0-9a-f]{6}$/;

test('cada tema pinta todo el cuarto con colores válidos y luz de las cuatro capas', () => {
  Object.keys(THEMES).forEach((tema) => {
    const look = lookOf(themed(tema));
    Object.entries(look.paint).forEach(([name, p]) => assert.match(p.color, HEX, `${tema} ${name}`));
    assert.deepEqual(Object.keys(look.luz), ['dia', 'focos', 'led', 'led2']);
    Object.values(look.luz).flat().forEach((v) => assert.ok(v >= 0 && Number.isFinite(v)));
  });
});

test('la pared, el sillón y la luz cambian por separado sin tocar lo demás del tema', () => {
  const base = lookOf(themed('nordico'));
  const other = lookOf({ ...themed('nordico'), pared: '#24344d', sillon: '#c9973a', luz: 'noche' });
  assert.equal(other.paint.muro.color, '#24344d');
  assert.equal(other.paint.tela.color, '#c9973a');
  assert.equal(other.view, 'noche');
  assert.deepEqual(other.paint.muro2, base.paint.muro2);
  assert.deepEqual(other.paint.piso, base.paint.piso);
});

test('el tabique puede ir natural o pintado, y un muro liso nunca queda "natural"', () => {
  assert.equal(lookOf({ ...START, acabado: 'ladrillo' }).paint.muro.tile, 'bricks');
  assert.equal(lookOf({ ...START, acabado: 'ladrillo', pared: '#ece7dc' }).paint.muro.tile, 'bricks2');
  assert.match(chosen({ ...themed('industrial'), acabado: 'liso', pared: NATURAL }).pared, HEX);
  assert.match(chosen({ ...themed('industrial'), acabado: 'textura' }).pared, HEX);
});

test('"todas las paredes" lleva el mismo acabado y color a los otros muros', () => {
  const { muro, muro2 } = lookOf({ ...START, todas: true, pared: '#b5694a', acabado: 'textura' }).paint;
  assert.deepEqual(muro2, muro);
});

test('la luz nunca oscurece tanto el cuadro que engañe con sus colores', () => {
  const seen = Object.values(LIGHTS).map(({ arte, exposure }) => arte * exposure);
  assert.ok(Math.max(...seen) / Math.min(...seen) < 1.08);
});

test('lo guardado que no se reconoce regresa al tema de siempre', () => {
  assert.deepEqual(clean(null), START);
  assert.deepEqual(clean({ tema: 'constructor', pared: 'red', acabado: 'x', luz: 4, neon: [], cambia: 'si', sillon: '#12' }), START);
  const good = { tema: 'neon', acabado: 'ladrillo', pared: NATURAL, todas: true, sillon: '#2b2c30', luz: 'noche', neon: 'rojo', cambia: false };
  assert.deepEqual(clean(JSON.parse(JSON.stringify(good))), good);
});

test('los acabados naturales existen solo donde hay material que enseñar', () => {
  assert.deepEqual(Object.keys(FINISHES).filter((k) => FINISHES[k].natural), ['ladrillo', 'madera']);
});

test('la oficina abre la exposición sin cambiar cómo se ve el cuadro', () => {
  const sala = lookOf(START, 'sala');
  const oficina = lookOf(START, 'oficina');
  assert.ok(oficina.exposure > sala.exposure && oficina.outside < sala.outside);
  assert.ok(Math.abs(oficina.exposure * oficina.arte - sala.exposure * sala.arte) < 1e-9);
});
