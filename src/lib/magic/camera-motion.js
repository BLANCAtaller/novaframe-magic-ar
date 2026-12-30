// Cuánto se movió la cámara de una imagen a la siguiente, comparando todo lo que se ve y no solo el cuadro.
//
// Con un giro rápido el cuadro sale borroso o se va de la imagen, y ahí el seguimiento se queda sin nada
// que buscar. Pero la pared, los muebles y lo demás se mueven igual que él: con ese movimiento se sabe
// dónde quedó aunque no se vea.
//
// Un movimiento es { turn, grow }: giro en radianes sobre los ejes de la cámara (x a la derecha, y hacia
// abajo, z al frente) y cuánto creció lo que se ve. No usa nada del navegador.
import { rotate } from "./plane-tracker.js";

// Imagen de 1/8 para saltos grandes y de 1/4 para afinar.
const COARSE = 3;
const FINE = 2;
// Lo más que se busca de una imagen a otra: 24 pixeles de la de 1/8, unos 20 grados.
const REACH = 24;
const ROUNDS = 7;
// Parecido mínimo entre las dos imágenes, ya alineadas, para creerlo. 1 es idénticas.
const MIN_AGREEMENT = 0.6;
const SURE_AGREEMENT = 0.93;
// Inclinaciones que se prueban, en radianes, si nada de lo anterior convence. Recorrer la imagen a lo
// ancho no las encuentra, y con pocas imágenes por segundo ladear el teléfono es un salto grande.
const TILTS = [0.3, -0.3, 0.6, -0.6];
const DOUBTFUL_AGREEMENT = 0.8;
// Con menos contraste (una pared lisa, la mano sobre la lente) cualquier movimiento parece bueno.
const MIN_CONTRAST = 6;

function correlation(before, now, dx, dy, step) {
  const { width, height } = before;
  let [n, a, b, aa, bb, ab] = [0, 0, 0, 0, 0, 0];
  for (let y = Math.max(0, -dy); y < Math.min(height, height - dy); y += step) {
    for (let x = Math.max(0, -dx); x < Math.min(width, width - dx); x += step) {
      const p = before.data[y * width + x];
      const q = now.data[(y + dy) * width + x + dx];
      n++; a += p; b += q; aa += p * p; bb += q * q; ab += p * q;
    }
  }
  // Con muy poco en común, dos orillas lisas se parecen por casualidad.
  if (n * step * step < width * height * 0.3) return -1;
  const spread = (aa - (a * a) / n) * (bb - (b * b) / n);
  return spread > 0 ? (ab - (a * b) / n) / Math.sqrt(spread) : -1;
}

function findShift(before, now, [x0, y0], reach) {
  let best = { score: -1, dx: x0, dy: y0 };
  const visit = (step, around, stride) => {
    const { dx: cx, dy: cy } = best;
    for (let dy = cy - around; dy <= cy + around; dy += stride) {
      for (let dx = cx - around; dx <= cx + around; dx += stride) {
        const score = correlation(before, now, dx, dy, step);
        if (score > best.score) best = { score, dx, dy };
      }
    }
  };
  visit(2, reach, 2);
  visit(1, 2, 1);
  return best;
}

function solve4(A, b) {
  for (let i = 0; i < 4; i++) {
    if (Math.abs(A[i][i]) < 1e-9) return null;
    for (let j = i + 1; j < 4; j++) {
      const k = A[j][i] / A[i][i];
      for (let c = i; c < 4; c++) A[j][c] -= k * A[i][c];
      b[j] -= k * b[i];
    }
  }
  for (let i = 3; i >= 0; i--) {
    for (let j = i + 1; j < 4; j++) b[i] -= A[i][j] * b[j];
    b[i] /= A[i][i];
  }
  return b;
}

const matrixOf = (turn) => rotate([1, 0, 0, 0, 1, 0, 0, 0, 1], turn);

