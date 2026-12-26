/** La Canasta de la Abuelita sin navegador: reglas, piezas especiales, metas y dificultad de los niveles. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLS_CANASTA as C, FILAS_CANASTA as F, NIVELES_CANASTA, PIEZAS_CANASTA, crearCanasta, copiarCanasta, jugarCanasta, valeJugada,
  jugadasCanasta, hayJugadaCanasta, gruposCanasta, revolverCanasta, metasCumplidas, nivelCanasta, partidaSencilla, mejorJugada,
} from '../../src/components/villa/canasta.js';

const N = C * F, en = (f, c) => f * C + c;
const libre = { nombre: 'prueba', quien: 'matias', texto: '', piezas: [0, 1, 2, 3, 4, 5], movs: 50, estrellas: [1000, 2000], metas: [['puntos', 1e9]] };
/** Tablero sin ninguna línea ni casualidades: fondo de dos en dos, y encima lo que pida la prueba. */
function tablero(pon, def = {}) {
  const e = crearCanasta({ ...libre, ...def }, 5);
  for (let i = 0; i < N; i++) if (e.celdas[i]) e.celdas[i] = { id: 1000 + i, tipo: ((i % C) + 2 * Math.floor(i / C)) % 4 + 2, esp: 0 };
  for (const [f, c, tipo, esp = 0] of pon) e.celdas[en(f, c)] = { id: 1000 + en(f, c), tipo, esp };
  e.sigId = 5000;
  assert.equal(gruposCanasta(e).length, 0, 'el tablero de prueba no trae líneas');
  return e;
}
const primera = (r) => r.pasos.find((p) => p.tipo === 'junta');
const quitadas = (r) => new Set(primera(r).quitadas.map((q) => q.i));
/** Lo que siempre debe cumplirse entre jugadas. */
function sano(e, donde) {
  assert.equal(gruposCanasta(e).length, 0, `${donde}: sin líneas sueltas`);
  const ids = new Set();
  for (let i = 0; i < N; i++) {
    const p = e.celdas[i];
    if (e.hueco[i] || e.enredo[i]) { assert.equal(p, null, `${donde}: nada dentro de huecos ni enredos`); continue; }
    if (!p) continue;
    assert.ok(!ids.has(p.id), `${donde}: pieza repetida`); ids.add(p.id);
  }
}

test('cada tablero empieza sin líneas, lleno y con jugada', () => {
  for (let n = 1; n <= 26; n++) for (let s = 0; s < 40; s++) {
    const e = crearCanasta(nivelCanasta(n), s * 7919);
    sano(e, `nivel ${n}`);
    assert.ok(hayJugadaCanasta(e));
    assert.ok(e.celdas.every((p, i) => p || e.hueco[i] || e.enredo[i]));
  }
});

test('la misma semilla da la misma partida', () => {
  const juega = () => { const e = crearCanasta(nivelCanasta(7), 42), P = []; for (let k = 0; k < 6; k++) P.push(jugarCanasta(e, ...mejorJugada(e)).pasos); return JSON.stringify([P, e.celdas]); };
  assert.equal(juega(), juega());
});

test('un cambio que no junta se rechaza y no gasta movimiento', () => {
  const e = tablero([]), antes = JSON.stringify(e.celdas);
  const mala = [en(0, 0), en(0, 1)];
  assert.equal(valeJugada(e, ...mala), false);
  const r = jugarCanasta(e, ...mala);
  assert.equal(r.vale, false); assert.equal(r.pasos[0].tipo, 'no');
  assert.equal(e.movs, 50); assert.equal(JSON.stringify(e.celdas), antes);
  assert.equal(valeJugada(e, en(0, 6), en(1, 0)), false, 'el borde no da la vuelta');
  assert.equal(valeJugada(e, en(0, 0), en(2, 0)), false, 'solo vecinas');
});

