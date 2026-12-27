// Efecto "ladrillos": un video se arma pieza por pieza sobre el cuadro.
import * as THREE from "three";
import { isRevealing, REVEAL_SECONDS } from "./magic-rules";
import { brickFragmentShader, brickVertexShader } from "./brick-shader";

const ROWS = 32;

export function createBrickEffect({ piece, video, onVideoBlocked }) {
  const texture = new THREE.VideoTexture(video);
  const material = new THREE.ShaderMaterial({
    vertexShader: brickVertexShader,
    fragmentShader: brickFragmentShader,
    uniforms: {
      map: { value: texture },
      grid: { value: new THREE.Vector2() },
      aspect: { value: piece.aspect },
      area: { value: new THREE.Vector4() },
      videoShiftX: { value: piece.videoShiftX },
      visibleRange: { value: new THREE.Vector2(...piece.videoVisibleRange) },
      reveal: { value: 0 },
    },
  });
  const { reveal, grid, area: areaUniform } = material.uniforms;
  const mesh = new THREE.Mesh(new THREE.InstancedBufferGeometry(), material);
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

    // Cubre solo la parte impresa. Un objeto instanciado dibuja cientos de ladrillos de una vez.
    setArea(area) {
      // Las columnas siguen la proporción del cuadro para que los ladrillos salgan cuadrados.
      const columns = Math.max(1, Math.round((ROWS * area.width) / (area.height * piece.aspect)));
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

      mesh.geometry.dispose();
      mesh.geometry = geometry;
      grid.value.set(columns, ROWS);
      areaUniform.value.set(area.x, area.y, area.width, area.height);
    },

    play() {
      isPlaying = true;
      playVideo();
    },

    pause() {
      isPlaying = false;
      video.pause();
    },

    // Al reencontrar el cuadro los ladrillos se arman otra vez desde cero.
    reset() {
      reveal.value = 0;
    },

    update(seconds) {
      // `version` sube cuando Three.js recibe el primer cuadro del video. Antes de eso
      // los ladrillos saldrían negros y taparían la obra.
      if (!isPlaying || texture.version === 0) return;
      const step = seconds / REVEAL_SECONDS;
      const showing = isRevealing({ time: video.currentTime, duration: video.duration });
      reveal.value = THREE.MathUtils.clamp(reveal.value + (showing ? step : -step), 0, 1);

      // Repetimos a mano, no con `loop`, para esperar a que se retire el último ladrillo.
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
