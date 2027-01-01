import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PAPER, PAPER_LIMITS, paperMessage } from '../src/config/papel.js';

const motor = readFileSync(new URL('../src/components/regalos/papel/motor.js', import.meta.url), 'utf8');

test('cada pieza de la lista existe en el dibujo, con su imagen y su mismo ejemplo', () => {
  assert.equal(PAPER.length, 10);
  for (const { id, first, second } of PAPER) {
    assert.ok(motor.includes(`id:'${id}'`), id);
    assert.ok(motor.includes(`'${first[1]}'`) && motor.includes(`'${second[1]}'`), id);
    assert.ok(first[1].length <= PAPER_LIMITS.first && second[1].length <= PAPER_LIMITS.second, id);
    assert.ok(existsSync(new URL(`../public/images/papel/${id}.webp`, import.meta.url)), `imagen ${id}`);
  }
});

test('el mensaje no manda el ejemplo como si fuera del cliente, ni deja romper el formato', () => {
  const boda = PAPER.find(({ id }) => id === 'boda');
  const text = paperMessage(boda, { first: ' *Eva*\ny Leo ', second: '', count: 50 });
  assert.match(text, /\nNovios: Eva {2}y Leo\n/);
  assert.match(text, /\nFecha y lugar: por definir\n/);
  assert.match(text, /\nCantidad: 50\n/);
  assert.ok(!text.includes('Elena'));
});
