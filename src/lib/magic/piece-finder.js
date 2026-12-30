// Encuentra los cuadros en la imagen de la cámara. Es la mitad de MindAR que se conserva: reconocer
// cuál obra es y más o menos dónde está. De seguirla se encarga plane-tracker.
import { Compiler, Controller } from "mind-ar/dist/mindar-image.prod.js";
import { focalLength } from "./magic-rules";
import { poseFromMindAR } from "./plane-tracker";

// MindAR busca en cuadritos de 256 x 256.
const CROP = 256;
// Sus coordenadas van en un cuadrado imaginario de este lado, con la cámara al centro: así sirve igual
// con el teléfono parado o acostado.
const FIELD = 960;
// Con ya algo animado, buscar otros cuadros cuesta fluidez: se espera esto entre una vez y otra.
const REST_WHILE_PLAYING_MS = 450;
const REST_MS = 30;

// Dónde mirar, en turnos: [lado del recorte respecto al lado corto de la cámara, x, y]. MindAR solo veía
// un recorte pequeño a la vez, y un cuadro de cerca no cabía en ninguno: por eso tardaba hasta 4 s.
// Primero todo el ancho, que es como casi siempre se apunta; los chicos son para cuadros lejanos.
const LOOKS = [
  [1, 0.5, 0.5], [0.6, 0.5, 0.5], [1, 0.5, 0], [0.6, 0, 0.5], [1, 0.5, 0.5], [0.6, 1, 0.5],
  [1, 0.5, 1], [0.6, 0.5, 0.15], [1, 0.5, 0.5], [0.6, 0.5, 0.85], [0.36, 0.5, 0.5],
];

// `getSearch()` devuelve { view, wanted, isPlaying } o null si ahora no hay nada que buscar; `wanted` son los
// números de los cuadros que faltan. `onFound(número, posición, imagen, hora)` avisa cada hallazgo.
export function createPieceFinder({ targets, getSearch, onFound }) {
  const controller = new Controller({ inputWidth: FIELD, inputHeight: FIELD });
  const list = new Compiler().importData(targets);
  const field = focalLength(FIELD, FIELD);
  // Se prepara solo el que reconoce. El seguimiento de MindAR ya no se usa y ocupaba memoria de video.
  controller.worker.postMessage({
    type: "setup",
    inputWidth: FIELD,
    inputHeight: FIELD,
    projectionTransform: [[field, 0, FIELD / 2], [0, field, FIELD / 2], [0, 0, 1]],
    debugMode: false,
    matchingDataList: list.map(({ matchingData }) => matchingData),
  });
  const loader = new controller.inputLoader.constructor(CROP, CROP);
  const { detector } = controller.cropDetector;
  const crop = document.createElement("canvas").getContext("2d", { alpha: false });
  Object.assign(crop.canvas, { width: CROP, height: CROP });
  // MindAR compara las medidas para saber si la cámara está acostada, y a un cuadrado siempre le da un
  // cuarto de vuelta. Se dibuja ya girado al revés, para que quede derecho.
  crop.setTransform(0, -1, 1, 0, 0, CROP);

  let isDisposed = false;
  let turn = 0;

  async function look({ view, wanted }) {
    const { canvas } = view;
    const [size, atX, atY] = LOOKS[turn++ % LOOKS.length];
    const side = Math.min(canvas.width, canvas.height) * size;
    const [left, top] = [(canvas.width - side) * atX, (canvas.height - side) * atY];
    crop.drawImage(canvas, left, top, side, side, 0, 0, CROP, CROP);
    const { frame, time } = view.keepFrame();

    const input = loader.loadInput(crop.canvas);
    const { featurePoints } = detector.detect(input);
    input.dispose();

    const scale = FIELD / Math.max(canvas.width, canvas.height);
    const place = (value, start, total) => ((value * side) / CROP + start - total / 2) * scale + FIELD / 2;
    for (const point of featurePoints) {
      point.x = place(point.x, left, canvas.width);
      point.y = place(point.y, top, canvas.height);
      point.scale *= (side / CROP) * scale;
    }
    const { targetIndex, modelViewTransform } = await controller._workerMatch(featurePoints, wanted);
    if (isDisposed || targetIndex === -1 || !modelViewTransform) return;
    const [width, height] = [list[targetIndex].targetImage.width, list[targetIndex].targetImage.height];
    // MindAR cuenta los pixeles desde la esquina de su cuadrado y esta posición, desde el centro.
    onFound(targetIndex, (focal) => poseFromMindAR(modelViewTransform, width, height, field, focal), frame, time);
  }

  async function run() {
    while (!isDisposed) {
      const search = getSearch();
      if (search) await look(search);
      const rest = !search || search.isPlaying ? REST_WHILE_PLAYING_MS : REST_MS;
      await new Promise((resolve) => setTimeout(resolve, search ? rest : 100));
    }
  }

  return {
    // La primera búsqueda prepara la tarjeta gráfica y tarda: se hace antes de decir que ya está listo.
    warmUp: (view) => look({ view, wanted: list.map((_, i) => i) }),
    run,
    dispose() {
      isDisposed = true;
      controller.dispose();
    },
  };
}
