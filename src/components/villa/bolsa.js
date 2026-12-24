/**
 * La bolsa de Matías: galletas (el dinero del juego), ropa comprada y puesta, y
 * estrellas del minijuego. Todo queda en localStorage (`villapug.bolsa.v1`).
 *
 * Reglas puras y sin dibujo. Quien cambie algo lo guarda aquí mismo, así la
 * tienda, el pueblo y el combate siempre leen lo mismo.
 */

const CLAVE_BOLSA = 'villapug.bolsa.v1';
const bolsaVacia = () => ({ galletas: 0, compras: [], puesto: { matias: {}, gio: {} }, niveles: {}, regalo: false });

let bolsaViva = null;
const oyentesBolsa = new Set();

export function leerBolsa() {
  if (bolsaViva) return bolsaViva;
  const b = bolsaVacia();
  try {
    const d = JSON.parse(window.localStorage.getItem(CLAVE_BOLSA) || 'null');
    if (d && typeof d === 'object') {
      if (Number.isFinite(d.galletas)) b.galletas = Math.max(0, Math.floor(d.galletas));
      if (Array.isArray(d.compras)) b.compras = d.compras.filter((c) => typeof c === 'string');
      for (const q of ['matias', 'gio']) if (d.puesto?.[q] && typeof d.puesto[q] === 'object') b.puesto[q] = { ...d.puesto[q] };
      if (d.niveles && typeof d.niveles === 'object') b.niveles = { ...d.niveles };
      b.regalo = !!d.regalo;
    }
  } catch { /* sin almacenamiento */ }
  bolsaViva = b;
  return b;
}
export function guardarBolsa() {
  try { window.localStorage.setItem(CLAVE_BOLSA, JSON.stringify(leerBolsa())); } catch { /* sin almacenamiento */ }
  for (const f of oyentesBolsa) f(bolsaViva);
}
/** Avisa cada vez que cambia la bolsa. Devuelve cómo dejar de escuchar. */
export function alCambiarBolsa(f) { oyentesBolsa.add(f); return () => oyentesBolsa.delete(f); }
/** Solo pruebas: vuelve a leer del almacenamiento. */
export function olvidarBolsa() { bolsaViva = null; }

/** Suma (o quita) galletas; nunca baja de cero. Devuelve cuánto cambió de verdad. */
export function moverGalletas(n) {
  const b = leerBolsa(), antes = b.galletas;
  b.galletas = Math.max(0, antes + Math.round(n));
  if (b.galletas !== antes) guardarBolsa();
  return b.galletas - antes;
}
export function yaComprado(clave) { return leerBolsa().compras.includes(clave); }
/** Compra una prenda si alcanza. */
export function comprarPrenda(clave, precio) {
  const b = leerBolsa();
  if (b.compras.includes(clave) || b.galletas < precio) return false;
  b.galletas -= precio;
  b.compras.push(clave);
  guardarBolsa();
  return true;
}
/** Pone una prenda en su hueco; `null` deja lo de siempre. */
export function ponerPrenda(quien, hueco, clave) {
  const p = leerBolsa().puesto[quien];
  if (clave === null) delete p[hueco]; else p[hueco] = clave;
  guardarBolsa();
}
/** Guarda las estrellas de un nivel del minijuego si mejoran. Devuelve las que ya tenía. */
export function anotarNivel(n, estrellas) {
  const b = leerBolsa(), antes = b.niveles[n] || 0;
  if (estrellas > antes) { b.niveles[n] = estrellas; guardarBolsa(); }
  return antes;
}
