// Pone a la persona delante de la animación. Donde está ella se vuelve a pintar la cámara
// encima de la animación. Las burbujas y chispas se dibujan después: pasan por
// delante, y la persona queda en medio, como parte de la escena.
import * as THREE from "three";
import { GRID } from "./print-detector";
import { nextSegmentation } from "./magic-rules";
import { fillDisc, fillQuad, readBody } from "./people-mask";

const SIZE = 256;
// Más seguido que esto no se nota, y calienta el teléfono. Sin nadie a la vista basta con echar un ojo.
const MIN_INTERVAL_MS = 70;
const IDLE_INTERVAL_MS = 250;
// Cuánto se confía alrededor de cada punto tapado, en puntos de la cuadrícula.
const COVER_MARGIN = 2.5;

const vertexShader = /* glsl */ `
  uniform vec2 visible; // parte de la cámara que cabe en la pantalla
  varying vec2 vUv;
  void main() {
    vUv = 0.5 + position.xy * visible;
    gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
  }
`;
const fragmentShader = /* glsl */ `
  uniform sampler2D mask;
  uniform sampler2D camera;
  uniform float level;
  varying vec2 vUv;
  void main() {
    gl_FragColor = vec4(texture2D(camera, vUv).rgb, level * smoothstep(0.35, 0.7, texture2D(mask, vUv).r));
  }
`;

