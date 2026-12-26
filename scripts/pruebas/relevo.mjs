/**
 * Jugando solo, Matías cae: el mismo dedo mueve a Gio, lo levanta y el mando regresa.
 *   node scripts/pruebas/relevo.mjs <carpeta> <ancho>x<alto> [mundo]
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const [dir, tam = '390x844', tierra = '1'] = process.argv.slice(2), [width, height] = tam.split('x').map(Number), RAIZ = join(import.meta.dirname, '../..');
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
await J(`(j.empezar(1, 'cuento', ${tierra}), 1)`);
const seguir = () => p.evaluate(async () => { const j = window.__villa.juego; for (let i = 0; i < 80 && j.fase() === 'historia'; i++) { j.continuar(); await new Promise((r) => setTimeout(r, 20)); } });
await seguir();
await espera('empieza la sala', "j.fase() === 'jugando'");
// Sin gatos, para mirar solo el relevo.
await J("((E) => { E.cola.length = 0; E.enemigos.length = 0; E.actos = null; E.cola.push({ tipo: 'nudo', x: 0, z: 2 }); const [m, g] = E.heroes; Object.assign(g, { x: 2.5, z: m.z - 4 }); m.vida = 0; m.caido = true; return 1; })(j.estado())");
await espera('el mando pasa a Gio', 'j.estado().heroes[1].ia === false');
await p.waitForTimeout(700); await foto('relevo');
// Un dedo de verdad: arrastra hacia Matías hasta levantarlo.
const cx = width / 2, cy = height * 0.6;
await p.mouse.move(cx, cy); await p.mouse.down();
let listo = false;
for (let i = 0; i < 120 && !listo; i++) {
  const v = await J('((E) => { const [m, g] = E.heroes; return { dx: m.x - g.x, dz: m.z - g.z, caido: m.caido }; })(j.estado())');
  listo = !v.caido; const d = Math.hypot(v.dx, v.dz) || 1, q = d < 1.2 ? 0 : 60;
  await p.mouse.move(cx + (v.dx / d) * q, cy + (v.dz / d) * q); await p.waitForTimeout(80);
}
await p.mouse.up();
if (!listo) fallas.push('no lo levanta'); else console.log('ok   lo levanta con el dedo');
await espera('el mando regresa a Matías', 'j.estado().heroes[1].ia && !j.estado().heroes[0].ia');
// Falta un encargo y ya no hay gatos: debe verse la flecha.
await J("(j.irAMundo(1, 1), 1)"); await seguir();
await J("((E) => { E.cola.length = 0; E.enemigos.length = 0; return 1; })(j.estado())");
await espera('sigue la parte de los hongos', "j.estado().objetivo.estado === 'pasar' || j.estado().acto === 1");
await J("((E) => { E.heroes[0].z = E.heroes[1].z = E.zonas[1].z1 - 1.5; return 1; })(j.estado())");
await espera('empieza la parte de los hongos', 'j.estado().acto === 1');
await J("((E) => { E.cola.length = 0; E.enemigos.length = 0; return 1; })(j.estado())");
await espera('avisa lo que falta', 'j.estado().objetivo.recordado');
await p.waitForTimeout(400); await foto('falta');
console.log(fallas.length || errores.length ? [...fallas, ...new Set(errores)].join('\n') : 'todo bien');
await nav.close();
process.exit(fallas.length || errores.length ? 1 : 0);
