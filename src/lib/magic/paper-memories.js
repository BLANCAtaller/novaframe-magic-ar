// Recuerdos: tarjetas que no están impresas. Salen alrededor del cuadro y cada una se mueve como un video.
// Aquí 1 es el ancho de la obra, igual que en paper-effect.js.
import * as THREE from "three";
import { playVideo } from "./video-effect.js";

const SIZE = { w: 0.46, h: 0.43125 };
const SHADOW_MARGIN = 0.08; // lo que sobresale la sombra, en anchos de la obra
const BIG = { x: 0, y: 0.06, z: 0.42, scale: 1.95 };
const SHINE_SECONDS = 2.6; // cada tanto, una se adelanta para invitar a tocarla
const SIDE = [[-1, 1], [1, 1], [-1, -1], [1, -1]];

// Con el teléfono parado no caben a los lados: van arriba y abajo.
export function memoryPlace(i, aspect, isPortrait) {
  const [x, y] = SIDE[i];
  const tilt = 0.05 * x * -y;
  return isPortrait
    ? { x: x * 0.27, y: y * (aspect / 2 + 0.25) + x * 0.015, tilt }
    : { x: x * 0.77, y: y * 0.37 + x * 0.02, tilt };
}

const vertex = /* glsl */ `
  uniform vec2 size;
  uniform float margin;
  varying vec2 vPlace; // 0 a 1 dentro de la tarjeta; fuera está la sombra
  void main() {
    vPlace = position.xy * (size + 2.0 * margin) / size + 0.5;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * (size + 2.0 * margin), 0.0, 1.0);
  }
`;
const fragment = /* glsl */ `
  uniform sampler2D cards, movie;
  uniform vec2 size, cell;
  uniform float margin, level, hasMovie, progress;
  varying vec2 vPlace;
  void main() {
    vec2 beyond = max(abs(vPlace - 0.5) - 0.5, 0.0) * size;
    float far = length(beyond);
    if (far > 0.0) {
      float shade = 0.34 * pow(max(0.0, 1.0 - far / margin), 2.0);
      gl_FragColor = vec4(0.02, 0.02, 0.1, 1.0) * shade * level;
      return;
    }
    vec3 color = texture2D(cards, (cell + vPlace) * 0.5).rgb;
    // La ventana de la foto dentro de la tarjeta: 416 x 312 en una de 448 x 420, a 16 de la orilla.
    vec2 inside = vec2((vPlace.x * 448.0 - 16.0) / 416.0, (vPlace.y * 420.0 - 92.0) / 312.0);
    bool isWindow = all(greaterThan(inside, vec2(0.0))) && all(lessThan(inside, vec2(1.0)));
    if (isWindow && hasMovie > 0.5) {
      // Medio punto hacia adentro: si no, se asoma el recuerdo de junto.
      color = texture2D(movie, (cell + clamp(inside, 0.003, 0.997)) * 0.5).rgb;
      if (inside.y < 0.022) color = inside.x < progress ? vec3(1.0, 0.31, 0.43) : mix(color, vec3(1.0), 0.55);
    }
    gl_FragColor = vec4(color, 1.0) * level;
  }
`;

const ease = (t) => t * t * (3 - 2 * t);
const clamp01 = (value) => Math.min(1, Math.max(0, value));