test('tres en línea quita tres, suma y gasta un movimiento', () => {
  const e = tablero([[4, 1, 0], [4, 2, 0], [3, 3, 0]]);
  const r = jugarCanasta(e, en(3, 3), en(4, 3));
  assert.deepEqual([...quitadas(r)].sort((a, b) => a - b), [en(4, 1), en(4, 2), en(4, 3)]);
  assert.equal(primera(r).creadas.length, 0);
  assert.equal(primera(r).suma, 60);
  assert.equal(e.movs, 49);
  sano(e, 'tras jugar');
});

test('cuatro en línea hace una aguja donde se movió; acostada limpia fila, parada limpia columna', () => {
  let e = tablero([[4, 0, 0], [4, 1, 0], [4, 3, 0], [3, 2, 0]]);
  let c = primera(jugarCanasta(e, en(3, 2), en(4, 2))).creadas[0];
  assert.deepEqual([c.i, c.pieza.esp, c.pieza.tipo], [en(4, 2), 1, 0]);
  e = tablero([[2, 3, 0], [3, 3, 0], [5, 3, 0], [4, 2, 0]]);
  c = primera(jugarCanasta(e, en(4, 2), en(4, 3))).creadas[0];
  assert.deepEqual([c.i, c.pieza.esp], [en(4, 3), 2]);
});

test('L y T hacen bomba; cinco en línea hacen el ovillo de la Abuelita', () => {
  let e = tablero([[4, 1, 0], [4, 2, 0], [5, 3, 0], [6, 3, 0], [3, 3, 0]]);
  // L: 4,1 4,2 4,3 + 5,3 6,3
  let c = primera(jugarCanasta(e, en(3, 3), en(4, 3))).creadas[0];
  assert.deepEqual([c.i, c.pieza.esp], [en(4, 3), 3]);
  e = tablero([[4, 1, 0], [4, 2, 0], [4, 4, 0], [4, 5, 0], [3, 3, 0]]);
  c = primera(jugarCanasta(e, en(3, 3), en(4, 3))).creadas[0];
  assert.deepEqual([c.i, c.pieza.esp, c.pieza.tipo], [en(4, 3), 4, -1]);
});

test('aguja limpia su fila o su columna y la bomba su cuadro de 3x3', () => {
  let q = quitadas(jugarCanasta(tablero([[4, 1, 0, 1], [4, 2, 0], [3, 3, 0]]), en(3, 3), en(4, 3)));
  assert.equal(q.size, C); for (let c = 0; c < C; c++) assert.ok(q.has(en(4, c)));
  q = quitadas(jugarCanasta(tablero([[4, 1, 0, 2], [4, 2, 0], [3, 3, 0]]), en(3, 3), en(4, 3)));
  assert.equal(q.size, F + 2); for (let f = 0; f < F; f++) assert.ok(q.has(en(f, 1)));
  q = quitadas(jugarCanasta(tablero([[4, 1, 0, 3], [4, 2, 0], [3, 3, 0]]), en(3, 3), en(4, 3)));
  assert.equal(q.size, 10); for (let f = 3; f < 6; f++) for (let c = 0; c < 3; c++) assert.ok(q.has(en(f, c)));
});

test('el ovillo de la Abuelita se lleva todas las de un tipo', () => {
  const e = tablero([[4, 3, -1, 4]]), tipo = e.celdas[en(4, 4)].tipo;
  const suyas = e.celdas.flatMap((p, i) => (p.tipo === tipo ? [i] : []));
  const q = quitadas(jugarCanasta(e, en(4, 3), en(4, 4)));
  assert.equal(q.size, suyas.length + 1);
});

test('juntar dos especiales hace algo mayor', () => {
  const con = (a, b) => quitadas(jugarCanasta(tablero([[4, 3, ...a], [4, 4, ...b]]), en(4, 3), en(4, 4)));
  assert.equal(con([0, 1], [1, 1]).size, C + F - 1, 'cruz');
  assert.equal(con([0, 1], [1, 3]).size, 3 * C + 3 * F - 9, 'tres filas y tres columnas');
  assert.equal(con([0, 3], [1, 3]).size, 25, 'cuadro de 5x5');
  assert.equal(con([-1, 4], [-1, 4]).size, N, 'todo el tablero');
  assert.ok(con([-1, 4], [2, 1]).size > 25, 'todas las de un tipo se vuelven agujas');
});

