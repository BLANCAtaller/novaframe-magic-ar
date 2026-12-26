/**
 * El mapa del diario: se abre, se agranda, se arrastra, viaja al tocar un lugar y se cierra.
 *   node scripts/pruebas/mapa.mjs <carpeta> <ancho>x<alto> <aldea|hondo|costa|medianoche>
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const [dir, tam = '390x844', tierra = 'aldea'] = process.argv.slice(2), [width, height] = tam.split('x').map(Number), RAIZ = join(import.meta.dirname, '../..');
mkdirSync(dir, { recursive: true });
const nav = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await nav.newPage({ viewport: { width, height }, hasTouch: true }), errores = [], fallas = [];
p.on('pageerror', (e) => errores.push(e.stack.slice(0, 400)));
p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|404/.test(m.text())) errores.push(m.text().slice(0, 300)); });
await p.route('**/*', (r) => {
  const u = new URL(r.request().url());
  if (u.hostname !== 'villa.test') return r.abort();
  if (u.pathname === '/three.module.js') return r.fulfill({ body: readFileSync(join(RAIZ, 'node_modules/three/build/three.module.js')), contentType: 'text/javascript' });
  return u.pathname === '/' ? r.fulfill({ body: readFileSync(join(RAIZ, 'artifact/villa-pug.local.html')), contentType: 'text/html' }) : r.fulfill({ status: 404 });
});
const J = (c) => p.evaluate((x) => new Function('j', 'return ' + x)(window.__villa.juego), c);
const foto = (n) => p.screenshot({ path: join(dir, `${n}-${tierra}-${tam}.png`) });
const cerrar = () => p.evaluate(async () => { const c = document.querySelector('[data-p="historia"]'); for (let i = 0; i < 60 && !c.hidden; i++) { document.querySelector('[data-continuar]').click(); await new Promise((r) => setTimeout(r, 20)); } });
const espera = async (que, cond) => { for (let i = 0; i < 80; i++) { if (await J(cond)) return console.log('ok  ', que); await p.waitForTimeout(120); } fallas.push(que); console.log('FALLA', que); };
await p.goto('http://villa.test/');
await p.waitForSelector('[data-jugar]', { state: 'attached' });
await J('j.explorar()'); await cerrar();
if (tierra !== 'aldea') { await J(`j.irATierra('${tierra}')`); await p.waitForTimeout(350); await foto('viaje'); await espera('llega', `['aldea','charla'].includes(j.fase()) && j.aldea().mapa.clave === '${tierra}'`); await cerrar(); }
// Se visita la mitad de los lugares.
const zonas = await J('j.aldea().mapa.zonas.map((z) => [z.clave, ...z.llega])');
for (const [, x, z] of zonas.slice(0, tierra === 'aldea' ? 4 : 2)) { await J(`j.aldea().teletransportar(${x}, ${z})`); await p.waitForTimeout(350); }
await cerrar(); await p.waitForTimeout(500); await foto('mini');
await p.locator('[data-diario]').first().tap();
await espera('abre el diario', "!document.querySelector('[data-p=\"diario\"]').hidden");
await p.locator('[data-mapa-titulo]').scrollIntoViewIfNeeded(); await p.waitForTimeout(500); await foto('diario');
await p.locator('[data-mapa-grande]').tap();
await espera('se agranda', "!document.querySelector('[data-mapa-sala]').hidden");
await p.waitForTimeout(600); await foto('grande');
const cabe = await p.evaluate(() => { const m = document.querySelector('[data-mapa-marco]'); m.scrollLeft = 1e4; const r = m.querySelector('.vp-mapa').getBoundingClientRect(); return { ancho: Math.round(r.width), derecha: Math.round(r.right), pantalla: innerWidth }; });
console.log(JSON.stringify(cabe));
if (cabe.derecha > cabe.pantalla + 1) fallas.push('no se alcanza la orilla derecha');
await p.locator('[data-mapa-cerrar]').tap();
await espera('se cierra', "document.querySelector('[data-mapa-sala]').hidden && document.querySelector('[data-mapa-lugar] canvas')");
await p.locator('[data-mapa-grande]').tap(); await p.waitForTimeout(400);
await p.locator(`[data-viajar="${zonas[1][0]}"]`).tap();
await espera('viaja al tocar un lugar', `Math.hypot(j.aldea().A.heroe.x - ${zonas[1][1]}, j.aldea().A.heroe.z - ${zonas[1][2]}) < 2 && document.querySelector('[data-mapa-sala]').hidden`);
console.log(fallas.length || errores.length ? [...fallas, ...new Set(errores)].join('\n') : 'todo bien');
await nav.close();
process.exit(fallas.length || errores.length ? 1 : 0);
