// Encuentra los cuadros en la imagen de la cámara. Es la mitad de MindAR que se conserva: reconocer
// cuál obra es y más o menos dónde está. De seguirla se encarga plane-tracker.
import { Compiler, Controller } from "mind-ar/dist/mindar-image.prod.js";
import { TRACKING_SIZE } from "./camera-view";
import { focalLength } from "./magic-rules";
import { poseFromMindAR } from "./plane-tracker";

// MindAR busca en cuadritos de 256 x 256.
const CROP = 256;
// Sus coordenadas van en un cuadrado imaginario de este lado, con la cámara al centro: así sirve igual
// con el teléfono parado o acostado.
const FIELD = 960;
// Con ya algo animado, buscar otros cuadros cuesta fluidez: se espera esto entre una vez y otra.
const REST_WHILE_PLAYING_MS = 300;
const REST_MS = 30;

// Dónde mirar, en turnos: [lado del recorte respecto al lado corto de la cámara, x, y, estirón, dirección].
// MindAR solo veía un recorte pequeño a la vez, y un cuadro de cerca no cabía en ninguno: por eso tardaba
// hasta 4 s. Primero todo el ancho, que es como casi siempre se apunta; los chicos, para cuadros lejanos.
// Los estirados son para verlo muy de lado. Con el video real de un iPhone, sin ellos no se reconoció en
// 13 de 16 imágenes; con la dirección de unos 23 grados (y su espejo), en 3. Medido, no calculado.
const [SIDE, OTHER_SIDE] = [Math.PI - 0.39, 0.39];
const LOOKS = [
  [1, 0.5, 0.5], [1.2, 0.5, 0.5, 2, SIDE], [0.6, 0.5, 0.5], [1.2, 0.5, 0.5, 2, OTHER_SIDE],
  [1, 0.5, 0], [0.6, 0, 0.5], [1, 0.5, 0.5], [1, 0.5, 0.5, 2, SIDE], [0.6, 1, 0.5],
  [1, 0.5, 0.5, 2, OTHER_SIDE], [1, 0.5, 1], [0.6, 0.5, 0.15], [1, 0.5, 0.5], [1.2, 0.5, 0.5, 1.7, SIDE],
  [0.6, 0.5, 0.85], [1.2, 0.5, 0.5, 1.7, OTHER_SIDE], [0.36, 0.5, 0.5],
];

// `getSearch()` devuelve { view, wanted, isPlaying } o null si ahora no hay nada que buscar; `wanted` son los
// números de los cuadros que faltan. `onFound(número, posición, imagen, hora)` avisa cada hallazgo.
export function createPieceFinder({ targets, getSearch, onFound, looks = LOOKS }) {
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

  let isDisposed = false;
  let turn = 0;

  async function look({ view, wanted }) {
    const { canvas } = view;
    const [size, atX, atY, tilt = 1, angle = 0] = looks[turn++ % looks.length];
    const side = Math.min(canvas.width, canvas.height) * size;
    const [left, top] = [(canvas.width - side) * atX, (canvas.height - side) * atY];
    // De muy de lado el cuadro se ve angosto y MindAR ya no lo reconoce: estirar la imagen en la dirección
    // en que se encogió se lo muestra casi de frente. [a, b, b, d] estira `tilt` veces hacia `angle`.
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const [a, b, d] = [tilt * cos * cos + sin * sin, (tilt - 1) * cos * sin, tilt * sin * sin + cos * cos];
    const [middleX, middleY] = [left + side / 2, top + side / 2];
    const zoom = CROP / side;
    crop.setTransform(1, 0, 0, 1, 0, 0);
    crop.fillRect(0, 0, CROP, CROP);
    // MindAR compara las medidas para saber si la cámara está acostada, y a un cuadrado siempre le da un
    // cuarto de vuelta. Se dibuja ya girado al revés, para que quede derecho.
    crop.setTransform(0, -1, 1, 0, 0, CROP);
    crop.transform(zoom * a, zoom * b, zoom * b, zoom * d,
      CROP / 2 - zoom * (a * middleX + b * middleY), CROP / 2 - zoom * (b * middleX + d * middleY));
    crop.drawImage(canvas, 0, 0);
    const { frame, time } = view.keepFrame();

    const input = loader.loadInput(crop.canvas);
    const { featurePoints } = detector.detect(input);
    input.dispose();

    const scale = FIELD / Math.max(canvas.width, canvas.height);
    const [awayX, awayY] = [middleX - canvas.width / 2, middleY - canvas.height / 2];
    for (const point of featurePoints) {
      point.x = ((point.x - CROP / 2) / zoom + a * awayX + b * awayY) * scale + FIELD / 2;
      point.y = ((point.y - CROP / 2) / zoom + b * awayX + d * awayY) * scale + FIELD / 2;
      point.scale *= scale / zoom;
    }
    const { targetIndex, modelViewTransform } = await controller._workerMatch(featurePoints, wanted);
    if (isDisposed || targetIndex === -1 || !modelViewTransform) return;
    const [width, height] = [list[targetIndex].targetImage.width, list[targetIndex].targetImage.height];
    const unstretch = [d / tilt, -b / tilt, -b / tilt, a / tilt];
    // MindAR cuenta los pixeles desde la esquina de su cuadrado y esta posición, desde el centro.
    // La lente se da en la medida del seguimiento: con la de este cuadrado, todo salía 1.5 veces más cerca.
    const lens = (field * TRACKING_SIZE) / FIELD;
    onFound(targetIndex, (focal) => poseFromMindAR(modelViewTransform, width, height, lens, focal, unstretch), frame, time);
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
