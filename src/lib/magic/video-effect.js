// Efectos con video sobre el cuadro: "bricks" lo arma pieza por pieza y "fade" lo funde.
import * as THREE from "three";
import { centeredFrame, REVEAL_SECONDS } from "./magic-rules";
import { brickFragmentShader, brickVertexShader, fadeFragmentShader, fadeVertexShader } from "./video-shader";

const ROWS = 32;

// Un objeto instanciado dibuja cientos de ladrillos de una vez.
function buildBricks(area, aspect) {
  // Las columnas siguen la proporción del cuadro para que los ladrillos salgan cuadrados.
  const columns = Math.max(1, Math.round((ROWS * area.width) / (area.height * aspect)));
  const cells = new Float32Array(columns * ROWS * 3);
  for (let i = 0; i < columns * ROWS; i++) {
    cells.set([i % columns, Math.floor(i / columns), Math.random()], i * 3);
  }
  const geometry = new THREE.InstancedBufferGeometry();
  const box = new THREE.BoxGeometry(1, 1, 1);
  geometry.index = box.index;
  geometry.setAttribute("position", box.attributes.position);
  geometry.setAttribute("normal", box.attributes.normal);
  geometry.setAttribute("cell", new THREE.InstancedBufferAttribute(cells, 3));
  geometry.instanceCount = columns * ROWS;
  return { geometry, columns };
}

function createVideoEffect({ piece, video, onVideoBlocked }, shaders, { hasBricks }) {
  const texture = new THREE.VideoTexture(video);
  const material = new THREE.ShaderMaterial({
    ...shaders,
    uniforms: {
      map: { value: texture },
      grid: { value: new THREE.Vector2() },
      aspect: { value: piece.aspect },
      area: { value: new THREE.Vector4() },
      frame: { value: new THREE.Vector4() },
      visibleRange: { value: new THREE.Vector2(...(piece.videoVisibleRange ?? [0, 1])) },
      reveal: { value: 0 },
    },
  });
  const { reveal, grid, area: areaUniform, frame: frameUniform } = material.uniforms;
  const mesh = new THREE.Mesh(hasBricks ? undefined : new THREE.PlaneGeometry(1, 1), material);
  // El shader mueve los vértices, así que Three.js no puede calcular bien si está en pantalla.
  mesh.frustumCulled = false;
  let isPlaying = false;

  const playVideo = () => video.play().catch((error) => {
    // pause() cancela un play() pendiente con AbortError: no es un bloqueo, no hay que insistir.
    if (error.name !== "NotAllowedError" || !isPlaying) return;
    // iOS puede negar la reproducción con sonido si pasó mucho desde el último toque.
    // Sin sonido siempre la permite, y es mejor verla muda que congelada.
    onVideoBlocked();
    return video.play().catch((cause) => console.warn("No se pudo reproducir la obra:", cause));
  });

  return {
    object: mesh,

    // `version` sube cuando Three.js recibe la primera imagen del video. Antes de eso
    // saldría todo negro y taparía la obra.
    isReady: () => texture.version > 0,

    // Cubre solo la parte impresa.
    setArea(area) {
      areaUniform.value.set(area.x, area.y, area.width, area.height);
      if (!hasBricks) return;
      const { geometry, columns } = buildBricks(area, piece.aspect);
      mesh.geometry.dispose();
      mesh.geometry = geometry;
      grid.value.set(columns, ROWS);
    },

    play() {
      isPlaying = true;
      playVideo();
    },

    pause() {
      isPlaying = false;
      video.pause();
    },

    // Al reencontrar el cuadro la animación entra otra vez desde cero.
    reset() {
      reveal.value = 0;
    },

    update(seconds) {
      if (!isPlaying || texture.version === 0) return;
      // Las medidas del video solo se conocen cuando ya cargó.
      const frame = piece.videoFrame ?? centeredFrame({ aspect: piece.aspect, videoAspect: video.videoHeight / video.videoWidth });
      frameUniform.value.set(frame.x, frame.y, frame.width, frame.height);

      const step = seconds / REVEAL_SECONDS;
      // Alicia termina desarmada y empieza intacta: repetir tal cual daría un salto. La obra se retira
      // al acabar el video, no antes, para no tapar el final, que es donde más se mueve.
      reveal.value = THREE.MathUtils.clamp(reveal.value + (video.ended ? -step : step), 0, 1);

      // Repetimos a mano, no con `loop`, para esperar a que se retire por completo.
      if (video.ended && reveal.value === 0) {
        video.currentTime = 0;
        playVideo();
      }
    },

    dispose() {
      video.pause();
      mesh.geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}

export const createBrickEffect = (options) =>
  createVideoEffect(options, { vertexShader: brickVertexShader, fragmentShader: brickFragmentShader }, { hasBricks: true });

export const createFadeEffect = (options) =>
  createVideoEffect(
    options,
    { vertexShader: fadeVertexShader, fragmentShader: fadeFragmentShader, transparent: true },
    { hasBricks: false }
  );
