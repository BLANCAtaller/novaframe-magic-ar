import assert from "node:assert/strict";
import test from "node:test";
import { adjustFocal, createFollower, createReference, poseFromMindAR, project, pyramid, settlePose, trackPose } from "../src/lib/magic/plane-tracker.js";

const FOCAL = 500;
const [WIDTH, HEIGHT] = [480, 640];
const ASPECT = 1.5;

// Una obra inventada: manchas de distintos tamaños, siempre las mismas.
function makeArt() {
  const [width, height] = [400, 600];
  const data = new Float32Array(width * height).fill(128);
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 500; n++) {
    const [cx, cy, radius, value] = [random() * width, random() * height, 4 + random() * 22, random() * 255];
    for (let y = Math.max(0, cy - radius) | 0; y < Math.min(height, cy + radius); y++) {
      for (let x = Math.max(0, cx - radius) | 0; x < Math.min(width, cx + radius); x++) data[y * width + x] = value;
    }
  }
  return { data, width, height };
}
const art = makeArt();
const reference = createReference(art, ASPECT);

// El cuadro visto girado `turn` grados hacia un lado, a `far` veces su ancho.
function poseAt(turn, far, x = 0, y = 0) {
  const [s, c] = [Math.sin((turn * Math.PI) / 180), Math.cos((turn * Math.PI) / 180)];
  return [c, 0, -s, 0, -1, 0, -s, 0, -c, x, y, far];
}

// Lo que vería la cámara: por cada pixel, el rayo que cruza el plano de la obra.
function photograph(pose, focal = FOCAL) {
  const data = new Float32Array(WIDTH * HEIGHT).fill(170);
  const [n, t] = [[pose[2], pose[5], pose[8]], [pose[9], pose[10], pose[11]]];
  const distance = n[0] * t[0] + n[1] * t[1] + n[2] * t[2];
  for (let v = 0; v < HEIGHT; v++) {
    for (let u = 0; u < WIDTH; u++) {
      const ray = [(u + 0.5 - WIDTH / 2) / focal, (v + 0.5 - HEIGHT / 2) / focal, 1];
      const k = distance / (n[0] * ray[0] + n[1] * ray[1] + n[2]);
      const at = ray.map((value, i) => value * k - t[i]);
      const x = at[0] * pose[0] + at[1] * pose[3] + at[2] * pose[6] + 0.5;
      const y = 0.5 - (at[0] * pose[1] + at[1] * pose[4] + at[2] * pose[7]) / ASPECT;
      if (k > 0 && x >= 0 && x < 1 && y >= 0 && y < 1) data[v * WIDTH + u] = art.data[((y * art.height) | 0) * art.width + ((x * art.width) | 0)];
    }
  }
  return pyramid({ data, width: WIDTH, height: HEIGHT }, 4);
}

// Lo más que se aparta una esquina, en pixeles.
function error(found, real) {
  return Math.max(...[[-0.5, 0.75], [0.5, 0.75], [0.5, -0.75], [-0.5, -0.75]].map(([x, y]) => {
    const [a, b] = [found, real].map((pose) => project(pose, FOCAL, x, y, [0, 0, 0]));
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  }));
}

test("encuentra la posición aunque empiece corrida, de frente y muy de lado", () => {
  for (const turn of [0, 30, -45, 60]) {
    const real = poseAt(turn, 1.7);
    const found = trackPose(reference, photograph(real), FOCAL, poseAt(turn + 1, 1.72, 0.01, -0.01));
    assert.ok(found, `se perdió a ${turn} grados`);
    assert.ok(error(found.pose, real) < 1.5, `${turn} grados: ${error(found.pose, real)} px`);
  }
});

test("sigue el cuadro al acercarse y girar, y lo suelta cuando ya no está", () => {
  const follower = createFollower(reference);
  assert.ok(follower.start(poseAt(0, 2.2), photograph(poseAt(0, 2.2)), FOCAL, 0));
  for (let i = 1; i <= 30; i++) {
    const real = poseAt(i * 2, 2.2 - i * 0.03);
    const pose = follower.update(photograph(real), FOCAL, i * 33);
    assert.ok(pose && error(pose, real) < 2.5, `imagen ${i}`);
  }
  const wall = pyramid({ data: new Float32Array(WIDTH * HEIGHT).fill(170), width: WIDTH, height: HEIGHT }, 4);
  assert.ok(follower.update(wall, FOCAL, 1023), "una imagen mala no lo apaga");
  assert.equal(follower.update(wall, FOCAL, 1250), null, "no se queda congelado");
  assert.ok(follower.isActive, "todavía lo busca cerca");
  follower.update(wall, FOCAL, 2500);
  assert.equal(follower.isActive, false);
});

test("no confunde una pared u otra imagen con la obra", () => {
  const other = { ...art, data: art.data.slice().reverse() };
  assert.equal(trackPose(createReference(other, ASPECT), photograph(poseAt(0, 1.7)), FOCAL, poseAt(0, 1.7), { isWide: true }), null);
});

test("deduce la lente al ver el cuadro de lado", () => {
  const real = 540;
  let focal = FOCAL;
  let pose = poseAt(45, 1.5 * (FOCAL / real));
  const frame = photograph(poseAt(45, 1.5), real);
  for (let i = 0; i < 40; i++) {
    const found = trackPose(reference, frame, focal, pose, { isWide: i === 0 });
    assert.ok(found);
    pose = found.pose;
    focal = adjustFocal(focal, found, [400, 700]);
  }
  assert.ok(Math.abs(focal - real) < 20, `dedujo ${focal}`);
});

test("traduce la posición de MindAR, que cuenta desde la esquina y hacia abajo", () => {
  const [width, height] = [200, 300];
  // De frente, centrada, a 400 de distancia y con cada pixel de la obra midiendo 1.
  const pose = poseFromMindAR([[1, 0, 0, -100], [0, 1, 0, -150], [0, 0, 1, 400]], width, height, FOCAL, FOCAL);
  assert.ok(error(pose, poseAt(0, 2)) < 1e-6);
});

test("la búsqueda en una imagen estirada devuelve la posición real", () => {
  const [width, height] = [200, 300];
  const [c, s] = [Math.cos(0.9), Math.sin(0.9)];
  // Girada 0.9 rad y estirada al doble a lo ancho; MindAR deja ambos lados con largo 1.
  const real = [[c, 0, 0, -30], [0, 1, 0, -150], [-s, 0, 0, 500]];
  const wide = [real[0].map((v) => v * 2), real[1], real[2]];
  const long = Math.hypot(2 * c, s);
  const half = (long + 1) / 2;
  const seen = wide.map((row) => [row[0] / long, row[1], 0, row[3] / half]);
  const expected = poseFromMindAR(real, width, height, FOCAL, FOCAL);
  const pose = poseFromMindAR(seen, width, height, FOCAL, FOCAL, [0.5, 0, 0, 1]);
  assert.ok(error(pose, expected) < 1e-6);
});

test("arranca aunque la primera posición venga torcida", () => {
  const real = poseAt(50, 1.7);
  const frame = photograph(real);
  const crooked = poseAt(15, 1.3);
  assert.equal(trackPose(reference, frame, FOCAL, crooked, { isWide: true }), null, "la búsqueda directa no alcanza");
  const found = settlePose(reference, frame, FOCAL, crooked);
  assert.ok(found && error(found.pose, real) < 1.5);
});
