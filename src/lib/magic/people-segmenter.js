// Separa a las personas del fondo, dentro del teléfono: ninguna imagen sale de él.
// Modelo "selfie segmenter" de Google MediaPipe (Apache 2.0), con nuestro propio ejecutor: ver people-net.js.
import { createPeopleNet } from "./people-net";

// Lado de la imagen que recibe y de la silueta que devuelve.
export const PEOPLE_SIZE = 256;

// Con su propio hilo si el teléfono puede; si no, en el de la pantalla.
// `segment(rgb)` recibe un Uint8Array de 256 x 256 x 3 y promete { confidence, cost }: de 0 a 1, qué tan
// seguro es que cada punto sea una persona, y los milisegundos que tardó.
export async function createPeopleSegmenter() {
  let worker;
  try {
    worker = new Worker(new URL("./people-worker.js", import.meta.url));
    const ask = (rgb) => new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) => (data.error ? reject(new Error(data.error)) : resolve(data));
      worker.onerror = ({ message }) => reject(new Error(message));
      worker.postMessage(rgb, rgb ? [rgb.buffer] : []);
    });
    await ask(null);
    return { segment: ask, dispose: () => worker.terminate() };
  } catch (cause) {
    worker?.terminate();
    console.info("Las personas se separan sin hilo propio:", cause.message);
  }
  const segment = await createSegmenter();
  return {
    async segment(rgb) {
      const started = performance.now();
      return { confidence: segment(rgb), cost: performance.now() - started, isBlocking: true };
    },
    dispose() {},
  };
}

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`No se pudo cargar ${url}: ${response.status}`);
  return response.arrayBuffer();
}

export async function createSegmenter() {
  // Un navegador sin SIMD falla aquí, y la experiencia sigue sin separar personas.
  const net = await createPeopleNet(...(await Promise.all([download("/ar/persona/persona.wasm"), download("/ar/persona/persona.bin")])));
  return (rgb) => {
    for (let i = 0; i < rgb.length; i++) net.input[i] = rgb[i] / 255;
    return net.run().slice();
  };
}
