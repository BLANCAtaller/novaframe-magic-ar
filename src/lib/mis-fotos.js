/**
 * Las fotos que ya están en el carrito, listas para imprimir y para mandarse por WhatsApp.
 * Se guardan en el navegador del cliente (IndexedDB) porque abrir WhatsApp puede cerrar la
 * página; de aquí no salen si no es con su botón de compartir.
 */
const DB = 'novaframe-fotos';
const STORE = 'fotos';
const KEEP = 12;
const now = new Map(); // id → promesa de { file, mini }: sirve aunque el navegador no deje guardar

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run(mode, work) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = work(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request?.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

/** `work` es la promesa de { file, mini }: el carrito puede pedirla antes de que termine. */
export function keepPhoto(id, work) {
  const kept = work.then(async (data) => {
    if (!data?.file) { now.delete(id); return null; }
    try {
      await run('readwrite', (store) => store.put({ id, ...data, at: Date.now() }));
      const all = await run('readonly', (store) => store.getAll());
      const old = all.sort((a, b) => b.at - a.at).slice(KEEP);
      if (old.length) await run('readwrite', (store) => { old.forEach((o) => store.delete(o.id)); });
    } catch {
      // Modo privado o sin espacio: la foto sigue viva mientras no se cierre la página.
    }
    return data;
  }).catch((error) => { console.error('No se preparó la foto para mandarla.', error); now.delete(id); return null; });
  now.set(id, kept);
  return kept;
}

export async function readPhoto(id) {
  if (now.has(id)) return now.get(id);
  try { return (await run('readonly', (store) => store.get(id))) ?? null; } catch { return null; }
}

/** El pedido ya se mandó: no hay razón para seguir guardando sus fotos. */
export function forgetPhotos() {
  now.clear();
  return run('readwrite', (store) => store.clear()).catch(() => {});
}
