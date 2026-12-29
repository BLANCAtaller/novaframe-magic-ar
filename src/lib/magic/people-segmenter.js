// Separa a las personas del fondo, dentro del teléfono: ninguna imagen sale de él.
// Modelo "selfie segmenter" de Google MediaPipe (Apache 2.0), servido desde nuestro propio sitio.
import { FilesetResolver, ImageSegmenter } from "@mediapipe/tasks-vision";

const MODEL_URL = "/ar/persona/selfie_segmenter.tflite";

// Webpack copia estos archivos al sitio al compilar; así no hay que subir 10 MB al repositorio.
const WASM = {
  wasmLoaderPath: new URL("../../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js", import.meta.url).href,
  wasmBinaryPath: new URL("../../../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm", import.meta.url).href,
};

export async function createPeopleSegmenter() {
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
    // Devuelve qué tan seguro es que cada punto sea una persona, de 0 a 1.
    segment(canvas, time) {
      let confidence;
      segmenter.segmentForVideo(canvas, time, ({ confidenceMasks }) => {
        confidence = confidenceMasks[0].getAsFloat32Array().slice();
      });
      return confidence;
    },
    dispose: () => segmenter.close(),
  };
}
