// Cuadros de papel en capas: lo impreso se abre como una caja con fondo, y sus capas salen hacia la persona.
//
// Las capas vienen ya iluminadas en una sola imagen (`sheet`): el teléfono no calcula luces ni sombras, y lo
// que se anima es idéntico a lo impreso. Aquí 1 es el ancho de la obra y z sale hacia la persona.
import * as THREE from "three";
import { createMemories } from "./paper-memories";
import { COMPAS } from "./taller/fiesta";

const OPEN_SECONDS = 1.9;
const FADE_SECONDS = 0.7;
const BURST_SECONDS = 1.6;
const BAR_SECONDS = 4 / COMPAS; // la música se pide por compases, igual que en el motor del taller
// Grosor del cartón: copias claras detrás de cada figura, que se asoman al verla de lado.
const EDGES = [0.004, 0.008];
// Hacia dónde cae la sombra por cada unidad que se separa una capa de la de atrás.
const SHADOW = [0.34, -0.5];
const TRAIL_TURN = 0.62; // parte de cada turno en que se ve pasar una estrella fugaz

// Lo que queda detrás de la pared solo se ve a través del cuadro, como por una ventana.
const inWindow = /* glsl */ `
  uniform vec3 eye;
  uniform vec4 area;
  uniform float aspect;
  void clipToWindow(vec3 p, float always) {
    vec2 q = p.z < 0.0 ? eye.xy + (p.xy - eye.xy) * eye.z / (eye.z - p.z) : p.xy;
    vec2 d = abs(vec2(q.x + 0.5, q.y / aspect + 0.5) - area.xy - area.zw * 0.5) - area.zw * 0.5;
    if ((p.z < 0.0 || always > 0.5) && max(d.x, d.y) > 0.0) discard;
  }
`;

const layerVertex = /* glsl */ `
  uniform mat4 place;
  uniform vec4 uvRect;
  varying vec2 vUv;
  varying vec3 vPlace;
  void main() {
    vUv = uvRect.xy + uv * uvRect.zw;
    vec4 local = place * vec4(position, 1.0);
    vPlace = local.xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const layerFragment = /* glsl */ `
  uniform sampler2D map;
  uniform float kind, level; // 0 la capa, 1 su canto, 2 su sombra, 3 un color parejo
  uniform vec3 color;
  varying vec2 vUv;
  varying vec3 vPlace;
  ${inWindow}
  void main() {
    clipToWindow(vPlace, kind == 2.0 ? 1.0 : 0.0);
    // La hoja llega multiplicada por su transparencia: así no se ve una orilla oscura.
    vec4 texel = kind == 3.0 ? vec4(color, 1.0) : texture2D(map, vUv);
    if (kind == 1.0) texel = vec4(color, 1.0) * texel.a;
    if (kind == 2.0) texel = vec4(color, 1.0) * texel.r;
    texel *= level;
    if (texel.a < 0.01) discard;
    gl_FragColor = texel;
  }
`;

// Las paredes de la caja: más oscuras hacia el fondo.
const wallVertex = /* glsl */ `
  uniform vec4 area;
  uniform float aspect, depth;
  varying vec3 vPlace;
  attribute vec3 corner; // lado izquierdo o derecho, abajo o arriba, y qué tan al fondo
  attribute float shade;
  varying float vShade;
  void main() {
    vShade = shade * mix(1.0, 0.45, corner.z);
    vec2 p = area.xy + corner.xy * area.zw;
    vPlace = vec3(p.x - 0.5, (p.y - 0.5) * aspect, -depth * corner.z);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vPlace, 1.0);
  }
`;
const wallFragment = /* glsl */ `
  uniform vec3 color;
  uniform float level;
  varying float vShade;
  varying vec3 vPlace;
  ${inWindow}
  void main() {
    clipToWindow(vPlace, 0.0);
    gl_FragColor = vec4(color * vShade, 1.0) * level;
  }