test('los enredos se rompen por capas con jugadas al lado y las migas al limpiar encima', () => {
  const mapa = ['.......', '.......', '.......', '.......', '.mm....', '.21....', '.......', '.......'];
  const e = tablero([[4, 1, 0], [4, 2, 0], [3, 3, 0]], { mapa, metas: [['enredo'], ['migas']] });
  assert.deepEqual(e.metas.map((m) => m.total), [3, 2]);
  const p = primera(jugarCanasta(e, en(3, 3), en(4, 3)));
  assert.deepEqual(p.enredos.map((x) => [x.i, x.queda]), [[en(5, 1), 1], [en(5, 2), 0]]);
  assert.equal(p.migas.length, 2);
  assert.deepEqual(p.metas, [1, 0]);
});

test('las metas cuentan piezas y al cumplirlas se gana con fiesta y estrellas', () => {
  const e = tablero([[4, 1, 0], [4, 2, 0], [3, 3, 0]], { metas: [['madeja', 3]], movs: 6 });
  const r = jugarCanasta(e, en(3, 3), en(4, 3));
  assert.ok(metasCumplidas(e)); assert.equal(e.estado, 'gano');
  assert.ok(r.pasos.some((p) => p.tipo === 'fiesta' && p.piezas.length === 5));
  const fin = r.pasos.at(-1);
  assert.equal(fin.tipo, 'fin'); assert.ok(fin.gano && fin.estrellas >= 1 && fin.estrellas <= 3);
  assert.deepEqual(jugarCanasta(e, 0, 1).pasos, [], 'ya terminado no se juega más');
});

test('sin movimientos se pierde', () => {
  const e = tablero([[4, 1, 0], [4, 2, 0], [3, 3, 0]], { movs: 1 });
  const r = jugarCanasta(e, en(3, 3), en(4, 3));
  assert.equal(e.estado, 'perdio'); assert.equal(r.pasos.at(-1).estrellas, 0);
});

test('un tablero sin jugadas se revuelve y conserva sus especiales', () => {
  const e = crearCanasta(libre, 3);
  for (let i = 0; i < N; i++) e.celdas[i] = { id: 100 + i, tipo: ((i % C) + 2 * Math.floor(i / C)) % 5, esp: i === 20 ? 3 : 0 };
  assert.equal(hayJugadaCanasta(e), false, 'el patrón de cinco no tiene jugadas');
  revolverCanasta(e);
  sano(e, 'revuelto'); assert.ok(hayJugadaCanasta(e));
  assert.equal(e.celdas.filter((p) => p.esp === 3).length, 1);
});

test('las cascadas terminan y la vista puede repetir cada paso', () => {
  // Con solo tres tipos de pieza casi todo hace línea: es el peor caso.
  let peor = 0;
  for (const piezas of [[0, 1, 2], [0, 1, 2, 3], [0, 1, 2, 3, 4, 5]]) for (let s = 0; s < 25; s++) {
    const e = crearCanasta({ ...libre, piezas, movs: 12, mapa: NIVELES_CANASTA[s % 20].mapa }, s);
    while (e.estado === 'jugando') {
      const foto = copiarCanasta(e), { pasos } = jugarCanasta(e, ...mejorJugada(e));
      peor = Math.max(peor, pasos.filter((p) => p.tipo === 'junta').length);
      // Se repite la jugada solo con los pasos: debe quedar el mismo tablero.
      const donde = new Map(foto.celdas.flatMap((p, i) => (p ? [[p.id, i]] : [])));
      for (const p of pasos) {
        if (p.tipo === 'cambia') { const a = foto.celdas[p.a].id, b = foto.celdas[p.b].id; donde.set(a, p.b); donde.set(b, p.a); }
        if (p.tipo === 'junta') { for (const q of p.quitadas) { assert.equal(donde.get(q.id), q.i); donde.delete(q.id); } for (const c of p.creadas) donde.set(c.pieza.id, c.i); }
        if (p.tipo === 'cae') for (const c of p.piezas) {
          const [, x, y] = c.camino.at(-1); donde.set(c.id, en(y, x));
          for (let k = 1; k < c.camino.length; k++) { assert.ok(c.camino[k][0] >= c.camino[k - 1][0]); assert.ok(Math.abs(c.camino[k][1] - c.camino[k - 1][1]) <= 1 && c.camino[k][2] >= c.camino[k - 1][2]); }
        }
        if (p.tipo === 'revuelve') { donde.clear(); for (const q of p.piezas) donde.set(q.pieza.id, q.i); }
      }
      assert.deepEqual([...donde].sort((a, b) => a[0] - b[0]), e.celdas.flatMap((p, i) => (p ? [[p.id, i]] : [])).sort((a, b) => a[0] - b[0]));
      if (e.estado === 'jugando') { sano(e, 'cascada'); assert.ok(jugadasCanasta(e).length); }
    }
  }
  assert.ok(peor < 60, `la cascada más larga tuvo ${peor} olas`);
});

