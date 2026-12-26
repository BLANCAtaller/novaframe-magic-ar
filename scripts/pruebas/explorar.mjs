/**
 * Lo que se puede hacer en el pueblo además de las misiones: usar cada lugar,
 * recoger un botón, abrir el mapa y viajar con él.
 *   node scripts/pruebas/explorar.mjs <carpeta> <ancho>x<alto>
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const [dir, tam = '390x844'] = process.argv.slice(2);
const [width, height] = tam.split('x').map(Number);
const RAIZ = join(import.meta.dirname, '../..');
mkdirSync(dir, { recursive: true });
const nav = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await nav.newPage({ viewport: { width, height } });
const errores = [];
p.on('pageerror', (e) => errores.push(e.message));
p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ERR_FAILED|GPU stall|404/.test(m.text())) errores.push(m.text().slice(0, 400)); });
await p.route('**/*', (r) => {
  const u = new URL(r.request().url());
  if (u.hostname !== 'villa.test') return r.abort();
  if (u.pathname === '/three.module.js') return r.fulfill({ body: readFileSync(join(RAIZ, 'node_modules/three/build/three.module.js')), contentType: 'text/javascript' });
  if (u.pathname !== '/') return r.fulfill({ status: 404, body: '' });
  return r.fulfill({ body: readFileSync(join(RAIZ, 'artifact/villa-pug.local.html')), contentType: 'text/html' });
});
const J = (c) => p.evaluate((x) => new Function('j', 'return ' + x)(window.__villa.juego), c);
const fallas = [];
const espera = async (que, cond) => { for (let i = 0; i < 40; i++) { if (await J(cond)) return console.log('ok  ', que); await p.waitForTimeout(120); } fallas.push(que); console.log('FALLA', que, await J('j.fase()')); };
const cerrar = () => p.evaluate(async () => { const c = document.querySelector('[data-p="historia"]'); for (let i = 0; i < 40 && !c.hidden; i++) { document.querySelector('[data-continuar]').click(); await new Promise((r) => setTimeout(r, 90)); } });
await p.goto('http://villa.test/');
await p.waitForSelector('[data-jugar]', { state: 'attached' });
await J('j.explorar()');
await cerrar();
const ir = (x, z) => J(`j.aldea().teletransportar(${x}, ${z})`);
const usar = async (nombre, x, z, texto, cond) => {
  await ir(x, z);
  await espera(`${nombre}: aparece el botón`, `!document.querySelector('[data-interactuar]').hidden && document.querySelector('[data-al-accion]').textContent.includes('${texto}')`);
  await p.evaluate(() => document.querySelector('[data-interactuar]').click());
  await espera(`${nombre}: funciona`, cond);
  await cerrar();
};
await J('j.aldea().A.heroe.vida = 1');
await usar('fuente', -17.5, 6.6, 'agua fresca', 'j.aldea().A.heroe.vida === j.aldea().A.heroe.vidaMax');
await usar('kiosco', -0.5, -3, 'tambor', 'j.aldea().A.fiesta > 0');
await usar('campana', -17.5, 1.2, 'campana', 'true');
await usar('panadería', 10.8, -3.6, 'galleta', 'j.aldea().A.galleta > 0');
await usar('pozo', -22, 16.8, 'deseo', "j.fase() === 'charla'");
await usar('muelle', 2.4, 22.6, 'laguna', "j.fase() === 'charla'");
await usar('tablero', -6, -6.6, 'tablero', "j.fase() === 'charla'");
await ir(-6.4, 2.2);
await espera('recoge un botón', 'j.aldea().progreso().botones.includes(0)');
await p.evaluate(() => document.querySelector('button[data-diario]').click());
await espera('abre el diario', "j.fase() === 'diario'");
await p.waitForTimeout(700);
await p.screenshot({ path: join(dir, `mapa-${tam}.png`) });
await espera('pines dentro del mapa y sin encimarse', `(() => { const m = document.querySelector('.vp-mapa').getBoundingClientRect(); const c = [...document.querySelectorAll('.vp-pin')].map((e) => e.getBoundingClientRect()); return m.width > 200 && c.length === 7 && c.every((r, i) => r.left >= m.left - 1 && r.right <= m.right + 1 && r.top >= m.top - 1 && r.bottom <= m.bottom + 1 && c.every((q, k) => k <= i || q.left >= r.right || q.right <= r.left || q.top >= r.bottom || q.bottom <= r.top)); })()`);
await p.evaluate(() => document.querySelector('[data-viajar="plaza"]').click());
await espera('viaja a la plaza', "j.fase() === 'aldea' && Math.hypot(j.aldea().A.heroe.x, j.aldea().A.heroe.z) < 8");
await p.waitForTimeout(900);
await p.screenshot({ path: join(dir, `viaje-${tam}.png`) });
console.log(errores.length ? [...new Set(errores)].join('\n') : 'sin errores');
await nav.close();
process.exit(fallas.length || errores.length ? 1 : 0);