// `camera` es la textura con la imagen de la cámara que se está mostrando.
export function createPeopleLayer(camera) {
  const pixels = new Uint8Array(SIZE * SIZE);
  const mask = new THREE.DataTexture(pixels, SIZE, SIZE, THREE.RedFormat);
  mask.magFilter = mask.minFilter = THREE.LinearFilter;
  // La silueta como se ve, desde arriba a la izquierda. WebGL la quiere al revés.
  const body = new Uint8Array(SIZE * SIZE);

  const uniforms = { mask: { value: mask }, camera: { value: camera }, level: { value: 0 }, visible: { value: new THREE.Vector2(1, 1) } };
  const object = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms, vertexShader, fragmentShader,
      transparent: true, depthTest: false, depthWrite: false,
    })
  );
  object.frustumCulled = false;
  object.visible = false;
  // Después de las obras (0) y antes de burbujas, chispas y luces (1 en adelante).
  object.renderOrder = 0.5;

  const outside = new Uint8Array(SIZE * SIZE);
  const covered = new Uint8Array(SIZE * SIZE);

  let segmenter = null;
  let state = "off"; // off -> loading -> on; "unavailable" si no carga o el teléfono no alcanza
  let pace = { interval: 0, slow: 0 };
  let nextRun = 0;
  let isWanted = false;
  let isBusy = false;
  let isDisposed = false;
  let isSeen = false;
  let version = 0;
  let lastCost = 0;

  function load() {
    if (state !== "off") return;
    state = "loading";
    import("./people-segmenter")
      .then(({ createPeopleSegmenter }) => createPeopleSegmenter())
      .then((created) => {
        if (isDisposed) return created.dispose();
        segmenter = created;
        state = "on";
      })
      .catch((cause) => {
        console.warn("Sin separación de personas:", cause);
        state = "unavailable";
      });
  }

  // Reduce la imagen promediando de cuatro en cuatro puntos.
  function shrink({ data, width, height }) {
    const small = new Uint8Array(SIZE * SIZE * 3);
    for (let y = 0, to = 0; y < SIZE; y++) {
      const row = Math.min(height - 2, Math.floor((y * height) / SIZE)) * width;
      for (let x = 0; x < SIZE; x++) {
        const at = (row + Math.min(width - 2, Math.floor((x * width) / SIZE))) * 4;
        for (let c = 0; c < 3; c++) small[to++] = (data[at + c] + data[at + 4 + c] + data[at + width * 4 + c] + data[at + width * 4 + 4 + c]) >> 2;
      }
    }
    return small;
  }

  function stop(cause) {
    if (cause) console.warn("Sin separación de personas:", cause);
    state = "unavailable";
    segmenter?.dispose();
    segmenter = null;
    isSeen = false;
  }

  async function read(now, image, covers) {
    isBusy = true;
    try {
      const { confidence, cost, isBlocking } = await segmenter.segment(shrink(image));
      if (isDisposed) return;
      isSeen = readBody(confidence, drawOutside(covers), drawCovered(covers), SIZE, body);
      version++;
      lastCost = cost;
      for (let row = 0; row < SIZE; row++) pixels.set(body.subarray(row * SIZE, (row + 1) * SIZE), (SIZE - 1 - row) * SIZE);
      mask.needsUpdate = true;
      pace = nextSegmentation(pace, cost, isBlocking);
      nextRun = now + Math.max(pace.interval, isSeen ? MIN_INTERVAL_MS : IDLE_INTERVAL_MS);
      if (pace.isTooSlow) stop();
    } catch (cause) {
      if (!isDisposed) stop(cause);
    } finally {
      isBusy = false;
    }
  }

  function drawOutside(covers) {
    outside.fill(255);
    for (const { project, area } of covers) {
      const [left, right, top, bottom] = [area.x, area.x + area.width, 1 - area.y - area.height, 1 - area.y];
      fillQuad(outside, SIZE, [[left, top], [right, top], [right, bottom], [left, bottom]].map(([u, v]) => {
        const { x, y } = project(u, v);
        return [x * SIZE, y * SIZE];
      }), 0);
    }
    return outside;
  }

  // Lo que está tapado dentro de los cuadros, con algo de margen. Null si nada los tapa.
  function drawCovered(covers) {
    if (!covers.some(({ cells }) => cells)) return null;
    covered.fill(0);
    for (const { cells, project } of covers) {
      if (!cells) continue;
      const at = (row, column) => {
        const { x, y } = project((column + 0.5) / GRID, (row + 0.5) / GRID);
        return [x * SIZE, y * SIZE];
      };
      const [ax, ay] = at(GRID / 2, GRID / 2);
      const [bx, by] = at(GRID / 2 + 1, GRID / 2 + 1);
      const radius = COVER_MARGIN * Math.max(1.5, Math.hypot(bx - ax, by - ay));
      for (let i = 0; i < cells.length; i++) if (cells[i]) fillDisc(covered, SIZE, at(Math.floor(i / GRID), i % GRID), radius, 255);
    }
    return covered;
  }

  return {
    object,
    load,
    get state() { return state; },
    // Milisegundos que tardó la última lectura, para las mediciones.
    get cost() { return lastCost; },
    // La persona que se ve ahora, o null: { pixels, size, version }. `pixels` va de 0 a 255, desde arriba.
    get body() { return isSeen && uniforms.level.value > 0 ? { pixels: body, size: SIZE, version } : null; },
    setVisible: (width, height) => uniforms.visible.value.set(width, height),
    // `covers`: los cuadros a la vista, [{ cells, area, project }]; `cells` es null si nada los tapa.
    // `project(u, v)` da el punto de la cámara en fracciones, desde arriba a la izquierda.
    // `image` son los pixeles de la cámara. Trabaja siempre que haya un cuadro animado: la gente también
    // sale a un lado, y así ya está listo al empezar a grabar.
    update(now, seconds, image, covers) {
      isWanted = covers.length > 0;
      if (isWanted) load();
      const isOn = state === "on" && isWanted;
      uniforms.level.value = THREE.MathUtils.clamp(uniforms.level.value + (isOn ? seconds : -seconds) / 0.25, 0, 1);
      object.visible = uniforms.level.value > 0;
      if (isOn && !isBusy && now >= nextRun) read(now, image, covers);
    },
    dispose() {
      isDisposed = true;
      segmenter?.dispose();
      object.geometry.dispose();
      object.material.dispose();
      mask.dispose();
    },
  };
}