test('los 20 niveles están completos y bien escritos', () => {
  assert.equal(NIVELES_CANASTA.length, 20);
  for (const d of NIVELES_CANASTA) {
    if (d.mapa) { assert.equal(d.mapa.length, F, d.nombre); for (const r of d.mapa) assert.match(r, /^[.12mMeE#]{7}$/, d.nombre); }
    assert.ok(d.texto.length <= 90, `${d.nombre}: texto corto`);
    assert.ok(d.estrellas[0] < d.estrellas[1]);
    for (const [k, n] of d.metas) {
      const t = PIEZAS_CANASTA.findIndex((p) => p.clave === k);
      if (t >= 0) assert.ok(d.piezas.includes(t) && n > 0, `${d.nombre} pide ${k}`);
    }
    assert.ok(crearCanasta(d, 1).metas.every((m) => m.total > 0), d.nombre);
  }
});

test('dificultad: un jugador sencillo gana casi siempre al principio y batalla al final', () => {
  const G = 200, tabla = NIVELES_CANASTA.map((d, i) => {
    const L = Array.from({ length: G }, (_, k) => partidaSencilla(d, 1 + i * 1000 + k)), g = L.filter((r) => r.gano);
    const tres = g.filter((r) => r.puntos >= d.estrellas[1]).length / Math.max(1, g.length);
    return { p: (g.length / G) * 100, tres: tres * 100, d };
  });
  tabla.forEach(({ p, tres, d }, i) => console.log(`${String(i + 1).padStart(2)} ${d.nombre.padEnd(22)} ${d.movs} mov  gana ${p.toFixed(0).padStart(3)} %  tres estrellas ${tres.toFixed(0)} %`));
  tabla.slice(0, 5).forEach(({ p, d }) => assert.ok(p >= 85, `${d.nombre}: ${p} %`));
  tabla.slice(-5).forEach(({ p, d }) => assert.ok(p >= 25 && p <= 60, `${d.nombre}: ${p} %`));
  tabla.slice(5, 15).forEach(({ p, d }) => assert.ok(p >= 45 && p <= 95, `${d.nombre}: ${p} %`));
  const media = (a, z) => tabla.slice(a, z).reduce((s, x) => s + x.p, 0) / (z - a);
  assert.ok(media(0, 5) > media(5, 10) && media(5, 10) > media(10, 15) && media(10, 15) > media(15, 20), 'cada tramo es más difícil');
});

test('los niveles inventados se pueden ganar y no son regalados', () => {
  const p = [];
  for (let n = 21; n <= 60; n++) {
    const d = nivelCanasta(n);
    assert.deepEqual(d, nivelCanasta(n));
    p.push((Array.from({ length: 40 }, (_, k) => partidaSencilla(d, 9000 + k)).filter((r) => r.gano).length / 40) * 100);
  }
  console.log(`niveles 21 a 60: gana entre ${Math.min(...p)} % y ${Math.max(...p)} %`);
  assert.ok(Math.min(...p) >= 15 && Math.max(...p) <= 95, p.join(' '));
});
