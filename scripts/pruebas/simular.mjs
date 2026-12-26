/**
 * Juega mundos enteros sin navegador ni dibujo: sirve para medir la dificultad.
 *   node scripts/pruebas/simular.mjs [mundo|todos] [veces] [dificultad] [jugadores]
 * El juego (motor, reglas, jefes) es el de verdad; solo se apagan imagen y sonido.
 */
import { registerHooks } from 'node:module';

const HUECO = `const nada = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : nada), apply: () => nada });
export const crearEscena = () => nada, crearSonido = () => nada, crearVistaAldea = () => nada;`;
registerHooks({
  load(url, ctx, next) {
    if (/\/villa\/(escena|sonido|aldea-escena)\.js$/.test(url)) return { format: 'module', source: HUECO, shortCircuit: true };
    return next(url, ctx);
  },
});
const guardado = new Map();
globalThis.localStorage = { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, String(v)), removeItem: (k) => guardado.delete(k) };
globalThis.window = { addEventListener() {}, removeEventListener() {}, localStorage };
globalThis.ResizeObserver = class { observe() {} disconnect() {} };
globalThis.requestAnimationFrame = () => 0;
globalThis.cancelAnimationFrame = () => {};
const lienzo = { addEventListener() {}, removeEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 390, height: 844 }) };

const { crearJuego } = await import('../../src/components/villa/motor.js');
const { ARENA, MUNDOS, HABILIDADES, leerArbol } = await import('../../src/components/villa/datos.js');
const { crearPiloto } = await import('./piloto.mjs');

const [cual = 'todos', veces = '3', dificultad = 'aventura', jugadores = '1'] = process.argv.slice(2);
const mundos = cual === 'todos' ? MUNDOS.map((_, i) => i) : [Number(cual)];
let mal = 0;
// "todos" es una campaña: los niveles del árbol se arrastran de un mundo al otro.
for (let v = 0; v < Number(veces); v++) for (const m of mundos) {
  if (cual !== 'todos' || m === 0) guardado.clear();
  const J = crearJuego(lienzo, { contenedor: lienzo });
  if (cual !== 'todos') J.xp([0, 700, 1700, 3000, 4600, 6500, 8700][m]);
  const gastar = () => { for (let k = 0; k < 60; k++) { const c = Object.keys(HABILIDADES).sort(() => Math.random() - 0.5); if (!c.some((q) => J.aprender(q))) break; } };
  gastar();
  J.empezar(Number(jugadores), dificultad, m);
  const piloto = crearPiloto(J, ARENA), salas = {}, muertes = {}, trabado = [];
  let caidas = 0, t = 0, ultima = '', quieto = 0, dano = 0;
  while (t < 2400) {
    const f = J.fase(), E = J.estado();
    if (f === 'historia') { if (E.historia.tipo === 'cierre') break; J.continuar(); continue; }
    if (f === 'carta') { J.elegirCarta(0); continue; }
    if (f === 'fin') { caidas++; quieto = 0; const k = `${E.salaEnMundo}${E.actos ? '.' + (E.acto + 1) : 'J'}`; muertes[k] = (muertes[k] || 0) + 1; if (caidas > 8) break; gastar(); J.otra(); continue; }
    if (f !== 'jugando') break;
    J.adelantar(1, piloto); t++;
    const clave = `${E.salaEnMundo}${E.actos ? '.' + (E.acto + 1) : 'J'}`;
    salas[clave] = (salas[clave] || 0) + 1;
    const marca = `${clave}|${E.estadoSala}|${E.objetivo?.estado}`;
    quieto = marca === ultima ? quieto + 1 : 0; ultima = marca;
    for (const o of [...E.heroes, ...E.enemigos, ...E.balas]) if (!Number.isFinite(o.x + o.z)) { trabado.push('NaN ' + (o.tipo || o.clave)); break; }
    if (trabado.length) break;
    if (quieto > 150) { trabado.push(marca, J.estado().enemigos.map((g) => `${g.tipo}@${g.x.toFixed(1)},${g.z.toFixed(1)} hp${g.hp | 0}`).join(' '), E.heroes.map((h) => `${h.clave}@${h.x.toFixed(1)},${h.z.toFixed(1)}${h.caido ? ' caído' : ''}${h.ia ? ' ia' : ''}`).join(' '), JSON.stringify({ c: E.circulo, l: E.luces.filter((l) => !l.hecha), p: E.pista, tope: E.tope, cola: E.cola.length })); break; }
  }
  const nivel = `${leerArbol().nivel} (${Math.round(leerArbol().xp)} xp)`;
  if (trabado.length) mal++;
  console.log(`${dificultad} mundo ${m + 1} (${MUNDOS[m].nombre}) ${(t / 60).toFixed(1)} min · caídas ${caidas}${J.fase() === 'fin' ? ' NO TERMINÓ' : ''} ${JSON.stringify(muertes)} · nivel ${nivel} · golpes ${J.estado().stats.golpes} · ${Object.entries(salas).map(([k, n]) => `${k}:${n}`).join(' ')}${trabado.length ? '\n  TRABADO ' + trabado.join('\n  ') : ''}`);
}
process.exit(mal ? 1 : 0);
