import assert from "node:assert/strict";
import test from "node:test";
import { detectFeatures } from "../src/lib/magic/feature-detector.js";
import { chooseLook } from "../src/lib/magic/look.js";
import { agreePose } from "../src/lib/magic/piece-matcher.js";
import { project } from "../src/lib/magic/plane-tracker.js";

const FOCAL = 500;
const TURNS = 10;

let seed = 11;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// `right` parejas bien vistas de un cuadro girado `degrees`, y `wrong` al azar.
function pairsOf(degrees, right, wrong) {
  const [s, c] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
  const pose = [c, 0, -s, 0, -1, 0, -s, 0, -c, 0.1, -0.05, 2];
  const spot = () => [random() - 0.5, (random() - 0.5) * 1.5];
  const p = [0, 0, 0];
  const pairs = Array.from({ length: right }, () => {
    const [x, y] = spot();
    project(pose, FOCAL, x, y, p);
    return [x, y, p[0] + random() - 0.5, p[1] + random() - 0.5, 1, 0, (FOCAL / 2) * Math.sqrt(c)];
  });
  for (let i = 0; i < wrong; i++) pairs.push([...spot(), (random() - 0.5) * 480, (random() - 0.5) * 640, 1, random() * 6.28, 40 + random() * 300]);
  return { pose, pairs };
}

test("encuentra el cuadro de frente y de lado aunque sobren puntos equivocados", () => {
  for (const degrees of [0, 35, 60]) {
    const { pose, pairs } = pairsOf(degrees, 25, 60);
    // De lado hay dos inclinaciones parecidas: la buena debe ser una de las que propone.
    const errors = agreePose(pairs, FOCAL, 2).map((found) => Math.max(...[[-0.5, 0.75], [0.5, 0.75], [0.5, -0.75], [-0.5, -0.75]].map(([x, y]) => {
      const [a, b] = [pose, found.pose].map((one) => { const p = [0, 0, 0]; project(one, FOCAL, x, y, p); return p; });
      return Math.hypot(a[0] - b[0], a[1] - b[1]);
    })));
    assert.ok(Math.min(...errors) < 5, `a ${degrees} grados: ${errors}`);
  }
});

test("con puntos al azar no inventa un cuadro", () => {
  for (let i = 0; i < 20; i++) assert.deepEqual(agreePose(pairsOf(0, 0, 80).pairs, FOCAL, 2), []);
});

test("los puntos salen donde están las manchas", () => {
  const [width, height] = [240, 200];
  const data = new Float32Array(width * height).fill(90);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data[y * width + x] += 130 * Math.exp(-((x - 100) ** 2 + (y - 80) ** 2) / 50);
  const features = detectFeatures({ data, width, height });
  assert.ok(features.some(({ x, y }) => Math.hypot(x - 100, y - 80) < 2));
  for (const { descriptors } of features) assert.equal(descriptors.length, 21);
});

test("de una imagen estirada se regresa al lugar de la cámara", () => {
  for (let turn = 0; turn < TURNS; turn++) {
    const look = chooseLook(turn, 720, 1280);
    const { a, b, d, lookWidth, lookHeight } = look;
    for (const [x, y] of [[0, 0], [200, -300], [-350, 600]]) {
      const [u, v] = look.toCamera(a * x + b * y + lookWidth / 2 - 0.5, b * x + d * y + lookHeight / 2 - 0.5);
      assert.ok(Math.hypot(u - x, v - y) < 1e-6, `turno ${turn}`);
    }
  }
});
