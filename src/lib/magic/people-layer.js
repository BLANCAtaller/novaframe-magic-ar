// Pone a la persona delante de la animación. Donde está ella se vuelve a pintar la cámara
// encima de la animación. Las burbujas y chispas se dibujan después: pasan por
// delante, y la persona queda en medio, como parte de la escena.
import * as THREE from "three";
import { GRID } from "./print-detector";
import { nextSegmentation } from "./magic-rules";

const WIDTH = 192;
const HEIGHT = 256;

// Una persona de verdad nunca cabe entera dentro del cuadro: también se le ve algo fuera. El detector cree
// ver gente en las pinturas, y de muy de lado eso le abría huecos a la animación. Medido: sin nadie delante,
// con el video real de un iPhone, marca fuera menos de 0.02 de la imagen; con alguien, más de 0.1.
const MIN_OUTSIDE = 0.04;
// Con el cuadro llenando la pantalla casi no hay afuera donde buscarla, y esa prueba no sirve.
const MIN_ROOM = 0.25;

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
  const pixels = new Uint8Array(WIDTH * HEIGHT);
  const mask = new THREE.DataTexture(pixels, WIDTH, HEIGHT, THREE.RedFormat);
  mask.magFilter = mask.minFilter = THREE.LinearFilter;
  mask.unpackAlignment = 1;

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

  const gate = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  Object.assign(gate.canvas, { width: WIDTH, height: HEIGHT });

  let segmenter = null;
  let state = "off"; // off -> loading -> on; "unavailable" si no carga o el teléfono no alcanza
  let pace = { interval: 0, slow: 0 };
  let nextRun = 0;
  let isWanted = false;
  let isBusy = false;
  let isDisposed = false;

  function load() {
    if (state !== "off") return;
    state = "loading";
    // Pesa unos 3 MB: se baja solo cuando alguien va a salir en la imagen.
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
    const small = new ImageData(WIDTH, HEIGHT);
    for (let y = 0, to = 0; y < HEIGHT; y++) {
      const row = Math.min(height - 2, Math.floor((y * height) / HEIGHT)) * width;
      for (let x = 0; x < WIDTH; x++, to += 4) {
        const at = (row + Math.min(width - 2, Math.floor((x * width) / WIDTH))) * 4;
        for (let c = 0; c < 3; c++) small.data[to + c] = (data[at + c] + data[at + 4 + c] + data[at + width * 4 + c] + data[at + width * 4 + 4 + c]) >> 2;
        small.data[to + 3] = 255;
      }
    }
    return small;
  }

  function stop(cause) {
    if (cause) console.warn("Sin separación de personas:", cause);
    state = "unavailable";
    segmenter?.dispose();
    segmenter = null;
  }

  async function read(now, image, covers) {
    isBusy = true;
    try {
      const { confidence, cost, isBlocking } = await segmenter.segment(shrink(image), now);
      if (isDisposed) return;
      const allowed = drawGate(covers, confidence);
      for (let row = 0; row < HEIGHT; row++) {
        // WebGL cuenta las filas desde abajo.
        const to = (HEIGHT - 1 - row) * WIDTH;
        const from = row * WIDTH;
        for (let x = 0; x < WIDTH; x++) pixels[to + x] = (confidence[from + x] * allowed[(from + x) * 4]) | 0;
      }
      mask.needsUpdate = true;
      pace = nextSegmentation(pace, cost, isBlocking);
      nextRun = now + pace.interval;
      if (pace.isTooSlow) stop();
    } catch (cause) {
      if (!isDisposed) stop(cause);
    } finally {
      isBusy = false;
    }
  }

  // Dónde se le cree al detector de personas: fuera de los cuadros, siempre; dentro, solo en los puntos
  // tapados y con algo de margen, porque ahí también ve a las personas pintadas.
  function drawGate(covers, confidence) {
    gate.globalCompositeOperation = "source-over";
    gate.fillStyle = "#fff";
    gate.fillRect(0, 0, WIDTH, HEIGHT);
    gate.fillStyle = "#000";
    for (const { project, area } of covers) {
      const [left, right, top, bottom] = [area.x, area.x + area.width, 1 - area.y - area.height, 1 - area.y];
      gate.beginPath();
      for (const [u, v] of [[left, top], [right, top], [right, bottom], [left, bottom]]) {
        const { x, y } = project(u, v);
        gate.lineTo(x * WIDTH, y * HEIGHT);
      }
      gate.fill();
    }
    const outside = gate.getImageData(0, 0, WIDTH, HEIGHT).data;
    let [room, seen] = [0, 0];
    for (let i = 0; i < confidence.length; i++) {
      if (outside[i * 4] < 128) continue;
      room++;
      seen += confidence[i] > 0.7;
    }
    if (room > confidence.length * MIN_ROOM && seen < confidence.length * MIN_OUTSIDE) return outside;
    gate.fillStyle = "#fff";
    for (const { cells, project } of covers) {
      if (!cells) continue;
      const at = (row, column) => {
        const { x, y } = project((column + 0.5) / GRID, (row + 0.5) / GRID);
        return [x * WIDTH, y * HEIGHT];
      };
      const [ax, ay] = at(GRID / 2, GRID / 2);
      const [bx, by] = at(GRID / 2 + 1, GRID / 2 + 1);
      const radius = 2.5 * Math.max(1.5, Math.hypot(bx - ax, by - ay));
      gate.beginPath();
      for (let i = 0; i < cells.length; i++) {
        if (!cells[i]) continue;
        const [x, y] = at(Math.floor(i / GRID), i % GRID);
        gate.moveTo(x + radius, y);
        gate.arc(x, y, radius, 0, Math.PI * 2);
      }
      gate.fill();
    }
    return gate.getImageData(0, 0, WIDTH, HEIGHT).data;
  }

  return {
    object,
    load,
    get state() { return state; },
    // Milisegundos entre lecturas, para las mediciones.
    get interval() { return pace.interval; },
    setVisible: (width, height) => uniforms.visible.value.set(width, height),
    // `covers`: los cuadros a la vista, [{ cells, area, project }]; `cells` es null si nada los tapa.
    // `project(u, v)` da el punto de la cámara en fracciones, desde arriba a la izquierda.
    // `image` son los pixeles de la cámara. Sin nadie delante no trabaja, salvo al grabar: ahí la gente también sale a un lado.
    update(now, seconds, image, covers, isRecording) {
      isWanted = covers.length > 0 && (isRecording || covers.some(({ cells }) => cells));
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
