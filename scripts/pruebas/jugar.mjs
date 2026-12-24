/**
 * Un bot juega un mundo entero a velocidad acelerada y cuenta qué tan difícil fue.
 *   node scripts/pruebas/jugar.mjs <carpeta> 390x844 [mundo] [veces] [dificultad] [jugadores]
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
const veces = Number(process.argv[5] || 3), dif = process.argv[6] || 'aventura', jugadores = Number(process.argv[7] || 1);
const res = await p.evaluate(async ([m, veces, dif, jugadores]) => {
  const J = window.__villa.juego, salida = [];
  // Piloto: quieto dispara; se aparta de lo que se acerca; sigue migas; esquiva la rueda del jefe.
  const piloto = (i) => {
    const E = J.estado(), h = E.heroes[i];
    if (E.estadoSala === 'puerta') return ir(0 - h.x, -10.5 - h.z);
    let ex = 0, ez = 0;
    for (const g of E.enemigos) { const d = Math.hypot(g.x - h.x, g.z - h.z); const lim = 1.5 + g.r; if (d < lim && g.tipo !== 'ladron') { ex += (h.x - g.x) / d; ez += (h.z - g.z) / d; } }
    for (const b of E.balas) { const d = Math.hypot(b.x - h.x, b.z - h.z); if (d < 1.2) { ex += -b.vz * 0.2; ez += b.vx * 0.2; } }
    const j = E.enemigos.find((g) => g.jefe);
    if (j && (j.aviso || j.jefe.fase === 'rueda')) { const px = -j.jefe.dz, pz = j.jefe.dx, l = (h.x - j.x) * px + (h.z - j.z) * pz; if (Math.abs(l) < 2.2) { ex += px * Math.sign(l || 1) * 2; ez += pz * Math.sign(l || 1) * 2; } }
    if (ex || ez) { ex -= h.x * 0.12; ez -= h.z * 0.09; return ir(ex, ez); }
    const pr = E.premios[0]; if (pr && h.vida < h.vidaMax * 0.7) return ir(pr.x - h.x, pr.z - h.z);
    if (E.enemigos.length < 3 && E.migas.length && !E.pista.hallada) { const q = E.migas.find((x) => !x.comida) || E.pista; return ir(q.x - h.x, q.z - h.z); }
    return { x: 0, z: 0, mag: 0 };
  };
  const ir = (x, z) => { const d = Math.hypot(x, z) || 1; return d < 0.15 ? { x: 0, z: 0, mag: 0 } : { x: x / d, z: z / d, mag: 1 }; };
  for (let v = 0; v < veces; v++) {
    J.empezar(jugadores, dif, m);
    const salas = {}; const ev = {}; let t = 0; let atorado;
    while (t < 500) {
      const f = J.fase();
      if (f === 'historia') { if (J.estado().mundo !== m || (t > 0 && J.estado().salaEnMundo > 3 && J.estado().estadoSala === 'despejada')) break; J.continuar(); }
      else if (f === 'carta') J.elegirCarta(0);
      else if (f !== 'jugando') break;
      const s = J.estado().salaEnMundo;
      for (const e of J.adelantar(1, piloto)) ev[e] = (ev[e] || 0) + 1;
      salas[s] = (salas[s] || 0) + 1; t++;
      // Más de 2 minutos en una sala: el juego se trabó. Se informa y cuenta como falla.
      if (salas[s] > 120) { const q = J.estado(); const r1 = (o) => Object.fromEntries(['tipo', 'x', 'z', 'r', 'hp', 'aparece', 'cargando', 'vx', 'vz'].map((k) => [k, typeof o[k] === 'number' ? +o[k].toFixed(2) : o[k]])); atorado = { sala: s, estado: q.estadoSala, cola: q.cola.length, gatos: q.enemigos.map(r1), heroes: q.heroes.map(r1), obs: q.obstaculos }; break; }
    }
    const E = J.estado();
    salida.push({ fin: J.fase(), sala: E.salaEnMundo, segundos: salas, vida: E.heroes.map((h) => Math.round(h.vida)), golpes: E.stats.golpes, pista: J.estado().dichos.pista || 0, ladron: ev.escapo ? 'escapó' : 'atrapado', lupa: ev.lupa || 0, hilo: ev.hilo || 0, mareado: ev.mareado || 0, rompe: ev.rompe || 0, caidas: ev.caido || 0, atorado });
  }
  return salida;
}, [Number(mundo), veces, dif, jugadores]);
console.log(dif, 'mundo', Number(mundo) + 1);
for (const r of res) console.log(' ', JSON.stringify(r));
console.log(errores.length ? [...new Set(errores)].join('\n') : 'sin errores');
await nav.close();
process.exit(errores.length || res.some((r) => r.atorado) ? 1 : 0);
