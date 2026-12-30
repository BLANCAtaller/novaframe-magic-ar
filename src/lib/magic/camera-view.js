// La imagen de la cámara, dibujada en el mismo lienzo que la animación.
//
// Antes la cámara era un <video> detrás del lienzo: mostraba lo de este instante mientras la animación
// iba en el lugar de hace unas imágenes, y al mover el teléfono se despegaba. Aquí se congela cada
// imagen, se busca el cuadro en esa misma y se dibujan juntas: ya no pueden ir a destiempo.
import * as THREE from "three";
import { pyramid, toGray } from "./plane-tracker";

// Lado largo de la imagen donde se sigue el cuadro. Con más detalle no mejora y tarda más.
export const TRACKING_SIZE = 640;
const TRACKING_LEVELS = 4;
// Lecturas con cada lienzo antes de elegir.
const TRIALS = 8;

export function createCameraView(video) {
  const picture = document.createElement("canvas").getContext("2d", { alpha: false });
  // Leer los pixeles puede ser lo más tardado de cada imagen, y cuál lienzo conviene cambia con el teléfono:
  // uno los reduce en la tarjeta gráfica y luego lee; el otro lee todo y reduce. Se prueban los dos al empezar.
  let readers = [false, true].map((willReadFrequently) => ({
    context: document.createElement("canvas").getContext("2d", { alpha: false, willReadFrequently }), costs: [],
  }));
  const texture = new THREE.CanvasTexture(picture.canvas);
  // Se copia tal cual: los colores de la cámara ya vienen listos para la pantalla.
  Object.assign(texture, { generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });

  const visible = { value: new THREE.Vector2(1, 1) };
  const object = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: { camera: { value: texture }, visible },
      vertexShader: /* glsl */ `
        uniform vec2 visible; // parte de la cámara que cabe en la pantalla
        varying vec2 vUv;
        void main() {
          vUv = 0.5 + position.xy * visible;
          gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D camera;
        varying vec2 vUv;
        void main() { gl_FragColor = vec4(texture2D(camera, vUv).rgb, 1.0); }
      `,
      // Sin `transparent`: Three.js dibuja primero lo opaco. Como transparente, la cámara salía después de
      // las piezas de Lego de Alicia, que son opacas, y las tapaba por completo.
      depthTest: false, depthWrite: false,
    })
  );
  object.frustumCulled = false;
  object.renderOrder = -1000;

  // El navegador avisa cuando llega una imagen nueva. Sin ese aviso (Firefox viejo), se toma en cada vuelta.
  const canWait = "requestVideoFrameCallback" in video;
  let hasNew = true;
  let frame = []; // la imagen en grises; su memoria se vuelve a usar en la siguiente
  let pixels = null;
  let time = 0;
  let request = 0;
  const wait = () => { request = video.requestVideoFrameCallback(() => { hasNew = true; wait(); }); };
  if (canWait) wait();

  function read() {
    if (readers.length > 1 && readers.every(({ costs }) => costs.length >= TRIALS)) {
      // La primera de cada uno incluye prepararse. Se compara la de en medio.
      const usual = ({ costs }) => costs.slice(1).sort((a, b) => a - b)[TRIALS >> 1];
      readers = [readers.reduce((best, one) => (usual(one) < usual(best) ? one : best))];
    }
    // Se turnan, y la que ya cumplió espera a la otra.
    readers.sort((one, other) => one.costs.length - other.costs.length);
    const [{ context, costs }] = readers;
    const { width, height } = context.canvas;
    const started = performance.now();
    // Del lienzo y no del video, que entre las dos copias pudo avanzar.
    context.drawImage(picture.canvas, 0, 0, width, height);
    const read = context.getImageData(0, 0, width, height);
    if (readers.length > 1) costs.push(performance.now() - started);
    return read;
  }

  return {
    object,
    texture,
    canvas: picture.canvas,
    setVisible: (width, height) => visible.value.set(width, height),
    // De la última imagen: en grises, en color (ambas reducidas), cuándo llegó y cuánto se redujo.
    get gray() { return frame[0]; },
    get pixels() { return pixels; },
    get time() { return time; },
    get scale() { return TRACKING_SIZE / Math.max(picture.canvas.width, picture.canvas.height); },
    // Toma la imagen que acaba de llegar y la devuelve en grises, lista para buscar en ella. Null si no hay nueva.
    capture(now) {
      if (!hasNew || video.readyState < 2) return null;
      if (canWait) hasNew = false;
      const { videoWidth: width, videoHeight: height } = video;
      if (picture.canvas.width !== width || picture.canvas.height !== height) {
        Object.assign(picture.canvas, { width, height });
        const scale = TRACKING_SIZE / Math.max(width, height);
        for (const { context } of readers) Object.assign(context.canvas, { width: Math.round(width * scale), height: Math.round(height * scale) });
        // La textura ya creada no puede cambiar de tamaño.
        texture.dispose();
      }
      picture.drawImage(video, 0, 0);
      texture.needsUpdate = true;
      pixels = read();
      frame = pyramid(toGray(pixels, frame[0]), TRACKING_LEVELS, frame);
      time = now;
      return frame;
    },
    dispose() {
      if (canWait) video.cancelVideoFrameCallback(request);
      object.geometry.dispose();
      object.material.dispose();
      texture.dispose();
    },
  };
}
