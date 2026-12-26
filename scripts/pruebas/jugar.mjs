/**
 * Un bot juega un mundo entero en el navegador y fotografía cada parte de cada sala.
 *   node scripts/pruebas/jugar.mjs <carpeta> 390x844 [mundo] [jugadores] [dificultad] [sala inicial]
 * Necesita `node scripts/armar-artifact.mjs --local`.
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { crearPiloto } from './piloto.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright/index.js'); }
const [dir, tam = '390x844', mundo = '0'] = process.argv.slice(2);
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
await p.goto('http://villa.test/');
await p.waitForSelector('[data-jugar]', { state: 'attached' });
// Un bot juega el mundo en el navegador y toma una foto de cada parte.
// (Para medir dificultad sin dibujar está simular.mjs, que es mucho más rápido.)
const jugadores = Number(process.argv[5] || 1), dif = process.argv[6] || 'aventura', desde = Number(process.argv[7] || 1);
await p.evaluate(`window.__crear = ${crearPiloto.toString()}`);
await p.evaluate(([m, jug, dif, desde]) => {
  const J = window.__villa.juego;
  window.__p = window.__crear(J, { x: 7.2, get z() { return J.estado().zonas[0].z1; } });
  J.empezar(jug, dif, m);
  if (desde > 1) J.irAMundo(m, desde);
}, [Number(mundo), jugadores, dif, desde]);
const vistas = [];
const tope = Date.now() + 100e3;
let fin = '';
while (Date.now() < tope) {
  const q = await p.evaluate(async (vistas) => {
    const J = window.__villa.juego;
    for (let k = 0; k < 40; k++) {
      const f = J.fase(), E = J.estado();
      if (f === 'historia') { if (E.historia.tipo === 'cierre') return { fin: 'mundo terminado' }; J.continuar(); }
      else if (f === 'carta') J.elegirCarta(0);
      else if (f !== 'jugando') { J.otra(); }
      else {
        const c = `${E.salaEnMundo}${E.actos ? '-' + (E.acto + 1) : '-jefe'}`;
        window.__n = window.__c === c ? window.__n + 1 : 0; window.__c = c;
        if (window.__n > 400) return { fin: 'TRABADO en ' + c + ' ' + JSON.stringify((E.enemigos || E.gatos || []).slice(0, 3).map((g) => [g.tipo, Math.round(g.hp)])) };
        const foto = E.estadoSala === 'luchando' && E.objetivo?.estado !== 'pasar' ? c : c + '-pasar';
        if (window.__n >= 2 && !vistas.includes(foto)) return { foto };
        for (let i = 0; i < 2; i++) J.adelantar(1, window.__p);
      }
      if (k % 8 === 7) await new Promise((r) => setTimeout(r, 0));
    }
    return {};
  }, vistas);
  if (q.fin) { fin = q.fin; break; }
  if (q.foto) { vistas.push(q.foto); await p.waitForTimeout(500); await p.screenshot({ path: join(dir, `j${mundo}-${width}-${q.foto}.png`) }); }
}
console.log(`mundo ${Number(mundo) + 1}:`, fin || 'se acabó el tiempo', '| partes vistas:', vistas.join(' '));
console.log(errores.length ? [...new Set(errores)].join('\n') : 'sin errores');
await nav.close();
process.exit(errores.length || /TRABADO/.test(fin) ? 1 : 0);
