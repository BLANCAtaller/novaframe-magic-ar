#!/usr/bin/env node
/**
 * Retrata cada mundo abierto desde arriba para el mapa del diario.
 *   node scripts/armar-artifact.mjs --local && node scripts/hornear-mapas.mjs [aldea,hondo,costa,medianoche]
 * Escribe public/villa/mapas/<mundo>.webp. Hay que repetirlo si cambia el arte de un mundo.
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const RAIZ = join(import.meta.dirname, '..'), DESTINO = join(RAIZ, 'public/villa/mapas'), LADO = 1024;
mkdirSync(DESTINO, { recursive: true });
/** Brillo, contraste y saturación de cada mapa: impreso se ve más claro que jugado. */
const REVELADO = { aldea: 'saturate(1.12) contrast(1.04)', hondo: 'brightness(1.35) saturate(1.1)', costa: 'saturate(1.1) contrast(1.04)', medianoche: 'brightness(1.55) saturate(1.15)' };

await Promise.all((process.argv[2] || Object.keys(REVELADO).join()).split(',').map(async (clave) => {
  const nav = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const p = await nav.newPage({ viewport: { width: 320, height: 320 } });
    p.on('pageerror', (e) => { console.error(clave, 'ERROR', e.message); process.exitCode = 1; });
    await p.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.hostname !== 'villa.test') return r.abort();
      if (u.pathname === '/three.module.js') return r.fulfill({ body: readFileSync(join(RAIZ, 'node_modules/three/build/three.module.js')), contentType: 'text/javascript' });
      return u.pathname === '/' ? r.fulfill({ body: readFileSync(join(RAIZ, 'artifact/villa-pug.local.html')), contentType: 'text/html' }) : r.fulfill({ status: 404 });
    });
    await p.goto('http://villa.test/');
    await p.waitForSelector('[data-jugar]', { state: 'attached' });
    const url = await p.evaluate(async ([k, lado, filtro]) => {
      const img = new Image();
      // Se toma al doble y se encoge: orillas limpias.
      img.src = window.__villa.juego.retratarMundo(k, lado * 2);
      await img.decode();
      const h = document.createElement('canvas'); h.width = h.height = lado;
      const c = h.getContext('2d'); c.imageSmoothingQuality = 'high'; c.filter = filtro; c.drawImage(img, 0, 0, lado, lado);
      return h.toDataURL('image/webp', 0.76);
    }, [clave, LADO, REVELADO[clave]]);
    const datos = Buffer.from(url.split(',')[1], 'base64');
    writeFileSync(join(DESTINO, `${clave}.webp`), datos);
    console.log(clave, Math.round(datos.length / 1024), 'KB');
  } finally { await nav.close(); }
}));
