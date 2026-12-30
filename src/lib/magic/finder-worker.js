// El hilo que busca los cuadros. Buscar tarda décimas de segundo: aquí no detiene ni la cámara ni la animación.
import { decode } from "@msgpack/msgpack"; // viene con mind-ar, que creó los archivos
import { detectFeatures } from "./feature-detector";
import { chooseLook, drawLook } from "./look";
import { agreePose, pairPoints, preparePiece } from "./piece-matcher";
import { pyramid, settlePose, toGray } from "./plane-tracker";

// Lo que se aparta un punto bien reconocido, en pixeles de lo que se miró.
const POINT_ERROR = 2;

let pieces = [];
let turn = 0;
let context = null;

function find({ image, pixels, look, small, wanted, focal, trackingScale }) {
  if (image) {
    context ??= new OffscreenCanvas(1, 1).getContext("2d", { alpha: false, willReadFrequently: true });
    look = chooseLook(turn++, image.width, image.height);
    pixels = drawLook(context, image, look);
    image.close();
  } else {
    // Al llegar de otro hilo, la función se perdió: se rehace con los mismos números.
    look = chooseLook(look.turn, look.width, look.height);
  }
  const features = detectFeatures(toGray(pixels));
  for (const feature of features) {
    const [x, y] = look.toCamera(feature.x, feature.y);
    feature.x = x * trackingScale;
    feature.y = y * trackingScale;
    feature.scale *= trackingScale / look.scale;
  }
  const frame = pyramid(small, 4);
  const found = [];
  for (const index of wanted) {
    const { matching, reference } = pieces[index];
    const poses = agreePose(pairPoints(matching, features), focal, (POINT_ERROR * trackingScale) / look.scale);
    for (const { pose } of poses) {
      const settled = settlePose(reference, frame, focal, pose);
      if (!settled) continue;
      found.push({ index, pose: settled.pose });
      break;
    }
  }
  return found;
}

self.onmessage = ({ data }) => {
  if (data.pieces) {
    pieces = data.pieces.map(({ target, reference }) => ({ matching: preparePiece(decode(target).dataList[0]), reference }));
    self.postMessage({ isReady: true, canDraw: typeof OffscreenCanvas !== "undefined" });
    return;
  }
  const started = performance.now();
  const found = find(data);
  self.postMessage({ found, cost: performance.now() - started });
};
