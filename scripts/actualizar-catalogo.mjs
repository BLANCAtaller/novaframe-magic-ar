/**
 * Pasa a la tienda los datos públicos que exporta el taller de Jesus.
 *   node scripts/actualizar-catalogo.mjs /mnt/project-files/catalogo-publico/catalogo.json
 *
 * El repositorio es público: solo pasan los campos de la lista. Si llega otro
 * (costo, margen, cliente...) se detiene, en vez de quitarlo en silencio, para
 * que la exportación se corrija en su origen.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ROOT_FIELDS = ['schema', 'updated', 'prices', 'pieces'];
const PIECE_FIELDS = ['slug', 'name', 'size', 'units'];

const isWhole = (n, min) => Number.isInteger(n) && n >= min;

/** Devuelve la lista de problemas; vacía si se puede usar. */
export function problemsOf(data) {
  if (!data || typeof data !== 'object' || data.schema !== 1) return ['schema debe ser 1'];
  const problems = [];
  const extra = (object, allowed, where) => Object.keys(object).filter((key) => !allowed.includes(key))
    .forEach((key) => problems.push(`${where}: el campo "${key}" no es público`));

  extra(data, ROOT_FIELDS, 'exportación');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.updated ?? '')) problems.push('updated debe ser AAAA-MM-DD');
  const prices = Object.entries(data.prices ?? {});
  if (!prices.length) problems.push('faltan precios');
  for (const [size, price] of prices) {
    if (!/^\d{2,3}x\d{2,3}cm$/.test(size) || !isWhole(price, 1)) problems.push(`precio no válido: ${size} = ${price}`);
  }
  if (!Array.isArray(data.pieces) || !data.pieces.length) return [...problems, 'faltan piezas'];
  const seen = new Set();
  for (const piece of data.pieces) {
    const where = piece?.slug ?? 'pieza sin slug';
    extra(piece ?? {}, PIECE_FIELDS, where);
    if (!/^[a-z0-9-]+$/.test(piece?.slug ?? '') || seen.has(piece.slug)) problems.push(`${where}: slug no válido o repetido`);
    if (typeof piece?.name !== 'string' || !piece.name.trim()) problems.push(`${where}: falta el nombre`);
    if (!Object.hasOwn(data.prices ?? {}, piece?.size)) problems.push(`${where}: la medida ${piece?.size} no está en la lista de precios`);
    if (!isWhole(piece?.units, 0)) problems.push(`${where}: units debe ser 0 o más`);
    seen.add(piece?.slug);
  }
  return problems;
}

/** De la medida más chica a la más grande: la tienda las muestra en el orden del archivo. */
export function byArea(prices) {
  const area = (size) => size.match(/\d+/g).map(Number).reduce((a, b) => a * b);
  return Object.fromEntries(Object.entries(prices).sort(([a], [b]) => area(a) - area(b)));
}

export const moduleOf = (data) => `/** Generado por scripts/actualizar-catalogo.mjs. No editar a mano: el siguiente cambio lo pisa. */
export const PUBLIC_CATALOG = ${JSON.stringify(data, null, 2)};
`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const data = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  const problems = problemsOf(data);
  if (problems.length) {
    console.error(`No se actualizó nada:\n- ${problems.join('\n- ')}`);
    process.exit(1);
  }
  writeFileSync(new URL('../src/data/catalogo-publico.js', import.meta.url), moduleOf({ ...data, prices: byArea(data.prices) }));
  console.log(`${data.pieces.length} piezas y ${Object.keys(data.prices).length} precios actualizados.`);
}
