/**
 * Pelea muchas veces contra el jefe de un mundo, sin navegador ni dibujo, y dice cuánto tarda.
 *   node scripts/pruebas/jefe-veces.mjs <mundo 0-6> [veces] [dificultad] [jugadores]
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
const { ARENA, MUNDOS } = await import('../../src/components/villa/datos.js');
const { crearPiloto } = await import('./piloto.mjs');

const [cual = '3', veces = '20', dificultad = 'cuento', jugadores = '2'] = process.argv.slice(2);
const m = Number(cual), tiempos = [], caidas = [];
let sin = 0;
for (let v = 0; v < Number(veces); v++) {
  guardado.clear();
  const J = crearJuego(lienzo, { contenedor: lienzo });
  J.empezar(Number(jugadores), dificultad, m);
  J.irAMundo(m, MUNDOS[m].salas + 1);
  const piloto = crearPiloto(J, ARENA);
  let t = 0, c = 0, fin = false;
  while (t < 900) {
    const f = J.fase(), E = J.estado();
    if (f === 'historia') { if (E.historia.tipo === 'cierre') { fin = true; break; } J.continuar(); continue; }
    if (f === 'carta') { J.elegirCarta(0); continue; }
    if (f === 'fin') { c++; J.otra(); continue; }
    if (f !== 'jugando') break;
    J.adelantar(1, piloto); t++;
  }
  caidas.push(c);
  if (fin) tiempos.push(t); else sin++;
}
tiempos.sort((a, b) => a - b);
const q = (k) => tiempos[Math.floor((tiempos.length - 1) * k)];
console.log(`${MUNDOS[m].nombre} · ${dificultad} · ${jugadores} jug: ${tiempos.length} terminadas, ${sin} sin terminar en 15 min · segundos: mínimo ${q(0)}, mitad ${q(0.5)}, máximo ${q(1)} · caídas ${caidas.join(',')}`);
