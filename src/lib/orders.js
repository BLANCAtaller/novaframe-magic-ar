import { extrasRows } from '@/config/acabados';
import { sizeLabel } from '@/data/catalog';
import { detailLines, orderTotal } from './cart';

/**
 * Guarda una copia del pedido en Firestore sin detener la venta: el pedido de
 * verdad es el mensaje de WhatsApp. Firebase se descarga solo aquí para no
 * cargar 200 kB en quien apenas está viendo cuadros.
 * Devuelve true si se guardó.
 */
export async function saveOrder({ lines, customer, folio }) {
  if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY) return false;
  try {
    const [{ db }, { addDoc, collection, serverTimestamp }] = await Promise.all([
      import('./firebase'),
      import('firebase/firestore'),
    ]);
    // Mismos campos que ya lee el panel /admin/orders.
    await addDoc(collection(db, 'orders'), {
      folio,
      clientName: customer.name.trim(),
      clientPhone: customer.phone.trim(),
      zone: customer.zone?.trim() || 'No especificada',
      delivery: customer.delivery,
      notes: customer.notes?.trim() || '',
      items: detailLines(lines).map((l) => ({
        name: l.piece.name, size: [sizeLabel(l.piece, l.size), ...extrasRows(l).map((row) => row.text)].join(' + '), quantity: l.quantity, price: l.total, imageUrl: l.piece.thumb ?? '',
      })),
      totalInvestment: orderTotal(lines, customer.delivery),
      createdAt: serverTimestamp(),
      status: 'PENDING_VALIDATION',
    });
    return true;
  } catch (error) {
    console.error('El pedido no se guardó en la base; sigue por WhatsApp.', error);
    return false;
  }
}
