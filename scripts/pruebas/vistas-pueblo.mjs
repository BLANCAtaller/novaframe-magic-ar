/**
 * Fotos del pueblo por zonas, para revisar el arte.
 *   node scripts/pruebas/vistas-pueblo.mjs <carpeta> <ancho>x<alto> [zona,zona…] [escala]
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const [dir, tam = '900x900', cuales = '', escala = '1'] = process.argv.slice(2);
const [width, height] = tam.split('x').map(Number);
const RAIZ = join(import.meta.dirname, '../..');
mkdirSync(dir, { recursive: true });
const PUNTOS = { plaza: [0, 5.5], alcaldia: [0, -6.5], casa: [-12, 15], callejon: [22, 2], bosque: [0, -21], raices: [-23, -19], cristal: [24, -23], guarida: [22, 25], laguna: [-3, 19], campo: [-24, 1] };
const nav = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await nav.newPage({ viewport: { width, height }, deviceScaleFactor: Number(escala) });
const errores = [];
p.on('pageerror', (e) => errores.push(e.message));
p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('ERR_FAILED') && !m.text().includes('404')) errores.push(m.text()); });
await p.route('**/*', (r) => {
  const u = new URL(r.request().url());
  if (u.hostname !== 'villa.test') return r.abort();
  if (u.pathname === '/three.module.js') return r.fulfill({ body: readFileSync(join(RAIZ, 'node_modules/three/build/three.module.js')), contentType: 'text/javascript' });
  if (u.pathname !== '/') return r.fulfill({ status: 404 });
  return r.fulfill({ body: readFileSync(join(RAIZ, 'artifact/villa-pug.local.html')), contentType: 'text/html' });
});
await p.addInitScript(() => { const e = console.error; console.error = (...a) => e(...a, String(a[0]).includes('NaN') ? JSON.stringify(a[1]?.attributes ? Object.keys(a[1].attributes) : '') + a[1]?.attributes?.position?.count + new Error().stack.split('\n').slice(2, 9).join(' < ') : ''); });
await p.goto('http://villa.test/');
await p.waitForSelector('[data-jugar]', { state: 'attached' });
await p.evaluate(() => { const j = window.__villa.juego; j.explorar(); });
await p.waitForTimeout(1200);
for (const z of (cuales ? cuales.split(',') : Object.keys(PUNTOS))) {
  await p.evaluate(([x, y]) => { const a = window.__villa.juego.aldea(); a.teletransportar(x, y); a.A.enemigos.length = 0; }, PUNTOS[z]);
  await p.waitForTimeout(2600);
  console.log(z, JSON.stringify(await p.evaluate(() => window.__villa.juego.medidas())));
  await p.screenshot({ path: join(dir, `pueblo-${z}.png`) });
}
console.log(JSON.stringify(await p.evaluate(() => window.__villa.juego.medidas())), errores.length ? [...new Set(errores)].join('\n') : 'sin errores');
await nav.close();
process.exit(errores.length ? 1 : 0);
