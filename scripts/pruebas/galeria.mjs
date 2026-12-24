/**
 * Galería de personajes de cerca, cada uno en una pose, para revisar modelos y
 * animación sin jugar.   node scripts/pruebas/galeria.mjs <carpeta>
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
import * as Q from '/villa/personajes.js';
import { crearDelElenco as D } from '/villa/retratos.js';
import * as A from '/villa/animacion.js';
const r = new THREE.WebGLRenderer({ canvas: c, antialias: true }); r.setSize(1500, 900);
r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true;
const e = new THREE.Scene(); e.background = new THREE.Color('#3f7a70');
e.add(new THREE.HemisphereLight('#a6b4ea', '#7a4c50', 1.5));
const s = new THREE.DirectionalLight('#fff', 2.4); s.position.set(-4, 9, 7); s.castShadow = true;
Object.assign(s.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6 }); s.shadow.mapSize.set(2048, 2048); s.shadow.normalBias = 0.02; e.add(s);
M.LUZ_BORDE.color.value.set('#ffc488'); M.LUZ_BORDE.fuerza.value = 0.6;
const piso = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), M.toon('#4a8a7c')); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; e.add(piso);
const cam = new THREE.PerspectiveCamera(26, 1500 / 900, 0.1, 100); cam.position.set(0, 7.4, 9.6); cam.lookAt(0, 0.35, 0.1);
const mat = () => D('matias'), gio = () => D('gio');
const G = (o) => () => Q.crearGato({ hechizado: true, ...o });
const b = { andar: 0, moviendo: false, estira: 0, agacho: 0, orejaI: 0, orejaD: 0, cola: 0.4, golpe: 0, t: 1 };
const HOJAS = {
  a: [
    [mat, {}], [mat, { ataque: 0.8 }], [mat, { moviendo: true, andar: 1.3 }], [mat, { golpe: 1 }],
    [gio, {}], [gio, { ataque: 0.8 }], [gio, { moviendo: true, andar: 0.4 }], [gio, { contento: true, feliz: true }],
    ...['abuelita', 'maya', 'darwin', 'chuy'].map((k) => [() => D(k), {}]),
  ],
  b: [
    [() => D('chopper'), { feliz: true }], [() => D('topper'), {}], [() => D('jesus'), {}], [() => D('bruja'), null],
    [G({}), { moviendo: true, andar: 2.4 }], [G({ delgado: true }), {}], [G({ tejedor: true, traje: 'capucha' }), {}], [G({ traje: 'hojas' }), {}],
    [G({ ovillo: 1, tam: 1.2, corona: true }), {}], [() => Q.crearPug({ hechizado: true }), {}], [() => Q.crearPug({ sombra: true, detective: true }), {}], [() => Q.crearGato({ pelo: '#f4f1ea', raya: '#b9b2a6', ojos: '#f2d14a', enredado: true }), {}, 0.45],
  ],
};
const L = HOJAS[new URLSearchParams(location.search).get('hoja')];
window.cuenta = []; const t0 = performance.now();
L.forEach(([f, p, des], i) => {
  const m = f(); m.position.set(-3.1 + (i % 4) * 2.05, 0, -2.1 + Math.floor(i / 4) * 2.05); m.rotation.y = 0.42 - (i % 4) * 0.3;
  if (p) for (let k = 0; k < 60; k++) A.posar(m, { ...b, ...p, t: 1 + k / 30 });
  if (!p) m.scale.setScalar(0.62);
  if (des) A.desenredar(m, des);
  let n = 0; m.traverse((o) => { if (o.isMesh) n++; }); window.cuenta.push(n); e.add(m);
});
window.tardo = performance.now() - t0; r.render(e, cam); window.listo = true;
</script>`;
const nav = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await nav.newPage({ viewport: { width: 1500, height: 900 } });
p.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
await p.route('**/*', (r) => {
  const { pathname: u } = new URL(r.request().url());
  const f = u === '/three.module.js' ? 'node_modules/three/build/three.module.js' : u.startsWith('/villa/') ? `src/components${u}` : null;
  return r.fulfill(f ? { body: readFileSync(join(RAIZ, f)), contentType: 'text/javascript' } : { body: HTML, contentType: 'text/html' });
});
for (const hoja of ['a', 'b']) {
  await p.goto(`http://villa.test/?hoja=${hoja}`);
  await p.waitForFunction('window.listo', null, { timeout: 40000 });
  await p.screenshot({ path: join(process.argv[2] || '.', `galeria-${hoja}.png`) });
  console.log(hoja, 'mallas', (await p.evaluate(() => window.cuenta)).join(' '), 'ms', await p.evaluate(() => Math.round(window.tardo)));
}
await nav.close();
