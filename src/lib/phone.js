/**
 * Deja un teléfono mexicano como lo espera wa.me: 52 + 10 dígitos.
 *
 * Sin el 52, WhatsApp abre un número que no existe y el mensaje se pierde.
 * Se corrige aquí, y no solo en la constante, porque el número también puede
 * venir de una variable de Vercel o de lo que escriba el cliente.
 */
export function toWhatsAppNumber(phone) {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (digits.length === 10) return `52${digits}`;
  // El formato viejo 52 + 1 + 10 dígitos ya no se usa en México.
  if (digits.length === 13 && digits.startsWith('521')) return `52${digits.slice(3)}`;
  return digits;
}

export const NOVAFRAME_WHATSAPP = toWhatsAppNumber(process.env.NEXT_PUBLIC_ADMIN_PHONE || '526321059822');