// `eye` es la cámara vista desde el cuadro; `level`, cuánto se ha fundido todo; `blend`, cómo se mezcla el papel.
export function createMemories({ memories, aspect, video, onVideoBlocked, eye, level, blend }) {
  const object = new THREE.Group();
  const quad = new THREE.PlaneGeometry(1, 1);
  const cards = new THREE.Texture();
  const movie = new THREE.VideoTexture(video);
  // Se pinta tal cual viene, igual que las capas de papel: sin conversión de color.
  movie.colorSpace = THREE.NoColorSpace;
  const progress = { value: 0 }, hasMovie = { value: 0 };
  let isReady = false, isDisposed = false, isWanted = false;
  let chosen = -1;

  const image = new Image();
  image.onload = () => {
    if (isDisposed) return;
    cards.image = image;
    cards.needsUpdate = true;
    isReady = true;
  };
  // Sin sus tarjetas el cuadro se anima como siempre.
  image.onerror = () => console.error(`No se pudo cargar ${memories.cards}`);
  image.src = memories.cards;

  const list = SIDE.map(([x, y], i) => {
    const mesh = new THREE.Mesh(quad, new THREE.ShaderMaterial({
      ...blend, vertexShader: vertex, fragmentShader: fragment,
      uniforms: {
        cards: { value: cards }, movie: { value: movie }, hasMovie, progress, level,
        size: { value: new THREE.Vector2(SIZE.w, SIZE.h) }, margin: { value: SHADOW_MARGIN },
        cell: { value: new THREE.Vector2(x > 0 ? 1 : 0, y > 0 ? 1 : 0) },
      },
    }));
    mesh.frustumCulled = false;
    mesh.visible = false;
    object.add(mesh);
    return { mesh, i, big: 0, shine: 0 };
  });

  function place(time, open, seconds) {
    const isPortrait = window.innerHeight >= window.innerWidth;
    const pull = 1 - Math.exp(-seconds * 7);
    const turn = Math.floor(time / SHINE_SECONDS) % list.length;
    for (const card of list) {
      const { mesh, i } = card;
      const isChosen = chosen === i;
      card.big += ((isChosen ? 1 : 0) - card.big) * pull;
      card.shine += ((chosen < 0 && turn === i ? 1 : 0) - card.shine) * pull * 0.5;
      const shown = ease(clamp01((open - 0.45 - i * 0.07) / 0.3));
      const spot = memoryPlace(i, aspect, isPortrait);
      const sway = Math.sin(time * 1.1 + i * 1.9), rest = 1 - card.big;
      mesh.visible = isReady && shown > 0.01;
      mesh.position.set(
        spot.x * (0.4 + 0.6 * shown) * rest + BIG.x * card.big,
        (spot.y * (0.6 + 0.4 * shown) + 0.012 * sway) * rest + BIG.y * card.big,
        (0.14 + 0.06 * card.shine) * shown * rest + BIG.z * card.big,
      );
      mesh.rotation.z = (spot.tilt + 0.02 * sway) * rest;
      mesh.scale.setScalar(Math.max(0.001, shown * (1 + 0.07 * card.shine * rest + (BIG.scale - 1) * card.big)));
      // Antes de 0.5, donde se vuelve a pintar a la persona. La que va en grande tapa a las demás.
      mesh.renderOrder = 0.42 + i * 0.01 + (card.big > 0.02 ? 0.04 : 0);
    }
  }

  return {
    object,
    update(time, open, seconds) {
      // Mientras el video no dé su primera imagen se ve la foto quieta, no un hueco negro.
      hasMovie.value = movie.version > 0 && video.readyState >= 2 ? 1 : 0;
      progress.value = video.duration ? video.currentTime / video.duration : 0;
      place(time, open, seconds);
    },
    play() {
      isWanted = true;
      video.loop = true;
      playVideo(video, { isWanted: () => isWanted, onVideoBlocked });
    },
    pause() {
      isWanted = false;
      video.pause();
    },
    reset() {
      chosen = -1;
      for (const card of list) card.big = card.shine = 0;
    },
    // El toque llega como un punto de la pared, y las tarjetas flotan delante de ella: se compara contra
    // el lugar de la pared que cada una tapa. Con una en grande, cualquier toque la regresa.
    touch(x, y) {
      if (chosen >= 0) {
        chosen = -1;
        return true;
      }
      const hit = list.find(({ mesh }) => {
        if (!mesh.visible) return false;
        const { x: cx, y: cy, z } = mesh.position, { value: from } = eye;
        const k = from.z / Math.max(0.01, from.z - z);
        const reach = (mesh.scale.x * k) / 2;
        return Math.abs(x - (from.x + (cx - from.x) * k)) < SIZE.w * reach && Math.abs(y - (from.y + (cy - from.y) * k)) < SIZE.h * reach;
      });
      if (!hit) return false;
      chosen = hit.i;
      return true;
    },
    dispose() {
      isDisposed = true;
      quad.dispose();
      cards.dispose();
      movie.dispose();
      for (const { mesh } of list) mesh.material.dispose();
    },
  };
}
