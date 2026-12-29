// Estrella fugaz que cruza de un cuadro a otro cuando se ven juntos los de una colección.
import * as THREE from "three";

const TRAIL = 48; // puntos que forman la estela
const FADE_SECONDS = 0.8;

const vertexShader = /* glsl */ `
  attribute vec2 trail; // cuál estrella es y qué tan atrás va en su estela (0 es la punta)
  uniform vec3 from, to, lift;
  uniform float progress, level, size;
  varying vec2 vPoint;
  varying float vAlpha;

  void main() {
    // Si son varias, salen una detrás de otra.
    float turn = progress - 0.5 * trail.x;
    float t = max(0.0, turn * 1.15 - 0.3 * trail.y);
    vec3 place = mix(from, to, t) + lift * sin(3.14159 * min(1.0, t));
    vPoint = position.xy * 2.0;
    vAlpha = level * pow(1.0 - trail.y, 1.6) * smoothstep(0.0, 0.12, turn) * (1.0 - smoothstep(0.8, 1.1, turn));
    vec4 view = viewMatrix * vec4(place, 1.0);
    view.xy += position.xy * size * (trail.y == 0.0 ? 1.7 : 0.75 * (1.0 - 0.85 * trail.y));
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

// Pasa una vez por ciclo, de `inicio` a `fin`; el ciclo empieza al juntarse los cuadros.
export function createShootingStar({ cuantas, tamano, direccion, color, inicio, fin }, duracion) {
  const end = fin ?? duracion;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
  const uniforms = {
    from: { value: new THREE.Vector3() }, to: { value: new THREE.Vector3() }, lift: { value: new THREE.Vector3() },
    progress: { value: 0 },
    level: { value: 0 },
    size: { value: 0 },
    color: { value: new THREE.Vector3(r, g, b) },
  };
  const quad = new THREE.PlaneGeometry(1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute("position", quad.attributes.position);
  const trail = Float32Array.from({ length: cuantas * TRAIL * 2 }, (_, i) => (i % 2 ? ((i >> 1) % TRAIL) / TRAIL : Math.floor(i / 2 / TRAIL)));
  geometry.setAttribute("trail", new THREE.InstancedBufferAttribute(trail, 2));
  geometry.instanceCount = cuantas * TRAIL;
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, depthTest: false });
  const object = new THREE.Mesh(geometry, material);
  object.frustumCulled = false;
  object.renderOrder = 3;
  object.visible = false;

  const heading = new THREE.Vector3(Math.cos((direccion * Math.PI) / 180), Math.sin((direccion * Math.PI) / 180), 0);
  let time = 0;

  // De los dos cuadros más separados, en el sentido que pide `direccion`. Se recalcula en cada
  // imagen porque la cámara se mueve mientras la estrella pasa.
  function aim(places) {
    const centers = places.map(({ matrix }) => new THREE.Vector3().setFromMatrixPosition(matrix));
    let pair = [0, 1];
    for (let i = 0; i < centers.length; i++) {
      for (let j = i + 1; j < centers.length; j++) {
        if (centers[i].distanceTo(centers[j]) > centers[pair[0]].distanceTo(centers[pair[1]])) pair = [i, j];
      }
    }
    if (centers[pair[1]].clone().sub(centers[pair[0]]).dot(heading) < 0) pair.reverse();
    const [first, last] = pair;
    const width = (i) => new THREE.Vector3().setFromMatrixColumn(places[i].matrix, 0).length();
    const path = centers[last].clone().sub(centers[first]).normalize();
    // Sale y termina fuera de los cuadros, sobre la pared.
    uniforms.from.value.copy(centers[first]).addScaledVector(path, -0.55 * width(first));
    uniforms.to.value.copy(centers[last]).addScaledVector(path, 0.55 * width(last));
    // La columna 2 de la matriz apunta de la pared hacia quien mira.
    uniforms.lift.value.setFromMatrixColumn(places[first].matrix, 2).normalize().multiplyScalar(0.2 * width(first));
    uniforms.lift.value.addScaledVector(new THREE.Vector3().setFromMatrixColumn(places[first].matrix, 1).normalize(), 0.15 * width(first));
    uniforms.size.value = (0.02 + (tamano / 100) * 0.12) * width(first);
  }

  return {
    object,
    // `places` son los cuadros presentes: [{ matrix, aspect }]. Con la lista vacía se apaga donde iba.
    update(seconds, places) {
      const isOn = places.length > 1;
      uniforms.level.value = THREE.MathUtils.clamp(uniforms.level.value + (isOn ? seconds : -seconds) / FADE_SECONDS, 0, 1);
      if (uniforms.level.value === 0) time = 0;
      else time = (time + seconds) % duracion;
      object.visible = uniforms.level.value > 0 && time >= inicio && time <= end;
      uniforms.progress.value = ((time - inicio) / (end - inicio)) * (1 + 0.5 * (cuantas - 1));
      if (isOn) aim(places);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
