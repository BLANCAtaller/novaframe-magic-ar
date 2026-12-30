/** Imagen que sale al compartir un enlace de la tienda. En JPG y apaisada: es lo que WhatsApp y Facebook recortan mejor. */
export const SHARE_IMAGE = {
  url: '/images/branding/compartir.jpg',
  width: 1200,
  height: 630,
  alt: 'Tres cuadros de NovaFrame junto al logo del cubo',
};

/**
 * Datos para compartir una página. Van completos porque Next no combina `openGraph` con el del
 * layout: lo reemplaza, y una página que omite la imagen se comparte sin ella.
 */
export function shareData({ title, description, url, image = SHARE_IMAGE }) {
  return {
    openGraph: { type: 'website', locale: 'es_MX', siteName: 'NovaFrame', title, description, url, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}
