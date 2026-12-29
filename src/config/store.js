/**
 * Decisiones de venta en un solo lugar.
 *
 * Todo lo marcado PROVISIONAL lo eligió Claude para la vista previa y falta que
 * Jesus lo confirme. Se cambia aquí y se refleja en toda la página.
 */
export const SITE_URL = 'https://novaframe-one.vercel.app';

/** Piezas ya impresas que se muestran en línea. Las que llevan personajes o marcas
 *  registradas se venden solo en el bazar o en persona (Jesus, 28-dic-2026). */
export const VISIBLE_STOCK = [
  'astronauta-wormhole',
  'geisha-pop-art',
  'astronauta-espacial',
  'astronauta-nubes-rosas',
  'city-reflection',
  'estatua-bubblegum',
];

/** PROVISIONAL: qué se promete de entrega. No agregar plazos que no estén confirmados. */
export const DELIVERY = {
  pickupCity: 'Chihuahua',
  home: {
    id: 'home',
    es: { title: 'A domicilio en Chihuahua', note: 'Gratis dentro de la ciudad' },
    en: { title: 'Home delivery in Chihuahua', note: 'Free within the city' },
  },
  shipping: {
    id: 'shipping',
    es: { title: 'Envío a otra ciudad', note: 'Te cotizamos el envío por WhatsApp' },
    en: { title: 'Shipping to another city', note: 'We quote shipping over WhatsApp' },
  },
};

/** Lista de Precios de Notion (la oficial). No cambiar sin el sí de Jesus. */
export const PRICE_LIST = {
  '30x36cm': 299,
  '30x40cm': 350,
  '34x56cm': 399,
  '42x52cm': 420,
  '40x60cm': 450,
  '50x50cm': 450,
  '53x56cm': 499,
  '42x82cm': 549,
  '50x70cm': 560,
  '50x80cm': 599,
  '60x80cm': 690,
  '60x90cm': 750,
  '70x90cm': 849,
  '80x100cm': 1050,
  '90x120cm': 1490,
  '100x140cm': 1790,
};

/** Desde esta medida se pide 50% de anticipo, según la misma lista. */
export const DEPOSIT_SIZES = ['90x120cm', '100x140cm'];

/** Experiencia de cámara que ya se probó en teléfono con los cuadros reales.
 *  Abre solo Matías: el QR general `/magic/` también reconoce Alicia, que no se vende en línea. */
export const AR_PATH = '/magic/matias-bubble-bath/';
