/**
 * La Canasta de la Abuelita en un navegador de verdad: toques, arrastres y teclado, con fotos.
 *   node scripts/pruebas/canasta.mjs <carpeta> [390x844,844x390,…]
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const [dir = '.', tams = '390x844,844x390,1280x720'] = process.argv.slice(2);
const RAIZ = join(import.meta.dirname, '../..');
mkdirSync(dir, { recursive: true });
const HTML = `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;height:100vh"><div class="vp" id="caja"></div><script type="module">
import { CSS } from '/villa/estilo.js'; import { CSS_FUENTES } from '/villa/fuentes.js'; import { montarCanasta, CSS_CANASTA } from '/villa/canasta-vista.js';
const h = document.createElement('style'); h.textContent = CSS_FUENTES + CSS + CSS_CANASTA; document.head.append(h);
window.sonidos = []; window.fines = []; window.salio = 0; window.calmado = false; window.afuera = 0;
addEventListener('keydown', () => window.afuera++);
window.poner = (nivel, semilla = 11) => { window.J?.destruir(); window.J = montarCanasta(caja, { nivel, semilla, sonar: (t, d) => sonidos.push([t, d]), calma: () => calmado, alTerminar: (r) => { fines.push(r); return { galletas: r.gano ? 4 + r.estrellas * 4 : 0 }; }, alSalir: () => { salio++; } }); };
window.listo = true;
</script>`;
const fallas = [];
const rev = (que, ok, dato = '') => { console.log(ok ? 'ok   ' : 'FALLA', que, dato); if (!ok) fallas.push(que); };
const nav = await pw.chromium.launch();
try {
  for (const tam of tams.split(',')) {
    const [width, height] = tam.split('x').map(Number), dedo = Math.min(width, height) < 900 && width !== 1280;
    const ctx = await nav.newContext({ viewport: { width, height }, deviceScaleFactor: dedo ? 2 : 1, hasTouch: dedo, isMobile: dedo });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => rev(`${tam} sin errores`, false, e.message));
    await p.route('**/*', (r) => {
      const { pathname: u } = new URL(r.request().url());
      if (u.startsWith('/villa/')) return r.fulfill({ body: readFileSync(join(RAIZ, 'src/components', u)), contentType: 'text/javascript' });
      return u === '/' ? r.fulfill({ body: HTML, contentType: 'text/html' }) : r.fulfill({ status: 404 });
    });
    await p.goto('http://villa.test/');
    await p.waitForFunction('window.listo');
    const foto = (n) => p.screenshot({ path: join(dir, `${tam}-${n}.png`) });
    const mira = () => p.evaluate(() => { const m = J.mirar(); return { fase: m.fase, movs: m.e.movs, tomada: m.tomada, cursor: m.cursor, lado: m.lado, estado: m.e.estado }; });
    const tocar = (x, y) => (dedo ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
    const boton = async (q) => { const b = await p.locator(`[data-cn=${q}]`).last().boundingBox(); await tocar(b.x + b.width / 2, b.y + b.height / 2); };
    const lista = async () => { for (let k = 0; k < 40 && (await mira()).fase === 'anima'; k++) await p.evaluate(() => J.adelantar(0.5)); };
    /** Las dos casillas de la mejor jugada, en pantalla. */
    const buena = () => p.evaluate(async () => { const { mejorJugada } = await import('/villa/canasta.js'), m = J.mirar(), j = mejorJugada(m.e); return { j, a: m.centro(j[0]), b: m.centro(j[1]) }; });

    await p.evaluate(() => poner(4)); await p.waitForTimeout(700); await foto('1-inicio');
    await boton('empezar'); await p.waitForTimeout(300);
    rev(`${tam} empieza`, (await mira()).fase === 'lista');
    await foto('2-tablero');
    // Nada se sale, letras y botones de buen tamaño, nada se encima.
    const med = await p.evaluate(() => {
      const c = document.querySelector('.cn canvas').getBoundingClientRect(), W = innerWidth, H = innerHeight, malos = [];
      const ve = (el) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== 'hidden'; };
      for (const el of document.querySelectorAll('.cn button,.cn b,.cn span,.cn p,.cn li')) {
        if (!ve(el) || el.closest('.cn-cara')) continue;
        const r = el.getBoundingClientRect();
        if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) malos.push('fuera: ' + el.className + el.textContent.slice(0, 20));
        if (el.textContent.trim() && !el.children.length && parseFloat(getComputedStyle(el).fontSize) < 14) malos.push('letra chica: ' + el.textContent);
        if (el.tagName === 'BUTTON' && (r.width < 44 || r.height < 44)) malos.push('botón chico');
        if (r.left < c.right - 1 && r.right > c.left + 1 && r.top < c.bottom - 1 && r.bottom > c.top + 1) malos.push('encima del tablero: ' + el.textContent.slice(0, 20));
      }
      if (c.left < 0 || c.top < 0 || c.right > W || c.bottom > H) malos.push('tablero fuera');
      return { malos, lado: J.mirar().lado, nitido: Math.abs(document.querySelector('.cn canvas').width - c.width * Math.min(3, devicePixelRatio)) <= 1 };
    });
    rev(`${tam} todo cabe y se lee`, !med.malos.length, `casilla de ${med.lado} px ${med.malos.join(' | ')}`);
    rev(`${tam} nítido`, med.nitido);

    // Dos toques.
    let m0 = await mira(), z = await buena();
    await tocar(z.a.x, z.a.y); rev(`${tam} tocar toma la pieza`, (await mira()).tomada === z.j[0]);
    await foto('3-tomada');
    await tocar(z.b.x, z.b.y); await p.waitForTimeout(330); await foto('4-revienta');
    await lista(); rev(`${tam} dos toques juegan`, (await mira()).movs === m0.movs - 1);
    // Arrastre: con dedo se manda el toque crudo por CDP.
    z = await buena(); m0 = await mira();
    if (dedo) {
      const cdp = await ctx.newCDPSession(p), en = (k) => [{ x: z.a.x + (z.b.x - z.a.x) * k, y: z.a.y + (z.b.y - z.a.y) * k }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: en(0) });
      for (const k of [0.15, 0.3, 0.5, 0.8]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: en(k) });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else { await p.mouse.move(z.a.x, z.a.y); await p.mouse.down(); await p.mouse.move(z.b.x, z.b.y, { steps: 5 }); await p.mouse.up(); }
    await lista(); rev(`${tam} arrastrar juega`, (await mira()).movs === m0.movs - 1);
    // Teclado.
    z = await buena(); m0 = await mira(); await p.locator('.cn canvas').focus();
    for (let cur = m0.cursor; cur !== z.j[0];) { const dc = (z.j[0] % 7) - (cur % 7); await p.keyboard.press(dc > 0 ? 'ArrowRight' : dc < 0 ? 'ArrowLeft' : z.j[0] > cur ? 'ArrowDown' : 'ArrowUp'); cur = (await mira()).cursor; }
    await foto('5-teclado');
    await p.keyboard.press('Enter'); await p.keyboard.press(z.j[1] - z.j[0] === 1 ? 'ArrowRight' : 'ArrowDown');
    await lista(); rev(`${tam} el teclado juega`, (await mira()).movs === m0.movs - 1);
    rev(`${tam} las teclas no llegan al pueblo`, (await p.evaluate(() => afuera)) === 0);
    // Jugada que no junta.
    m0 = await mira();
    const mala = await p.evaluate(async () => { const { valeJugada } = await import('/villa/canasta.js'), m = J.mirar(); for (let i = 0; i < 55; i++) if (i % 7 < 6 && m.e.celdas[i] && m.e.celdas[i + 1] && !valeJugada(m.e, i, i + 1)) return [m.centro(i), m.centro(i + 1)]; });
    await tocar(mala[0].x, mala[0].y); await tocar(mala[1].x, mala[1].y); await lista();
    const m1 = await mira(); rev(`${tam} la mala regresa y no gasta`, m1.movs === m0.movs && m1.fase === 'lista');
    // Pista a los 5 s.
    await p.evaluate(() => J.adelantar(5.2)); rev(`${tam} pista a los 5 s`, await p.evaluate(() => !!J.mirar().pista)); await foto('6-pista');
    // Lo dibujado es lo que dicen las reglas.
    rev(`${tam} la vista y las reglas coinciden`, await p.evaluate(() => { const { e, fichas, enredos, migas } = J.mirar(), F = new Map(fichas.map((f) => [f.id, f])); return F.size === e.celdas.filter(Boolean).length && e.celdas.every((c, i) => !c || (Math.abs(F.get(c.id).x - (i % 7) - 0.5) < 0.01 && Math.abs(F.get(c.id).y - Math.floor(i / 7) - 0.5) < 0.01 && F.get(c.id).tipo === c.tipo && F.get(c.id).esp === c.esp)) && enredos.every((x, i) => x === e.enredo[i]) && migas.every((x, i) => x === e.migas[i]); }));
    // Terminar el nivel jugando, y su pantalla.
    for (let k = 0; k < 60 && (await mira()).estado === 'jugando'; k++) { z = await buena(); await tocar(z.a.x, z.a.y); await tocar(z.b.x, z.b.y); await lista(); }
    await p.evaluate(() => J.adelantar(8)); await p.waitForTimeout(900);
    const f = await p.evaluate(() => fines); rev(`${tam} avisa una vez al terminar`, f.length === 1 && f[0].nivel === 4, JSON.stringify(f)); await foto('7-fin');
    rev(`${tam} pantalla de final cabe`, await p.evaluate(() => { const v = document.querySelector('.cn-velo'); return v.scrollHeight <= v.clientHeight + 1; }));
    if (f[0]?.gano) { await boton('siguiente'); await p.waitForTimeout(200); rev(`${tam} pasa al siguiente nivel`, await p.evaluate(() => J.mirar().e.def.n === 5)); }
    // Perder: se gasta el último movimiento sin cumplir.
    await p.evaluate(() => { poner(20); }); await p.waitForTimeout(600); await boton('empezar'); await p.waitForTimeout(200); await foto('8-nivel20');
    await p.evaluate(() => { J.mirar().e.movs = 1; }); z = await buena(); await tocar(z.a.x, z.a.y); await tocar(z.b.x, z.b.y); await lista(); await p.evaluate(() => J.adelantar(1)); await p.waitForTimeout(600);
    await foto('9-pierde'); rev(`${tam} perder avisa y ofrece otra vez`, await p.evaluate(() => fines.at(-1).gano === false && !!document.querySelector('[data-cn=otra]')));
    // Muestrario: todas las piezas y especiales, y un estallido grande.
    await p.evaluate(() => { poner(1); }); await boton('empezar');
    await p.evaluate(() => { const { e, fichas } = J.mirar(), F = new Map(fichas.map((x) => [x.id, x])); e.celdas.forEach((c, i) => { if (!c || i > 27) return; c.esp = Math.floor(i / 7) === 0 ? 0 : Math.floor(i / 7); c.tipo = i % 7 % 6; if (i % 7 === 6) { c.esp = 4; c.tipo = -1; } Object.assign(F.get(c.id), { tipo: c.tipo, esp: c.esp }); }); J.adelantar(1); });
    await foto('10-especiales');
    const par = await p.evaluate(() => { const m = J.mirar(); return [m.centro(8), m.centro(9)]; });
    await tocar(par[0].x, par[0].y); await tocar(par[1].x, par[1].y); await p.waitForTimeout(260); await foto('11-estallido'); await lista();
    // Girar el teléfono a media partida.
    await p.setViewportSize({ width: height, height: width }); await p.waitForTimeout(250);
    rev(`${tam} aguanta el giro`, await p.evaluate(() => { const c = document.querySelector('.cn canvas').getBoundingClientRect(); return c.left >= 0 && c.top >= 0 && c.right <= innerWidth && c.bottom <= innerHeight && J.mirar().lado >= 24; }));
    // Salir pregunta si ya se jugó; con calma no hay piezas voladoras ni sacudida.
    await boton('salir'); rev(`${tam} salir pregunta`, await p.evaluate(() => document.querySelector('.cn-velo').dataset.que === 'salir' && salio === 0)); await boton('fuera'); rev(`${tam} y sale`, (await p.evaluate(() => salio)) === 1);
    await p.evaluate(() => { calmado = true; poner(2); }); await boton('empezar'); z = await buena(); await tocar(z.a.x, z.a.y); await tocar(z.b.x, z.b.y); await p.waitForTimeout(350);
    rev(`${tam} con calma nada vuela`, (await p.locator('.cn-vuela').count()) === 0);
    await p.evaluate(() => J.destruir()); rev(`${tam} se desmonta`, (await p.locator('.cn').count()) === 0);
    await ctx.close();
  }
} finally { await nav.close(); }
console.log(fallas.length ? `${fallas.length} fallas` : 'sin fallas');
process.exit(fallas.length ? 1 : 0);