// Afina giro y tamaño hasta que cada punto de la imagen anterior caiga en uno igual de la nueva.
function refine(before, now, f, start) {
  const { width, height } = now;
  const [cx, cy] = [width / 2, height / 2];
  let motion = start;
  let agreement = 0;
  let gainOffset = 0;
  for (let round = 0; round <= ROUNDS; round++) {
    const m = matrixOf(motion.turn);
    const A = Array.from({ length: 4 }, () => new Float64Array(4));
    const b = new Float64Array(4);
    const row = new Float64Array(4);
    let [n, p1, q1, pp, qq, pq, tried] = [0, 0, 0, 0, 0, 0, 0];
    for (let v = 1; v < height - 1; v += 2) {
      for (let u = 1; u < width - 1; u += 2) {
        tried++;
        const [x, y] = [(u + 0.5 - cx) / f, (v + 0.5 - cy) / f];
        const z = m[6] * x + m[7] * y + m[8];
        const X = ((m[0] * x + m[1] * y + m[2]) / z) * motion.grow;
        const Y = ((m[3] * x + m[4] * y + m[5]) / z) * motion.grow;
        const [px, py] = [X * f + cx - 0.5, Y * f + cy - 0.5];
        const [x0, y0] = [Math.floor(px), Math.floor(py)];
        if (x0 < 1 || y0 < 1 || x0 >= width - 2 || y0 >= height - 2) continue;
        const [fx, fy, at] = [px - x0, py - y0, y0 * width + x0];
        const d = now.data;
        const mix = (i) => (d[i] * (1 - fx) + d[i + 1] * fx) * (1 - fy) + (d[i + width] * (1 - fx) + d[i + width + 1] * fx) * fy;
        const value = mix(at);
        const old = before.data[v * width + u];
        n++; p1 += old; q1 += value; pp += old * old; qq += value * value; pq += old * value;
        const gx = ((mix(at + 1) - mix(at - 1)) / 2) * f;
        const gy = ((mix(at + width) - mix(at - width)) / 2) * f;
        const error = old + gainOffset - value;
        // La tele cambia de imagen y la gente se mueve: lo que no cuadra pesa menos.
        const w = 1 / (1 + (error / 12) ** 2);
        row[0] = -gx * X * Y - gy * (1 + Y * Y);
        row[1] = gx * (1 + X * X) + gy * X * Y;
        row[2] = -gx * Y + gy * X;
        row[3] = gx * X + gy * Y;
        for (let i = 0; i < 4; i++) {
          b[i] += w * row[i] * error;
          for (let j = 0; j < 4; j++) A[i][j] += w * row[i] * row[j];
        }
      }
    }
    if (n < tried * 0.25) return null;
    const [sp, sq] = [pp - (p1 * p1) / n, qq - (q1 * q1) / n];
    if (sp / n < MIN_CONTRAST ** 2) return null;
    agreement = sq > 0 ? (pq - (p1 * q1) / n) / Math.sqrt(sp * sq) : 0;
    if (round === ROUNDS) break;
    // El teléfono aclara u oscurece solo: se compara sin ese cambio.
    gainOffset = (q1 - p1) / n;
    for (let i = 0; i < 4; i++) A[i][i] = A[i][i] * 1.001 + 1e-6;
    const step = solve4(A, b);
    if (!step || !step.every(Number.isFinite)) return null;
    motion = { turn: motion.turn.map((value, i) => value + step[i]), grow: motion.grow * (1 + step[3]) };
    if (motion.grow < 0.7 || motion.grow > 1.4) return null;
  }
  return { ...motion, agreement };
}

