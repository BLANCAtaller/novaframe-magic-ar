// Efecto "bañera" de Matías: no necesita video, todo se dibuja a partir de la imagen de la obra.
import * as THREE from "three";
import {
  bathFragmentShader,
  bathVertexShader,
  floatingFragmentShader,
  floatingVertexShader,
} from "./bath-shader";
import { bubbleAt } from "./bubbles";

const FADE_SECONDS = 1.2;

// De dónde salen las burbujas: los montones de espuma de la obra.
const FOAM = [[0.08, 0.16], [0.14, 0.2], [0.36, 0.14], [0.45, 0.14], [0.62, 0.18], [0.67, 0.24], [0.82, 0.32], [0.92, 0.34]];
const BUBBLES_PER_SPOT = 4;
const CIGAR_TIP = [0.7, 0.73];
const PUFFS = 14;
// Mover el dedo más que esto, en pixeles, es arrastrar la burbuja y no tronarla.
const DRAG_PX = 10;

export function createBathEffect({ piece, image }) {
  const texture = new THREE.Texture(image);
  texture.needsUpdate = true;

  // Un mismo objeto para los dos materiales: al cambiarlo se actualizan ambos.
  const uniforms = {
    map: { value: texture },
    aspect: { value: piece.aspect },
    area: { value: new THREE.Vector4(0, 0, 1, 1) },
    time: { value: 0 },
    reveal: { value: 0 },
  };

  const scene = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({ uniforms, vertexShader: bathVertexShader, fragmentShader: bathFragmentShader, transparent: true })
  );

  const seeds = [
    // El azar del humo va repartido parejo para que la columna no salga a borbotones.
    ...Array.from({ length: PUFFS }, (_, i) => [...CIGAR_TIP, i / PUFFS / 7.3, 1]),
    ...FOAM.flatMap(([x, y]) =>
      Array.from({ length: BUBBLES_PER_SPOT }, () => [x + (Math.random() - 0.5) * 0.08, y, Math.random(), 0])
    ),
  ];
  const quad = new THREE.PlaneGeometry(1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute("position", quad.attributes.position);
  geometry.setAttribute("seed", new THREE.InstancedBufferAttribute(new Float32Array(seeds.flat()), 4));
  // Lo que la persona le hizo a cada burbuja; ver `touch` en el shader.
  const touches = new THREE.InstancedBufferAttribute(new Float32Array(seeds.length * 4).fill(-1), 4);
  geometry.setAttribute("touch", touches);
  geometry.instanceCount = seeds.length;

  const floating = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: floatingVertexShader,
      fragmentShader: floatingFragmentShader,
      transparent: true,
      // Son translúcidos: si escribieran profundidad se recortarían unos a otros.
      depthWrite: false,
    })
  );
  floating.renderOrder = 1;

  const object = new THREE.Group();
  object.add(scene, floating);
  // El shader mueve los vértices, así que Three.js no puede calcular bien si están en pantalla.
  scene.frustumCulled = false;
  floating.frustumCulled = false;
  let isPlaying = false;
  let held = null; // la burbuja que tiene el dedo: { index, turn, start, point, isDragged }

  const point = new THREE.Vector3();
  function bubble(index) {
    const { x, y, z, w } = uniforms.area.value;
    const place = bubbleAt(seeds[index], { time: uniforms.time.value, aspect: piece.aspect, area: { x, y, width: z, height: w } });
    const isTouched = touches.getW(index) === place.turn;
    return { ...place, dx: isTouched ? touches.getX(index) : 0, dy: isTouched ? touches.getY(index) : 0, isPopped: isTouched && touches.getZ(index) >= 0 };
  }
  function toScreen({ x, y, z, dx, dy }, { camera, width, height }) {
    point.set(x + dx, y + dy, z).applyMatrix4(object.matrixWorld).project(camera);
    return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height };
  }
  function setTouch(index, dx, dy, poppedAt, turn) {
    touches.setXYZW(index, dx, dy, poppedAt, turn);
    touches.needsUpdate = true;
  }

  // La burbuja más cercana al dedo, o null si ninguna quedó a su alcance.
  function findBubble(pointer) {
    let best = null;
    for (let index = PUFFS; index < seeds.length; index++) {
      const place = bubble(index);
      if (place.isPopped || place.life < 0.03) continue;
      const center = toScreen(place, pointer);
      const edge = toScreen({ ...place, x: place.x + place.size }, pointer);
      const reach = Math.max(pointer.radius, Math.abs(edge.x - center.x));
      const distance = Math.hypot(center.x - pointer.x, center.y - pointer.y);
      if (distance <= reach && distance < (best?.distance ?? Infinity)) best = { index, distance, turn: place.turn };
    }
    return best;
  }

  // Lleva la burbuja al dedo. Se repite en cada imagen: ella y el cuadro siguen moviéndose.
  function follow({ index, turn, pointer }) {
    const place = bubble(index);
    if (place.turn !== turn) return;
    point.set((pointer.x / pointer.width) * 2 - 1, 1 - (pointer.y / pointer.height) * 2, 0.5).unproject(pointer.camera);
    const origin = object.worldToLocal(new THREE.Vector3().setFromMatrixPosition(pointer.camera.matrixWorld));
    const direction = object.worldToLocal(point).sub(origin);
    const reach = (place.z - origin.z) / direction.z;
    setTouch(index, origin.x + direction.x * reach - place.x, origin.y + direction.y * reach - place.y, -1, turn);
  }

  return {
    object,
    isReady: () => true,
    setArea: (area) => uniforms.area.value.set(area.x, area.y, area.width, area.height),
    play: () => { isPlaying = true; },
    pause: () => { isPlaying = false; },
    reset: () => { uniforms.reveal.value = 0; held = null; },
    // Un toque truena la burbuja y arrastrar la mueve. Devuelve si había una bajo el dedo.
    touch(type, pointer) {
      if (type === "start") {
        const found = findBubble(pointer);
        held = found && { ...found, start: pointer, pointer, isDragged: false };
        return Boolean(held);
      }
      if (!held) return false;
      held.pointer = pointer;
      held.isDragged ||= Math.hypot(pointer.x - held.start.x, pointer.y - held.start.y) > DRAG_PX;
      if (type === "end") {
        const { index, turn, isDragged } = held;
        const { dx, dy, turn: now } = bubble(index);
        if (!isDragged && now === turn) {
          setTouch(index, dx, dy, uniforms.time.value, turn);
          // En Android se siente un golpecito; iPhone no lo permite desde el navegador.
          navigator.vibrate?.(10);
        }
        held = null;
      }
      return true;
    },
    update(seconds) {
      if (!isPlaying) return;
      uniforms.time.value += seconds;
      if (held?.isDragged) follow(held);
      uniforms.reveal.value = Math.min(1, uniforms.reveal.value + seconds / FADE_SECONDS);
    },
    dispose() {
      for (const mesh of [scene, floating]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      texture.dispose();
    },
  };
}
