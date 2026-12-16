#!/usr/bin/env node
/**
 * Arma el HTML de un solo archivo que se publica como artifact.
 *
 *   node scripts/armar-artifact.mjs
 *   → artifact/matias-zombi.html
 *
 * Por qué existe: el artifact tenía antes su propia copia del motor y las dos
 * se desincronizaron (el artifact se quedó con animaciones viejas mientras la
 * página de Next.js avanzaba). Ahora hay un único motor y el artifact se
 * genera a partir de él.
 *
 * Piezas (en este orden, que es el de sus dependencias):
 *   artifact/cascara.html            marcado: cabecera, estilos, HUD, pantallas
 *   src/components/matias/nucleo.js  tablas, constantes y utilidades puras
 *   src/components/matias/dibujo.js  todo el pintado sobre el canvas
 *   src/components/matias/engine.js  el motor, compartido con la página de Next
 *   artifact/pegamento.js            conecta el motor a un HUD de DOM plano
 *
 * Tras ejecutarlo hay que republicar el artifact; el script solo escribe el
 * archivo.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (ruta) => readFileSync(join(RAIZ, ruta), 'utf8');

const cascara = leer('artifact/cascara.html');
if (cascara.includes('<script>')) {
  throw new Error('artifact/cascara.html debe ser solo marcado, sin <script>');
}

/**
 * Los módulos son ES modules. Dentro de un <script> clásico van todos al mismo
 * ámbito, así que `export` sobra y los `import` entre ellos también: lo que uno
 * exporta ya es visible para el siguiente. Ambos son errores de sintaxis aquí,
 * de modo que se quitan.
 *
 * Por eso ningún módulo debe re-exportar (`export { X } from './otro.js'`): al
 * quitarle el `export` quedaría `{ X } from './otro.js'`, que no es código. La
 * carcasa de React importa cada constante de su módulo de origen.
 */
const aplanar = (ruta) =>
  leer(ruta)
    .replace(/^import[\s\S]*?from\s+'[^']+';\n/gm, '')
    .replace(/^export /gm, '');

const modulos = ['nucleo', 'dibujo', 'engine']
  .map((n) => aplanar(`src/components/matias/${n}.js`))
  .join('\n');

const pegamento = leer('artifact/pegamento.js');

const cuerpo = `${modulos}\n${pegamento}`;
for (const sobra of [/^\s*import\s/m, /^\s*export\s/m]) {
  if (sobra.test(cuerpo)) {
    throw new Error(`Quedó un ${sobra} sin aplanar; revisa los módulos`);
  }
}

const salida = `${cascara}<script>
(() => {
  'use strict';

${cuerpo}
})();
</script>
`;

const destino = join(RAIZ, 'artifact/matias-zombi.html');
writeFileSync(destino, salida);
console.log(`Escrito ${destino} (${salida.length} bytes)`);
