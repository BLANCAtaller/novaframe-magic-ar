import { findPiece, isReady, needsCheck, priceOf, sizeLabel } from '../data/catalog.js';
import { cleanExtras, extrasRows, finishPrice, hasExtras, isFinishQuoted } from '../config/acabados.js';
import { piecesIn } from '../config/foto-arte.js';
import { GAMES, discountOf } from '../data/colecciones.js';
import { DELIVERY, DEPOSIT_SIZES, SHIPPING } from '../config/store.js';

/** Un renglón del carrito solo guarda qué pieza, qué medida y cuántas.
 *  Nombre y precio se leen siempre del catálogo, así un carrito viejo
 *  guardado en el teléfono no puede cobrar un precio anterior.
 *
 *  El marco, la luz, el regalo y lo que se le hizo a la foto forman parte de la clave: la misma foto con y sin marco son dos
 *  renglones. En una pieza única no, porque solo hay una y cambiarle el marco no la duplica. */
export function lineKey({ slug, size, landscape, ...extras }) {
  const base = `${slug}|${size}${landscape ? '|h' : ''}`;
  const piece = findPiece(slug);
  if (!hasExtras(extras) || (piece && isReady(piece, size))) return base;
  return `${base}|${extrasKey(extras)}`;
}

/** Los acabados en texto, siempre en el mismo orden, para poder compararlos. */
export const extrasKey = ({ frame, light, gift, style, panels, photo }) => JSON.stringify([
  frame ?? '', light ?? '', ...['photos', 'names', 'date', 'song', 'video'].map((k) => gift?.[k] ?? ''),
  ...(style || panels || photo ? [style ?? '', panels ?? '', photo ?? ''] : []),
]);

export function sanitizeLines(raw) {
  if (!Array.isArray(raw)) return [];
  const byKey = new Map();
  for (const line of raw) {
    const piece = findPiece(line?.slug);
    if (!piece || priceOf(piece, line.size) == null) continue;
    const quantity = Math.floor(Number(line.quantity));
    if (!(quantity >= 1)) continue;
    const clean = { slug: piece.slug, size: line.size, quantity, ...cleanExtras(line, piece.type === 'custom') };
    // Solo la foto del cliente puede ir acostada; en las obras lo decide el catálogo.
    if (piece.type === 'custom' && line.landscape) clean.landscape = true;
    const previous = byKey.get(lineKey(clean))?.quantity ?? 0;
    clean.quantity = isReady(piece, line.size) ? 1 : Math.min(previous + quantity, 20);
    byKey.set(lineKey(clean), clean);
  }
  return [...byKey.values()];
}

export function addLine(lines, line) {
  return sanitizeLines([...lines, { quantity: 1, ...line }]);
}

export function detailLines(lines) {
  return sanitizeLines(lines).map((line) => {
    const base = findPiece(line.slug);
    const piece = line.landscape ? { ...base, landscape: true } : base;
    const printPrice = priceOf(piece, line.size);
    const pieces = piecesIn(line);
    const unitPrice = (printPrice + finishPrice(line)) * pieces;
    // `units`: cuadros que se imprimen. Con la foto partida son más que las unidades del renglón.
    return { ...line, units: line.quantity * pieces, key: lineKey(line), piece, ready: isReady(piece, line.size), printPrice, unitPrice, total: unitPrice * line.quantity };
  });
}

/** Juegos completos que hay en el carrito y lo que descuentan. Cada juego toma una de cada obra; si de una
 *  hay varias medidas, cuenta la de mayor precio. Marco, luz y regalo no entran: se usa `printPrice`. */
export function gameDiscounts(lines) {
  const details = detailLines(lines);
  return GAMES.flatMap((game) => {
    const units = game.pieces.map((piece) => details
      .filter((l) => l.slug === piece.slug)
      .flatMap((l) => Array(l.quantity).fill(l.printPrice))
      .sort((a, b) => b - a));
    const sets = Math.min(...units.map((prices) => prices.length));
    if (!sets) return [];
    const amount = units.flatMap((prices) => prices.slice(0, sets)).reduce((sum, price) => sum + discountOf(price), 0);
    return amount ? [{ id: game.id, name: game.name, sets, amount }] : [];
  });
}

