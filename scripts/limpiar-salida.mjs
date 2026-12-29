/**
 * Corre solo después de `npm run build` y toca únicamente `out/`, que se vuelve a crear
 * en cada compilación. El repositorio guarda imágenes de piezas con personajes o marcas,
 * que Jesus vende solo en persona: aunque nadie las enlace, todo lo que esté en
 * `public/` queda abierto en la web. Aquí se sacan de lo que se publica.
 */
import { readdirSync, rmSync, existsSync } from 'node:fs';
import { MAGIC_PIECES } from '../src/config/magic-registry.js';
import { PAUSED_PIECES } from '../src/config/store.js';
import { PIECES } from '../src/data/catalog.js';

const OUT = new URL('../out/images/', import.meta.url);
// La experiencia de cámara usa estas: quien compró el cuadro en el bazar la necesita.
const AR_PRODUCTS = MAGIC_PIECES.map((piece) => piece.artwork.split('/')[3]);

const slugs = PIECES.map((piece) => piece.slug);
const rules = {
  stock: (file) => slugs.includes(file.replace('.webp', '')),
  obras: (file) => slugs.includes(file.replace(/(-600)?\.webp$/, '')),
  products: (folder) => AR_PRODUCTS.includes(folder),
  compartir: (file) => !PAUSED_PIECES.includes(file.replace('.jpg', '')),
  gallery: () => false,
  upload: () => false,
};

let removed = 0;
for (const [folder, keep] of Object.entries(rules)) {
  const dir = new URL(`${folder}/`, OUT);
  if (!existsSync(dir)) continue;
  for (const name of readdirSync(dir)) {
    if (keep(name)) continue;
    rmSync(new URL(encodeURIComponent(name), dir), { recursive: true });
    removed += 1;
  }
}
for (const id of PAUSED_PIECES) {
  const dir = new URL(`../ar/${id}/`, OUT);
  if (!existsSync(dir)) continue;
  rmSync(dir, { recursive: true });
  removed += 1;
}
console.log(`Salida lista: ${removed} imágenes o carpetas que no van en la web se quedaron fuera.`);
