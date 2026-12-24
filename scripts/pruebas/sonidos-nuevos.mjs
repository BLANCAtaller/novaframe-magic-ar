/**
 * Mide los sonidos de Las Tierras sin oírlos: carga sonido.js solo (sin el
 * juego), lo dibuja con OfflineAudioContext y revisa la señal que sale después
 * del maestro y el compresor.
 *   node scripts/pruebas/sonidos-nuevos.mjs [--solo=texto] [--guarda=carpeta]
 * `--guarda` escribe un WAV de cada sonido, para escucharlos uno por uno.
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright/index.js'); }
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const solo = arg('solo'), carpeta = arg('guarda');
const FUENTE = readFileSync(join(import.meta.dirname, '../../src/components/villa/sonido.js'), 'utf8');

const ANIMALES = { gallo: 1, gallina: 2, pollito: 2, pato: 1, paloma: 1, rana: 2, ardilla: 1, grillo: 1, buho: 2, gaviota: 2, pelicano: 1, lobo: 2, lobogrunido: 2, oso: 2, cangrejo: 1, pug: 4, gato: 5, xolo: 2, calaca: 2, cachorro: 3, abuelita: 4, darwin: 4, chuy: 3, maya: 3, nutria: 2 };
// Los de siempre que ahora usan la misma garganta que los animales.
const HEROES_SUENAN = [['ladra'], ['disparo', { heroe: 'matias' }], ['disparo', { heroe: 'gio' }], ['herido', { heroe: 'matias' }], ['herido', { heroe: 'gio' }], ['liberado'], ['paso', { quien: 'matias', suelo: 'piedra' }], ['paso', { quien: 'matias', suelo: 'tierra' }], ['paso', { quien: 'gio', suelo: 'tierra' }]];
const EVENTOS = ['dinero', 'cofre', 'hojas', 'chapoteo', 'secreto', 'encargo', 'encargolisto', 'cn-toma', 'cn-cambia', 'cn-no', 'cn-junta', 'cn-especial', 'cn-rompe', 'cn-gana', 'cn-pierde', 'bq-prueba', 'bq-compra', 'bq-no', 'dz-susurro', 'dz-ve', 'dz-paso', 'dz-grito', 'dz-atrapa', 'dz-salvo', 'dz-pierde'];
const TEMAS = ['aldea', 'hondo', 'costa', 'medianoche', 'persecucion', 'canasta', 'boutique'];
const VOCES = ['matias', 'gio', 'abuelita', 'maya', 'chopper', 'topper', 'darwin', 'chuy', 'jesus', 'bruja', 'bruma', 'roble', 'vela', 'concha', 'pelayo', 'xochi', 'izel', 'cempa', 'descosido'];
// Lo más fuerte que ya tenía el juego: es el techo para todo lo nuevo.
const GESTOS = [['olfatea', 'pug'], ['rasca', 'pug'], ['sacude', 'pug'], ['bosteza', 'pug'], ['ladea', 'pug'], ['estira', 'gato'], ['lame', 'gato'], ['ladea', 'gato'], ['bosteza', 'gato']].map(([gesto, especie]) => ({ tipo: 'gesto', gesto, especie }));
const VIEJOS = [...GESTOS, { tipo: 'hechizo' }, { tipo: 'bufido' }, { tipo: 'embestida' }, { tipo: 'rugido' }, { tipo: 'fiesta' }, { tipo: 'despejada' }, { tipo: 'embiste' }, { tipo: 'escupe' }, { tipo: 'ladra' }, { tipo: 'aparece', jefe: true }, { tipo: 'runa' }, { tipo: 'sitio', sitio: 'campana' }, { tipo: 'sitio', sitio: 'kiosco' }, { tipo: 'rebote' }, { tipo: 'rompe' }, { tipo: 'golpepiso' }, { tipo: 'liberado', jefe: true }];

const fallas = [];
const revisa = (que, bien, dato = '') => { console.log(bien ? '✓' : '✗', que, dato); if (!bien) fallas.push(que); };

const nav = await pw.chromium.launch();
try {
  const p = await nav.newPage();
  p.on('pageerror', (e) => fallas.push(e.message));
  await p.route('**/*', (r) => (new URL(r.request().url()).pathname === '/sonido.js'
    ? r.fulfill({ body: FUENTE, contentType: 'text/javascript' })
    : r.fulfill({ body: '<!doctype html><title>sonidos</title>', contentType: 'text/html' })));
  await p.goto('http://villa.test/');
  await p.evaluate(async () => {
    const { crearSonido } = await import('/sonido.js');
    const reloj = performance.now.bind(performance), intervalo = window.setInterval;
    const SR = 44100;
    /** Corre `pasos` [[segundo, metodo, ...datos]] y devuelve la señal estéreo. */
    window.dibuja = async (pasos, dur, vol = {}) => {
      localStorage.setItem('villapug.volumen.v1', JSON.stringify({ musica: 0, efectos: 0.85, mudo: false, ...vol }));
      let ctx, tic; const vivos = new Set(), cuenta = { salidas: 0, sueltas: 0, arranques: 0 };
      window.AudioContext = function () {
        ctx = new OfflineAudioContext(2, Math.ceil(dur * SR), SR);
        Object.defineProperty(ctx, 'state', { get: () => 'running' });
        ctx.close = () => {};
        const pan = ctx.createStereoPanner.bind(ctx);
        ctx.createStereoPanner = () => { cuenta.salidas++; const n = pan(), d = n.disconnect.bind(n); n.disconnect = () => { cuenta.sueltas++; d(); }; return n; };
        for (const f of ['createOscillator', 'createBufferSource']) {
          const crea = ctx[f].bind(ctx);
          ctx[f] = () => { const n = crea(), s = n.start.bind(n); n.start = (...a) => { vivos.add(n); cuenta.arranques++; n.addEventListener('ended', () => vivos.delete(n)); s(...a); }; return n; };
        }
        return ctx;
      };
      window.setInterval = (f) => { tic = f; return 0; };
      performance.now = () => 1000 + (ctx ? ctx.currentTime * 1000 : 0);
      const S = crearSonido();
      S.despertar();
      window.setInterval = intervalo;
      const lista = [...pasos].sort((a, b) => a[0] - b[0]);
      const paso = () => { while (lista.length && lista[0][0] <= ctx.currentTime + 0.004) { const [, metodo, ...datos] = lista.shift(); S[metodo](...datos); } tic(); };
      for (let t = 0.07; t < dur - 0.01; t += 0.07) ctx.suspend(t).then(() => { paso(); OfflineAudioContext.prototype.resume.call(ctx); });
      const b = await ctx.startRendering();
      await new Promise((r) => setTimeout(r, 30));
      performance.now = reloj;
      return { I: b.getChannelData(0), D: b.getChannelData(1), vivos: vivos.size, ...cuenta };
    };
    window.mide = ({ I, D }, desde = 0) => {
      let pico = 0, a = -1, z = 0, malo = false, ei = 0, ed = 0;
      for (let i = Math.floor(desde * SR); i < I.length; i++) {
        const v = Math.max(Math.abs(I[i]), Math.abs(D[i]));
        if (!Number.isFinite(v)) malo = true;
        pico = Math.max(pico, v); ei += I[i] ** 2; ed += D[i] ** 2;
        if (v > 0.004) { if (a < 0) a = i; z = i; }
      }
      const n = Math.floor(SR * 0.1); let rms = 0;
      for (let i = Math.floor(desde * SR); i + n < I.length; i += n) { let s = 0; for (let j = 0; j < n; j++) s += I[i + j] ** 2; rms = Math.max(rms, Math.sqrt(s / n)); }
      return { pico: +pico.toFixed(3), rms: +rms.toFixed(3), inicio: a < 0 ? -1 : +(a / SR - desde).toFixed(3), dura: a < 0 ? 0 : +((z - a) / SR).toFixed(2), malo, lado: +((ed - ei) / (ei + ed || 1)).toFixed(2) };
    };
    window.empaca = ({ I, D }) => { const x = new Int16Array(I.length * 2); for (let i = 0; i < I.length; i++) { x[2 * i] = Math.max(-1, Math.min(1, I[i])) * 32767; x[2 * i + 1] = Math.max(-1, Math.min(1, D[i])) * 32767; } const u = new Uint8Array(x.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
    window.prueba = async (pasos, dur, vol, desde, guarda) => {
      const r = await window.dibuja(pasos, dur, vol);
      return { ...window.mide(r, desde), vivos: r.vivos, salidas: r.salidas, sueltas: r.sueltas, arranques: r.arranques, wav: guarda ? window.empaca(r) : null };
    };
  });
  const guardar = (nombre, r) => {
    if (!r.wav) return;
    mkdirSync(carpeta, { recursive: true });
    const d = Buffer.from(r.wav, 'base64'), h = Buffer.alloc(44);
    h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(44100 * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40);
    writeFileSync(join(carpeta, `${nombre}.wav`), Buffer.concat([h, d]));
  };
  const prueba = async (nombre, pasos, dur, vol = {}, desde = 0) => {
    const r = await p.evaluate(([a, b, c, d, e]) => window.prueba(a, b, c, d, e), [pasos, dur, vol, desde, !!carpeta]);
    guardar(nombre, r);
    delete r.wav;
    return r;
  };
  const toca = (n) => !solo || n.includes(solo);
  const texto = (r) => `pico ${r.pico}  rms ${r.rms}  dura ${r.dura}s`;

  // 1. El techo.
  let techo = 0;
  for (const ev of VIEJOS) { const r = await prueba(`viejo-${ev.tipo}-${ev.sitio || ''}`, [[0.2, 'evento', ev]], 2.5); techo = Math.max(techo, r.pico); if (toca('viejo')) console.log('  ·', ev.tipo, ev.sitio || '', texto(r)); }
  console.log('techo de los efectos de siempre:', techo);

  // 2. Animales: cada toma por separado (una misma sesión nunca repite la anterior).
  for (const [cual, tomas] of Object.entries(ANIMALES)) {
    if (!toca(`animal-${cual}`)) continue;
    const vueltas = tomas * 2 + 1, cada = { lobo: 5, gato: 3.6 }[cual] || 2.4, pasos = Array.from({ length: vueltas }, (_, i) => [0.2 + i * cada, 'evento', { tipo: 'animal', cual }]);
    const r = await prueba(`animal-${cual}`, pasos, vueltas * cada);
    revisa(`animal ${cual}`, r.pico > 0.04 && r.pico <= techo && !r.malo, texto(r));
  }
  // 3. Los demás eventos.
  for (const tipo of EVENTOS) {
    if (!toca(tipo)) continue;
    const r = await prueba(tipo, [[0.2, 'evento', { tipo, dato: 3 }]], 4.5);
    revisa(tipo, r.pico > 0.04 && r.pico <= techo && !r.malo && r.dura >= 0.03, texto(r));
  }
  for (const [tipo, extra] of HEROES_SUENAN) {
    const nombre = [tipo, ...Object.values(extra || {})].join('-');
    if (!toca(nombre)) continue;
    // Seis veces seguidas: algunos sacan una toma al azar.
    const r = await prueba(nombre, Array.from({ length: 6 }, (_, i) => [0.2 + i * 0.5, 'evento', { tipo, ...extra }]), 3.6);
    revisa(nombre, r.pico > (tipo === 'paso' ? 0.006 : 0.04) && r.pico <= Math.max(techo, 0.5) && !r.malo, texto(r));
  }
  // 4. Voces.
  for (const quien of VOCES) {
    if (!toca(`voz-${quien}`)) continue;
    const r = await prueba(`voz-${quien}`, Array.from({ length: 16 }, (_, i) => [0.2 + i * 0.13, 'voz', quien, 'aeiouáéíóú'[i % 10]]), 2.8);
    revisa(`voz ${quien}`, r.pico > 0.03 && r.pico <= techo && !r.malo, texto(r));
  }
  // 5. Temas.
  for (const tema of TEMAS) {
    if (!toca(`tema-${tema}`)) continue;
    const r = await prueba(`tema-${tema}`, [[0.07, 'musica', tema]], 20, { musica: 0.7, efectos: 0 }, 1);
    revisa(`tema ${tema}`, r.rms > 0.02 && r.pico < 0.9 && !r.malo, texto(r));
  }
  if (toca('reglas')) {
    let r = await prueba('persecucion-entra', [[0.07, 'musica', 'medianoche'], [4.06, 'musica', 'persecucion']], 5, { musica: 0.7, efectos: 0 }, 4.06);
    // La entrada se mide contra un silencio: con la música de antes no se distinguiría.
    r = await p.evaluate(async () => {
      const a = await window.dibuja([[2.03, 'musica', 'persecucion']], 3.5, { musica: 0.7, efectos: 0 });
      const rms = (de, l) => { let s = 0; const i0 = Math.floor(de * 44100), n = Math.floor(l * 44100); for (let i = i0; i < i0 + n; i++) s += a.I[i] ** 2; return Math.sqrt(s / n); };
      const antes = rms(1.2, 0.8), lleno = rms(2.7, 0.7); let t = 2.03;
      // Grave de latido y cuerda: llega a la mitad de su nivel final.
      while (t < 3.2 && rms(t, 0.1) < lleno * 0.5) t += 0.02;
      return { antes: +antes.toFixed(3), lleno: +lleno.toFixed(3), entra: +(t + 0.1 - 2.03).toFixed(2) };
    });
    revisa('persecución entra en menos de 0.4 s', r.entra < 0.4 && r.lleno > 0.03, JSON.stringify(r));
    r = await prueba('persecucion-sale', [[0.07, 'musica', 'persecucion'], [3.01, 'musica', 'medianoche']], 9, { musica: 0.7, efectos: 0 }, 4);
    revisa('al salir vuelve la música', r.rms > 0.02, texto(r));
    for (const k of [0.2, 1]) { r = await prueba(`latido-${k}`, [[0.07, 'latido', k]], 5, {}, 1); revisa(`latido(${k})`, r.pico > 0.03 && r.pico <= techo, texto(r)); }
    r = await prueba('latido-0', [[0.07, 'latido', 1], [2.03, 'latido', 0]], 7, {}, 5.5);
    revisa('latido(0) se apaga', r.pico < 0.003, texto(r));
    const A = { agua: 0, arboles: 0.4, oscuro: 0, mar: 0, nieblina: 0 };
    for (const [n, a] of [['mar', { mar: 1 }], ['nieblina', { nieblina: 1 }], ...['aldea', 'hondo', 'costa', 'medianoche'].map((lugar) => [lugar, { lugar }])]) {
      r = await prueba(`ambiente-${n}`, Array.from({ length: 200 }, (_, i) => [0.07 + i * 0.15, 'ambiente', { ...A, ...a }]), 30, {}, 1);
      revisa(`ambiente ${n}`, r.pico > 0.01 && r.pico < techo, texto(r));
    }
    r = await prueba('ambiente-apagado', [[0.07, 'ambiente', { ...A, mar: 1, nieblina: 1, lugar: 'costa' }], [3.01, 'ambiente', null]], 14, {}, 12);
    revisa('ambiente(null) lo apaga', r.pico < 0.004, texto(r));
    const todo = [...Object.keys(ANIMALES).map((cual) => ({ tipo: 'animal', cual })), ...EVENTOS.map((tipo) => ({ tipo }))];
    r = await prueba('mudo', todo.map((ev, i) => [0.2 + i * 0.07, 'evento', ev]).concat([[0.07, 'latido', 1], [0.07, 'musica', 'persecucion']]), 6, { mudo: true, musica: 0.7 });
    revisa('con mudo no suena nada', r.pico === 0, r.pico);
    r = await prueba('efectos-cero', todo.map((ev, i) => [0.2 + i * 0.07, 'evento', ev]).concat([[0.07, 'latido', 1]]), 6, { efectos: 0 });
    revisa('con efectos en cero no suena nada', r.pico === 0, r.pico);
    const lejos = await prueba('lejos', [[0.2, 'evento', { tipo: 'dz-ve', vol: 0.2, pan: -0.8 }]], 3), cerca = await prueba('cerca', [[0.2, 'evento', { tipo: 'dz-ve', vol: 1, pan: 0.8 }]], 3);
    revisa('vol y pan hacen lejos/cerca e izquierda/derecha', lejos.pico < cerca.pico * 0.6 && lejos.lado < -0.3 && cerca.lado > 0.3, `${lejos.pico}/${cerca.pico} lado ${lejos.lado}/${cerca.lado}`);
    r = await prueba('desconocido', [[0.2, 'evento', { tipo: 'animal' }], [0.2, 'evento', { tipo: 'animal', cual: 'constructor' }], [0.3, 'evento', { tipo: 'nada' }], [0.3, 'evento', { tipo: 'animal', cual: 'pug', vol: NaN, pan: 'x' }], [0.4, 'voz', 'nadie'], [0.4, 'latido', null], [0.4, 'ambiente', { lugar: 'luna' }], [0.5, 'musica', 'nada'], [1, 'evento', { tipo: 'dinero' }]], 2);
    revisa('lo desconocido no rompe nada', r.pico > 0.03, texto(r));
    // 6. 200 eventos en 14 s y a esperar: todo lo que arrancó tiene que terminar.
    const solita = await prueba('sin-eventos', [], 24); // la música, el viento y el agua siempre tienen fuentes corriendo
    r = await prueba('monton', Array.from({ length: 200 }, (_, i) => [0.2 + i * 0.07, 'evento', { ...todo[i % todo.length], pan: 0.3 }]), 24);
    revisa('200 eventos no dejan nodos sonando', r.vivos <= solita.vivos + 6 && r.salidas > 150 && r.salidas === r.sueltas, `fuentes vivas ${r.vivos} (sin eventos: ${solita.vivos}), de ${r.arranques} que arrancaron; salidas ${r.salidas}, sueltas ${r.sueltas}`);
    // El peor momento de verdad: persecución a todo volumen, corazón, pasos y grito juntos.
    r = await prueba('caza', [[0.07, 'musica', 'persecucion'], [0.07, 'latido', 1], [0.5, 'evento', { tipo: 'dz-ve' }], [2.3, 'evento', { tipo: 'dz-grito' }], [6.1, 'evento', { tipo: 'dz-grito', pan: 0.4 }], [9, 'evento', { tipo: 'dz-atrapa' }], ...Array.from({ length: 26 }, (_, i) => [0.6 + i * 0.32, 'evento', { tipo: 'dz-paso' }]), ...Array.from({ length: 40 }, (_, i) => [0.6 + i * 0.21, 'evento', { tipo: 'paso', suelo: 'tierra' }])], 12, { musica: 1, efectos: 1 });
    revisa('la persecución completa no satura ni con todo al máximo', r.pico < 1 && !r.malo, texto(r));
    r = await prueba('dinero-racha', Array.from({ length: 8 }, (_, i) => [0.2 + i * 0.21, 'evento', { tipo: 'dinero' }]), 3);
    revisa('racha de galletas', r.pico > 0.04 && r.pico <= techo, texto(r));
  }
} finally { await nav.close(); }
console.log(fallas.length ? `FALLÓ: ${fallas.join(' | ')}` : 'todo bien');
process.exit(fallas.length ? 1 : 0);
