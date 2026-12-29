import { DEPOSIT_SIZES } from '../config/store.js';
import { detailLines, sanitizeLines } from './cart.js';
import { toWhatsAppNumber } from './phone.js';

/** Lógica del pedido sin pantalla, para poder probarla sola (tests/pedido.test.mjs). */

export const CUSTOMER_KEY = 'novaframe_datos';
export const ORDER_KEY = 'novaframe_pedido';

// Colonia y ciudad se guardan aparte: si el cliente cambia de opción, su colonia
// no termina escrita como ciudad de envío.
export const EMPTY_CUSTOMER = { name: '', phone: '', delivery: 'home', colonia: '', ciudad: '', notes: '' };
export const LIMITS = { name: 80, phone: 24, colonia: 80, ciudad: 80, notes: 300 };

/** Los 10 dígitos del teléfono, o null si no es un número mexicano completo. */
export function phoneDigits(phone) {
  const text = String(phone ?? '').trim();
  if (!/^[+\d\s().-]+$/.test(text)) return null;
  const full = toWhatsAppNumber(text);
  return /^52[1-9]\d{9}$/.test(full) ? full.slice(2) : null;
}

export const formatPhone = (digits) => digits.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');

export const zoneField = (customer) => (customer.delivery === 'shipping' ? 'ciudad' : 'colonia');

/** Errores por campo, en el orden en que aparecen en pantalla. Vacío = se puede enviar. */
export function validateCustomer(customer) {
  const errors = {};
  if (customer.name.trim().length < 2) errors.name = 'name';
  if (!customer.phone.trim()) errors.phone = 'phone-empty';
  else if (!phoneDigits(customer.phone)) errors.phone = 'phone-invalid';
  const zone = zoneField(customer);
  if (customer[zone].trim().length < 2) errors[zone] = zone;
  return errors;
}

/** Lo que esperan orderMessage() y saveOrder(). */
export function toOrderCustomer(customer) {
  return {
    name: customer.name.trim().replace(/\s+/g, ' '),
    phone: formatPhone(phoneDigits(customer.phone) ?? customer.phone.trim()),
    delivery: customer.delivery,
    zone: customer[zoneField(customer)].trim().replace(/\s+/g, ' '),
    notes: customer.notes.trim(),
  };
}

function parse(raw) {
  try {
    const value = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

/** Datos guardados en el teléfono; si vienen dañados o incompletos, se rescata lo que sirva. */
export function parseCustomer(raw) {
  const saved = parse(raw) ?? {};
  const customer = { ...EMPTY_CUSTOMER };
  for (const [field, max] of Object.entries(LIMITS)) {
    if (typeof saved[field] === 'string') customer[field] = saved[field].slice(0, max);
  }
  if (saved.delivery === 'shipping') customer.delivery = 'shipping';
  return customer;
}

/** Mismo contenido, misma firma: así reabrir WhatsApp conserva el folio y cambiar algo da otro. */
export const orderSignature = (lines, orderCustomer) => JSON.stringify([
  sanitizeLines(lines).map((l) => [l.slug, l.size, l.quantity]),
  ['name', 'phone', 'delivery', 'zone', 'notes'].map((k) => orderCustomer[k]),
]);

export const sameLines = (a, b) => {
  const key = (lines) => sanitizeLines(lines).map((l) => `${l.slug}|${l.size}|${l.quantity}`).sort().join();
  return key(a) === key(b);
};

/** Pedido que ya se abrió en WhatsApp y falta que el cliente diga que lo envió. */
export function parseOrder(raw) {
  const saved = parse(raw);
  if (!saved || !/^NF-[A-Z0-9]+$/.test(saved.folio)) return null;
  const c = saved.customer;
  if (!c || !['name', 'phone', 'delivery', 'zone', 'notes'].every((k) => typeof c[k] === 'string')) return null;
  const lines = sanitizeLines(saved.lines);
  if (!lines.length) return null;
  return { folio: saved.folio, lines, customer: c, saved: saved.saved === 'failed' ? 'failed' : 'sent' };
}

/** 50% solo de las piezas grandes, que son las que lo piden en la lista de precios. */
export const depositAmount = (lines) => detailLines(lines)
  .filter((l) => DEPOSIT_SIZES.includes(l.size))
  .reduce((sum, l) => sum + l.total, 0) / 2;

export function whatsappUrl(number, text) {
  // Un emoji cortado a la mitad hace fallar encodeURIComponent; se repara antes.
  const safe = text.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '');
  return `https://wa.me/${number}?text=${encodeURIComponent(safe)}`;
}
