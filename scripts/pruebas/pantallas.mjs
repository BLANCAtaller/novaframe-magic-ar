/**
 * Fotos de todas las pantallas en un tamaño, y revisa que nada se salga.
 *   node scripts/pruebas/pantallas.mjs <carpeta> <ancho>x<alto> [a|b]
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
const nombre = `${width}x${height}`;
/** Botones visibles que se salen o que son muy chicos para el dedo, y texto cortado. */
const revisar = (cual) => p.evaluate((cual2) => {
  const W = innerWidth, malos = [];
  for (const el of document.querySelectorAll('.vp button, .vp a, .vp b, .vp p')) {
    const r = el.getBoundingClientRect();
    if (!r.width || getComputedStyle(el).visibility === 'hidden') continue;
    if (r.left < -1 || r.right > W + 1) malos.push(`${cual2}: se sale ${el.className || el.tagName} ${el.textContent.trim().slice(0, 24)}`);
    if (el.tagName === 'BUTTON' && r.height < 36) malos.push(`${cual2}: chico (${Math.round(r.height)}px) ${el.textContent.trim().slice(0, 24)}`);
    if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth && !el.matches('.vp-logo *')) malos.push(`${cual2}: cortado ${el.textContent.trim().slice(0, 24)}`);
  }
  return malos;
}, cual);
const malos = [];
const foto = async (cual) => { await p.waitForTimeout(500); await p.screenshot({ path: join(dir, `${nombre}-${cual}.png`) }); malos.push(...await revisar(cual)); };
const mitad = process.argv[4] || 'todo';
await p.waitForTimeout(700);
if (mitad !== 'b') {
await foto('1inicio');
await p.click('[data-jugar]');
await p.locator('[data-p="historia"]').waitFor({ state: 'visible' });
await p.waitForTimeout(1500);
await foto('2historia');
await pasarCuento();
await p.waitForTimeout(900);
await foto('3juego');
await p.evaluate(() => { const E = window.__villa.juego.estado(); E.acto = E.actos.length - 1; E.objetivo.clave = 'liberar'; E.cola.length = 0; E.enemigos.length = 0; });
await p.locator('[data-p="carta"]').waitFor({ state: 'visible', timeout: 40000 });
await p.waitForTimeout(700);
await foto('4regalos');
await p.click('.vp-carta');
await p.waitForTimeout(1200);
await p.evaluate(() => window.__villa.juego.alternarPausa());
await foto('5pausa');
await p.evaluate(() => { window.__villa.juego.alternarPausa(); window.__villa.juego.terminarMundo(); });
await p.waitForTimeout(900);
await foto('6cierre');
}
if (mitad !== 'a') {
await p.reload();
await p.waitForSelector('[data-jugar]');
await p.evaluate(() => { window.__villa.juego.xp(400); window.__villa.juego.arbol(true); });
await foto('7arbol');
await p.evaluate(() => { window.__villa.juego.arbol(false); window.__villa.juego.explorar(); });
await pasarCuento();
await p.waitForTimeout(1500);
await foto('8pueblo');
await p.evaluate(() => window.__villa.juego.alternarPausa());
await foto('9diario');
}
console.log(nombre, errores.length ? [...new Set(errores)].join('\n') : 'sin errores', malos.length ? '\n  ' + [...new Set(malos)].join('\n  ') : 'nada cortado');
await nav.close();
process.exit(errores.length ? 1 : 0);
