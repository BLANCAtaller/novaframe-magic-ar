// Se carga aparte, con import(): three y el motor pesan demasiado para la primera carga.
import * as THREE from 'three';
import { ESPACIAL, ESTATUA, GEISHA, GRAN_OLA, NOCHE_ESTRELLADA, NUBES_ROSAS, RODANO, TERRAZA, WORMHOLE } from '@/lib/magic/taller/aprobadas';
import { crearEfecto } from '@/lib/magic/taller/motor';
import { limpiarAnimacion } from '@/lib/magic/taller/tipos';
import { MARGIN } from '@/data/vivas';

// Animaciones aprobadas en el taller, sin cambios. Las piezas impresas usan la imagen completa con la que se
// animaron: la de la tienda está recortada a la medida impresa y movería las zonas.
// `yaw`: hasta dónde se gira. En estas la figura se levanta mucho y vista muy de lado se deforma.
const ANIMATIONS = {
  'la-noche-estrellada': { animation: NOCHE_ESTRELLADA },
  'la-gran-ola': { animation: GRAN_OLA },
  'noche-sobre-el-rodano': { animation: RODANO },
  'terraza-de-cafe': { animation: TERRAZA },
  'astronauta-nubes-rosas': { animation: NUBES_ROSAS, image: '/images/animadas/astronauta-nubes-rosas.webp' },
  'astronauta-wormhole': { animation: WORMHOLE, image: '/images/animadas/astronauta-wormhole.webp', yaw: 0.85 },
  'astronauta-espacial': { animation: ESPACIAL, image: '/images/animadas/astronauta-espacial.webp', yaw: 0.62 },
  'geisha-pop-art': { animation: GEISHA, image: '/images/animadas/geisha-pop-art.webp', yaw: 0.85 },
  'estatua-bubblegum': { animation: ESTATUA, image: '/images/animadas/estatua-bubblegum.webp', yaw: 0.62 },
};

const FOV = 30;
const DEPTH = 0.026; // canto del bastidor, en anchos de obra
const LIMIT = { yaw: 1.2, up: 0.7, down: -0.3 }; // los mismos del visor del taller
const RETURN_MS = 7000;
const SLOW_MS = 26;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export const canAnimate = (slug) => Object.hasOwn(ANIMATIONS, slug);

