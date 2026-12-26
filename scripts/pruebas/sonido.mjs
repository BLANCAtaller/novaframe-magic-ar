/**
 * Los controles de sonido con toques REALES (no `.click()` por código) y
 * midiendo la señal que sale: así se nota si un botón "funciona" pero no suena.
 *   node scripts/pruebas/sonido.mjs [raton|dedo]
 * Necesita `node scripts/armar-artifact.mjs --local`.
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright/index.js'); }
const dedo = process.argv[2] === 'dedo';
const RAIZ = join(import.meta.dirname, '../..');
const nav = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: dedo, isMobile: dedo })).newPage();
p.setDefaultTimeout(12000);
const fallas = [];
p.on('pageerror', (e) => fallas.push(e.message));
// Escucha ventanas de 0.7 s: aquí el dibujo va lento y con ventanas cortas
// se perderían las notas. Un medidor después del maestro, sin tocar el juego.
await p.addInitScript(() => {
  const A = window.AudioContext;
  window.AudioContext = class extends A {
    constructor() { super(); window.__ctx = this; }
    createDynamicsCompressor() { const d = super.createDynamicsCompressor(); window.__an = this.createAnalyser(); window.__an.fftSize = 32768; d.connect(window.__an); return d; }
  };
});
await p.route('**/*', (r) => {
  const u = new URL(r.request().url());
  if (u.pathname === '/three.module.js') return r.fulfill({ body: readFileSync(join(RAIZ, 'node_modules/three/build/three.module.js')), contentType: 'text/javascript' });
  if (u.pathname !== '/') return r.fulfill({ status: 404, body: '' });
  return r.fulfill({ body: readFileSync(join(RAIZ, 'artifact/villa-pug.local.html')), contentType: 'text/html' });
});
const pico = (ms = 1600) => p.evaluate(async (dura) => {
  if (!window.__an) return -1;
  const b = new Float32Array(32768), fin = performance.now() + dura; let m = 0;
  while (performance.now() < fin) { window.__an.getFloatTimeDomainData(b); for (const v of b) m = Math.max(m, Math.abs(v)); await new Promise((r) => setTimeout(r, 25)); }
  return Number(m.toFixed(3));
}, ms);
const toca = (s) => { const l = p.locator(`${s}:visible`).first(); return dedo ? l.tap() : l.click(); };
const revisa = (que, bien, dato) => { console.log(bien ? '✓' : '✗', que, dato ?? ''); if (!bien) fallas.push(que); };

await p.goto('http://villa.test/');
await p.waitForSelector('[data-explorar]');
await toca('[data-jugadores="1"]');
let v = await pico();
revisa('el primer toque despierta la música', v > 0.05, v);
await toca('.vp-mudo-inicio');
await p.waitForTimeout(1700);
v = await pico(700);
revisa('el botón calla en el inicio', v < 0.002, v);
await toca('.vp-mudo-inicio');
v = await pico();
revisa('el botón vuelve a sonar', v > 0.05, v);
await toca('[data-explorar]');
await p.waitForTimeout(900);
await p.evaluate(async () => { const c = document.querySelector('[data-p="historia"]'); for (let i = 0; i < 60 && !c.hidden; i++) { document.querySelector('[data-continuar]').click(); await new Promise((r) => setTimeout(r, 90)); } });
v = await pico();
revisa('el pueblo suena', v > 0.05 && v < 1, v);
await toca('.vp-hud-aldea [data-mudo]');
await p.waitForTimeout(1700);
v = await pico(700);
revisa('el botón calla en el pueblo', v < 0.002, v);
await toca('.vp-hud-aldea [data-mudo]');
v = await pico();
revisa('y vuelve a sonar en el pueblo', v > 0.05, v);
await toca('.vp-hud-aldea [data-diario]');
for (const cual of ['musica', 'efectos']) {
  const r = p.locator(`[data-p="diario"] [data-vol="${cual}"]`);
  await r.scrollIntoViewIfNeeded();
  const c = await r.boundingBox();
  const x = c.x + 4, y = c.y + c.height / 2;
  if (dedo) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y);
}
const vol = await p.evaluate(() => JSON.parse(localStorage.getItem('villapug.volumen.v1')));
revisa('las dos barras se mueven y se guardan', vol.musica < 0.1 && vol.efectos < 0.1, JSON.stringify(vol));
await p.waitForTimeout(2200);
v = await pico(900);
revisa('en cero queda en silencio', v < 0.01, v);
await nav.close();
console.log(fallas.length ? `FALLÓ: ${fallas.join(' | ')}` : 'todo bien');
process.exit(fallas.length ? 1 : 0);
