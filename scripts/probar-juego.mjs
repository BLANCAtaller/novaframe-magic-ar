#!/usr/bin/env node
/**
 * Juega una partida de verdad con un navegador sin cabeza y comprueba que el
 * juego arranca, despeja salas, reparte cartas, pausa y no tira errores.
 *
 *   node scripts/probar-juego.mjs                       # el artifact generado
 *   node scripts/probar-juego.mjs http://localhost:3000/juego-matias/
 *
 * Sirve para las dos carcasas (el artifact de DOM plano y la página de React)
 * porque lee el HUD por la etiqueta de cada cifra, no por su id.
 *
 * Escribe capturas en artifact/capturas/ para poder mirar el resultado, que
 * es lo único que detecta los fallos visuales: el bug de `.pantalla[hidden]`
 * pasaba todas las comprobaciones de DOM mientras el velo tapaba la partida.
 *
 * Necesita Playwright y un Chromium; en el entorno de sesiones en la nube ya
 * vienen instalados.
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const CAPTURAS = join(RAIZ, 'artifact/capturas');

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Falta Playwright. Instálalo o ejecuta esto donde ya esté.');
  process.exit(1);
}

const destino =
  process.argv[2] || pathToFileURL(join(RAIZ, 'artifact/matias-zombi.html')).href;

mkdirSync(CAPTURAS, { recursive: true });

// Con una URL de servidor de desarrollo, `networkidle` no llega nunca: el
// websocket de recarga en caliente deja la red siempre ocupada.
const espera = destino.startsWith('file:') ? 'load' : 'domcontentloaded';

const navegador = await chromium.launch();

/** Monta una página con el contador de cuadros y la recogida de errores. */
async function abrir(viewport, deviceScaleFactor = 2) {
  const pagina = await navegador.newPage({ viewport, deviceScaleFactor });
  const errores = [];
  pagina.on('console', (m) => {
    // En desarrollo Next avisa de recursos que no existen; no es cosa del juego.
    if (m.type() === 'error' && !/favicon|404/.test(m.text())) errores.push(m.text());
  });
  pagina.on('pageerror', (e) => errores.push('pageerror: ' + e.message));
  await pagina.goto(destino, { waitUntil: espera });
  // El último canvas es el del juego: la página de Next tiene antes el del
  // fondo de partículas, que en móvil puede estar oculto y dejaba la espera
  // colgada si se buscaba `canvas` a secas.
  await pagina.locator('canvas').last().waitFor({ state: 'visible', timeout: 25000 });
  await pagina.waitForTimeout(900);
  return { pagina, errores };
}

const { pagina, errores } = await abrir({ width: 900, height: 820 });
await pagina.screenshot({ path: join(CAPTURAS, '00-inicio.png') });

await pagina.evaluate(() => {
  window.__cuadros = 0;
  const tic = () => { window.__cuadros++; requestAnimationFrame(tic); };
  requestAnimationFrame(tic);
});

await pagina.getByRole('button', { name: /empezar|jugar/i }).first().click({ timeout: 5000 });
console.log('Botón de empezar: OK');

/**
 * Lee una cifra del HUD por su etiqueta. Las dos carcasas pintan
 * `<small>SALA</small>` seguido del número, así que no hace falta conocer ids.
 */
const cifra = (etiqueta) =>
  pagina.evaluate((et) => {
    for (const s of document.querySelectorAll('small')) {
      if (s.textContent.trim() === et) return Number(s.nextElementSibling?.textContent || 0);
    }
    return 0;
  }, etiqueta);

/**
 * Ojo: `count()` cuenta también lo que está oculto, y el artifact tiene las
 * cuatro pantallas siempre en el DOM con el atributo [hidden]. Preguntando por
 * el número de coincidencias, el script "veía" la pantalla de fin en el primer
 * fotograma y daba la partida por terminada. Hay que preguntar si se ve.
 */
const seVe = (texto) =>
  pagina.getByText(texto, { exact: false }).first().isVisible().catch(() => false);

const enDraft = () => seVe('DESPEJADA');
const muerto = () => seVe('CAYÓ');

const lienzo = await pagina.locator('canvas').last().boundingBox();
const cx = lienzo.x + lienzo.width / 2;
const cy = lienzo.y + lienzo.height / 2;

