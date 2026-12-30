// El hilo que separa a las personas, para que la animación no espere.
import { createSegmenter } from "./people-segmenter";

let segment = null;

self.onmessage = async ({ data: rgb }) => {
  try {
    if (!rgb) {
      segment = await createSegmenter();
      return self.postMessage({ isReady: true });
    }
    const started = performance.now();
    const confidence = segment(rgb);
    self.postMessage({ confidence, cost: performance.now() - started }, [confidence.buffer]);
  } catch (cause) {
    self.postMessage({ error: String(cause?.message ?? cause) });
  }
};
