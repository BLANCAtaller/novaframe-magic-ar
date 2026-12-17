#!/usr/bin/env node
/**
 * Prueba de juego de Villa Pug con un navegador de verdad (Playwright).
 *
 *   node scripts/armar-artifact.mjs --local
 *   node scripts/probar-juego.mjs [movil|escritorio] [segundos]
 *   node scripts/probar-juego.mjs url http://localhost:3000/juego-matias/
 *
 * Sin argumento `url` prueba artifact/villa-pug.local.html sirviendo three.js
 * desde node_modules (no hace falta red). Juega con un bot sencillo: se mueve
 * a ratos, se queda quieto para disparar, elige la primera carta y cruza la
 * puerta. Guarda capturas en artifact/capturas/.
 *
 * Falla si: hay errores de JavaScript, no se libera ningún gato, la página se
 * desborda a lo ancho o el lienzo no ocupa la pantalla. Los FPS se informan
 * pero no se exigen: el Chromium sin GPU de CI dibuja WebGL por software.
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
let playwright;
try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright/index.js'); }

const args = process.argv.slice(2);
const url = args[0] === 'url' ? args[1] : null;
const escritorio = args.includes('escritorio');
const segundos = Number(args.find((a) => /^\d+$/.test(a)) || 30);
const OUT = join(RAIZ, 'artifact/capturas');
mkdirSync(OUT, { recursive: true });

const navegador = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const vista = escritorio ? { width: 1280, height: 800 } : { width: 390, height: 780 };
const pagina = await navegador.newPage({ viewport: vista, hasTouch: !escritorio });
const errores = [];
pagina.on('pageerror', (e) => errores.push(e.message));
pagina.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|favicon|404/.test(m.text())) errores.push(m.text()); });

if (!url) {
  await pagina.route('**/*', (ruta) => {
    const u = new URL(ruta.request().url());
    if (u.hostname !== 'villa.test') return ruta.abort();
    if (u.pathname === '/three.module.js') {
      return ruta.fulfill({ body: readFileSync(join(RAIZ, 'node_modules/three/build/three.module.js')), contentType: 'text/javascript' });
    }
    return ruta.fulfill({ body: readFileSync(join(RAIZ, 'artifact/villa-pug.local.html')), contentType: 'text/html' });
  });
}
await pagina.goto(url || 'http://villa.test/', { waitUntil: 'load', timeout: 90000 });
await pagina.waitForSelector('[data-jugar="1"]', { timeout: 60000 });
// En Next.js el juego no expone window.__villa; ahí se juega solo con clics y teclas.
const juego = (f) => pagina.evaluate(f).catch(() => null);
await pagina.screenshot({ path: join(OUT, '01-inicio.png') });
await pagina.click('[data-jugar="1"]');
await pagina.waitForTimeout(1200);
await pagina.screenshot({ path: join(OUT, '02-historia.png') });
// El cuento va línea por línea: se toca "Siguiente" hasta que se cierra.
for (let i = 0; i < 20 && await pagina.locator('[data-p="historia"]').isVisible(); i++) {
  await pagina.click('[data-continuar]');
  await pagina.waitForTimeout(150);
}
await pagina.waitForTimeout(1000);

const fps = await pagina.evaluate(() => new Promise((r) => {
  let n = 0; const t = performance.now();
  const f = () => { n++; if (performance.now() - t < 2000) requestAnimationFrame(f); else r(n / 2); };
  requestAnimationFrame(f);
}));

// isVisible y no count(): count() también cuenta pantallas ocultas.
const visible = (s) => pagina.locator(s).first().isVisible();
const t0 = Date.now();
let foto = 3;
let ultimaFoto = 0;
let cartas = 0;
const teclas = ['a', 'd', 'w', 's'];
for (let i = 0; Date.now() - t0 < segundos * 1000; i++) {
  if (await visible('[data-p="carta"]')) {
    if (!cartas++) await pagina.screenshot({ path: join(OUT, `${String(foto++).padStart(2, '0')}-regalos.png`) });
    // La carta elegida se anima medio segundo antes de aplicarse.
    await pagina.click('.vp-carta >> nth=0', { timeout: 3000 }).catch(() => {});
    await pagina.waitForTimeout(900);
    continue;
  }
  if (await visible('[data-p="historia"]')) { await pagina.click('[data-continuar]', { timeout: 3000 }).catch(() => {}); continue; }
  if (await visible('[data-p="fin"]') || await visible('[data-p="victoria"]')) break;
  const puerta = await juego(() => window.__villa?.juego.estado().estadoSala === 'puerta');
  if (puerta) {
    await pagina.keyboard.down('w'); await pagina.waitForTimeout(1000); await pagina.keyboard.up('w');
  } else {
    const k = teclas[i % 4];
    await pagina.keyboard.down(k); await pagina.waitForTimeout(250); await pagina.keyboard.up(k);
    await pagina.waitForTimeout(900);
  }
  if (Date.now() - ultimaFoto > 5000) {
    await pagina.screenshot({ path: join(OUT, `${String(foto++).padStart(2, '0')}-juego.png`) });
    ultimaFoto = Date.now();
  }
}

const puntos = Number(await pagina.locator('[data-puntos]').textContent());
const medidas = await pagina.evaluate(() => {
  const c = document.querySelector('.vp canvas');
  return { desborde: document.documentElement.scrollWidth > innerWidth, alto: c.getBoundingClientRect().height / innerHeight };
});
await navegador.close();

const fallos = [];
if (errores.length) fallos.push(`errores de JS:\n  ${errores.slice(0, 5).join('\n  ')}`);
if (!(puntos > 0)) fallos.push('no se liberó ningún gato');
if (medidas.desborde) fallos.push('la página se desborda a lo ancho');
if (medidas.alto < (url ? 0.8 : 0.95)) fallos.push(`el lienzo ocupa solo ${(medidas.alto * 100).toFixed(0)} % del alto`);

console.log(`puntos ${puntos} · cartas elegidas ${cartas} · ${fps} fps (software) · capturas en artifact/capturas/`);
if (fallos.length) { console.error('FALLA:\n- ' + fallos.join('\n- ')); process.exit(1); }
console.log('OK');
