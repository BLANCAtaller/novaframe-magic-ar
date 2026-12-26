/**
 * Galería del ropero: hojas con cada prenda puesta, desde la cámara del juego y
 * de cerca, y cuánto pesa cada conjunto.
 *   node scripts/pruebas/galeria-ropa.mjs <carpeta> [hojas separadas por coma] [vistas: juego,cerca,atras,lado]
 * Hojas: elenco, sombrero, lentes, cuello, espalda, pelaje, conjuntos, gio y
 * medidas. PERSONAJES=<ruta> dibuja con otra versión de personajes.js.
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright/index.js'); }
const RAIZ = join(import.meta.dirname, '../..');
const [dir = '.', hojas = 'sombrero,lentes,cuello,espalda,pelaje,conjuntos,gio,medidas', vistas = 'juego'] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const HTML = `<!doctype html><body style="margin:0"><canvas id=c></canvas>
<script type="importmap">{"imports":{"three":"/three.module.js"}}</script><script type="module">
import * as THREE from 'three';
import * as M from '/villa/modelos.js';
import * as Q from '/villa/personajes.js';
import { crearDelElenco as D } from '/villa/retratos.js';
import * as A from '/villa/animacion.js';
let PRENDAS = {}; try { ({ PRENDAS } = await import('/villa/ropa.js')); } catch (e) { console.log(String(e)); }
const mat = (ropa) => Q.crearPug({ pelo: '#e0b077', detective: true, ...(ropa ? { ropa } : {}) });
const gio = (ropa) => Q.crearGato({ pelo: '#f29a4a', raya: '#c0621f', ojos: '#7bd65b', bufanda: '#33c0b0', ...(ropa ? { ropa } : {}) });
const q = new URLSearchParams(location.search), hoja = q.get('hoja'), vista = q.get('vista');
const de = (quien, hueco) => Object.entries(PRENDAS).filter(([, x]) => x.hueco === hueco && (x.quien === quien || x.quien === 'ambos')).map(([k]) => k);
const b = { andar: 0, moviendo: false, estira: 0, agacho: 0, orejaI: 0, orejaD: 0, cola: 0.4, golpe: 0, t: 1 };
const cuenta = (m) => { let t = 0, n = 0; m.traverse((o) => { if (o.isMesh) { n++; t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } }); return [t, n]; };
const HUECOS = ['sombrero', 'lentes', 'cuello', 'espalda'];
const CONJ = q.get('conj') ? JSON.parse(q.get('conj')) : [];
window.medidas = [];
if (hoja === 'medidas') {
  const medir = (nombre, f) => { const t0 = performance.now(), m = f(), t1 = performance.now(); f(); const t2 = performance.now(); const [t, n] = cuenta(m); window.medidas.push([nombre, t, n, Math.round(t1 - t0), Math.round((t2 - t1) * 10) / 10]); return t; };
  medir('(calentar)', () => mat()); medir('matias', () => mat()); medir('gio', () => gio());
  for (const k of ['abuelita', 'maya', 'chopper', 'darwin', 'chuy', 'jesus', 'bruja']) medir(k, () => D(k));
  for (const [quien, crear] of [['matias', mat], ['gio', gio]]) {
    const peor = {};
    for (const h of HUECOS) { let max = 0; for (const k of de(quien, h)) { const t = medir(quien + ' ' + k, () => crear({ [h]: k })); if (t > max) { max = t; peor[h] = k; } } }
    if (Object.keys(peor).length) medir(quien + ' PEOR ' + Object.values(peor).join('+'), () => crear(peor));
  }
  window.listo = true;
} else {
  const L = hoja === 'elenco' ? [[() => mat()], [() => gio()], ...['abuelita', 'maya', 'chopper', 'darwin', 'chuy', 'jesus', 'bruja'].map((k) => [() => D(k)])].map(([f], i) => [f, ['matias', 'gio', 'abuelita', 'maya', 'chopper', 'darwin', 'chuy', 'jesus', 'bruja'][i]])
    : hoja === 'gestos' ? [[{}, 'normal'], [{ contento: true, feliz: true }, 'contento'], [{ feliz: true, moviendo: true, andar: 1.3 }, 'corre'], [{ ataque: 0.8 }, 'ladra'], [{ carga: 1 }, 'carga'], [{ golpe: 1 }, 'golpe'], [{ tranquilo: true }, 'sentado']].map(([p, n]) => [() => mat(CONJ[0]), n, p])
    : hoja === 'conjuntos' ? CONJ.map((r, i) => [() => (r.gio ? gio : mat)(r), r.n || i])
    : hoja === 'gio' ? HUECOS.flatMap((h) => de('gio', h)).map((k) => [() => gio({ [PRENDAS[k].hueco]: k }), k])
    : de('matias', hoja).map((k) => [() => mat({ [hoja]: k }), k]);
  const cols = Math.min(L.length, +q.get('cols') || 5), filas = Math.ceil(L.length / cols), lado = +q.get('lado') || 300;
  const W = cols * lado, H = filas * lado;
  const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.autoClear = false;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.setScissorTest(true);
  const e = new THREE.Scene(); e.background = new THREE.Color('#5f9a78');
  e.add(new THREE.HemisphereLight('#a6b4ea', '#7a4c50', 1.5));
  const s = new THREE.DirectionalLight('#fff', 2.4); s.position.set(-4, 9, 7); s.castShadow = true;
  Object.assign(s.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5 }); s.shadow.mapSize.set(1024, 1024); s.shadow.normalBias = 0.02; e.add(s);
  M.LUZ_BORDE.color.value.set('#ffc488'); M.LUZ_BORDE.fuerza.value = 0.6;
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), M.toon('#6fae84')); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; e.add(piso);
  const cam = new THREE.PerspectiveCamera(22, 1, 0.1, 60);
  const V = { juego: [48, 0.35, 5.2, 0.62], cerca: [14, 0.45, 4.6, 0.72], atras: [40, 2.7, 5, 0.65], lado: [12, 1.45, 4.8, 0.65], cara: [16, 0.3, 2.7, 0.92], frente: [30, 0, 3.6, 0.85] }[vista];
  const zoom = +q.get('zoom') || 1;
  L.forEach(([f, nombre, pose], i) => {
    const m = f(); if (nombre === 'bruja') m.scale.setScalar(0.5);
    for (let k = 0; k < 60; k++) if (nombre !== 'bruja') A.posar(m, { ...b, ...pose, t: 1 + k / 30 });
    m.rotation.y = V[1]; e.add(m);
    const g = V[0] * Math.PI / 180, d = V[2] / zoom; cam.position.set(0, V[3] + Math.sin(g) * d, Math.cos(g) * d); cam.lookAt(0, V[3], 0);
    const x = (i % cols) * lado, y = H - (Math.floor(i / cols) + 1) * lado;
    r.setViewport(x, y, lado, lado); r.setScissor(x, y, lado, lado); r.clear(); r.render(e, cam); e.remove(m);
    const t = document.createElement('div'); t.textContent = nombre; t.style = 'position:absolute;font:700 15px sans-serif;color:#fff;text-shadow:0 1px 3px #000;left:' + (x + 8) + 'px;top:' + (Math.floor(i / cols) * lado + 6) + 'px'; document.body.append(t);
  });
  window.tam = [W, H]; window.listo = true;
}
</script>`;
const nav = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await nav.newPage({ viewport: { width: 1500, height: 900 } });
  p.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text())) console.error(m.text().slice(0, 400)); });
  await p.route('**/*', (r) => {
    const { pathname: u } = new URL(r.request().url());
    const f = u === '/three.module.js' ? 'node_modules/three/build/three.module.js' : u.startsWith('/villa/') ? `src/components${u}` : null;
    const ruta = u === '/villa/personajes.js' && process.env.PERSONAJES ? process.env.PERSONAJES : f && join(RAIZ, f);
    return r.fulfill(f ? { body: readFileSync(ruta), contentType: 'text/javascript' } : { body: HTML, contentType: 'text/html' });
  });
  for (const hoja of hojas.split(',')) for (const vista of hoja === 'medidas' ? ['-'] : vistas.split(',')) {
    await p.goto(`http://villa.test/?hoja=${hoja}&vista=${vista}&cols=${process.env.COLS || ''}&lado=${process.env.LADO || ''}&zoom=${process.env.ZOOM || ''}&conj=${encodeURIComponent(process.env.CONJ || '')}`);
    await p.waitForFunction('window.listo', null, { timeout: 40000 });
    if (hoja === 'medidas') {
      for (const [n, t, m, ms, ms2] of await p.evaluate(() => window.medidas)) console.log(`${String(t).padStart(7)} tri ${String(m).padStart(3)} mallas ${String(ms).padStart(4)} ms (2.ª vez ${ms2})  ${n}`);
      continue;
    }
    const [width, height] = await p.evaluate(() => window.tam);
    await p.setViewportSize({ width, height });
    await p.screenshot({ path: join(dir, `ropa-${hoja}-${vista}.png`) });
    console.log(`ropa-${hoja}-${vista}.png`);
  }
} finally { await nav.close(); }
