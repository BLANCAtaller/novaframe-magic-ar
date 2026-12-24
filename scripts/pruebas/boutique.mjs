/**
 * La tienda de ropa, con clics reales: prueba, compra, pone, quita, y mide que
 * todo quepa. Toma fotos de cada pantalla.
 *   node scripts/pruebas/boutique.mjs <carpeta> [tamaños: 390x844,360x640,844x390,820x1180,1366x768] [corta]
 * Con "corta" solo toma la primera foto y las de cada hueco (HUECOS=lentes,espalda).
 */
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright/index.js'); }
const RAIZ = join(import.meta.dirname, '../..');
const [dir = '.', tamanos = '390x844', modo = ''] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const HTML = `<!doctype html><meta name=viewport content="width=device-width"><body style="margin:0"><div class="vp" id=v style="position:fixed;inset:0"><div class="vp-local" id=caja></div></div>
<script type="importmap">{"imports":{"three":"/three.module.js"}}</script><script type="module">
import { CSS } from '/villa/estilo.js'; import { CSS_FUENTES } from '/villa/fuentes.js';
import { montarBoutique, CSS_BOUTIQUE } from '/villa/boutique.js';
import * as B from '/villa/bolsa.js';
const st = document.createElement('style'); st.textContent = CSS_FUENTES + CSS + CSS_BOUTIQUE; document.head.append(st);
window.B = B; window.sonidos = []; window.cambios = 0; window.salidas = 0;
window.abrir = () => { window.tienda = montarBoutique(caja, { sonar: (s) => sonidos.push(s), calma: () => !!window.quieto, alCambiar: () => cambios++, alSalir: () => { salidas++; tienda.destruir(); } }); };
abrir(); document.fonts.ready.then(() => { window.listo = true; });
</script>`;
const nav = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const fallas = [];
try {
  for (const tam of tamanos.split(',')) {
    const [width, height] = tam.split('x').map(Number);
    const ctx = await nav.newContext({ viewport: { width, height }, hasTouch: width < 900, deviceScaleFactor: width < 500 ? 2 : 1 });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => fallas.push(`${tam}: ${e.message}`));
    p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|Context Lost|willReadFrequently/i.test(m.text())) fallas.push(`${tam}: ${m.text().slice(0, 300)}`); });
    await p.route('**/*', (r) => {
      const { pathname: u } = new URL(r.request().url());
      const f = u === '/three.module.js' ? 'node_modules/three/build/three.module.js' : u.startsWith('/villa/') ? `src/components${u}` : null;
      return r.fulfill(f ? { body: readFileSync(join(RAIZ, f)), contentType: 'text/javascript' } : { body: HTML, contentType: 'text/html' });
    });
    await ctx.addInitScript(() => { if (!localStorage.getItem('villapug.bolsa.v1')) localStorage.setItem('villapug.bolsa.v1', JSON.stringify({ galletas: 260, compras: ['sol', 'boina'], puesto: { matias: {}, gio: {} } })); });
    await p.goto('http://villa.test/');
    await p.waitForFunction('window.listo');
    // Las miniaturas salen una por cuadro: se espera a que la última tenga tinta.
    const minis = () => p.waitForFunction(() => [...document.querySelectorAll('.bq-foto canvas')].every((c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v)), null, { timeout: 30000 });
    const foto = async (n) => { await p.screenshot({ path: join(dir, `bq-${tam}-${n}.png`) }); };
    const bolsa = () => p.evaluate(() => JSON.parse(localStorage.getItem('villapug.bolsa.v1')));
    const boton = p.locator('[data-bq=lleva]');
    const t0 = Date.now();
    await minis();
    console.log(`${tam}: miniaturas en ${Date.now() - t0} ms`);
    await foto('0-entrada');
    const medidas = await p.evaluate(() => {
      const malos = [];
      for (const b of document.querySelectorAll('.bq button')) { const r = b.getBoundingClientRect(); if (r.width < 43.5 || r.height < 43.5) malos.push(`botón chico ${b.textContent.trim() || b.ariaLabel}: ${r.width}x${r.height}`); }
      for (const e of document.querySelectorAll('.bq *')) {
        if (e.children.length === 0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 14) malos.push(`letra chica: ${e.textContent}`);
        const r = e.getBoundingClientRect();
        if (r.width && !e.closest('.bq-huecos,.bq-oculto,svg') && (r.right > innerWidth + 1 || r.left < -1)) malos.push(`se sale: ${e.className || e.tagName}`);
      }
      for (const b of document.querySelectorAll('.bq-lleva,.bq-saldo,.bq-dice p')) { const r = b.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 0) malos.push(`fuera de pantalla: ${b.className || 'texto'}`); }
      const h = document.querySelector('.bq-huecos'); if (h.scrollWidth > h.clientWidth + 1) malos.push(`las pestañas no caben: ${h.scrollWidth} en ${h.clientWidth}`);
      return malos;
    });
    fallas.push(...medidas.map((m) => `${tam}: ${m}`));
    if (modo === 'corta') {
      for (const h of (process.env.HUECOS || 'lentes,cuello,espalda,pelaje,huella').split(',')) { await p.click(`[data-hueco=${h}]`); await minis(); await p.waitForTimeout(900); await foto(h); }
      await ctx.close();
      continue;
    }
    // 1. Probar no cobra ni guarda; comprar cobra, pone y avisa.
    await p.click('[data-clave=flores]');
    assert.equal((await bolsa()).galletas, 260);
    assert.match(await boton.innerText(), /Comprar/);
    const precio = Number((await boton.innerText()).match(/\d+/)[0]);
    await foto('1-prueba');
    await boton.click();
    await p.waitForTimeout(350);
    await foto('2-compra');
    let b = await bolsa();
    assert.equal(b.galletas, 260 - precio);
    assert.equal(b.puesto.matias.sombrero, 'flores');
    assert.equal(await p.evaluate('cambios'), 1);
    assert.equal(await p.locator('[data-bq-saldo]').innerText(), String(260 - precio));
    // 2. Lo que no alcanza dice cuánto falta y no se compra.
    await p.click('[data-clave=coronaGalleta]');
    assert.match(await p.locator('[data-clave=coronaGalleta]').innerText(), /Faltan \d+/);
    await boton.click({ force: true }); // lleva aria-disabled, pero sí responde: suena que no
    b = await bolsa();
    assert.ok(!b.compras.includes('coronaGalleta') && b.puesto.matias.sombrero === 'flores');
    await foto('3-falta');
    // 3. Lo que ya era suyo se pone, y se puede quitar.
    await p.click('[data-clave=boina]');
    assert.equal((await boton.innerText()).trim(), 'Poner');
    await boton.click();
    assert.equal((await bolsa()).puesto.matias.sombrero, 'boina');
    assert.equal((await boton.innerText()).trim(), 'Quitar');
    await boton.click();
    assert.equal((await bolsa()).puesto.matias.sombrero, undefined);
    // 4. Teclado: flechas entre pestañas y prendas.
    await p.focus('[data-hueco=sombrero]');
    await p.keyboard.press('ArrowRight');
    assert.equal(await p.evaluate(() => document.activeElement.dataset.hueco), 'lentes');
    await p.focus('[data-clave=sol]');
    await p.keyboard.press('Enter');
    await minis();
    await foto('4-lentes-teclado');
    for (let i = 0; i < 60; i++) await p.keyboard.press('Tab');
    assert.ok(await p.evaluate(() => !!document.activeElement.closest('.bq')), 'el foco se salió');
    // 5. Girar arrastrando, espalda, huellas y Gio.
    await p.click('[data-hueco=espalda]');
    await p.click('[data-clave=alas]');
    const r = await p.locator('.bq-probador').boundingBox();
    await p.mouse.move(r.x + r.width * 0.4, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(r.x + r.width * 0.55, r.y + r.height / 2, { steps: 4 }); await p.mouse.up();
    await minis(); await foto('5-espalda');
    await p.click('[data-hueco=huella]'); await p.click('[data-clave=huellaCorazones]'); await minis(); await p.waitForTimeout(1200); await foto('6-huella');
    await p.click('[data-quien=gio]'); await minis();
    assert.equal(await p.locator('[data-hueco=pelaje]').count(), 0);
    await p.click('[data-hueco=sombrero]'); await p.click('[data-clave=liston]'); await minis(); await p.waitForTimeout(500); await foto('7-gio');
    const oidos = new Set(await p.evaluate('sonidos'));
    for (const s of ['boton', 'bq-prueba', 'bq-compra', 'bq-no']) assert.ok(oidos.has(s), `no sonó ${s}`);
    // 6. Escape sale y no queda nada; entrar y salir muchas veces no agota WebGL.
    await p.keyboard.press('Escape');
    assert.equal(await p.evaluate('salidas'), 1);
    assert.equal(await p.locator('.bq').count(), 0);
    await p.evaluate(async () => { for (let i = 0; i < 12; i++) { abrir(); await new Promise((f) => requestAnimationFrame(f)); tienda.destruir(); } abrir(); });
    await minis();
    assert.equal(await p.evaluate(() => document.querySelector('.bq canvas').getContext('webgl2').isContextLost()), false);
    await ctx.close();
    console.log(`${tam}: bien`);
  }
} finally { await nav.close(); }
for (const f of new Set(fallas)) console.error(f);
process.exitCode = fallas.length ? 1 : 0;
