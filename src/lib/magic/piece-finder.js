// Encuentra los cuadros en la imagen de la cámara: cuáles son y dónde están. De seguirlos se encarga
// plane-tracker. El trabajo pesado lo hace finder-worker en otro hilo; aquí solo se le mandan imágenes.
import { chooseLook, drawLook } from "./look";

// Descanso entre búsquedas, según lo que tardó la anterior: un procesador que nunca descansa calienta el
// teléfono y termina frenando todo. Con algo ya animado se busca con menos prisa.
const REST_MS = 20;
const REST_SHARE_WHILE_PLAYING = 0.8;
const IDLE_MS = 150;

// `getSearch()` devuelve { view, wanted, focal, isPlaying }, o null si ahora no hay nada que buscar; `wanted`
// son los números de los cuadros que faltan. `onFound(número, posición, hora)` avisa cada hallazgo, con la
// hora de la imagen donde se vio.
export function createPieceFinder({ pieces, getSearch, onFound }) {
  const worker = new Worker(new URL("./finder-worker.js", import.meta.url));
  let canDraw = false;
  let context = null;
  let isDisposed = false;
  let turn = 0;
  let lastCost = 0;

  const ask = (message, transfer = []) => new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => resolve(data);
    worker.onerror = (event) => reject(new Error(`Falló la búsqueda de cuadros: ${event.message}`));
    worker.postMessage(message, transfer);
  });

  async function look({ view, wanted, focal }) {
    const { time } = view;
    // Copias: mientras se busca, la cámara ya va en la siguiente imagen.
    const small = { ...view.gray, data: view.gray.data.slice() };
    const message = { small, wanted, focal, trackingScale: view.scale };
    const { canvas } = view;
    if (canDraw) {
      message.image = await createImageBitmap(canvas);
    } else {
      // Safari anterior a 16.4 no dibuja en otro hilo.
      context ??= document.createElement("canvas").getContext("2d", { alpha: false, willReadFrequently: true });
      message.look = { turn, width: canvas.width, height: canvas.height };
      message.pixels = drawLook(context, canvas, chooseLook(turn++, canvas.width, canvas.height));
    }
    const transfer = [small.data.buffer, message.image ?? message.pixels.data.buffer];
    const { found, cost } = await ask(message, transfer);
    lastCost = cost;
    if (isDisposed) return;
    for (const { index, pose } of found) onFound(index, pose, time);
  }

  async function run() {
    while (!isDisposed) {
      const search = getSearch();
      if (search) await look(search);
      const rest = !search ? IDLE_MS : search.isPlaying ? lastCost * REST_SHARE_WHILE_PLAYING : REST_MS;
      await new Promise((resolve) => setTimeout(resolve, rest));
    }
  }

  return {
    async prepare() {
      ({ canDraw } = await ask({ pieces }));
    },
    run,
    // Milisegundos de la última búsqueda, para las mediciones.
    get cost() { return lastCost; },
    dispose() {
      isDisposed = true;
      worker.terminate();
    },
  };
}
