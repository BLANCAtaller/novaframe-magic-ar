/** Abre el menú de compartir del teléfono o copia el enlace.
 *  Devuelve 'shared', 'copied', 'cancelled' o 'failed'. */
export async function shareLink(data) {
  try {
    if (navigator.share) { await navigator.share(data); return 'shared'; }
    await navigator.clipboard.writeText(data.url);
    return 'copied';
  } catch (error) {
    // Cerrar el menú de compartir también llega aquí y no es una falla.
    return error.name === 'AbortError' ? 'cancelled' : 'failed';
  }
}
