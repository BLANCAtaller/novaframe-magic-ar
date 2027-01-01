// node retrato.js <cuarto> foto|giro <salida> [tema] [luz] [px por cm]
// foto: 2048 x 2048 de frente, con escala exacta (ver ../retrato.md). giro: seis vistas para revisar todos los lados.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const [, , id, modo, out, tema, luz, p = 2.6] = process.argv; const P = path.resolve(__dirname, '../../../public');
(async () => {
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; const f = u === '/' ? null : u === '/b.js' ? __dirname + '/b.js' : P + u; if (!f) { r.setHeader('content-type', 'text/html'); return r.end('<body style="margin:0"><script src="/b.js"></script>'); } fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } if (f.endsWith('.js')) r.setHeader('content-type', 'text/javascript'); r.end(d); }); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist'] }); const pg = await b.newPage({ viewport: { width: 1024, height: 1024 } });
  pg.on('pageerror', e => console.log('ERR', e.message)); pg.on('console', m => m.type() === 'error' && console.log('CON', m.text()));
  await pg.goto(`http://localhost:${srv.address().port}/`);
  const foto = modo === 'foto', k = foto ? 2 : 1; const W = foto ? 2048 : 860, H = foto ? 2048 : 560;
  const save = async (f) => { const d = await pg.evaluate(() => document.querySelector('canvas').toDataURL('image/png')); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); };
  const z = 11.16 / p;
  if (foto) { console.log(await pg.evaluate((o) => window.lista(o), { id, tema, luz, W, H, at: [0, -.15, z], to: [0, -.15, 0], fov: 2 * Math.atan(512 / 1116) * 180 / Math.PI, shift: 32 * k })); await save(out); }
  else { const V = [[[-1.2, 0, 4.4], [0, -.2, 0]], [[2.2, 0, 4.4], [-3.2, -.2, 2.4]], [[-1.6, 0, .9], [.6, -.3, 6.4]], [[-2.4, 0, 4.4], [3.2, -.3, 2.2]], [[1.2, .2, 1.2], [-2.5, -.3, 6.2]], [[0, 0, 2.2], [0, 0, 0]]];
    for (let i = 0; i < V.length; i++) { const o = { at: V[i][0], to: V[i][1], fov: 55 }; if (!i) console.log(await pg.evaluate((o) => window.lista(o), { id, tema, luz, W, H, ...o })); else await pg.evaluate((o) => window.shoot(o), o); await save(`${out}-${i}.png`); } }
  await b.close(); srv.close();
})().catch(e => { console.log('FALLA', e.message.slice(0, 400)); process.exit(1); });
