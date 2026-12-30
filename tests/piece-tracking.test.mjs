import assert from "node:assert/strict";
import test from "node:test";
import { estimateMotion, joinMotions, movePose, undoMotion } from "../src/lib/magic/camera-motion.js";
import { createPieceTracking } from "../src/lib/magic/piece-tracking.js";
import { createReference, project, pyramid, rotate } from "../src/lib/magic/plane-tracker.js";
import { createTurnMemory, toCameraTurn } from "../src/lib/magic/turn-sensor.js";

const FOCAL = 500;
const [WIDTH, HEIGHT] = [360, 640];
const ASPECT = 1.5;

function createRandom(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function makeArt(seed) {
  const [width, height, random] = [400, 600, createRandom(seed)];
  const data = new Float32Array(width * height).fill(128);
  for (let n = 0; n < 500; n++) {
    const [cx, cy, radius, value] = [random() * width, random() * height, 4 + random() * 22, random() * 255];
    for (let y = Math.max(0, cy - radius) | 0; y < Math.min(height, cy + radius); y++) {
      for (let x = Math.max(0, cx - radius) | 0; x < Math.min(width, cx + radius); x++) data[y * width + x] = value;
    }
  }
  return { data, width, height };
}

// Un cuarto alrededor: manchas grandes según hacia dónde se mira.
const random = createRandom(11);
const spots = Array.from({ length: 700 }, () => [random() * 2 - 1, random() * 2 - 1, random() * 2 - 1, 0.03 + random() * 0.09, random() * 220])
  .map(([x, y, z, ...rest]) => { const n = Math.hypot(x, y, z); return [x / n, y / n, z / n, ...rest]; });
const room = new Float32Array(720 * 360);
for (let j = 0; j < 360; j++) for (let i = 0; i < 720; i++) {
  const [yaw, pitch] = [((i + 0.5) / 720 - 0.5) * 2 * Math.PI, ((j + 0.5) / 360 - 0.5) * Math.PI];
  const ray = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  room[j * 720 + i] = 150;
  for (const [x, y, z, radius, value] of spots) if (Math.hypot(ray[0] - x, ray[1] - y, ray[2] - z) < radius) room[j * 720 + i] = value;
}

const pieces = [
  { art: makeArt(7), pose: [1, 0, 0, 0, -1, 0, 0, 0, -1, -0.6, 0, 3.2] },
  { art: makeArt(99), pose: [1, 0, 0, 0, -1, 0, 0, 0, -1, 0.6, 0.1, 3.2] },
];
const references = pieces.map(({ art }) => createReference(art, ASPECT));
const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const poseAt = (index, turn) => movePose(pieces[index].pose, { turn, grow: 1 });

function photograph(turn, shown = [0, 1]) {
  const data = new Float32Array(WIDTH * HEIGHT);
  const m = rotate(IDENTITY, turn);
  const poses = shown.map((index) => ({ art: pieces[index].art, pose: poseAt(index, turn) }));
  for (let v = 0; v < HEIGHT; v++) for (let u = 0; u < WIDTH; u++) {
    const ray = [(u + 0.5 - WIDTH / 2) / FOCAL, (v + 0.5 - HEIGHT / 2) / FOCAL, 1];
    const n = Math.hypot(...ray);
    const [x, y, z] = [0, 1, 2].map((i) => (m[i] * ray[0] + m[3 + i] * ray[1] + m[6 + i]) / n);
    let value = room[Math.min(359, ((Math.asin(y) / Math.PI + 0.5) * 360) | 0) * 720 + (((Math.atan2(x, z) / Math.PI / 2 + 0.5) * 720) | 0) % 720];
    for (const { art, pose } of poses) {
      const [a, , b, c] = [pose[2], 0, pose[5], pose[8]];
      const k = (a * pose[9] + b * pose[10] + c * pose[11]) / (a * ray[0] + b * ray[1] + c);
      const at = ray.map((side, i) => side * k - pose[9 + i]);
      const [px, py] = [at[0] * pose[0] + at[1] * pose[3] + at[2] * pose[6] + 0.5, 0.5 - (at[0] * pose[1] + at[1] * pose[4] + at[2] * pose[7]) / ASPECT];
      if (k > 0 && px >= 0 && px < 1 && py >= 0 && py < 1) value = art.data[((py * art.height) | 0) * art.width + ((px * art.width) | 0)];
    }
    data[v * WIDTH + u] = value;
  }
  return pyramid({ data, width: WIDTH, height: HEIGHT }, 4);
}

function error(found, real) {
  return Math.max(...[[-0.5, 0.75], [0.5, 0.75], [0.5, -0.75], [-0.5, -0.75]].map(([x, y]) => {
    const [a, b] = [found, real].map((pose) => project(pose, FOCAL, x, y, [0, 0, 0]));
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  }));
}

test("mide cuánto giró la cámara con la imagen completa", () => {
  const before = photograph([0, 0, 0]);
  for (const turn of [[0, 0.12, 0], [-0.1, 0.03, 0.05], [0.02, -0.2, 0], [0, 0, 0.5]]) {
    const found = estimateMotion(before, photograph(turn), FOCAL);
    assert.ok(found, `giro ${turn}`);
    assert.ok(Math.hypot(...found.turn.map((value, i) => value - turn[i])) < 0.01, `${turn} -> ${found.turn}`);
  }
});

test("una pared lisa no inventa movimiento", () => {
  const wall = pyramid({ data: new Float32Array(WIDTH * HEIGHT).fill(170), width: WIDTH, height: HEIGHT }, 4);
  assert.equal(estimateMotion(wall, wall, FOCAL), null);
});

test("ir y volver deja todo donde estaba", () => {
  const motion = { turn: [0.3, -0.5, 0.2], grow: 1.1 };
  const { turn, grow } = joinMotions(motion, undoMotion(motion));
  assert.ok(Math.hypot(...turn) < 1e-6 && Math.abs(grow - 1) < 1e-9);
});

test("recuerda dónde quedaron los dos cuadros al voltear a otro lado y volver", () => {
  const tracking = createPieceTracking(references);
  // Quieto, 60 grados a la derecha, una pausa y de regreso.
  const yaws = [0, 0, 0, ...Array.from({ length: 8 }, (_, i) => -0.13 * (i + 1)), ...Array(6).fill(-1.04), ...Array.from({ length: 8 }, (_, i) => -1.04 + 0.13 * (i + 1)), 0, 0, 0];
  yaws.forEach((yaw, i) => {
    const time = 1000 + i * 33;
    const poses = tracking.update(photograph([0, yaw, 0]), FOCAL, time);
    if (i === 0) pieces.forEach((_, index) => tracking.found(index, poseAt(index, [0, 0, 0]), time));
    else assert.ok(tracking.followers.every(({ isActive }) => isActive), `imagen ${i}`);
    if (i < yaws.length - 2) return;
    poses.forEach((pose, index) => {
      assert.ok(tracking.followers[index].result, `cuadro ${index}: no lo reencontró`);
      assert.ok(error(pose, poseAt(index, [0, 0, 0])) < 2, `cuadro ${index}`);
    });
  });
});

test("un cuadro tapado se queda junto al que sí se ve", () => {
  const tracking = createPieceTracking(references);
  tracking.update(photograph([0, 0, 0]), FOCAL, 1000);
  pieces.forEach((_, index) => tracking.found(index, poseAt(index, [0, 0, 0]), 1000));
  tracking.update(photograph([0, 0, 0]), FOCAL, 1033);
  for (let i = 1; i <= 10; i++) {
    const turn = [0, 0.01 * i, 0];
    const poses = tracking.update(photograph(turn, [0]), FOCAL, 1033 + i * 33);
    assert.equal(tracking.followers[1].result, null);
    assert.ok(error(poses[1], poseAt(1, turn)) < 6, `imagen ${i}: ${error(poses[1], poseAt(1, turn))}`);
  }
});

test("lo que encontró el buscador hace un momento se coloca donde está ahora", () => {
  const tracking = createPieceTracking(references);
  for (let i = 0; i < 10; i++) tracking.update(photograph([0, 0.04 * i, 0]), FOCAL, 1000 + i * 33);
  tracking.found(0, poseAt(0, [0, 0.04, 0]), 1033);
  assert.ok(error(tracking.followers[0].pose, poseAt(0, [0, 0.36, 0])) < 15);
});

test("el sensor solo cuenta cuando coincide con lo que se ve", () => {
  for (const [sign, isTrusted] of [[1, true], [-1, false]]) {
    const memory = createTurnMemory();
    const rate = (time) => [Math.sin(time / 200), 2 * Math.cos(time / 300), 0];
    for (let time = 0; time < 3000; time += 16) memory.add(time, rate(time).map((value) => value * sign));
    for (let time = 1700; time < 2900; time += 33) memory.learn(time, time + 33, rate(time + 16 - 50).map((value) => value * 0.033));
    assert.equal(memory.isTrusted, isTrusted);
    if (isTrusted) assert.ok(Math.abs(memory.turnBetween(2500, 2533)[1] - rate(2466)[1] * 0.033) < 0.01);
    else assert.equal(memory.turnBetween(2500, 2533), null);
  }
});

test("los ejes del teléfono pasan a los de la cámara, también acostado", () => {
  const near = (found, wanted) => found.forEach((value, i) => assert.ok(Math.abs(value - wanted[i]) < 1e-9, `${found}`));
  // Voltear el teléfono a la izquierda (beta positivo) corre lo que se ve hacia la derecha.
  near(toCameraTurn({ alpha: 0, beta: 180, gamma: 0 }, 0), [0, Math.PI, 0]);
  near(toCameraTurn({ alpha: 180, beta: 0, gamma: 0 }, 0), [-Math.PI, 0, 0]);
  near(toCameraTurn({ alpha: 180, beta: 0, gamma: 0 }, 90), [0, -Math.PI, 0]);
});
