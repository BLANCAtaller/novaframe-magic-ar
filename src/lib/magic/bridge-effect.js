// Luces que viajan de un cuadro a otro cuando se ven juntos los de una colección.
import * as THREE from "three";
import { MAX_PIECES_AT_ONCE } from "./magic-rules";

const FADE_SECONDS = 0.8;

const vertexShader = /* glsl */ `
  attribute vec4 seed;
  uniform vec3 centers[${MAX_PIECES_AT_ONCE}], rights[${MAX_PIECES_AT_ONCE}], ups[${MAX_PIECES_AT_ONCE}], fronts[${MAX_PIECES_AT_ONCE}];
  uniform int count;
  uniform float time, level, size, speed, reach;
  varying vec2 vPoint;
  varying float vAlpha;

  void main() {
    int from = int(seed.x * float(count));
    int to = (from + 1) % count;
    float t = fract(time * speed * (0.6 + 0.8 * seed.y) + seed.z);
    float azar = fract(seed.w * 17.3);
    // Sale y llega a un punto distinto de cada cuadro, para que no parezca un solo hilo.
    vec3 start = centers[from] + rights[from] * (seed.y - 0.5) * 0.7 + ups[from] * (seed.w - 0.5) * 0.7;
    vec3 end = centers[to] + rights[to] * (azar - 0.5) * 0.7 + ups[to] * (seed.y - 0.5) * 0.7;
    float arc = sin(t * 3.14159);
    vec3 place = mix(start, end, smoothstep(0.0, 1.0, t));
    place += mix(fronts[from], fronts[to], t) * (0.03 + arc * reach * (0.3 + 0.7 * azar));
    place += mix(ups[from], ups[to], t) * arc * reach * (seed.w - 0.35);

    vPoint = position.xy * 2.0;
    vAlpha = level * pow(arc, 0.6) * (0.6 + 0.4 * sin(time * 6.0 + seed.w * 40.0));
    vec4 view = viewMatrix * vec4(place, 1.0);
    // El tamaño va con el del cuadro, no con la pantalla.
    view.xy += position.xy * size * (0.5 + azar) * mix(length(rights[from]), length(rights[to]), t);
    gl_Position = projectionMatrix * view;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 color;
  varying vec2 vPoint;
  varying float vAlpha;

  void main() {
    float glow = pow(max(0.0, 1.0 - length(vPoint)), 1.8);
    if (glow * vAlpha < 0.004) discard;
    gl_FragColor = vec4(mix(color, vec3(1.0), smoothstep(0.45, 1.0, glow)), glow * vAlpha);
  }
`;

export function createBridgeEffect({ cantidad, tamano, velocidad, alcance, color }) {
  const vectors = () => Array.from({ length: MAX_PIECES_AT_ONCE }, () => new THREE.Vector3());
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
  const uniforms = {
    centers: { value: vectors() }, rights: { value: vectors() }, ups: { value: vectors() }, fronts: { value: vectors() },
    count: { value: 1 },
    time: { value: 0 },
    level: { value: 0 },
    size: { value: 0.02 + (tamano / 100) * 0.12 },
    // Misma escala de velocidad que las partículas del taller.
    speed: { value: 0.04 * 2 ** (velocidad / 22) },
    reach: { value: alcance / 100 },
    color: { value: new THREE.Vector3(r, g, b) },
  };

  const quad = new THREE.PlaneGeometry(1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute("position", quad.attributes.position);
  geometry.setAttribute("seed", new THREE.InstancedBufferAttribute(new Float32Array(cantidad * 4).map(() => Math.random()), 4));
  geometry.instanceCount = cantidad;
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, depthTest: false });
  const object = new THREE.Mesh(geometry, material);
  object.frustumCulled = false;
  object.renderOrder = 3;
  object.visible = false;

  return {
    object,
    // `places` son los cuadros presentes: [{ matrix, aspect }]. Con la lista vacía se apaga en su
    // último lugar: la posición de un cuadro que ya no se ve no sirve.
    update(seconds, places) {
      const isOn = places.length > 1;
      uniforms.time.value += seconds;
      uniforms.level.value = THREE.MathUtils.clamp(uniforms.level.value + (isOn ? seconds : -seconds) / FADE_SECONDS, 0, 1);
      object.visible = uniforms.level.value > 0;
      if (!isOn) return;
      uniforms.count.value = places.length;
      places.forEach(({ matrix, aspect }, i) => {
        uniforms.centers.value[i].setFromMatrixPosition(matrix);
        uniforms.rights.value[i].setFromMatrixColumn(matrix, 0);
        uniforms.ups.value[i].setFromMatrixColumn(matrix, 1).multiplyScalar(aspect);
        uniforms.fronts.value[i].setFromMatrixColumn(matrix, 2);
      });
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
