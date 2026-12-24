/**
 * Recorrido del pueblo: hablar, cruzar un portal, combatir y volver.
 *   node scripts/pruebas/pueblo.mjs <carpeta> <ancho>x<alto>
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
const J = (codigo) => p.evaluate((c) => new Function('j', 'return ' + c)(window.__villa.juego), codigo);
const tocar = (sel) => p.evaluate((q) => document.querySelector(q).click(), sel);
const fallas = [];
const espera = async (que, cond) => {
  for (let i = 0; i < 60; i++) { if (await J(cond)) { console.log('ok  ', que); return; } await p.waitForTimeout(150); }
  fallas.push(que); console.log('FALLA', que, await J('j.fase()'));
};
await tocar('[data-explorar]');
await espera('entra al pueblo', "['aldea','charla'].includes(j.fase())");
await pasarCuento();
await espera('hay a quién hablarle', "!document.querySelector('[data-interactuar]').hidden");
await tocar('[data-interactuar]');
await espera('platica', "j.fase() === 'charla'");
await pasarCuento();
await espera('avanza la misión', "j.fase() === 'aldea' && j.aldea().progreso().mision >= 1");
await J("(j.aldea().saltar(4, 'objetivo'), j.aldea().teletransportar(9.5, -11.6))");
await espera('el portal responde', "/portal|entrar|cruzar/i.test(document.querySelector('[data-al-accion]').textContent) && !document.querySelector('[data-interactuar]').hidden");
await p.screenshot({ path: join(dir, 'pueblo-portal.png') });
await tocar('[data-interactuar]');
await espera('empieza la expedición', "j.fase() === 'historia'");
await pasarCuento();
await espera('se combate', "j.fase() === 'jugando'");
await J('j.terminarMundo()');
await espera('cierra el mundo', "j.fase() === 'historia'");
await pasarCuento();
await espera('vuelve al pueblo', "['aldea','charla'].includes(j.fase())");
// Doble toque en "¡Vamos!": la acción no se repite al terminar de entrar el telón.
await J("j.empezar(1, 'cuento', 0)");
await J('j.irAMundo(0, 4)'); // última sala: al cruzar la puerta toca el mundo 2
await espera('historia del mundo 1', "!document.querySelector('[data-p=historia]').hidden");
await p.waitForTimeout(700);
await p.evaluate(async () => { const J = window.__villa.juego, b = document.querySelector('[data-continuar]'); for (let i = 0; i < 60 && J.fase() === 'historia'; i++) { b.click(); await new Promise((r) => setTimeout(r, 30)); } J.terminarMundo(); });
await p.waitForTimeout(900);
await espera('el cierre no se salta solo', "j.fase() === 'historia' && j.estado().historia?.tipo === 'cierre'");
await pasarCuento();
await espera('sigue el regalo', "j.fase() === 'carta'");
await p.waitForTimeout(600);
await J('j.elegirCarta(0)');
await espera('se abre la puerta', "j.fase() === 'jugando' && j.estado().estadoSala === 'puerta'");
await J("j.adelantar(12, (i) => { const h = j.estado().heroes[i], x = -h.x, z = -12 - h.z, d = Math.hypot(x, z) || 1; return { x: x / d, z: z / d, mag: 1 }; }).length");
await espera('y luego la historia del mundo 2', "j.estado().mundo === 1 && j.estado().historia?.tipo === 'intro'");
console.log(errores.length ? [...new Set(errores)].join('\n') : 'sin errores');
await nav.close();
process.exit(errores.length || fallas.length ? 1 : 0);