/** Lo que suman las obras antes del descuento. */
export const piecesTotal = (lines) => detailLines(lines).reduce((sum, l) => sum + l.total, 0);
export const cartTotal = (lines) => piecesTotal(lines) - gameDiscounts(lines).reduce((sum, d) => sum + d.amount, 0);
/** Hay algo que Jesus tiene que cotizar aparte: el total que se ve todavía no lo incluye. */
export const needsQuote = (lines) => sanitizeLines(lines).some((l) => Boolean(l.gift) || isFinishQuoted(l));
export const cartCount = (lines) => sanitizeLines(lines).reduce((sum, l) => sum + l.quantity * piecesIn(l), 0);

/** Lo que cuesta mandar el pedido; 0 si se entrega en la ciudad o la compra ya lo cubre. */
export const shippingCost = (lines, delivery) => (
  delivery === 'shipping' && cartTotal(lines) <= SHIPPING.freeOver ? cartCount(lines) * SHIPPING.perPiece : 0
);
export const orderTotal = (lines, delivery) => cartTotal(lines) + shippingCost(lines, delivery);

export const needsDeposit = (lines) => lines.some((l) => DEPOSIT_SIZES.includes(l.size));

/** 50% solo de las piezas grandes, que son las que lo piden en la lista de precios. */
export const depositAmount = (lines) => detailLines(lines)
  .filter((l) => DEPOSIT_SIZES.includes(l.size))
  .reduce((sum, l) => sum + l.total, 0) / 2;

const money = (n) => `$${new Intl.NumberFormat('es-MX').format(n)}`;

/** Cómo se consigue cada renglón, para que Jesus sepa qué tiene que confirmar. */
function availability({ piece, size, ready }) {
  if (ready) return 'lista para entregar';
  return needsCheck(piece, size) ? 'otra medida, por confirmar' : 'sobre pedido';
}

/** Mensaje que recibe Jesus. Siempre en español y sin datos internos. */
export function orderMessage({ lines, customer, folio }) {
  const details = detailLines(lines);
  const delivery = customer.delivery === 'shipping' ? DELIVERY.shipping : DELIVERY.home;
  const shipping = shippingCost(lines, customer.delivery);
  const discounts = gameDiscounts(lines);
  const rows = details.flatMap((l, i) => [
    `${i + 1}. *${l.piece.name}*${l.quantity > 1 ? ` ×${l.quantity}` : ''}`,
    `   ${sizeLabel(l.piece, l.size)} · ${availability(l)} · ${money(l.printPrice * l.units)}`,
    ...extrasRows(l).map(({ text, price, included }) => `   + ${text}${included ? '' : price ? ` · ${money(price * l.units)}` : ' (por cotizar)'}`),
    ...(l.photo ? [`   Foto ${l.photo}`] : []),
  ]);
  return [
    `Hola, quiero hacer este pedido en NovaFrame (${folio}):`,
    '',
    ...rows,
    '',
    ...(discounts.length ? [
      `Por separado: ${money(piecesTotal(lines))}`,
      ...discounts.map((d) => `Descuento juego ${d.name}${d.sets > 1 ? ` ×${d.sets}` : ''}: -${money(d.amount)}`),
    ] : []),
    ...(customer.delivery === 'shipping' ? [`Obras: ${money(cartTotal(lines))}`, `Envío: ${shipping ? money(shipping) : 'gratis'}`] : []),
    `*Total${needsQuote(lines) ? ' sin lo que está por cotizar' : ''}: ${money(orderTotal(lines, customer.delivery))}*`,
    ...(needsDeposit(lines) ? [`Anticipo del 50% de las piezas grandes: ${money(depositAmount(lines))}`] : []),
    '',
    `Nombre: ${customer.name.trim()}`,
    `Teléfono: ${customer.phone.trim()}`,
    `Entrega: ${delivery.es.title}${customer.zone?.trim() ? ` (${customer.zone.trim()})` : ''}`,
    ...(customer.notes?.trim() ? [`Nota: ${customer.notes.trim()}`] : []),
    ...(details.some((l) => l.piece.type === 'custom') ? ['', details.some((l) => l.gift?.photos) ? 'En seguida te mando mis fotos por aquí.' : 'En seguida te mando mi foto por aquí.'] : []),
  ].join('\n');
}

export function newFolio(now = Date.now()) {
  return `NF-${now.toString(36).slice(-5).toUpperCase()}`;
}
