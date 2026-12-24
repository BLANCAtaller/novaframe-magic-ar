/**
 * Fotos de una sala concreta, para revisar el arte sin jugar hasta ella.
 *   node scripts/pruebas/foto.mjs <carpeta> <ancho>x<alto> [mundo] [sala] [segundos]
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
await p.waitForSelector('[data-jugar="1"]', { state: 'attached' });
await p.evaluate(() => window.__villa.juego.empezar(1));
await p.evaluate(([m, s]) => window.__villa.juego.irAMundo(Number(m), Number(s)), [mundo, sala]);
await pasarCuento();
for (let i = 1; i <= Number(seg); i++) {
  await p.waitForTimeout(1000);
  if (i === 1 || i === Number(seg)) await p.screenshot({ path: join(dir, `m${mundo}s${sala}-${width}-${i}.png`) });
}
const inf = await p.evaluate(() => ({ fase: window.__villa.juego.estado().fase, ...(window.__villa.juego.medidas?.() || {}) }));
console.log(JSON.stringify(inf), errores.length ? [...new Set(errores)].join('\n') : 'sin errores');
await nav.close();
process.exit(errores.length ? 1 : 0);
