// El juego entre la persona y los cuadros. El cuadro le lanza piezas que se le quedan encima, y al pasar la
// mano por delante salen volando de ahí. Va aparte de la animación de cada obra, que no cambia.
import * as THREE from "three";
import { createContactDetector } from "./contact";
import { aim, createPiece, findShoulder, KINDS, movePiece, visibility } from "./loose-pieces";

// Con más, le tapan la cara.
const MAX_PIECES = 32;
const BURST = 7;
const THROW = 4;
// Cada cuánto le lanza algo a la persona, en segundos.
const THROW_EVERY = [2.2, 4];

// Se dibujan en el plano de la pantalla: `place` es el punto de la cámara y el giro solo se nota en los ladrillos.
const placeOnScreen = /* glsl */ `
  uniform vec2 visible; // parte de la cámara que cabe en la pantalla
  uniform float aspect;
  attribute vec4 place; // x, y, tamaño, giro
  attribute vec4 look;  // color y qué tan visible está
  varying vec4 vLook;
  // Pegado a la cámara: queda delante de las piezas del cuadro.
  vec4 onScreen(vec3 offset) {
    vec2 at = vec2(place.x + offset.x, place.y - offset.y) / vec2(aspect, 1.0) - 0.5;
    return vec4(at.x / visible.x * 2.0, -at.y / visible.y * 2.0, -0.99 - offset.z * 0.05, 1.0);
  }
`;
const brickVertex = /* glsl */ `
  ${placeOnScreen}
  varying vec3 vNormal;
  mat3 spin(float a) {
    float b = a * 0.7 + 0.5;
    return mat3(cos(a), sin(a), 0.0, -sin(a), cos(a), 0.0, 0.0, 0.0, 1.0)
      * mat3(1.0, 0.0, 0.0, 0.0, cos(b), sin(b), 0.0, -sin(b), cos(b));
  }
  void main() {
    mat3 turned = spin(place.w);
    vNormal = turned * normal;
    vLook = look;
    gl_Position = onScreen(turned * position * place.z * look.a);
  }
`;
const brickFragment = /* glsl */ `
  varying vec3 vNormal;
  varying vec4 vLook;
  void main() {
    vec3 n = normalize(vNormal);
    float light = 0.5 + 0.55 * max(0.0, dot(n, normalize(vec3(-0.4, 0.8, 0.6))));
    float shine = pow(max(0.0, dot(n, normalize(vec3(-0.2, 0.5, 0.9)))), 24.0) * 0.35;
    gl_FragColor = vec4(vLook.rgb * light + shine, 1.0);
  }
`;
const spriteVertex = /* glsl */ `
  ${placeOnScreen}
  varying vec2 vPoint;
  varying float vTurn;
  void main() {
    vPoint = position.xy * 2.0;
    vTurn = place.w;
    vLook = look;
    gl_Position = onScreen(vec3(position.xy * place.z, 0.0));
  }
`;
const spriteFragment = /* glsl */ `
  uniform int kind; // 0 estrella, 1 gota, 2 burbuja
  varying vec2 vPoint;
  varying float vTurn;
  varying vec4 vLook;
  void main() {
    float r = length(vPoint);
    if (r > 1.0) discard;
    vec3 color = vLook.rgb;
    float alpha;
    if (kind == 0) {
      float rays = max(0.0, 1.0 - abs(vPoint.x * vPoint.y) * 40.0) * pow(1.0 - r, 1.5);
      float core = pow(1.0 - r, 3.0) * 1.6;
      alpha = min(1.0, (core + rays * 0.7) * (0.75 + 0.25 * sin(vTurn * 5.0)));
      color = mix(color, vec3(1.0), smoothstep(0.4, 1.0, core));
    } else if (kind == 1) {
      alpha = smoothstep(1.0, 0.75, r) * 0.85;
      color = mix(color, vec3(1.0), smoothstep(0.5, 0.0, length(vPoint - vec2(-0.3, 0.35))));
    } else {
      float edge = smoothstep(0.62, 0.95, r) * smoothstep(1.0, 0.95, r);
      float shine = smoothstep(0.24, 0.05, length(vPoint - vec2(-0.4, 0.42)));
      alpha = 0.1 + edge * 0.65 + shine * 0.9;
      color = mix(mix(color, 0.6 + 0.4 * cos(6.28 * (vPoint.y * 0.5 + vec3(0.0, 0.33, 0.67))), edge * 0.45), vec3(1.0), shine);
    }
    gl_FragColor = vec4(color, alpha * vLook.a);
  }
`;

