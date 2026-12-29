// Dibuja el efecto de baño de la experiencia de cámara encima de la imagen de la página.
// Este archivo trae Three.js: se importa solo cuando la persona toca el cuadro.
import * as THREE from 'three';
import { createBathEffect } from '@/lib/magic/bath-effect';

// Distancia de la cámara, en anchos de cuadro. Las burbujas salen hacia el frente: más cerca,
// crecerían demasiado al acercarse.
const DISTANCE = 2.4;

export function createScene({ canvas, image }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));

  const effect = createBathEffect({ piece: { aspect: image.naturalHeight / image.naturalWidth }, image });
  const scene = new THREE.Scene();
  scene.add(effect.object);
  const camera = new THREE.PerspectiveCamera();
  camera.position.z = DISTANCE;

  // El lienzo es más grande que el cuadro para que las burbujas salgan de él. La cámara se
  // coloca midiendo la imagen real, y así lo animado cae exactamente encima.
  function fit() {
    const stage = canvas.getBoundingClientRect();
    const art = image.getBoundingClientRect();
    if (!stage.width || !art.width) return;
    renderer.setSize(stage.width, stage.height, false);
    camera.aspect = stage.width / stage.height;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(stage.height / art.width / 2 / DISTANCE));
    camera.position.x = (stage.left + stage.width / 2 - art.left - art.width / 2) / art.width;
    camera.position.y = (art.top + art.height / 2 - stage.top - stage.height / 2) / art.width;
    camera.updateProjectionMatrix();
  }

  const resizeObserver = new ResizeObserver(fit);
  resizeObserver.observe(canvas);
  fit();

  let frame = 0;
  let last = 0;
  let isPlaying = false;
  let isOnScreen = true;

  const draw = (now) => {
    frame = requestAnimationFrame(draw);
    // Tras una pausa larga no debe dar un salto.
    effect.update(Math.min((now - last) / 1000, 0.1));
    last = now;
    renderer.render(scene, camera);
  };
  const run = () => {
    cancelAnimationFrame(frame);
    if (!isPlaying || !isOnScreen || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(draw);
  };

  const visibility = new IntersectionObserver(([entry]) => { isOnScreen = entry.isIntersecting; run(); });
  visibility.observe(canvas);
  document.addEventListener('visibilitychange', run);

  return {
    play() { effect.reset(); effect.play(); isPlaying = true; run(); },
    stop() { effect.pause(); isPlaying = false; run(); },
    dispose() {
      isPlaying = false;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibility.disconnect();
      document.removeEventListener('visibilitychange', run);
      effect.dispose();
      renderer.dispose();
      renderer.forceContextLoss(); // iOS permite pocos contextos a la vez y no los suelta enseguida
    },
  };
}
