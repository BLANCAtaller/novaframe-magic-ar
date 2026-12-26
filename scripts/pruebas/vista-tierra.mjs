/**
 * Fotos de una tierra tal como la ve la cámara del juego, sin correr el juego.
 *   node scripts/pruebas/vista-tierra.mjs <carpeta> <hondo|costa|medianoche> <ancho>x<alto> <zona,zona | x:z,…> [mapa]
 * Imprime mallas y triángulos (con sombras) y milisegundos de armado. `mapa` agrega el dibujo del mapa.
 */
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright/index.js'); }
const RAIZ = join(import.meta.dirname, '../..');
const [dir, clave, medida, lista, conMapa] = process.argv.slice(2);
const [W, H] = medida.split('x').map(Number);
mkdirSync(dir, { recursive: true });
const Mayus = clave[0].toUpperCase() + clave.slice(1);
const HTML = `<!doctype html><body style="margin:0"><canvas id=c></canvas><canvas id=m width=720 height=720 style="display:none"></canvas>
<script type="importmap">{"imports":{"three":"/three.module.js"}}</script><script type="module">
import * as THREE from 'three';
import { montar${Mayus}, pintarMapa${Mayus} } from '/villa/arte-${clave}.js';
import { crearOrillas } from '/villa/arte-caminos.js';
import { TIERRAS } from '/villa/tierras.js';
import { crearDelElenco } from '/villa/retratos.js';
import { crearParticulas } from '/villa/escena.js';
import { crearPosproceso } from '/villa/posproceso.js';
import { VIENTO } from '/villa/pueblo-natura.js';
import { LUZ_BORDE, conSilueta } from '/villa/modelos.js';
import { posar } from '/villa/animacion.js';
const T = TIERRAS.${clave}, r = new THREE.WebGLRenderer({ canvas: c, antialias: true });
r.setSize(${W}, ${H}); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.info.autoReset = false;
let post = null; try { post = crearPosproceso(r); } catch (e) { console.log('sin posproceso', e.message); }
const t0 = performance.now(), A = montar${Mayus}(T); window.armado = Math.round(performance.now() - t0);
const e = new THREE.Scene(), L = A.luz; e.background = new THREE.Color(L.aire); e.fog = new THREE.Fog(L.aire, 30, 70); e.add(A.raiz); const O = crearOrillas(T); e.add(O.raiz);
e.add(new THREE.HemisphereLight(L.cielo, L.suelo, L.ambiente));
const sol = new THREE.DirectionalLight(L.sol, L.solFuerza); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 1, far: 80 }); sol.shadow.bias = -0.0008; sol.shadow.normalBias = 0.03; e.add(sol, sol.target);
const brillo = crearParticulas(500, true), polvo = crearParticulas(300, false); e.add(brillo.objeto, polvo.objeto);
for (const p of [brillo, polvo]) p.material.uniforms.escala.value = ${H} * 0.9;
const mat = conSilueta(crearDelElenco('matias'), '#ffcf5c'); mat.scale.setScalar(1.55); e.add(mat);
posar(mat, { andar: 0, moviendo: false, estira: 0, agacho: 0, orejaI: 0.2, orejaD: -0.2, cola: 0.4, golpe: 0, t: 1, desfase: 0 });
const cam = new THREE.PerspectiveCamera(34, ${W / H}, 1, 200), I = 48 * Math.PI / 180;
window.foto = (q) => {
  const Z = T.zonas.find((z) => z.clave === q), [x, z] = Z ? Z.llega : q.split(':').map(Number);
  const tv = Math.tan(34 * Math.PI / 360), d = Math.min(46, Math.max(18, 13 / (2 * tv * cam.aspect), Math.min(26, Math.max(17, ${H} / 40)) * Math.sin(I) / (2 * tv)));
  mat.position.set(x, 0, z); cam.position.set(x, Math.sin(I) * d, z + 1 + Math.cos(I) * d); cam.lookAt(x, 0, z + 1);
  sol.position.set(x + L.solDir[0], L.solDir[1], z + L.solDir[2]); sol.target.position.set(x, 0, z);
  e.fog.near = d + (L.neblina?.[0] ?? 6); e.fog.far = d + (L.neblina?.[1] ?? 40);
  LUZ_BORDE.color.value.set(L.borde || '#ffe0b0'); LUZ_BORDE.fuerza.value = L.bordeFuerza ?? 0.42;
  A.recortar(x, z, Math.min(60, d * 0.62 * cam.aspect + 9));
  O.recortar(x, z, Math.min(60, d * 0.62 * cam.aspect + 9)); O.avanzar(3, x, z, false);
  const zona = T.zonas.find((k) => Math.hypot(k.x - x, k.z - z) < k.r)?.clave || 'campo';
  for (let k = 1; k <= 90; k++) { const t = 3 + k / 30; VIENTO.value = t; A.avanzar(1 / 30, t, { x, z, heroe: { x, z }, zona, brillo, polvo, calma: false, fin: true, mision: 3, encendida: (i) => i % 2 === 0 }); brillo.avanzar(1 / 30); polvo.avanzar(1 / 30); }
  r.info.reset(); post ? post.dibujar(e, cam) : r.render(e, cam);
  return [r.info.render.calls, r.info.render.triangles];
};
window.mapa = () => { m.style.display = 'block'; c.style.display = 'none'; pintarMapa${Mayus}(m.getContext('2d'), 720, T); };
window.listo = true;
</script>`;
const nav = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await nav.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', (e) => { console.error('ERROR', e.message); process.exitCode = 1; });
  p.on('console', (m) => { if (['error', 'log'].includes(m.type())) console.log(m.text()); });
  await p.route('**/*', (r) => {
    const { pathname: u } = new URL(r.request().url());
    const f = u === '/three.module.js' ? 'node_modules/three/build/three.module.js' : u.startsWith('/villa/') ? `src/components${u}` : null;
    return r.fulfill(f ? { body: readFileSync(join(RAIZ, f)), contentType: 'text/javascript' } : { body: HTML, contentType: 'text/html' });
  });
  await p.goto('http://villa.test/');
  await p.waitForFunction('window.listo', null, { timeout: 45000 });
  console.log('armado', await p.evaluate('window.armado'), 'ms');
  for (const q of lista.split(',')) {
    const [mallas, tri] = await p.evaluate((k) => window.foto(k), q);
    await p.screenshot({ path: join(dir, `${clave}-${q.replace(':', '_')}-${W}.png`) });
    console.log(q, 'mallas', mallas, 'triángulos', tri);
  }
  if (conMapa) { await p.evaluate('window.mapa()'); await p.locator('#m').screenshot({ path: join(dir, `${clave}-mapa.png`) }); }
} finally { await nav.close(); }
