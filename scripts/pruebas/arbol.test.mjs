/** El árbol de habilidades sin navegador: caminos, partidas viejas y equilibrio. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { HABILIDADES, RAMAS, puedeAprender, habilidadAbierta, bonosArbol, ganarXp } from '../../src/components/villa/datos.js';
import { htmlRamas, htmlPestanas, htmlDetalle } from '../../src/components/villa/arbol-vista.js';

const nuevo = (puntos = 0, aprendidas = {}) => ({ xp: 0, nivel: 1, puntos, aprendidas });
const lista = Object.entries(HABILIDADES);

test('cada rama tiene 7 habilidades, sin dos en el mismo lugar', () => {
  for (const R of RAMAS) {
    const suyas = lista.filter(([, H]) => H.rama === R.clave);
    assert.equal(suyas.length, 7);
    assert.equal(new Set(suyas.map(([, H]) => `${H.fila},${H.lado}`)).size, 7);
  }
});

test('todo lo que pide una habilidad existe, es de su rama y está más abajo', () => {
  for (const [k, H] of lista) for (const r of H.requiere || []) {
    assert.ok(HABILIDADES[r], `${k} pide ${r}`);
    assert.equal(HABILIDADES[r].rama, H.rama);
    assert.ok(HABILIDADES[r].fila < H.fila);
  }
});

test('con puntos de sobra se puede llenar el árbol completo', () => {
  const a = nuevo(999);
  for (let pasada = 0; pasada < 40; pasada++) for (const [k, H] of lista) if (puedeAprender(a, k)) { a.aprendidas[k] = (a.aprendidas[k] || 0) + 1; a.puntos -= H.costo; }
  for (const [k, H] of lista) assert.equal(a.aprendidas[k], H.max, k);
  assert.equal(999 - a.puntos, lista.reduce((s, [, H]) => s + H.max * H.costo, 0));
});

test('basta uno de los dos caminos para abrir la corona', () => {
  for (const [k, H] of lista.filter(([, X]) => X.fila === 4)) {
    assert.ok(!habilidadAbierta(nuevo(), k));
    for (const r of H.requiere) assert.ok(habilidadAbierta(nuevo(0, { [r]: 1 }), k));
  }
});

test('una partida vieja conserva lo aprendido aunque el camino haya cambiado', () => {
  for (const [k, H] of lista) {
    const a = nuevo(99, { [k]: 1 });
    assert.ok(habilidadAbierta(a, k));
    assert.equal(puedeAprender(a, k), H.max > 1);
  }
});

test('el árbol lleno ayuda pero no rompe el juego', () => {
  const B = bonosArbol(nuevo(0, Object.fromEntries(lista.map(([k, H]) => [k, H.max]))));
  for (const [k, v] of Object.entries(B)) assert.ok(v !== undefined && !Number.isNaN(v), k);
  assert.ok(B.dano <= 1.6 && B.critico <= 0.25 && B.esquiva <= 0.35 && B.cadencia >= 0.7 && B.caso <= 0.25, JSON.stringify(B));
  const V = bonosArbol(nuevo());
  assert.deepEqual([V.dano, V.critico, V.esquiva, V.vida, V.caso, V.manada, V.foco], [1, 0, 0, 0, 0, 0, 1]);
});

test('subir de nivel da un punto por nivel', () => {
  const a = nuevo();
  assert.equal(ganarXp(a, 5000), a.puntos);
  assert.equal(a.nivel, a.puntos + 1);
});

test('la vista se arma en cualquier estado, sin huecos', () => {
  const icono = (t) => `<svg data-i="${t}"></svg>`, caras = Object.fromEntries(RAMAS.map((R) => [R.quien, 'cara']));
  for (const a of [nuevo(), nuevo(3, { colmillos: 1 }), nuevo(0, Object.fromEntries(lista.map(([k, H]) => [k, H.max])))]) {
    const todo = htmlRamas(a, { rama: 'equipo', elegida: 'colmillos', icono }) + htmlPestanas(a, 'equipo', caras) + lista.map(([k]) => htmlDetalle(a, k, icono)).join('');
    assert.ok(!/undefined|NaN/.test(todo));
    assert.equal((todo.match(/data-hab=/g) || []).length, 28);
  }
});
