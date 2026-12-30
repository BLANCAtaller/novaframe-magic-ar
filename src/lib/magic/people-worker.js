// El hilo que separa a las personas: en el de la pantalla, cada lectura detenía la animación.
import { createSegmenter } from "./people-segmenter";

let segmenter = null;

self.onmessage = async ({ data: { image, time } }) => {
  try {
    if (!image) {
      segmenter = await createSegmenter();
      return self.postMessage({ isReady: true });
    }
    const started = performance.now();
    const confidence = segmenter.segment(image, time);
    self.postMessage({ confidence, cost: performance.now() - started }, [confidence.buffer]);
  } catch (cause) {
    self.postMessage({ error: String(cause?.message ?? cause) });
  }
};
