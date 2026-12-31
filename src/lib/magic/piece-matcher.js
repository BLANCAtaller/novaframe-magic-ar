// Dice si una obra está en la imagen y dónde, comparando los puntos de feature-detector con los de su
// archivo de reconocimiento.
//
// El de MindAR supone que el cuadro se ve de frente, solo girado o más chico: de lado casi nunca lo
// reconocía. Aquí se acepta cualquier inclinación.
import { unpackPoints } from "./packed-points.js";
import { fitPose, project } from "./plane-tracker.js";

const WORDS = 21;
// Con esta parte de la comparación ya se descarta a casi todos los que no se parecen.
const FIRST_WORDS = 6;
const MAX_FIRST = 72;
// De 666 comparaciones, cuántas pueden salir distintas, y cuánto mejor debe ser que el segundo lugar.
const MAX_DIFFERENT = 210;
const MAX_RATIO = 0.8;
const MIN_AGREE = 7;
// Cada pareja ya dice por sí sola hacia dónde y de qué tamaño estaría la obra. Se juntan las que dicen algo
// parecido, con holgura para la inclinación, y solo entre ellas se prueba.
const MAX_TURN = 0.7;
const MAX_ZOOM = 1.2; // en potencias de 2
const MAX_AWAY = 0.3; // respecto al ancho de la obra
const GUESSES_PER_PAIR = 12;

