// Efecto "bañera" de Matías: no necesita video, todo se dibuja a partir de la imagen de la obra.
import * as THREE from "three";
import {
  bathFragmentShader,
  bathVertexShader,
  floatingFragmentShader,
  floatingVertexShader,
} from "./bath-shader";

const FADE_SECONDS = 1.2;

// De dónde salen las burbujas: los montones de espuma de la obra.
const FOAM = [[0.08, 0.16], [0.14, 0.2], [0.36, 0.14], [0.45, 0.14], [0.62, 0.18], [0.67, 0.24], [0.82, 0.32], [0.92, 0.34]];
const BUBBLES_PER_SPOT = 4;
const CIGAR_TIP = [0.7, 0.73];
const PUFFS = 14;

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

  return {
    object,
    isReady: () => true,
    setArea: (area) => uniforms.area.value.set(area.x, area.y, area.width, area.height),
    play: () => { isPlaying = true; },
    pause: () => { isPlaying = false; },
    reset: () => { uniforms.reveal.value = 0; },
    update(seconds) {
      if (!isPlaying) return;
      uniforms.time.value += seconds;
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