async function loadImage(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

/** Una sola escena para todas las obras: los teléfonos permiten pocos lienzos WebGL a la vez. */
export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // el motor ya entrega el color final
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 60);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1, DEPTH), new THREE.MeshBasicMaterial({ color: 0x24272d }));
  body.position.z = -DEPTH / 2 - 0.006;

  let effect = null;
  let aspect = 1; // alto entre ancho
  let box = null;
  let ratio = Math.min(2, window.devicePixelRatio);
  let light = false;
  let maxYaw = LIMIT.yaw;
  let request = 0;
  let clock = 0;
  let slow = 0;
  let touchedAt = -Infinity;
  const goal = { yaw: -0.26, pitch: 0 };
  const now = { ...goal };

  const frame = () => {
    if (!box || !effect) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(box.width, box.height, false);
    camera.aspect = box.width / box.height;
    // La obra debe medir lo mismo que su imagen quieta, para que no brinque al cobrar vida.
    const distance = ((aspect * MARGIN) / 2) / Math.tan((FOV * Math.PI) / 360);
    camera.fov = (2 * Math.atan(box.height / box.art / 2 / distance) * 180) / Math.PI;
    camera.userData.distance = distance;
    camera.updateProjectionMatrix();
  };

  const draw = () => {
    const { distance } = camera.userData;
    camera.position.set(Math.sin(now.yaw) * Math.cos(now.pitch) * distance, Math.sin(now.pitch) * distance, Math.cos(now.yaw) * Math.cos(now.pitch) * distance);
    camera.lookAt(0, 0, 0);
    // De lado se aplana lo que flota, igual que en la cámara.
    if (effect) effect.object.scale.z = 1 - 0.35 * clamp((Math.abs(now.yaw) - 0.35) / 0.5, 0, 1);
    renderer.render(scene, camera);
  };

  const clear = () => {
    if (!effect) return;
    scene.remove(effect.object, body);
    effect.dispose();
    effect = null;
  };

  return {
    /** Prepara otra obra. Devuelve false si mientras tanto se pidió una distinta. */
    async show(slug, fallbackImage) {
      const id = ++request;
      const { animation, image: own } = ANIMATIONS[slug];
      const image = await loadImage(own ?? fallbackImage);
      if (id !== request) return false;
      clear();
      maxYaw = ANIMATIONS[slug].yaw ?? LIMIT.yaw;
      goal.yaw = clamp(goal.yaw, -maxYaw, maxYaw);
      now.yaw = clamp(now.yaw, -maxYaw, maxYaw);
      aspect = image.naturalHeight / image.naturalWidth;
      effect = crearEfecto({ piece: { aspect }, image, animacion: limpiarAnimacion({ duracion: 12, ...animation }) });
      if (light) effect.setCalidad('ligera');
      effect.play();
      // La entrada ya ocurrió: la obra está a la vista. Se adelanta para seguir donde está la imagen quieta.
      const entrance = animation.entrada === 'pintar' ? 6.2 : 2;
      for (let t = 0; t < entrance; t += 0.1) effect.update(0.1);
      effect.tiempo = 0.01;
      body.scale.set(1, aspect, 1);
      scene.add(body, effect.object);
      frame();
      // Compilar sin detener la página: si no, el primer giro se traba.
      await renderer.compileAsync(scene, camera);
      if (id !== request) return false;
      draw();
      return true;
    },
    /** `width` y `height`: el lienzo; `art`: el ancho de la obra quieta. Todo en px. */
    resize(next) { box = next; frame(); if (effect) draw(); },
    turn(dx, dy) {
      goal.yaw = clamp(goal.yaw - dx * 0.007, -maxYaw, maxYaw);
      goal.pitch = clamp(goal.pitch + dy * 0.005, LIMIT.down, LIMIT.up);
      touchedAt = performance.now();
    },
    /** Un cuadro. `playing` mueve la animación; el giro responde aunque esté en pausa. */
    tick(time, playing) {
      if (!effect || !box) return;
      const ms = clock ? time - clock : 16;
      clock = time;
      const seconds = Math.min(0.05, ms / 1000);
      const swaying = playing && time - touchedAt > RETURN_MS;
      // En pausa y ya quieto no se gasta batería en dibujar lo mismo.
      if (!playing && Math.hypot(goal.yaw - now.yaw, goal.pitch - now.pitch) < 0.0005) return;
      if (swaying) {
        goal.yaw = 0.5 * Math.sin(time * 0.00042 - 0.55);
        goal.pitch = 0.05 * Math.sin(time * 0.0003);
      }
      const ease = 1 - Math.exp(-seconds * (swaying ? 1.6 : 14));
      now.yaw += (goal.yaw - now.yaw) * ease;
      now.pitch += (goal.pitch - now.pitch) * ease;
      if (playing) effect.update(seconds);
      draw();
      // En un teléfono que no alcanza se baja primero la nitidez y luego las copias.
      slow = ms > SLOW_MS && ms < 200 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 24) {
        slow = 0;
        if (ratio > 1) { ratio = Math.max(1, ratio - 0.35); frame(); }
        else if (!light) { light = true; effect.setCalidad('ligera'); }
        else if (ratio > 0.75) { ratio = 0.75; frame(); }
      }
    },
    rest() { clock = 0; slow = 0; },
    dispose() {
      request += 1;
      clear();
      body.geometry.dispose();
      body.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
    // Para las pruebas: hacia dónde mira y con qué calidad.
    get state() { return { yaw: now.yaw, pitch: now.pitch, ratio, light }; },
  };
}
