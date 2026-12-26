/**
 * La sala de cine: abre desde el mundo y el diario, llena la pantalla, la lupa y los mandos sirven.
 *   node scripts/pruebas/cine.mjs <carpeta> <ancho>x<alto> [segundo]
 */
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const [dir, tam = '390x844', seg = '20'] = process.argv.slice(2);
const [width, height] = tam.split('x').map(Number);
const RAIZ = join(import.meta.dirname, '../..');
mkdirSync(dir, { recursive: true });
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable'].find(existsSync);
const nav = await pw.chromium.launch({ executablePath: CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const p = await nav.newPage({ viewport: { width, height } });
const fallas = [];
p.on('pageerror', (e) => fallas.push(e.message));
await p.route('**/*', (r) => {
  const u = new URL(r.request().url());
  if (u.hostname !== 'villa.test') return r.abort();
  if (u.pathname === '/three.module.js') return r.fulfill({ body: readFileSync(join(RAIZ, 'node_modules/three/build/three.module.js')), contentType: 'text/javascript' });
  if (u.pathname.endsWith('.mp4')) {
    const f = join(RAIZ, 'public/villa/clips', u.pathname.split('/').pop());
    if (!existsSync(f)) return r.fulfill({ status: 404 });
    const b = readFileSync(f), m = /bytes=(\d+)-(\d*)/.exec(r.request().headers().range || 'bytes=0-');
    const a = Number(m[1]), z = m[2] ? Number(m[2]) : b.length - 1;
    return r.fulfill({ status: 206, body: b.subarray(a, z + 1), contentType: 'video/mp4', headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${a}-${z}/${b.length}` } });
  }
  return r.fulfill({ body: readFileSync(join(RAIZ, 'artifact/villa-pug.local.html')), contentType: 'text/html' });
});
const rev = (que, ok) => { console.log(ok ? 'ok  ' : 'FALLA', que); if (!ok) fallas.push(que); };
await p.goto('http://villa.test/');
await p.waitForSelector('[data-jugar]', { state: 'attached' });
await p.evaluate(() => window.__villa.juego.empezar(1, 'cuento', 0));
await p.waitForTimeout(500);
await p.evaluate(() => document.querySelector('[data-h-cine]').click());
const v = () => p.evaluate(() => { const s = document.querySelector('.vp-sala-cine'), e = s.querySelector('video'), r = e.getBoundingClientRect(); return { abierta: !s.hidden, w: r.width, h: r.height, vw: e.videoWidth, src: e.src, t: e.currentTime, error: e.error?.message, pausa: e.paused, tapa: s.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2)) }; });
await p.waitForTimeout(1500);
let e = await v();
console.log(JSON.stringify(e));
rev('se abre y tapa todo', e.abierta && e.tapa);
rev('llena la pantalla', Math.round(e.w) === width && Math.round(e.h) === height);
if (e.vw) {
  rev('usa la copia grande', /-hd\.mp4$/.test(e.src) && e.vw >= 1280);
  await p.evaluate((s) => { const x = document.querySelector('.vp-sala-cine video'); x.pause(); x.currentTime = s; }, Number(seg));
  await p.waitForTimeout(3400);
} else console.log('--   este navegador no trae H.264: se revisa todo menos la imagen');
await p.screenshot({ path: join(dir, `cine-${tam}.png`) });
await p.mouse.move(width / 2, height / 2); await p.waitForTimeout(300);
await p.screenshot({ path: join(dir, `cine-${tam}-mandos.png`) });
const lupa = p.locator('.vp-sala-cine [data-c=lupa]');
await lupa.click();
rev('la lupa acerca', (await v()).w > width * 1.5);
await p.mouse.move(width / 2, height / 2); await p.mouse.down(); await p.mouse.move(width / 2 - 60, height / 2 - 60, { steps: 4 }); await p.mouse.up();
await p.waitForTimeout(300);
await p.screenshot({ path: join(dir, `cine-${tam}-lupa.png`) });
await p.keyboard.press('Escape');
rev('se cierra', !(await v()).abierta);
rev('y devuelve el sonido', !(await p.evaluate(() => window.__villa.juego.silenciado())));
await p.evaluate(() => { const j = window.__villa.juego; j.explorar(); j.aldea().saltar(8, 'dar'); });
await p.waitForTimeout(500);
await p.evaluate(() => document.querySelector('.vp-hud-aldea [data-diario]').click());
await p.waitForTimeout(500);
rev('el diario ofrece las partes ya vistas', (await p.locator('.vp-parte[data-parte]').count()) === 3);
await p.locator('.vp-parte[data-parte="2"]').click();
rev('y las abre', (await v()).abierta && /mundo3/.test((await v()).src));
console.log(fallas.length ? fallas.join('\n') : 'sin errores');
await nav.close();
process.exit(fallas.length ? 1 : 0);
