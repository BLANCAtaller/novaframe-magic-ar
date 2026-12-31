/**
 * Corre solo después de `npm run build` y toca únicamente `out/`, que se vuelve a crear
 * en cada compilación. El repositorio guarda imágenes de piezas con personajes o marcas,
 * que en su mayoría Jesus vende solo en persona: aunque nadie las enlace, todo lo que esté en
 * `public/` queda abierto en la web. Aquí se sacan de lo que se publica.
 */
import { readdirSync, rmSync, existsSync } from 'node:fs';
import { PAUSED_PIECES } from '../src/config/store.js';
import { PIECES } from '../src/data/catalog.js';

const OUT = new URL('../out/images/', import.meta.url);
const slugs = PIECES.map((piece) => piece.slug);
const rules = {
  // Fotos viejas de la pieza armada: solo las que la tienda todavía enseña.
  stock: (file) => PIECES.some((piece) => piece.photo?.endsWith(`/${file}`)),
  obras: (file) => slugs.includes(file.replace(/(-600)?\.webp$/, '')),
  animadas: (file) => slugs.includes(file.replace('.webp', '')),
  camara: (file) => !PAUSED_PIECES.includes(file.replace('.webp', '')),
  compartir: (file) => file.startsWith('tu-foto') || slugs.includes(file.replace('.jpg', '')),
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

/** Lo que no es de la tienda. La cámara se publica en su propia dirección (proyecto
 *  novaframe-magic-ar) y aquí `vercel.json` manda /magic/ a la página que la explica. */
const NOT_STORE = [
  'magic', 'ar', 'alice.mind', 'images/products',
  'compile', 'api', 'admin/ar-preview',
  'videos', 'mockups', 'dark_plant_art.png', 'images/gallery', 'images/upload', 'images/metadata.json',
  'images/whatsapp_qr.webp', 'images/whatsapp_qr_thumb.webp', 'images/whatsapp_qr_functional.webp', 'images/whatsapp_qr_functional_thumb.webp',
  'file.svg', 'globe.svg', 'next.svg', 'vercel.svg', 'window.svg',
];
for (const path of NOT_STORE) {
  const target = new URL(`../${path}`, OUT);
  if (!existsSync(target)) continue;
  rmSync(target, { recursive: true });
  removed += 1;
}
console.log(`Salida lista: ${removed} archivos o carpetas que no van en la web se quedaron fuera.`);