/**
 * Juega como un humano torpe: un tirón corto de joystick y una pausa larga.
 * Hay que soltar el puntero para que Matías dispare: en marcha no tira.
 */
let cartas = 0;
let pausado = false;
let reanudado = false;
const arranque = Date.now();
for (let paso = 0; paso < 55 && Date.now() - arranque < 75_000; paso++) {
  // La pausa se prueba pronto y en marcha: al final de la partida Matías suele
  // estar muerto o eligiendo carta, y entonces no había nada que pausar.
  if (paso === 3) {
    await pagina.keyboard.press('p');
    await pagina.waitForTimeout(400);
    pausado = await seVe('EN PAUSA');
    await pagina.screenshot({ path: join(CAPTURAS, 'pausa.png') });
    if (pausado) {
      await pagina.getByRole('button', { name: /seguir|reanudar/i }).first().click();
      await pagina.waitForTimeout(600);
      reanudado = !(await seVe('EN PAUSA'));
    }
  }

  if (await enDraft()) {
    const opciones = pagina.locator('button:visible').filter({ hasText: /%|rebotan|Aguanta|vida|atrás|lados|hueso/i });
    const cuantas = await opciones.count();
    if (cuantas) await opciones.nth(paso % cuantas).click();
    else await pagina.keyboard.press('1');
    cartas++;
    if (cartas === 1) await pagina.screenshot({ path: join(CAPTURAS, 'draft.png') });
    await pagina.waitForTimeout(500);
  }
  if (await muerto()) break;

  const a = paso * 1.1;
  await pagina.mouse.move(cx, cy);
  await pagina.mouse.down();
  await pagina.mouse.move(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60, { steps: 3 });
  await pagina.waitForTimeout(280);          // en marcha: NO dispara
  await pagina.mouse.up();
  await pagina.waitForTimeout(900);          // quieto: dispara

  if (paso === 6) await pagina.screenshot({ path: join(CAPTURAS, 'jugando.png') });
}

const puntos = await cifra('PUNTOS');
const sala = await cifra('SALA');
const segundos = (Date.now() - arranque) / 1000;
const fps = await pagina.evaluate((s) => Math.round(window.__cuadros / s), segundos);
console.log(`puntos=${puntos}  sala=${sala}  cartas=${cartas}  fps≈${fps}`);
await pagina.screenshot({ path: join(CAPTURAS, 'final.png') });

// Móvil: que quepa sin desbordarse y que el marco llene la pantalla.
const { pagina: movil, errores: erroresMovil } = await abrir({ width: 390, height: 780 });
const med = await movil.evaluate(() => ({
  sw: document.documentElement.scrollWidth,
  cw: document.documentElement.clientWidth,
  // `canvas:last-of-type` no es "el último canvas de la página": casa con
  // cualquiera que sea el último entre sus hermanos, y devolvía el del fondo
  // de partículas. El del juego es el último en orden de documento.
  alto: [...document.querySelectorAll('canvas')].pop()?.getBoundingClientRect().height || 0,
  ventana: window.innerHeight,
}));
await movil.screenshot({ path: join(CAPTURAS, 'movil.png') });

await navegador.close();

const fallos = [];
if (puntos <= 0) fallos.push('no se anotó ni un punto');
if (sala < 2) fallos.push('no se despejó ni una sala');
if (cartas < 1) fallos.push('no salió el draft de cartas');
if (!pausado) fallos.push('la pausa no se mostró');
if (!reanudado) fallos.push('no se reanudó tras la pausa');
if (fps < 30) fallos.push(`va a ${fps} fps, por debajo de 30`);
if (med.sw !== med.cw) fallos.push(`desborde horizontal en móvil (${med.sw} > ${med.cw})`);
if (med.alto < med.ventana * 0.45) {
  fallos.push(`el campo solo ocupa ${Math.round(med.alto)}px de ${med.ventana} en móvil`);
}
const todos = [...errores, ...erroresMovil];
if (todos.length) fallos.push(`errores de consola: ${todos.slice(0, 4).join(' | ')}`);

console.log('\nCapturas en', CAPTURAS);
if (fallos.length) {
  console.error('\nFALLOS:\n- ' + fallos.join('\n- '));
  process.exit(1);
}
console.log('Todo correcto.');
