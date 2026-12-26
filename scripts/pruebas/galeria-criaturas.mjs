/**
 * Galería de las criaturas de Las Tierras: de frente, tres cuartos, desde la
 * cámara del juego, en movimiento, y El Descosido de noche en sus cuatro poses.
 *   node scripts/pruebas/galeria-criaturas.mjs <carpeta> [hoja,hoja…]
 * También mide triángulos, mallas y milisegundos de cada una.
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright/index.js'); }
const RAIZ = join(import.meta.dirname, '../..');
const HTML = `<!doctype html><body style="margin:0;background:#2a2358"><canvas id=c></canvas>
<script type="importmap">{"imports":{"three":"/three.module.js"}}</script><script type="module">
import * as THREE from 'three';
import * as M from '/villa/modelos.js';
import * as Q from '/villa/criaturas.js';
import { crearDelElenco as D } from '/villa/retratos.js';
import * as A from '/villa/animacion.js';
const hoja = new URLSearchParams(location.search).get('hoja'), noche = hoja.startsWith('des');
const r = new THREE.WebGLRenderer({ canvas: c, antialias: true }); r.setSize(1500, 900);
r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true;
const e = new THREE.Scene(); e.background = new THREE.Color(noche ? '#101a33' : '#3f7a70');
if (noche) e.fog = new THREE.Fog('#16223f', 9, 26);
e.add(new THREE.HemisphereLight(noche ? '#6f8ad0' : '#a6b4ea', noche ? '#2a2540' : '#7a4c50', noche ? 1.0 : 1.5));
const s = new THREE.DirectionalLight(noche ? '#b9ceff' : '#fff', noche ? 1.9 : 2.4); s.position.set(-4, 9, noche ? 2.5 : 7); s.castShadow = true;
Object.assign(s.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7 }); s.shadow.mapSize.set(2048, 2048); s.shadow.normalBias = 0.02; e.add(s);
if (noche) { const k = new THREE.DirectionalLight('#8fb0ff', 2.6); k.position.set(3, 5, -8); e.add(k); }
M.LUZ_BORDE.color.value.set(noche ? '#a9c4ff' : '#ffc488'); M.LUZ_BORDE.fuerza.value = noche ? 0.9 : 0.6;
const piso = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), M.toon(noche ? '#3a4a6e' : '#4a8a7c')); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; e.add(piso);
const N = { lobo: Q.crearLobo, loboH: () => Q.crearLobo({ hechizado: true }), oso: Q.crearOso, osoH: () => Q.crearOso({ hechizado: true }), buho: Q.crearBuho, tortuga: Q.crearTortuga, pelicano: Q.crearPelicano, ajolote: Q.crearAjolote, cangrejo: () => Q.crearCangrejo({ hechizado: false }), cangrejoH: () => Q.crearCangrejo({ hechizado: true }), xolo: Q.crearXolo, calaca: Q.crearCalaca, anima: () => Q.crearAnima({ hechizado: false }), animaH: () => Q.crearAnima({ hechizado: true }), descosido: Q.crearDescosido, matias: () => D('matias') };
const base = { andar: 0, moviendo: false, estira: 0, agacho: 0, orejaI: 0, orejaD: 0, cola: 0.4, golpe: 0 };
const L1 = ['lobo', 'oso', 'buho', 'tortuga', 'pelicano', 'ajolote'], L2 = ['xolo', 'calaca', 'anima', 'cangrejo', 'loboH', 'animaH', 'cangrejoH', 'osoH'];
const fila = (l, giro, x) => l.map((k, i) => ({ k, giro, x: (i - (l.length - 1) / 2) * x }));
const corre = { moviendo: true, andar: 1.3 };
const HOJAS = {
  frente1: [fila(L1, 0, 1.75), [0, 1.5, 13, 0.8]], frente2: [fila(L2, 0, 1.45), [0, 1.5, 13, 0.75]],
  tres1: [fila(L1, 0.65, 1.75), [0, 3.6, 12.5, 0.75]], tres2: [fila(L2, -0.65, 1.45), [0, 3.6, 12.5, 0.75]],
  juego: [[...fila(['matias', ...L1], 0.3, 1.7).map((o) => ({ ...o, z: -1.7 })), ...fila(L2, -0.3, 1.5).map((o) => ({ ...o, z: 1.0 }))], [0, 10.9, 9.6, 0.2]],
  mueve: [[...['lobo', 'oso', 'xolo', 'calaca', 'tortuga', 'ajolote', 'pelicano'].map((k, i) => ({ k, giro: 0.9, x: (i - 3) * 1.75, z: -1.5, p: corre })), { k: 'loboH', p: { carga: 1 } }, { k: 'loboH', p: { ataque: 0.85 } }, { k: 'cangrejoH', p: { carga: 1 } }, { k: 'animaH', p: { ataque: 0.5 } }, { k: 'xolo', p: { tranquilo: true, feliz: true } }, { k: 'calaca', p: { contento: true, feliz: true } }, { k: 'buho', p: { contento: true } }].map((o, i) => (o.z ? o : { giro: 0.2, ...o, x: (i - 10) * 1.6, z: 1.1 })), [0, 7.5, 10.5, 0.4]],
  pares: [['lobo', 'loboH', 'calaca', 'oso', 'ajolote'].flatMap((k, i) => [{ k, x: (i - 2) * 2.2, z: 0.9, giro: 0.35 }, { k, x: (i - 2) * 2.2, z: -2, giro: 2.7 }]), [0, 5.5, 12, 0.7]],
  desposes: [[{ k: 'descosido', x: -4.2, giro: 0.25, p: { estado: 'acecha', t: 2 } }, { k: 'descosido', x: -1.1, giro: -0.9, p: { estado: 'corre', andar: 0.9 } }, { k: 'descosido', x: 1.9, giro: 0.3, p: { estado: 'busca', t: 3 } }, { k: 'descosido', x: 4.7, giro: -0.15, p: { estado: 'atrapa' } }], [0, 2.6, 15.5, 1.7]],
  desjuego: [[{ k: 'matias', x: 0.4, z: 2.4, giro: 0, p: corre }, { k: 'descosido', x: 0, z: -0.6, p: { estado: 'corre', andar: 2.6 } }, { k: 'descosido', x: -4.2, z: 0, giro: 0.5, p: { estado: 'acecha' } }, { k: 'descosido', x: 4.4, z: 0, giro: -0.4, p: { estado: 'atrapa' } }], [0, 10.9, 9.6, 0.7]],
  descorre: [[0, 1.05, 2.1, 3.14, 4.2, 5.2].map((andar, i) => ({ k: 'descosido', x: (i % 3 - 1) * 3.8, z: i < 3 ? -3 : 1, giro: Math.PI / 2, p: { estado: 'corre', andar } })), [0, 5.2, 14, 0.7]],
  descara: [[{ k: 'descosido', x: -1.15, p: { estado: 'acecha', t: 2 } }, { k: 'descosido', x: 1.15, p: { estado: 'atrapa', t: 2 } }], [0, 2.9, 8.2, 2.55], 22],
};
for (const k of Object.keys(N)) HOJAS['cerca-' + k] = [[{ k, x: -0.95, giro: 0.35 }, { k, x: 0.95, giro: 2.6 }], [0, 3.2, 6.6, k.startsWith('oso') ? 1 : 0.7]];
const [lista, [cx, cy, cz, my], fov] = HOJAS[hoja];
const cam = new THREE.PerspectiveCamera(fov || (hoja.includes('juego') ? 34 : 26), 1500 / 900, 0.1, 100); cam.position.set(cx, cy, cz); cam.lookAt(0, my, 0);
window.cuenta = {};
for (const o of lista) {
  const t0 = performance.now(), m = N[o.k](), ms = performance.now() - t0;
  m.position.set(o.x || 0, 0, o.z || 0); m.rotation.y = o.giro || 0;
  const mover = m.userData.especie === 'pug' ? A.posar : Q.moverCriatura, p = { ...base, ...o.p }, fin = p.t || 1;
  for (let i = 0; i <= 90; i++) mover(m, { ...p, t: fin - 1.5 + i / 60 });
  let mallas = 0, tri = 0; m.traverse((n) => { if (n.isMesh) { mallas++; tri += n.geometry.index.count / 3; } });
  if (!window.cuenta[o.k]) window.cuenta[o.k] = [Math.round(tri), mallas, Math.round(ms)];
  const caja = new THREE.Box3().setFromObject(m, true); window.cuenta[o.k][3] = +caja.min.y.toFixed(2) + '…' + caja.max.y.toFixed(2);
  e.add(m);
}
r.render(e, cam); window.llamadas = r.info.render.calls; window.listo = true;
</script>`;
const TODAS = ['frente1', 'frente2', 'tres1', 'tres2', 'juego', 'mueve', 'desposes', 'desjuego', 'descorre', 'descara'];
const hojas = process.argv[3] ? process.argv[3].split(',') : TODAS;
const nav = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await nav.newPage({ viewport: { width: 1500, height: 900 } });
  p.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
  p.on('console', (m) => { if (m.type() === 'error') { console.error(m.text().slice(0, 900)); process.exitCode = 1; } });
  await p.route('**/*', (r) => {
    const { pathname: u } = new URL(r.request().url());
    if (u === '/favicon.ico') return r.fulfill({ status: 204 });
    const f = u === '/three.module.js' ? 'node_modules/three/build/three.module.js' : u.startsWith('/villa/') ? `src/components${u}` : null;
    return r.fulfill(f ? { body: readFileSync(join(RAIZ, f)), contentType: 'text/javascript' } : { body: HTML, contentType: 'text/html' });
  });
  for (const hoja of hojas) {
    await p.goto(`http://villa.test/?hoja=${hoja}`);
    await p.waitForFunction('window.listo', null, { timeout: 25000 });
    await p.screenshot({ path: join(process.argv[2] || '.', `criaturas-${hoja}.png`) });
    console.log(hoja, '[triángulos, mallas, ms, alto]', JSON.stringify(await p.evaluate(() => window.cuenta)));
  }
} finally { await nav.close(); }