// Un ladrillo de 2 x 2 con sus botones.
function brickGeometry() {
  const [body, stud] = [new THREE.BoxGeometry(1, 0.6, 1), new THREE.CylinderGeometry(0.15, 0.15, 0.16, 10)];
  const parts = [body, ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, z]) => stud.clone().translate(x * 0.24, 0.38, z * 0.24))].map((part) => part.toNonIndexed());
  const geometry = new THREE.InstancedBufferGeometry();
  for (const name of ["position", "normal"]) {
    const values = parts.flatMap((part) => [...part.getAttribute(name).array]);
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, 3));
  }
  for (const part of [body, stud, ...parts]) part.dispose();
  return geometry;
}
function spriteGeometry() {
  const quad = new THREE.PlaneGeometry(1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute("position", quad.attributes.position);
  return geometry;
}

const SPRITES = ["stars", "drops", "bubbles"];
const toColor = (hex) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
const between = (low, high) => low + Math.random() * (high - low);

// `onContact(id, u, v)`: alguien tocó ese cuadro; `u`, `v` van de 0 a 1 desde abajo a la izquierda.
export function createPersonPlay({ onContact }) {
  const uniforms = { visible: { value: new THREE.Vector2(1, 1) }, aspect: { value: 1 } };
  const object = new THREE.Group();
  const layers = new Map(Object.keys(KINDS).map((kind) => {
    const isBrick = kind === "bricks";
    const geometry = isBrick ? brickGeometry() : spriteGeometry();
    for (const name of ["place", "look"]) {
      const attribute = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PIECES * 4), 4);
      attribute.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(name, attribute);
    }
    const material = new THREE.ShaderMaterial({
      uniforms: { ...uniforms, kind: { value: SPRITES.indexOf(kind) } },
      vertexShader: isBrick ? brickVertex : spriteVertex,
      fragmentShader: isBrick ? brickFragment : spriteFragment,
      transparent: !isBrick, depthTest: isBrick, depthWrite: isBrick, side: THREE.DoubleSide,
      blending: kind === "stars" ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    // Después de la persona, que se dibuja en 0.5. Los ladrillos son opacos y Three.js los pintaría antes que ella.
    material.transparent = true;
    mesh.renderOrder = 5;
    mesh.visible = false;
    object.add(mesh);
    return [kind, mesh];
  }));

  const contacts = createContactDetector();
  let pieces = [];
  let nextThrow = 0;

  const add = (play, from, speed, scale) => {
    if (pieces.length >= MAX_PIECES) pieces.shift();
    pieces.push(createPiece(play.kind, {
      ...from, ...speed, size: scale * between(0.75, 1.25),
      shade: toColor(play.colors[Math.floor(Math.random() * play.colors.length)]), spin: between(-6, 6),
    }));
  };

  return {
    object,
    setVisible: (width, height) => uniforms.visible.value.set(width, height),
    get count() { return pieces.length; },
    // `covers`: los cuadros a la vista, [{ id, play, project }]. `play`: { kind, colors }.
    // `body`: la persona, o null. `aspect`: ancho entre alto de la cámara.
    update(now, seconds, body, covers, aspect) {
      uniforms.aspect.value = aspect;
      const at = (project, u, v) => {
        const { x, y } = project(u, v);
        return { x: x * aspect, y };
      };
      for (const { id, play, project } of covers) {
        const touch = contacts.check(id, now, body, project);
        if (!touch) continue;
        onContact(id, touch.u, 1 - touch.v);
        if (!play) continue;
        const scale = pieceSize(at, project);
        for (let i = 0; i < BURST; i++) add(play, at(project, touch.u, touch.v), { vx: between(-0.35, 0.35), vy: play.kind === "bubbles" ? between(-0.3, 0.1) : between(-0.75, -0.25) }, scale);
      }

      const throwers = covers.filter(({ play }) => play);
      if (!body || throwers.length === 0) nextThrow = Math.max(nextThrow, now + 600);
      else if (now >= nextThrow) {
        nextThrow = now + between(...THROW_EVERY) * 1000;
        const { play, project } = throwers[Math.floor(Math.random() * throwers.length)];
        const scale = pieceSize(at, project);
        for (let i = 0; i < THROW; i++) {
          const target = findShoulder(body, aspect);
          if (!target) break;
          const from = at(project, between(0.15, 0.85), between(0.1, 0.6));
          // Cae desde un poco más arriba, para que llegue por encima y no de lado.
          add(play, from, aim(play.kind, from, { x: target.x, y: target.y - 0.03 }, between(0.9, 1.5)), scale);
        }
      }

      pieces = pieces.filter((piece) => movePiece(piece, Math.min(seconds, 0.05), body, aspect));
      for (const [kind, mesh] of layers) {
        const mine = pieces.filter((piece) => piece.kind === kind);
        mesh.visible = mine.length > 0;
        if (!mesh.visible) continue;
        mesh.geometry.instanceCount = mine.length;
        const { place, look } = mesh.geometry.attributes;
        mine.forEach((piece, i) => {
          const grown = piece.poppedAt === null ? 1 : 1 + (piece.age - piece.poppedAt) * 3;
          place.setXYZW(i, piece.x, piece.y, piece.size * grown, piece.turn);
          look.setXYZW(i, piece.shade.r, piece.shade.g, piece.shade.b, visibility(piece));
        });
        place.needsUpdate = look.needsUpdate = true;
      }
    },
    dispose() {
      for (const mesh of layers.values()) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}

// Las piezas van con el tamaño del cuadro en la imagen, para que parezcan salir de él.
function pieceSize(at, project) {
  const [a, b] = [at(project, 0, 0.5), at(project, 1, 0.5)];
  return Math.min(0.06, Math.max(0.012, Math.hypot(b.x - a.x, b.y - a.y) * 0.07));
}
