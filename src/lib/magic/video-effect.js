// Efecto "fade": funde un video sobre el cuadro impreso.
import * as THREE from "three";
import { centeredFrame, REVEAL_SECONDS } from "./magic-rules";
import { fadeFragmentShader, fadeVertexShader } from "./video-shader";

// iOS puede negar la reproducción con sonido si pasó mucho desde el último toque. Sin sonido siempre
// la permite, y es mejor verla muda que congelada. `isWanted` dice si todavía hace falta que corra.
export function playVideo(video, { isWanted, onVideoBlocked }) {
  video.play().catch((error) => {
    // pause() cancela un play() pendiente con AbortError: no es un bloqueo, no hay que insistir.
    if (error.name !== "NotAllowedError" || !isWanted()) return;
    onVideoBlocked();
    return video.play().catch((cause) => console.warn("No se pudo reproducir la obra:", cause));
  });
}

export function createFadeEffect({ piece, video, onVideoBlocked }) {
  const texture = new THREE.VideoTexture(video);
  const material = new THREE.ShaderMaterial({
    vertexShader: fadeVertexShader,
    fragmentShader: fadeFragmentShader,
    transparent: true,
    uniforms: {
      map: { value: texture },
      aspect: { value: piece.aspect },
      area: { value: new THREE.Vector4() },
      frame: { value: new THREE.Vector4() },
      visibleRange: { value: new THREE.Vector2(...(piece.videoVisibleRange ?? [0, 1])) },
      reveal: { value: 0 },
    },
  });
  const { reveal, area: areaUniform, frame: frameUniform } = material.uniforms;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  // El shader mueve los vértices, así que Three.js no puede calcular bien si está en pantalla.
  mesh.frustumCulled = false;
  let isPlaying = false;

  const start = () => playVideo(video, { isWanted: () => isPlaying, onVideoBlocked });

  return {
    object: mesh,

    // `version` sube cuando Three.js recibe la primera imagen del video. Antes de eso
    // saldría todo negro y taparía la obra.
    isReady: () => texture.version > 0,

    // Cubre solo la parte impresa.
    setArea(area) {
      areaUniform.value.set(area.x, area.y, area.width, area.height);
    },

    play() {
      isPlaying = true;
      start();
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
      // Si el video no termina como empieza, repetirlo tal cual daría un salto: la obra se retira al
      // acabar y vuelve a entrar.
      reveal.value = THREE.MathUtils.clamp(reveal.value + (video.ended ? -step : step), 0, 1);

      // Repetimos a mano, no con `loop`, para esperar a que se retire por completo.
      if (video.ended && reveal.value === 0) {
        video.currentTime = 0;
        start();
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
