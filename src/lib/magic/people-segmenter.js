// Separa a las personas del fondo, dentro del teléfono: ninguna imagen sale de él.
// Modelo "selfie segmenter" de Google MediaPipe (Apache 2.0), servido desde nuestro propio sitio.
import { FilesetResolver, ImageSegmenter } from "@mediapipe/tasks-vision";

const MODEL_URL = "/ar/persona/selfie_segmenter.tflite";

// Webpack copia estos archivos al sitio al compilar; así no hay que subir 10 MB al repositorio.
const WASM = {
  wasmLoaderPath: new URL("../../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js", import.meta.url).href,
  wasmBinaryPath: new URL("../../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm", import.meta.url).href,
};

// Con su propio hilo si el teléfono puede; si no (Safari anterior a 17), en el de la pantalla.
// `segment(imagen, hora)` promete { confidence, cost }: de 0 a 1, qué tan seguro es que cada punto sea una
// persona, y los milisegundos que tardó.
export async function createPeopleSegmenter() {
  const worker = new Worker(new URL("./people-worker.js", import.meta.url));
  const ask = (message) => new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => (data.error ? reject(new Error(data.error)) : resolve(data));
    worker.onerror = ({ message: cause }) => reject(new Error(cause));
    worker.postMessage(message, message.image ? [message.image.data.buffer] : []);
  });
  try {
    await ask({});
    return { segment: (image, time) => ask({ image, time }), dispose: () => worker.terminate() };
  } catch (cause) {
    worker.terminate();
    console.info("Las personas se separan sin hilo propio:", cause.message);
  }
  const segmenter = await createSegmenter();
  return {
    async segment(image, time) {
      const started = performance.now();
      return { confidence: segmenter.segment(image, time), cost: performance.now() - started, isBlocking: true };
    },
    dispose: segmenter.dispose,
  };
}

export async function createSegmenter() {
  // Sin SIMD tardaría varias veces más que lo que aguanta la cámara: mejor no ofrecerlo.
  if (!(await FilesetResolver.isSimdSupported())) throw new Error("Este navegador no soporta SIMD");
  const segmenter = await ImageSegmenter.createFromOptions(WASM, {
    // En CPU: con GPU abre otro contexto WebGL, que compite con el seguimiento de los cuadros.
    baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" },
    runningMode: "VIDEO",
    outputConfidenceMasks: true,
    outputCategoryMask: false,
  });
  return {
    segment(image, time) {
      let confidence;
      segmenter.segmentForVideo(image, time, ({ confidenceMasks }) => {
        confidence = confidenceMasks[0].getAsFloat32Array().slice();
      });
      return confidence;
    },
    dispose: () => segmenter.close(),
  };
}
