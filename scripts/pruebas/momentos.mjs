/**
 * Fotos de los momentos del Mundo 1: jefe rodando y mareado, ladrón, hilo, lupa y pista.
 *   node scripts/pruebas/momentos.mjs <carpeta> <ancho>x<alto>
 * Necesita `node scripts/armar-artifact.mjs --local`.
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright/index.js'); }
const [dir, tam = '390x844', mundo = '0', sala = '0', seg = '4'] = process.argv.slice(2);
const [width, height] = tam.split('x').map(Number);
const RAIZ = join(import.meta.dirname, '../..');
mkdirSync(dir, { recursive: true });
const nav = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await nav.newPage({ viewport: { width, height } });
const errores = [];
p.on('pageerror', (e) => errores.push(e.message));
p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ERR_FAILED|GPU stall|404/.test(m.text())) errores.push(m.text().slice(0, 600)); });
await p.route('**/*', (r) => {
  const u = new URL(r.request().url());
  if (u.hostname !== 'villa.test') return r.abort();
  if (u.pathname === '/three.module.js') return r.fulfill({ body: readFileSync(join(RAIZ, 'node_modules/three/build/three.module.js')), contentType: 'text/javascript' });
  if (u.pathname !== '/') return r.fulfill({ status: 404, body: '' });
  return r.fulfill({ body: readFileSync(join(RAIZ, 'artifact/villa-pug.local.html')), contentType: 'text/html' });
});
/** Toca "Siguiente" hasta que se cierre el cuento (el telón tarda en cubrir). */
const pasarCuento = () => p.evaluate(async () => {
  const caja = document.querySelector('[data-p="historia"]');
  for (let i = 0; i < 60 && !caja.hidden; i++) { document.querySelector('[data-continuar]').click(); await new Promise((r) => setTimeout(r, 90)); }
});
await p.goto('http://villa.test/');
await p.waitForSelector('[data-jugar]', { state: 'attached' });
await p.evaluate(() => window.__villa.juego.empezar(1, 'cuento'));
const irASala = async (s) => { await p.evaluate((n) => window.__villa.juego.irAMundo(0, n), s); await pasarCuento(); };
const foto = (n) => p.screenshot({ path: join(dir, `momento-${n}.png`) });
/** Adelanta hasta que se cumpla la condición (texto de función sobre E). */
const hasta = (cond, mover = '({x:0,z:0,mag:0})') => p.evaluate(([c, mv]) => { const J = window.__villa.juego; const f = new Function('E', 'return ' + c); const m = new Function('i', 'E', 'return ' + mv); for (let i = 0; i < 900 && !f(J.estado()); i++) J.adelantar(1 / 60, (k) => m(k, J.estado())); return f(J.estado()); }, [cond, mover]);
const inmortal = () => p.evaluate(() => { for (const h of window.__villa.juego.estado().heroes) { h.vida = h.vidaMax = 9999; } });
await irASala(4); await inmortal();
console.log('enrolla', await hasta("E.enemigos.some((g) => g.jefe && g.jefe.fase === 'enrolla' && g.cargando > .3)")); await p.waitForTimeout(350); await foto('1enrolla');
console.log('rueda', await hasta("E.enemigos.some((g) => g.jefe && g.jefe.fase === 'rueda')")); await p.waitForTimeout(250); await foto('2rueda');
console.log('mareado', await hasta("E.enemigos.some((g) => g.jefe && g.jefe.fase === 'mareado')")); await p.waitForTimeout(900); await foto('3mareado');
await irASala(2); await inmortal();
console.log('ladrón', await hasta("E.enemigos.some((g) => g.tipo === 'ladron' && !g.aparece)")); await p.waitForTimeout(900); await foto('4ladron');
await irASala(3); await inmortal();
await hasta('E.enemigos.length > 2 && E.enemigos.every((g) => !g.aparece)');
await p.evaluate(() => { const E = window.__villa.juego.estado(); const g = E.heroes[1]; g.ia = false; E.enemigos.forEach((q, i) => { q.x = -2 + i * 2; q.z = 0; q.hp = q.hpMax = 500; }); g.x = -3; g.z = 1.5; g.hilo.length = 0; for (let i = 0; i < 20; i++) g.hilo.push({ x: -3 + i * 0.3, z: 1.5 - Math.sin(i / 3) }); g.x = 3; g.corrido = 6; g.moviendo = true; const m = E.heroes[0]; m.x = 0; m.z = 5; E.balas.push({ id: 'b1', x: 0, z: 3.8, vx: 0, vz: 0.1, r: 0.2, dano: 1, vida: 5 }); m.angulo = -Math.PI / 2; });
await p.waitForTimeout(260); await foto('5hilo');
// Se despeja la primera parte y se camina hasta la de las migas.
console.log('migas', await p.evaluate(() => { const J = window.__villa.juego, E = J.estado(); for (let i = 0; i < 40 && !E.migas.length; i++) { E.cola.length = 0; E.enemigos.length = 0; if (E.objetivo.estado === 'pasar') for (const h of E.heroes) h.z = E.zonas[E.acto + 1].z1 - 2; J.adelantar(0.2, () => ({ x: 0, z: 0, mag: 0 })); } return E.migas.length > 0; }));
await p.evaluate(() => { const E = window.__villa.juego.estado(); E.cola.length = 0; E.enemigos.forEach((g) => { g.x = 5; g.z = 8; }); E.migas.forEach((m) => { m.comida = true; }); E.heroes[0].x = E.pista.x; E.heroes[0].z = E.pista.z; });
await p.waitForTimeout(900); await foto('6pista');
console.log(errores.length ? [...new Set(errores)].join('\n') : 'sin errores');
await nav.close();
process.exit(errores.length ? 1 : 0);