`;

// Lo que vuela: estrellas de papel que giran.
const flyerVertex = /* glsl */ `
  attribute vec3 tint;
  attribute float shown;
  varying vec3 vTint;
  varying float vShown;
  void main() {
    vec3 n = normalize(mat3(instanceMatrix) * vec3(0.0, 0.0, 1.0));
    vTint = tint * (0.62 + 0.38 * abs(dot(n, normalize(vec3(-0.35, 0.5, 0.8)))));
    vShown = shown;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;
const flyerFragment = /* glsl */ `
  varying vec3 vTint;
  varying float vShown;
  void main() { if (vShown < 0.01) discard; gl_FragColor = vec4(vTint, 1.0) * vShown; }
`;

// Luz: el resplandor de la luna y la estela de las estrellas fugaces.
const glowVertex = /* glsl */ `
  varying vec2 vPoint;
  void main() { vPoint = position.xy * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const glowFragment = /* glsl */ `
  uniform vec3 color;
  uniform float level, isTrail;
  varying vec2 vPoint;
  void main() {
    float round = pow(max(0.0, 1.0 - length(vPoint)), 2.2);
    float along = 0.5 + 0.5 * vPoint.x; // la cabeza va adelante
    float trail = pow(along, 2.5) * smoothstep(1.0, 0.0, abs(vPoint.y) / max(0.02, along)) * smoothstep(1.0, 0.94, vPoint.x);
    float glow = mix(round, trail, isTrail) * level;
    // Suma luz sin tapar lo de atrás.
    gl_FragColor = vec4(mix(color, vec3(1.0), glow * 0.5) * glow, 0.0);
  }
`;

const toColor = (hex) => new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));
const clamp01 = (value) => Math.min(1, Math.max(0, value));
// Sale rápido, se pasa un poco y regresa, como un resorte.
const spring = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
// Azar que se repite siempre igual.
const chance = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); };

// Suma ya multiplicada por la transparencia: sirve para papel, sombras y luz.
const BLEND = {
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
};

function starGeometry(points = 5, inner = 0.45) {
  const shape = new THREE.Shape(Array.from({ length: points * 2 }, (_, i) => {
    const angle = Math.PI / 2 + (i * Math.PI) / points, reach = i % 2 ? inner : 1;
    return new THREE.Vector2(Math.cos(angle) * reach, Math.sin(angle) * reach);
  }));
  return new THREE.ShapeGeometry(shape);
}

export function createPaperEffect({ piece, video, onVideoBlocked }) {
  const { paper, aspect } = piece;
  const object = new THREE.Group();
  const garbage = [];
  const keep = (thing) => { garbage.push(thing); return thing; };
  const shared = {
    eye: { value: new THREE.Vector3(0, 0, 3) },
    area: { value: new THREE.Vector4(0, 0, 1, 1) },
    aspect: { value: aspect },
    level: { value: 0 },
    depth: { value: 0 },
  };
  const inverse = new THREE.Matrix4();
  function findEye(renderer, scene, camera) {
    shared.eye.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse.copy(object.matrixWorld).invert());
  }

  // ---------- imágenes ----------
  let pending = 2;
  let isDisposed = false;
  function loadSheet(url) {
    const texture = keep(new THREE.Texture());
    texture.premultiplyAlpha = true;
    const image = new Image();
    image.onload = () => {
      if (isDisposed) return;
      texture.image = image;
      texture.needsUpdate = true;
      pending--;
    };
    // Sin sus capas el cuadro no se anima, pero los demás sí: no se detiene la cámara.
    image.onerror = () => console.error(`No se pudo cargar ${url}`);
    image.src = url;
    return { value: texture };
  }
  const sheet = loadSheet(paper.sheet);
  const shadows = loadSheet(paper.shadows);

  // ---------- capas ----------
  const quad = keep(new THREE.PlaneGeometry(1, 1));
  function add(mesh, order) {
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    object.add(mesh);
    return mesh;
  }
  function layerMesh(kind, map, rect, color, order, level = shared.level) {
    const mesh = new THREE.Mesh(quad, keep(new THREE.ShaderMaterial({
      ...BLEND, vertexShader: layerVertex, fragmentShader: layerFragment,
      uniforms: { ...shared, map, level, kind: { value: kind }, color: { value: toColor(color) }, uvRect: { value: new THREE.Vector4(...rect) }, place: { value: null } },
    })));
    mesh.material.uniforms.place.value = mesh.matrix;
    mesh.onBeforeRender = findEye;
    return add(mesh, order);
  }

  // Todo cabe antes de 0.5, que es donde se vuelve a pintar a la persona: ella tapa al cuadro.
  const back = layerMesh(3, sheet, [0, 0, 1, 1], paper.back, 0.01);
  const corners = [], shades = [];
  const WALLS = [[[0, 0], [0, 1], 0.75], [[1, 1], [1, 0], 1.15], [[0, 1], [1, 1], 0.55], [[1, 0], [0, 0], 1.3]];
  for (const [[ax, ay], [bx, by], shade] of WALLS) {
    corners.push(ax, ay, 0, bx, by, 0, bx, by, 1, ax, ay, 0, bx, by, 1, ax, ay, 1);
    shades.push(...Array(6).fill(shade));
  }
  const box = keep(new THREE.BufferGeometry());
  box.setAttribute("position", new THREE.BufferAttribute(new Float32Array(corners), 3));
  box.setAttribute("corner", box.attributes.position);
  box.setAttribute("shade", new THREE.BufferAttribute(new Float32Array(shades), 1));
  add(new THREE.Mesh(box, keep(new THREE.ShaderMaterial({
    ...BLEND, vertexShader: wallVertex, fragmentShader: wallFragment, uniforms: { ...shared, color: { value: toColor(paper.wall) } },
  }))), 0.02);

  const layers = paper.layers.map((layer, i) => {
    const order = 0.03 + i * 0.02;
    const shadowLevel = { value: 0 };
    return {
      ...layer,
      phase: i * 1.7,
      shadowLevel,
      shadow: layer.floor === undefined ? null : layerMesh(2, shadows, layer.uv, paper.shade, order, shadowLevel),
      edges: layer.isFlat ? [] : EDGES.map((_, k) => layerMesh(1, sheet, layer.uv, k ? "#cdbfa8" : "#efe3cd", order + 0.004 + (1 - k) * 0.003)),
      face: layerMesh(0, sheet, layer.uv, "#ffffff", order + 0.01),
    };
  });

  // ---------- luz y lo que vuela ----------
  function glowMesh(color, isTrail, order) {
    const level = { value: 0 };
    const mesh = add(new THREE.Mesh(quad, keep(new THREE.ShaderMaterial({
      ...BLEND, vertexShader: glowVertex, fragmentShader: glowFragment, uniforms: { color: { value: toColor(color) }, level, isTrail: { value: isTrail } },
    }))), order);
    return { mesh, level };
  }
  const glow = glowMesh(paper.glow.color, 0, 0.03 + paper.glow.under * 0.02 - 0.001);
  glow.mesh.scale.setScalar(paper.glow.size);
  const trails = paper.trails.map(({ color }) => glowMesh(color, 1, 2.1));

  const { count, colors, reach } = paper.flyers;
  const star = keep(starGeometry());
  star.setAttribute("tint", new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: count }, (_, i) => toColor(colors[i % colors.length]).toArray()).flat()), 3));
  const shown = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
  star.setAttribute("shown", shown);
  const flyers = add(keep(new THREE.InstancedMesh(star, keep(new THREE.ShaderMaterial({ ...BLEND, vertexShader: flyerVertex, fragmentShader: flyerFragment })), count)), 2);
  const stars = Array.from({ length: count }, (_, i) => ({
    turn: i / count, way: i % 3 ? 1 : -1, speed: 0.035 + chance(i, 2) * 0.04, phase: chance(i, 3) * 6.3,
    size: 0.016 + chance(i, 4) * 0.02, pace: 0.6 + chance(i, 5) * 0.9,
  }));

  // Solo los pedidos personalizados traen recuerdos.
  const memories = piece.memories && video
    ? keep(createMemories({ memories: piece.memories, aspect, video, onVideoBlocked, eye: shared.eye, level: shared.level, blend: BLEND }))
    : null;
  if (memories) object.add(memories.object);

  // ---------- movimiento ----------
  let isPlaying = false;
  let time = 0;
  let burst = 0;
  const matrix = new THREE.Matrix4(), spin = new THREE.Quaternion(), euler = new THREE.Euler(), at = new THREE.Vector3(), size = new THREE.Vector3();

  function placeLayers(open) {
    const heights = new Map();
    for (const layer of layers) {
      const { x, y, w, h, z, sway = 0, float = 0, drift = 0, pivot, delay = 0, phase, face, edges, shadow, floor } = layer;
      const t = clamp01((open - delay) / (1 - delay));
      const out = t ? spring(t) : 0;
      // Las que cuelgan de lo mismo se mecen juntas.
      const angle = sway * out * Math.sin(time * (pivot?.pace ?? 1.25) + (pivot?.phase ?? phase));
      const [px, py] = pivot ? [pivot.x, pivot.y] : [x, y];
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const cx = px + (x - px) * cos - (y - py) * sin + drift * out;
      const cy = py + (x - px) * sin + (y - py) * cos + float * out * Math.sin(time * 1.1 + phase);
      const cz = z * out + 0.0004;
      heights.set(layer.id, cz);
      const put = (mesh, dx, dy, dz) => {
        mesh.position.set(cx + dx, cy + dy, dz);
        mesh.rotation.z = angle;
        mesh.scale.set(w, h, 1);
        mesh.updateMatrix(); // el shader la lee antes de que Three.js la calcule
      };
      put(face, 0, 0, cz);
      edges.forEach((mesh, k) => put(mesh, 0, 0, cz - EDGES[k] * clamp01(out)));
      if (!shadow) continue;
      const ground = floor === "back" ? -shared.depth.value : heights.get(floor);
      const gap = Math.max(0, cz - ground);
      put(shadow, gap * SHADOW[0], gap * SHADOW[1], ground + 0.002);
      layer.shadowLevel.value = shared.level.value * 0.5 * clamp01(gap * 12) / (1 + gap * 1.2);
    }
  }

  function placeStars(open) {
    const out = clamp01(open * 1.3 - 0.2);
    stars.forEach((one, i) => {
      const q = time * one.pace + one.phase, a = one.turn * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a), wide = 1 + 0.12 * Math.sin(1.3 * q) + burst * 0.25;
      const e = out * (1 + burst * 0.1);
      // Rodean el marco, no un círculo: así no tapan a la pareja.
      at.set(Math.sign(c) * Math.abs(c) ** 0.55 * reach.x * wide * e, Math.sign(s) * Math.abs(s) ** 0.55 * reach.y * wide * e, (0.2 + 0.17 * Math.sin(0.8 * q) + burst * 0.12) * e);
      spin.setFromEuler(euler.set(0.4 * Math.sin(q), q * 1.2, 0.5 * Math.sin(q * 1.3)));
      flyers.setMatrixAt(i, matrix.compose(at, spin, size.setScalar(Math.max(0.0001, one.size * e * (1 + burst * 0.7)))));
      shown.setX(i, out > 0.02 ? shared.level.value : 0);
    });
    flyers.instanceMatrix.needsUpdate = true;
    shown.needsUpdate = true;
  }

  function placeLights(open) {
    const moon = paper.glow;
    glow.mesh.position.set(moon.x, moon.y, moon.z * open);
    glow.level.value = shared.level.value * open * (0.5 + 0.08 * Math.sin(time * 1.7) + burst * 0.35);
    trails.forEach(({ mesh, level }, i) => {
      const { from, to, every, wait } = paper.trails[i];
      const t = (((time - wait) / every) % 1 + 1) % 1 / TRAIL_TURN;
      const isOn = open > 0.9 && time > wait && t < 1;
      level.value = isOn ? shared.level.value * Math.sin(Math.PI * t) ** 0.6 : 0;
      mesh.visible = isOn;
      if (!isOn) return;
      mesh.position.set(...from.map((v, k) => v + (to[k] - v) * t));
      mesh.rotation.z = Math.atan2(to[1] - from[1], to[0] - from[0]);
      mesh.scale.set(0.5, 0.035, 1);
    });
  }

  function draw(seconds = 0) {
    shared.level.value = clamp01(time / FADE_SECONDS);
    const open = clamp01((time - FADE_SECONDS * 0.6) / OPEN_SECONDS);
    shared.depth.value = paper.depth * open * open * (3 - 2 * open);
    const { x, y, z: width, w: height } = shared.area.value;
    back.position.set(x + width / 2 - 0.5, (y + height / 2 - 0.5) * aspect, -shared.depth.value);
    back.scale.set(width * 1.02, height * aspect * 1.02, 1);
    back.updateMatrix();
    placeLayers(open);
    placeStars(open);
    placeLights(open);
    memories?.update(time, open, seconds);
  }

  const effect = {
    object,
    // Lo pone magic-engine.js: (nombre, segundos que faltan, cuánto dura, número).
    alSuceso: null,
    isReady: () => pending === 0,
    setArea: (area) => shared.area.value.set(area.x, area.y, area.width, area.height),
    play: () => { isPlaying = true; memories?.play(); },
    pause: () => { isPlaying = false; memories?.pause(); },
    reset: () => { time = 0; burst = 0; memories?.reset(); },
    // Al tocar el cuadro, las estrellas se abren y la luna se enciende. Avisa que sí hizo algo.
    tocar(u, v) {
      if (memories?.touch(u - 0.5, (v - 0.5) * aspect)) return true;
      if (u < 0 || u > 1 || v < 0 || v > 1) return false;
      burst = 1;
      return true;
    },
    update(seconds) {
      if (isPlaying && pending === 0) {
        // Sin este aviso solo suena el ambiente: la melodía espera a que el cuadro marque cada compás.
        const bar = Math.floor((time + seconds) / BAR_SECONDS);
        if (time === 0 || bar !== Math.floor(time / BAR_SECONDS)) effect.alSuceso?.("compas", 0, BAR_SECONDS, bar);
        time += seconds;
        burst = Math.max(0, burst - seconds / BURST_SECONDS);
        for (const one of stars) one.turn += seconds * one.speed * one.way * (1 + burst * 4);
      }
      draw(seconds);
    },
    dispose() {
      isDisposed = true;
      for (const thing of garbage) thing.dispose();
    },
  };
  return effect;
}
