#!/usr/bin/env node
/**
 * Arma el HTML de un solo archivo que se publica como artifact.
 *
 *   node scripts/armar-artifact.mjs            → artifact/villa-pug.html  (three desde jsDelivr)
 *   node scripts/armar-artifact.mjs --local    → artifact/villa-pug.local.html (three servido en /three.module.js, para probar sin red)
 *
 * Un único juego: los módulos de src/components/villa/ se aplanan en un solo
 * <script type="module"> y se monta con la misma interfaz que usa Next.js.
 * Tras ejecutarlo hay que republicar el artifact; el script solo escribe.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (ruta) => readFileSync(join(RAIZ, ruta), 'utf8');
const local = process.argv.includes('--local');
const THREE_URL = local ? '/three.module.js' : 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

/** En orden de dependencias. */
const ORDEN = ['datos', 'salas', 'modelos', 'escultura', 'bolsa', 'ropa', 'personajes', 'posproceso', 'animacion', 'criaturas', 'retratos', 'plaza', 'aldea', 'tierras', 'pueblo-natura', 'pueblo-arte', 'objetos-arte', 'arte-hondo', 'arte-costa', 'arte-medianoche', 'arte-caminos', 'mapa-vista', 'bestiario', 'escenarios', 'escena', 'sonido', 'aldea-escena', 'guion', 'bestias', 'reglas-mundo', 'jefes', 'motor', 'fuentes', 'estilo', 'cine', 'arbol-vista', 'canasta', 'canasta-vista', 'boutique', 'interfaz'];

const aplanar = (n) =>
  leer(`src/components/villa/${n}.js`)
    .replace(/^import[\s\S]*?from\s+'[^']+';\n/gm, '')
    .replace(/^export \{[^}]*\};?\n/gm, '')
    .replace(/^export /gm, '');

const cuerpo = ORDEN.map(aplanar).join('\n');
for (const sobra of [/^\s*import\s/m, /^\s*export\s/m]) {
  if (sobra.test(cuerpo)) throw new Error(`Quedó un ${sobra} sin aplanar`);
}
// Al juntar todo en un ámbito, dos módulos no pueden declarar el mismo nombre.
const nombres = [...cuerpo.matchAll(/^(?:async\s+)?(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
const repetidos = nombres.filter((n, i) => nombres.indexOf(n) !== i);
if (repetidos.length) throw new Error(`Nombres repetidos entre módulos: ${[...new Set(repetidos)].join(', ')}`);

// Ilustraciones del autor, incrustadas para que el artifact no dependa de /public.
const ARTE = Object.fromEntries(['portada', 'plaza', 'canon'].map((k) => [
  k, 'data:image/webp;base64,' + readFileSync(join(RAIZ, `public/villa/${k}.webp`)).toString('base64'),
]));
// Retratos de los mundos (scripts/hornear-mapas.mjs); en la primera horneada todavía no existen.
for (const k of ['aldea', 'hondo', 'costa', 'medianoche']) {
  const ruta = join(RAIZ, `public/villa/mapas/${k}.webp`);
  if (existsSync(ruta)) ARTE[`mapa-${k}`] = 'data:image/webp;base64,' + readFileSync(ruta).toString('base64');
  else if (!local) throw new Error(`Falta ${ruta}: corre scripts/hornear-mapas.mjs`);
}

const salida = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1, user-scalable=no">
<title>Villa Pug</title>
<meta name="description" content="Matías, el Alcalde Detective, y la gatita Gio siguen el rastro de la Abuelita Mona en Villa Pug.">
<style>
  :root { color-scheme: dark; }
  html, body { margin: 0; height: 100%; overflow: hidden; background: #140c1c; overscroll-behavior: none; -webkit-text-size-adjust: 100%; }
  #juego { position: relative; height: 100svh; width: 100%; }
  #carga { position: absolute; inset: 0; display: grid; place-items: center; color: #ffc94d; font: 600 18px system-ui, sans-serif; }
</style>
</head>
<body>
<div id="juego"><div id="carga">Abriendo Villa Pug…</div></div>
<script>window.VILLA_ARTE = ${JSON.stringify(ARTE)}; window.VILLA_CLIPS = 'clips/';</script>
<script type="module">
import * as THREE from '${THREE_URL}';

${cuerpo}

document.getElementById('carga').remove();
window.__villa = montarVillaPug(document.getElementById('juego'));
</script>
</body>
</html>
`;

const destino = join(RAIZ, local ? 'artifact/villa-pug.local.html' : 'artifact/villa-pug.html');
writeFileSync(destino, salida);
console.log(`Escrito ${destino} (${(salida.length / 1024).toFixed(0)} KB)`);
