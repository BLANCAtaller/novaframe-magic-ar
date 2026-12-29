import { db } from './firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { NOVAFRAME_WHATSAPP } from './phone';

const CALLMEBOT_KEY = process.env.NEXT_PUBLIC_CALLMEBOT_APIKEY || "";

const sendAdminWhatsAppNotification = async (message) => {
  if (!CALLMEBOT_KEY || CALLMEBOT_KEY === "PENDIENTE_CONFIGURAR") return;
  try {
    const encoded = encodeURIComponent(message);
    await fetch(`https://api.callmebot.com/whatsapp.php?phone=${NOVAFRAME_WHATSAPP}&text=${encoded}&apikey=${CALLMEBOT_KEY}`);
  } catch {
    // Non-critical
  }
};

export const saveOrderToDb = async (artifacts, userData, total) => {
  try {
    const orderRef = await addDoc(collection(db, "orders"), {
      clientName: userData.name,
      clientPhone: userData.phone,
      zone: userData.zone || 'No especificada',
      items: artifacts,
      totalInvestment: total,
      createdAt: serverTimestamp(),
      status: 'PENDING_VALIDATION'
    });

    const itemList = artifacts
      .map((a, i) => `${i + 1}. ${a.name} (${a.size}) - $${a.price}`)
      .join('\n');

    const notifMsg = [
      'NUEVA ORDEN NOVAFRAME',
      '',
      `Cliente: ${userData.name}`,
      `Telefono: ${userData.phone}`,
      `Zona: ${userData.zone || 'No especificada'}`,
      '',
      'Pedido:',
      itemList,
      '',
      `Total: $${total}`,
      `ID: ${orderRef.id}`
    ].join('\n');

    sendAdminWhatsAppNotification(notifMsg);
    return orderRef.id;
  } catch (error) {
    throw error;
  }
};

export const generateWhatsAppLink = (artifacts, userData, total, orderId = null) => {
  const BASE_URL = window.location.origin;
  let message = '*NUEVA SOLICITUD - NOVAFRAME*\n\n';
  message += `*CLIENTE:* ${userData.name.toUpperCase()}\n`;
  message += `*TELEFONO:* ${userData.phone}\n`;
  if (orderId) {
    message += `*ORDEN:* ${BASE_URL}/admin/orders?id=${orderId}\n`;
  }
  message += '\n----------------------------------\n';
  message += '*DETALLE DEL PEDIDO:*\n\n';
  artifacts.forEach((art, index) => {
    message += `${index + 1}. *${art.name.toUpperCase()}*\n`;
    message += `   - Protocolo: ${art.size}\n`;
    message += `   - Material: ${art.finish}\n`;
    message += `   - Variante: ${art.variant?.toUpperCase() || 'Unica'} ${art.subVariant ? '(VERSION ' + art.subVariant + ')' : ''}\n`;
    message += `   - Inversion: $${art.price}\n\n`;
  });
  message += '----------------------------------\n';
  message += `*INVERSION TOTAL: $${total}*\n\n`;
  message += '_Mensaje automatico de NovaFrame._';
  return `https://wa.me/${NOVAFRAME_WHATSAPP}?text=${encodeURIComponent(message)}`;
};
