/**
 * Recorre las tierras nuevas en un navegador real: cruza cada arco, visita sus
 * zonas, abre tienda, canasta y diario, y se topa con El Descosido.
 *   node scripts/pruebas/viajar.mjs <carpeta> <ancho>x<alto> <hondo|costa|medianoche|locales|coco|arcos|aldea> [zona,zona…]
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const [dir, tam = '390x844', cual = 'hondo', pide] = process.argv.slice(2);
const [width, height] = tam.split('x').map(Number);
const RAIZ = process.env.VILLA_RAIZ || join(import.meta.dirname, '../..');
mkdirSync(dir, { recursive: true });
const nav = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await nav.newPage({ viewport: { width, height } });
const errores = [];
p.on('pageerror', (e) => errores.push(e.stack.slice(0, 500)));
p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ERR_FAILED|GPU stall|404/.test(m.text())) errores.push(m.text().slice(0, 400)); });
await p.route('**/*', (r) => {
  const u = new URL(r.request().url());
  if (u.hostname !== 'villa.test') return r.abort();
  if (u.pathname === '/three.module.js') return r.fulfill({ body: readFileSync(join(import.meta.dirname, '../../node_modules/three/build/three.module.js')), contentType: 'text/javascript' });
  if (u.pathname !== '/') return r.fulfill({ status: 404, body: '' });
  return r.fulfill({ body: readFileSync(join(RAIZ, 'artifact/villa-pug.local.html')), contentType: 'text/html' });
});
const J = (c) => p.evaluate((x) => new Function('j', 'return ' + x)(window.__villa.juego), c);
const foto = (n) => p.screenshot({ path: join(dir, `${n}-${tam}.png`) });
const fallas = [];
const espera = async (que, cond, veces = 60) => { for (let i = 0; i < veces; i++) { if (await J(cond)) return console.log('ok  ', que); await p.waitForTimeout(150); } fallas.push(que); console.log('FALLA', que, await J('j.fase()')); };
const cerrar = () => p.evaluate(async () => { const c = document.querySelector('[data-p="historia"]'); for (let i = 0; i < 60 && !c.hidden; i++) { document.querySelector('[data-continuar]').click(); await new Promise((r) => setTimeout(r, 90)); } });
await p.goto('http://villa.test/');
await p.waitForSelector('[data-jugar]', { state: 'attached' });
await J('j.explorar()');
await cerrar();
const viajar = async (t) => {
  await J(`j.irATierra('${t}')`);
  await p.waitForTimeout(250);
  await foto(`letrero-${t}`);
  await espera(`llega a ${t}`, `['aldea', 'charla'].includes(j.fase()) && j.aldea().mapa.clave === '${t}'`);
  if (await J("j.fase() === 'charla'")) { await p.waitForTimeout(900); await foto(`charla-${t}`); }
  await cerrar();
};
if (cual === 'locales') {
  await J("j.aldea().teletransportar(13.4, 9.9)");
  await espera('aparece el botón de la tienda', "j.aldea().hud().accion?.sitio && !document.querySelector('[data-interactuar]').hidden");
  await p.evaluate(() => document.querySelector('[data-interactuar]').click());
  await espera('abre la tienda', "j.fase() === 'boutique'");
  await p.waitForTimeout(1800); await foto('tienda');
  // Compra real con toques: una boina de 35 con las 40 galletas de regalo.
  await p.getByText('Boina de pintor').first().click();
  await p.waitForTimeout(400);
  const compra = p.locator('.vp-local button').filter({ hasText: /Comprar/ }).first();
  await compra.click();
  await p.waitForTimeout(900); await foto('tienda-compra');
  await J('j.cerrarLocal()');
  await espera('pagó y trae la boina', "JSON.parse(localStorage.getItem('villapug.bolsa.v1')).galletas === 5 && /boina/i.test(localStorage.getItem('villapug.bolsa.v1'))");
  await p.waitForTimeout(700); await foto('con-boina');
  await J("j.aldea().teletransportar(0.2, 10.9)");
  await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('[data-interactuar]').click());
  await espera('abre la canasta', "j.fase() === 'canasta'");
  await p.waitForTimeout(1500); await foto('canasta');
  await J('j.cerrarLocal()');
  await espera('vuelve al pueblo', "j.fase() === 'aldea' && document.querySelector('.vp-local').children.length === 0");
} else if (cual === 'arcos') {
  // Como una persona: caminar al arco, tocar el botón y volver por el arco de regreso.
  await J("j.aldea().saltar(j.aldea().hud().total)"); await cerrar();
  for (const t of (pide || 'hondo,costa,medianoche').split(',')) {
    await J(`(() => { const a = j.aldea().mapa.pasajes.find((q) => q.a === '${t}'); j.aldea().teletransportar(a.x + (a.sale?.[0] ?? 0) * 0.6, a.z + (a.sale?.[1] ?? 2.8) * 0.6); })()`);
    await espera(`el arco ofrece ir a ${t}`, "/^Ir a /.test(document.querySelector('[data-al-accion]').textContent) && !document.querySelector('[data-interactuar]').hidden");
    await p.waitForTimeout(500); await foto(`arco-${t}`);
    await p.evaluate(() => document.querySelector('[data-interactuar]').click());
    await espera(`cruza a ${t}`, `['aldea', 'charla'].includes(j.fase()) && j.aldea().mapa.clave === '${t}'`);
    await cerrar();
    if (t === 'hondo') {
      await J('j.aldea().saltar(3)'); await cerrar();
      await J('j.aldea().teletransportar(18.4, 21)');
      await espera('Bruma acompaña', 'j.aldea().A.amigo && Math.hypot(j.aldea().A.amigo.x - j.aldea().A.heroe.x, j.aldea().A.amigo.z - j.aldea().A.heroe.z) < 9');
      await p.waitForTimeout(900); await foto('bruma');
    }
    await J("(() => { const a = j.aldea().mapa.pasajes[0]; j.aldea().teletransportar(a.x + (a.sale?.[0] ?? 0) * 0.6, a.z + (a.sale?.[1] ?? 2.8) * 0.6); })()");
    await espera('el arco de regreso responde', "/Villa Pug/.test(document.querySelector('[data-al-accion]').textContent)");
    await p.evaluate(() => document.querySelector('[data-interactuar]').click());
    await espera('regresa al pueblo', "['aldea', 'charla'].includes(j.fase()) && j.aldea().mapa.clave === 'aldea'");
    await cerrar();
  }
} else if (cual === 'coco') {
  await viajar('medianoche');
  await J('j.aldea().saltar(1)'); await cerrar();
  const [x, z] = (pide || '0:8').split(':').map(Number);
  await J(`j.aldea().teletransportar(${x}, ${z})`);
  await J(`Object.assign(j.aldea().A.descosido, { estado: 'corre', x: ${x} + 1, z: ${z} - 6.5, t: 0 })`);
  for (let i = 0; i < 4; i++) { await p.waitForTimeout(350); await foto(`coco-${i}`); }
  await espera('atrapa', "j.aldea().A.descosido.estado === 'atrapa' || j.aldea().A.desmayo > 0", 80);
  for (let i = 0; i < 4; i++) { await p.waitForTimeout(200); await foto(`atrapa-${i}`); }
  await espera('despierta en la luz', "j.aldea().A.desmayo <= 0 && j.aldea().A.descosido.estado === 'lejos'", 80);
} else {
  if (cual !== 'aldea') await viajar(cual);
  const zonas = await J('j.aldea().mapa.zonas.map((z) => [z.clave, z.x, z.z])');
  for (const [c, x, z] of zonas.filter(([c]) => !pide || pide.split(',').includes(c))) {
    await J(`j.aldea().teletransportar(${x}, ${z})`);
    await p.waitForTimeout(1300);
    await cerrar();
    await foto(`${cual}-${c}`);
  }
  console.log('costo', JSON.stringify(await J('j.medidas()')));
  await J('j.alternarPausa()'); await p.waitForTimeout(700); await foto(`diario-${cual}`);
  await p.evaluate(() => document.querySelector('[data-mapa-titulo]').scrollIntoView()); await p.waitForTimeout(400); await foto(`mapa-${cual}`);
  await J('j.alternarPausa()');
  if (cual !== 'aldea') await viajar('aldea');
}
console.log(errores.length ? [...new Set(errores)].slice(0, 6).join('\n') : 'sin errores');
await nav.close();
process.exit(fallas.length || errores.length ? 1 : 0);