// `before` y `now` son pirámides de la imagen en grises. `hint` es el giro que dio el sensor, si lo hay.
// Devuelve { turn, grow, agreement }, o null si las imágenes no alcanzan para saberlo.
export function estimateMotion(before, now, focal, hint = null) {
  if (!before[COARSE] || !now[COARSE] || before[COARSE].width !== now[COARSE].width) return null;
  const f = focal / 2 ** COARSE;
  const from = (first) => {
    const rough = refine(before[COARSE], now[COARSE], f, first);
    const fine = refine(before[FINE], now[FINE], focal / 2 ** FINE, rough ?? first);
    return fine && (!rough || fine.agreement > rough.agreement - 0.1) ? fine : rough;
  };
  // Con pista se parte de ella: buscar otra vez a lo ancho puede encajar en algo que solo se parece.
  let best = hint && from({ turn: hint, grow: 1 });
  if (!best || best.agreement < SURE_AGREEMENT) {
    const start = hint ? [Math.round(hint[1] * f), Math.round(-hint[0] * f)] : [0, 0];
    const shift = findShift(before[COARSE], now[COARSE], start, hint ? 8 : REACH);
    const other = from({ turn: [-Math.atan(shift.dy / f), Math.atan(shift.dx / f), hint?.[2] ?? 0], grow: 1 });
    if (other && !(best?.agreement >= other.agreement)) best = other;
  }
  if (!hint && !(best?.agreement >= DOUBTFUL_AGREEMENT)) {
    for (const tilt of TILTS) {
      const other = from({ turn: [0, 0, tilt], grow: 1 });
      if (other && !(best?.agreement >= other.agreement)) best = other;
      if (best?.agreement >= SURE_AGREEMENT) break;
    }
  }
  return best && best.agreement >= MIN_AGREEMENT ? best : null;
}

// Dónde queda un cuadro después de ese movimiento de la cámara.
export function movePose(pose, { turn, grow }) {
  const out = rotate(pose, turn);
  const m = matrixOf(turn);
  for (let i = 0; i < 3; i++) out[9 + i] = (m[i * 3] * pose[9] + m[i * 3 + 1] * pose[10] + m[i * 3 + 2] * pose[11]) / (i === 2 ? grow : 1);
  return out;
}

// Dónde queda `pose` si otro cuadro pasó de `from` a `to`: los dos cuelgan quietos, así que se mueven
// juntos. Cada posición se mide en anchos de su propia obra; la escala entre ambas sale de suponerlos en
// la misma pared.
export function moveWith(pose, from, to) {
  const R = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R[i * 3 + j] = to[i * 3] * from[j * 3] + to[i * 3 + 1] * from[j * 3 + 1] + to[i * 3 + 2] * from[j * 3 + 2];
  const depth = (one) => from[2] * one[9] + from[5] * one[10] + from[8] * one[11];
  const ratio = depth(from) !== 0 ? depth(pose) / depth(from) : 1;
  const scale = ratio > 0.2 && ratio < 5 ? ratio : 1;
  const out = new Array(12);
  for (let i = 0; i < 3; i++) {
    const row = (a, b, c) => R[i * 3] * a + R[i * 3 + 1] * b + R[i * 3 + 2] * c;
    for (let j = 0; j < 3; j++) out[i * 3 + j] = row(pose[j], pose[3 + j], pose[6 + j]);
    out[9 + i] = row(pose[9], pose[10], pose[11]) + scale * (to[9 + i] - row(from[9], from[10], from[11]));
  }
  return out;
}

// Un movimiento y después otro, como uno solo.
export function joinMotions(first, second) {
  const m = rotate(matrixOf(first.turn), second.turn);
  const cos = Math.min(1, Math.max(-1, (m[0] + m[4] + m[8] - 1) / 2));
  const angle = Math.acos(cos);
  const k = angle < 1e-6 ? 0.5 : angle / (2 * Math.sin(angle));
  return { turn: [(m[7] - m[5]) * k, (m[2] - m[6]) * k, (m[3] - m[1]) * k], grow: first.grow * second.grow };
}

export const undoMotion = ({ turn, grow }) => ({ turn: turn.map((value) => -value), grow: 1 / grow });

export const turnSize = ([a, b, c]) => Math.hypot(a, b, c);