function countBits(value) {
  value -= (value >>> 1) & 0x55555555;
  value = (value & 0x33333333) + ((value >>> 2) & 0x33333333);
  return Math.imul((value + (value >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24;
}

function pack(points, place) {
  const words = new Int32Array(points.length * WORDS);
  points.forEach(({ descriptors }, i) => words.set(descriptors.map((word) => word | 0), i * WORDS));
  return { words, places: points.map(place) };
}

// `keyframes` son los puntos de la obra a varios tamaños: los hizo MindAR y los apretó aligerar-reconocimiento.
export function preparePiece({ targetImage: { width, height }, matchingData: keyframes }) {
  // Los puntos quedan en las medidas del seguimiento: la obra mide 1 de ancho y su centro es (0, 0).
  const placeIn = ({ scale }) => (point) => ({
    x: (point.x + 0.5) / scale / width - 0.5,
    y: (0.5 * height - (point.y + 0.5) / scale) / width,
    size: point.scale / scale / width,
    angle: point.angle,
  });
  return {
    aspect: height / width,
    sizes: keyframes.map((keyframe) => ({
      max: pack(unpackPoints(keyframe.maximaPoints), placeIn(keyframe)),
      min: pack(unpackPoints(keyframe.minimaPoints), placeIn(keyframe)),
    })),
  };
}

function closest(query, { words, places }) {
  let [best, second, bestAt] = [Infinity, Infinity, -1];
  for (let i = 0, at = 0; i < places.length; i++, at += WORDS) {
    let different = 0;
    for (let k = 0; k < FIRST_WORDS; k++) different += countBits(query[k] ^ words[at + k]);
    if (different > MAX_FIRST) continue;
    for (let k = FIRST_WORDS; k < WORDS && different < second; k++) different += countBits(query[k] ^ words[at + k]);
    if (different < best) [second, best, bestAt] = [best, different, i];
    else if (different < second) second = different;
  }
  return best < MAX_DIFFERENT && best < second * MAX_RATIO ? places[bestAt] : null;
}

// Parejas [x, y, u, v, peso, giro, tamaño]: el punto (x, y) de la obra se vio en (u, v) de la imagen, y según
// él la obra está girada eso y mide `tamaño` pixeles de ancho.
export function pairPoints(piece, features) {
  const pairs = [];
  const query = new Int32Array(WORDS);
  for (const { maxima, x, y, scale, angle, descriptors } of features) {
    for (let k = 0; k < WORDS; k++) query[k] = descriptors[k];
    for (const keyframe of piece.sizes) {
      const place = closest(query, maxima ? keyframe.max : keyframe.min);
      if (place) pairs.push([place.x, place.y, x, y, 1, angle - place.angle, scale / place.size]);
    }
  }
  return pairs;
}

// La transformación que lleva tres puntos de la obra a donde se vieron: [a, b, c, d, e, f].
function affineFrom([p, q, r]) {
  const [x1, y1, x2, y2] = [q[0] - p[0], q[1] - p[1], r[0] - p[0], r[1] - p[1]];
  const det = x1 * y2 - x2 * y1;
  if (Math.abs(det) < 0.004) return null;
  const line = (k) => {
    const [d1, d2] = [q[k] - p[k], r[k] - p[k]];
    const [a, b] = [(d1 * y2 - d2 * y1) / det, (d2 * x1 - d1 * x2) / det];
    return [a, b, p[k] - a * p[0] - b * p[1]];
  };
  return [...line(2), ...line(3)];
}

// ¿Puede verse así un cuadro de verdad? Ni volteado como en un espejo, ni casi de canto, ni diminuto.
function isPossible([a, b, , c, d]) {
  const area = -(a * d - b * c);
  const spread = a * a + b * b + c * c + d * d;
  return area > 40 * 40 && area / spread > 0.12;
}

// La posición que tendría la obra vista desde lejos con esa transformación. Hay dos inclinaciones que se
// ven igual (una orilla más cerca o la otra): se devuelven ambas.
function posesFrom([a, b, u, c, d, v], focal) {
  // En nuestras medidas `y` de la obra va hacia arriba y la de la imagen, hacia abajo.
  const [aa, bb, ab] = [a * a + c * c, b * b + d * d, a * b + c * d];
  const middle = (aa + bb) / 2;
  const size = Math.sqrt(middle + Math.sqrt(Math.max(0, ((aa - bb) / 2) ** 2 + ab * ab)));
  const [x1, y1, x2, y2] = [a, c, b, d].map((value) => value / size);
  const z1 = Math.sqrt(Math.max(0, 1 - x1 * x1 - y1 * y1));
  const z2 = Math.sqrt(Math.max(0, 1 - x2 * x2 - y2 * y2)) * (ab > 0 ? -1 : 1);
  const depth = focal / size;
  return [1, -1].map((side) => {
    const [p, q] = [[x1, y1, z1 * side], [x2, y2, z2 * side]];
    const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    return [p[0], q[0], n[0], p[1], q[1], n[1], p[2], q[2], n[2], u / size, v / size, depth];
  });
}

// Las posiciones que más parejas confirman, la mejor primero: [{ pose, count }], o vacía si no hay acuerdo.
// Las coordenadas de `pairs` van desde el centro de la imagen; `tolerance` es el error normal de un punto,
// en pixeles.
export function agreePose(pairs, focal, tolerance) {
  if (pairs.length < MIN_AGREE) return [];
  let seed = 7;
  const pick = (list) => { seed = (seed * 16807) % 2147483647; return list[seed % list.length]; };
  let best = null;
  for (const [x0, y0, u0, v0, , turn, width] of pairs) {
    if (width < 40) continue;
    const [cos, sin] = [Math.cos(turn) * width, Math.sin(turn) * width];
    const alike = pairs.filter(([x, y, u, v, , otherTurn, otherWidth]) => {
      if (Math.abs(Math.log2(otherWidth / width)) > MAX_ZOOM || Math.cos(otherTurn - turn) < Math.cos(MAX_TURN)) return false;
      const [dx, dy] = [x - x0, y0 - y];
      return Math.hypot(u0 + cos * dx - sin * dy - u, v0 + sin * dx + cos * dy - v) < width * MAX_AWAY;
    });
    if (alike.length < MIN_AGREE - 1) continue;
    for (let n = 0; n < GUESSES_PER_PAIR; n++) {
      const affine = affineFrom([pick(alike), pick(alike), pick(alike)]);
      if (!affine || !isPossible(affine)) continue;
      const [a, b, e, c, d, f] = affine;
      let count = 0;
      // De cerca la perspectiva dobla un poco la obra: por eso el margen es amplio en este paso.
      for (const [x, y, u, v] of alike) count += Math.hypot(a * x + b * y + e - u, c * x + d * y + f - v) < tolerance * 3;
      if (!best || count > best.count) best = { count, affine };
    }
  }
  if (!best || best.count < MIN_AGREE - 1) return [];
  const p = [0, 0, 0];
  const near = (pose, limit) => pairs.filter(([x, y, u, v]) => { project(pose, focal, x, y, p); return p[2] > 0 && Math.hypot(u - p[0], v - p[1]) < limit; });
  const poses = posesFrom(best.affine, focal).flatMap((start) => {
    const agree = near(start, tolerance * 5);
    const pose = agree.length >= 4 && fitPose(start, focal, agree, { tolerance: tolerance * 2, rounds: 12 });
    return pose ? [{ pose, count: near(pose, tolerance * 2).length }] : [];
  });
  poses.sort((one, other) => other.count - one.count);
  // De lado y con pocos puntos no se sabe cuál de las dos es: decide quien llame, comparando la imagen.
  return poses.filter(({ count }) => count >= MIN_AGREE);
}
