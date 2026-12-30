// Sigue un cuadro plano de una imagen de cámara a la siguiente.
//
// Por qué no basta con MindAR: compara la cámara con la obra vista de frente, y de lado deja de
// reconocerla; además entrega cada posición varias imágenes tarde. Aquí cada parche de la obra se
// inclina como se espera ver antes de buscarlo, todo ocurre en la misma vuelta en que se dibuja y no
// necesita la tarjeta gráfica. De encontrar el cuadro la primera vez se encarga piece-finder.
//
// No usa nada del navegador, para poder probarlo con video real fuera de él.

const PATCH = 4; // parches de 9 x 9
const SIDE = PATCH * 2 + 1;
const AREA = SIDE * SIDE;
const REFERENCE_WIDTH = 400;
const LEVELS = 5;

// ---------- imágenes en grises ----------

// `into` es una pirámide anterior que ya nadie usa: pedir memoria nueva 30 veces por segundo hace que el
// teléfono se detenga a limpiarla, y eso se ve como un tirón.
const reuse = (into, length) => (into?.data.length === length ? into.data : new Float32Array(length));

export function toGray({ data, width, height }, into) {
  const gray = reuse(into, width * height);
  for (let i = 0, j = 0; i < gray.length; i++, j += 4) gray[i] = 0.3 * data[j] + 0.59 * data[j + 1] + 0.11 * data[j + 2];
  return { data: gray, width, height };
}

function halve({ data, width, height }, into) {
  const [w, h] = [width >> 1, height >> 1];
  const out = reuse(into, w * h);
  for (let y = 0; y < h; y++) {
    let from = y * 2 * width;
    for (let x = 0, to = y * w; x < w; x++, from += 2) out[to++] = (data[from] + data[from + 1] + data[from + width] + data[from + width + 1]) / 4;
  }
  return { data: out, width: w, height: h };
}

export function pyramid(image, levels, into = []) {
  const all = [image];
  while (all.length < levels && Math.min(all.at(-1).width, all.at(-1).height) >= 24) all.push(halve(all.at(-1), into[all.length]));
  return all;
}

// ---------- puntos de la obra que vale la pena buscar ----------

// El punto con más esquina de cada celda: repartidos, para que un reflejo o una mano no los tape todos.
function pickPoints({ data, width, height }, aspect) {
  const columns = Math.min(12, Math.floor(width / 8));
  const rows = Math.min(16, Math.max(4, Math.round(columns * Math.min(aspect, 1.4))));
  const points = [];
  const margin = 3;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      let best = null;
      const [x0, x1] = [column, column + 1].map((c) => Math.round((c * width) / columns));
      const [y0, y1] = [row, row + 1].map((r) => Math.round((r * height) / rows));
      for (let y = Math.max(margin, y0); y < Math.min(height - margin, y1); y += 2) {
        for (let x = Math.max(margin, x0); x < Math.min(width - margin, x1); x += 2) {
          let [xx, yy, xy] = [0, 0, 0];
          for (let j = -2; j <= 2; j++) {
            for (let i = -2; i <= 2; i++) {
              const at = (y + j) * width + x + i;
              const gx = data[at + 1] - data[at - 1];
              const gy = data[at + width] - data[at - width];
              xx += gx * gx; yy += gy * gy; xy += gx * gy;
            }
          }
          const score = (xx + yy - Math.sqrt((xx - yy) ** 2 + 4 * xy * xy)) / 2;
          if (!best || score > best.score) best = { x, y, score };
        }
      }
      // Una zona lisa coincide con cualquier cosa.
      if (best && best.score > 600) points.push([(best.x + 0.5) / width - 0.5, (0.5 - (best.y + 0.5) / height) * aspect]);
    }
  }
  return points;
}

// Prepara la obra. `image` es {data, width, height} en grises; `aspect`, alto entre ancho.
export function createReference(image, aspect) {
  let first = image;
  while (first.width >= REFERENCE_WIDTH * 2) first = halve(first);
  const levels = pyramid(first, LEVELS);
  return { aspect, levels, points: levels.map((level) => pickPoints(level, aspect)) };
}

// ---------- posición ----------
// Una posición son 12 números: la matriz de giro por filas (0 a 8) y el lugar (9 a 11). La obra mide 1
// de ancho y está en z = 0, con `y` hacia arriba. La cámara mira a +z, con `y` hacia abajo.

export function project(pose, focal, x, y, out) {
  const z = pose[6] * x + pose[7] * y + pose[11];
  out[0] = (focal * (pose[0] * x + pose[1] * y + pose[9])) / z;
  out[1] = (focal * (pose[3] * x + pose[4] * y + pose[10])) / z;
  out[2] = z;
  return out;
}

export function rotate(pose, [a, b, c]) {
  const angle = Math.hypot(a, b, c);
  const out = pose.slice();
  if (angle < 1e-12) return out;
  const [x, y, z] = [a / angle, b / angle, c / angle];
  const [s, k] = [Math.sin(angle), Math.cos(angle)];
  const t = 1 - k;
  const r = [t * x * x + k, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + k, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + k];
  for (let row = 0; row < 3; row++) for (let column = 0; column < 3; column++) {
    out[row * 3 + column] = r[row * 3] * pose[column] + r[row * 3 + 1] * pose[3 + column] + r[row * 3 + 2] * pose[6 + column];
  }
  return out;
}

function solve(matrix, vector) {
  const n = vector.length;
  const a = matrix.map((row, i) => [...row, vector[i]]);
  for (let i = 0; i < n; i++) {
    let pivot = i;
    for (let j = i + 1; j < n; j++) if (Math.abs(a[j][i]) > Math.abs(a[pivot][i])) pivot = j;
    if (Math.abs(a[pivot][i]) < 1e-12) return null;
    [a[i], a[pivot]] = [a[pivot], a[i]];
    for (let j = i + 1; j < n; j++) {
      const k = a[j][i] / a[i][i];
      for (let c = i; c <= n; c++) a[j][c] -= k * a[i][c];
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i + 1; j < n; j++) a[i][n] -= a[i][j] * a[j][n];
    a[i][n] /= a[i][i];
  }
  return a.map((row) => row[n]);
}

// Mueve la posición hasta que los puntos de la obra caigan donde se vieron. `matches` es una lista de
// [x, y, u, v, peso]. Los que se apartan mucho del resto pesan cada vez menos.
export function fitPose(start, focal, matches, { tolerance, rounds = 8 }) {
  let pose = start;
  const p = [0, 0, 0];
  let limit = Math.max(tolerance * 4, 1);
  for (let round = 0; round < rounds; round++) {
    const A = Array.from({ length: 6 }, () => new Float64Array(6));
    const b = new Float64Array(6);
    const row = new Float64Array(6);
    for (const [x, y, u, v, weight] of matches) {
      project(pose, focal, x, y, p);
      const [z, X, Y] = [p[2], p[0] / focal, p[1] / focal];
      const [eu, ev] = [u - p[0], v - p[1]];
      const error = Math.hypot(eu, ev) / limit;
      if (error >= 1 || z <= 0) continue;
      const w = weight * (1 - error * error) ** 2;
      const [rx, ry, rz] = [X * z - pose[9], Y * z - pose[10], z - pose[11]];
      const k = focal / z;
      for (let axis = 0; axis < 2; axis++) {
        // Cómo se mueve ese punto en la imagen al girar (3) o desplazar (3) la obra.
        if (axis === 0) {
          row[0] = k * (-X * ry); row[1] = k * (rz + X * rx); row[2] = k * -ry;
          row[3] = k; row[4] = 0; row[5] = k * -X;
        } else {
          row[0] = k * (-rz - Y * ry); row[1] = k * (Y * rx); row[2] = k * rx;
          row[3] = 0; row[4] = k; row[5] = k * -Y;
        }
        const e = axis === 0 ? eu : ev;
        for (let i = 0; i < 6; i++) {
          b[i] += w * row[i] * e;
          for (let j = 0; j <= i; j++) A[i][j] += w * row[i] * row[j];
        }
      }
    }
    for (let i = 0; i < 6; i++) { for (let j = 0; j < i; j++) A[j][i] = A[i][j]; A[i][i] *= 1 + 1e-6; A[i][i] += 1e-9; }
    const step = solve(A, b);
    if (!step || step.some((value) => !Number.isFinite(value))) return null;
    pose = rotate(pose, step);
    for (let i = 0; i < 3; i++) pose[9 + i] += step[3 + i];
    if (!(pose[11] > 0)) return null;
    limit = Math.max(tolerance, limit * 0.6);
  }
  return pose;
}

// ---------- búsqueda de cada parche ----------

const template = new Float32Array(AREA);

function sample({ data, width, height }, x, y) {
  const [x0, y0] = [Math.floor(x), Math.floor(y)];
  if (x0 < 0 || y0 < 0 || x0 >= width - 1 || y0 >= height - 1) return NaN;
  const [fx, fy, at] = [x - x0, y - y0, y0 * width + x0];
  return (data[at] * (1 - fx) + data[at + 1] * fx) * (1 - fy) + (data[at + width] * (1 - fx) + data[at + width + 1] * fx) * fy;
}

// Busca todos los puntos en un nivel de la cámara. `scale` es cuánto mide ese nivel respecto al 0.
function matchLevel(reference, frame, scale, pose, focal, radius, minScore, maxPoints) {
  const { aspect, levels, points } = reference;
  const [cx, cy, f] = [frame.width / 2, frame.height / 2, focal * scale];
  const [p, px, py] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  // El nivel de la obra cuyos pixeles miden parecido a los de la cámara, según su lado menos encogido.
  project(pose, f, 0, 0, p); project(pose, f, 0.01, 0, px); project(pose, f, 0, 0.01, py);
  const size = 100 * Math.sqrt(Math.max(Math.hypot(px[0] - p[0], px[1] - p[1]) * Math.hypot(py[0] - p[0], py[1] - p[1]), 1e-9));
  const level = Math.min(levels.length - 1, Math.max(0, Math.round(Math.log2(levels[0].width / size))));
  const art = levels[level];
  const list = points[level];
  const stride = Math.max(1, list.length / maxPoints);
  const span = radius * 2 + 1;
  const scores = new Float32Array(span * span);
  const matches = [];
  let tried = 0;
  for (let n = 0; n < list.length; n += stride) {
    const [x, y] = list[Math.floor(n)];
    project(pose, f, x, y, p);
    const [u, v] = [p[0] + cx, p[1] + cy];
    const [iu, iv] = [Math.round(u - 0.5), Math.round(v - 0.5)];
    const reach = radius + PATCH + 1;
    if (p[2] <= 0 || iu < reach || iv < reach || iu >= frame.width - reach || iv >= frame.height - reach) continue;

    // Cómo se inclina la obra en ese punto, y al revés: cuánto de obra abarca un pixel de cámara.
    const step = 0.004;
    project(pose, f, x + step, y, px); project(pose, f, x, y + step, py);
    const [a, b, c, d] = [(px[0] - p[0]) / step, (py[0] - p[0]) / step, (px[1] - p[1]) / step, (py[1] - p[1]) / step];
    const det = a * d - b * c;
    if (Math.abs(det) < 1e-6) continue;
    const [ia, ib, ic, id] = [d / det, -b / det, -c / det, a / det];
    // Un pixel de cámara que abarca muchos de la obra no tiene detalle útil: se ve casi de canto.
    let [sum, squares, k, isInside] = [0, 0, 0, true];
    for (let j = -PATCH; j <= PATCH && isInside; j++) {
      for (let i = -PATCH; i <= PATCH; i++) {
        const [du, dv] = [iu + 0.5 + i - u, iv + 0.5 + j - v];
        const value = sample(art, (x + ia * du + ib * dv + 0.5) * art.width - 0.5, (0.5 - (y + ic * du + id * dv) / aspect) * art.height - 0.5);
        if (Number.isNaN(value)) { isInside = false; break; }
        template[k++] = value; sum += value; squares += value * value;
      }
    }
    if (!isInside) continue;
    const variance = squares - (sum * sum) / AREA;
    if (variance < AREA * 9) continue;
    tried++;
    const mean = sum / AREA;
    for (let i = 0; i < AREA; i++) template[i] -= mean;

    let best = -1;
    let bestAt = 0;
    for (let dy = -radius, s = 0; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++, s++) {
        let [t, tt, cross] = [0, 0, 0];
        let q = 0;
        for (let j = -PATCH; j <= PATCH; j++) {
          let at = (iv + dy + j) * frame.width + iu + dx - PATCH;
          for (let i = 0; i < SIDE; i++) {
            const value = frame.data[at++];
            t += value; tt += value * value; cross += value * template[q++];
          }
        }
        const spread = tt - (t * t) / AREA;
        const score = spread > AREA ? cross / Math.sqrt(spread * variance) : -1;
        scores[s] = score;
        if (score > best) { best = score; bestAt = s; }
      }
    }
    if (best < minScore) continue;
    const [bx, by] = [bestAt % span, Math.floor(bestAt / span)];
    // En la orilla de la búsqueda el máximo verdadero puede estar más allá.
    if (bx === 0 || by === 0 || bx === span - 1 || by === span - 1) continue;
    const refine = (before, after) => {
      const curve = before - 2 * best + after;
      return curve < -1e-6 ? Math.max(-0.5, Math.min(0.5, (before - after) / (2 * curve))) : 0;
    };
    const mx = bx - radius + refine(scores[bestAt - 1], scores[bestAt + 1]);
    const my = by - radius + refine(scores[bestAt - span], scores[bestAt + span]);
    matches.push([x, y, (u + mx - cx) / scale, (v + my - cy) / scale, best * best]);
  }
  return { matches, tried };
}

// Quita los saltos sueltos de una búsqueda amplia: los puntos vecinos se corren parecido.
function dropStrays(matches, pose, focal, limit) {
  const p = [0, 0, 0];
  const moves = matches.map(([x, y, u, v]) => { project(pose, focal, x, y, p); return [u - p[0], v - p[1]]; });
  const middle = (axis) => moves.map((move) => move[axis]).sort((a, b) => a - b)[moves.length >> 1];
  const [mu, mv] = [middle(0), middle(1)];
  return matches.filter((_, i) => Math.hypot(moves[i][0] - mu, moves[i][1] - mv) < limit);
}

const MIN_MATCHES = 10;

// Ajusta `pose` a la cámara. `frame` es la pirámide de la imagen en grises. `isWide` busca más lejos:
// para la primera vez o cuando se acaba de perder.
// Devuelve { pose, quality, count, matches }, o null si no lo encontró. `quality` es la parte de los
// puntos buscados que cayó en su lugar.
export function trackPose(reference, frame, focal, start, { isWide = false } = {}) {
  const steps = isWide
    ? [[3, 7, 0.55, 70], [2, 5, 0.55, 80], [1, 4, 0.55, 90], [0, 3, 0.55, 130]]
    : [[2, 6, 0.55, 60], [1, 3, 0.55, 80], [0, 3, 0.55, 130]];
  let pose = start;
  let result = null;
  for (const [level, radius, minScore, maxPoints] of steps) {
    if (level >= frame.length) continue;
    const scale = 1 / 2 ** level;
    const { matches, tried } = matchLevel(reference, frame[level], scale, pose, focal, radius, minScore, maxPoints);
    if (matches.length < 6) { if (level === 0) return null; continue; }
    const tolerance = level === 0 ? 1.5 : 1.2 / scale;
    const useful = level === 0 ? matches : dropStrays(matches, pose, focal, (radius * 0.8) / scale + 2);
    const next = useful.length >= 6 && fitPose(pose, focal, useful, { tolerance });
    if (!next) { if (level === 0) return null; continue; }
    const p = [0, 0, 0];
    const count = matches.filter(([x, y, u, v]) => { project(next, focal, x, y, p); return Math.hypot(u - p[0], v - p[1]) < tolerance; }).length;
    // Un nivel borroso con pocas coincidencias puede empeorar lo que ya se sabía.
    if (level > 0 && (count < 6 || count < tried * 0.3)) continue;
    pose = next;
    result = { pose, count, quality: count / Math.max(tried, 1), matches };
  }
  return result && result.count >= MIN_MATCHES && result.quality > 0.25 ? result : null;
}

// La primera posición puede venir muy torcida: si solo reconoció una esquina del cuadro, la opuesta
// queda a cientos de pixeles. Se parte de lo que sí cuadra y se va creciendo: cada vuelta endereza un
// poco la posición y con eso más puntos caen en su lugar. Devuelve lo mismo que trackPose.
const SETTLE_LEVELS = [3, 3, 2, 3, 2, 2, 2];
const GUESSES = 60;
// Un cuadro chico, reducido 8 veces, ya no tiene detalle que comparar: se busca en niveles más nítidos.
const SMALL = 220; // ancho en pixeles de la imagen de 640

export function settlePose(reference, frame, focal, start) {
  const direct = trackPose(reference, frame, focal, start, { isWide: true });
  if (direct) return direct;
  const p = [0, 0, 0];
  const sharper = Math.min(2, Math.max(0, Math.ceil(Math.log2((SMALL * start[11]) / focal))));
  let seed = 1;
  const random = (n) => { seed = (seed * 16807) % 2147483647; return seed % n; };
  for (const flatten of [1, 0.6]) {
    let pose = tilt(start, focal, reference.aspect, flatten);
    for (const blurry of SETTLE_LEVELS) {
      const level = blurry - sharper;
      if (level >= frame.length) continue;
      const scale = 1 / 2 ** level;
      const { matches } = matchLevel(reference, frame[level], scale, pose, focal, 7, 0.6, 200);
      if (matches.length < 7) continue;
      const near = 2 / scale;
      const inliers = (candidate) => matches.filter(([x, y, u, v]) => { project(candidate, focal, x, y, p); return p[2] > 0 && Math.hypot(u - p[0], v - p[1]) < near; });
      // Muchas coincidencias son falsas: se prueban grupos al azar y gana el que más otros confirman.
      let best = [];
      for (let n = 0; n < GUESSES; n++) {
        const some = Array.from({ length: 5 }, () => matches[random(matches.length)]);
        const guess = fitPose(pose, focal, some, { tolerance: 1e3, rounds: 4 });
        const agree = guess ? inliers(guess) : [];
        if (agree.length > best.length) best = agree;
      }
      if (best.length < 7) continue;
      pose = fitPose(pose, focal, best, { tolerance: near * 2, rounds: 6 }) ?? pose;
      const found = trackPose(reference, frame, focal, pose, { isWide: true });
      if (found) return found;
    }
  }
  return null;
}

// La misma posición, menos inclinada: `keep` es cuánta inclinación conserva.
function tilt(pose, focal, aspect, keep) {
  if (keep === 1) return pose;
  const middle = pose[11];
  const p = [0, 0, 0];
  const corners = CORNERS.map(([x, y]) => {
    project(pose, focal, x, y * aspect, p);
    const shrink = p[2] / (middle + (p[2] - middle) * keep);
    const [cx, cy] = [(focal * pose[9]) / middle, (focal * pose[10]) / middle];
    return [x, y * aspect, cx + (p[0] - cx) * shrink, cy + (p[1] - cy) * shrink, 1];
  });
  return fitPose(pose, focal, corners, { tolerance: 1e4, rounds: 8 }) ?? pose;
}

// ---------- reencontrarlo cerca ----------

// La obra entera, chica y ya inclinada, comparada en todos los lugares alrededor. Después de una sacudida
// el cuadro puede quedar a cien pixeles de lo supuesto: buscar parche por parche no llega tan lejos.
const NEAR_SIZE = 28; // ancho aproximado, en pixeles, con el que se compara
const NEAR_REACH = 0.22; // qué tan lejos, en partes del lado largo de la imagen
const NEAR_SCORE = 0.6;

// Entre que se perdió y volvió, la persona pudo acercarse o alejarse.
const NEAR_SIZES = [1, 0.82, 1.22];

export function findNear(reference, frame, focal, start) {
  let best = null;
  for (const size of NEAR_SIZES) {
    const pose = start.slice();
    pose[11] /= size;
    // El centro se queda en el mismo pixel.
    pose[9] /= size;
    pose[10] /= size;
    const found = compareNear(reference, frame, focal, pose);
    if (found && !(best?.score >= found.score)) best = found;
    if (best?.score > 0.8) break;
  }
  return best?.pose ?? null;
}

function compareNear(reference, frame, focal, start) {
  const { aspect, levels } = reference;
  const seen = (focal / start[11]) * Math.sqrt(aspect);
  const at = Math.min(frame.length - 1, Math.max(0, Math.round(Math.log2(seen / NEAR_SIZE))));
  const image = frame[at];
  const scale = 1 / 2 ** at;
  const f = focal * scale;
  const [cx, cy] = [image.width / 2, image.height / 2];
  const corners = cornersOf(start, f, aspect);
  if (corners.some(([, , z]) => z <= 0)) return null;
  const [x0, x1] = [Math.min, Math.max].map((pick) => Math.round(pick(...corners.map(([u]) => u + cx))));
  const [y0, y1] = [Math.min, Math.max].map((pick) => Math.round(pick(...corners.map(([, v]) => v + cy))));
  const art = levels.reduce((best, level) => (level.width >= seen * scale * 0.9 ? level : best));
  // Del pixel al punto de la obra: la vuelta de project() para un plano.
  const [a, b, , c, d, , g, h, , tx, ty, tz] = start;
  const points = [];
  let [sum, squares] = [0, 0];
  for (let v = y0; v <= y1; v++) {
    for (let u = x0; u <= x1; u++) {
      const [X, Y] = [(u + 0.5 - cx) / f, (v + 0.5 - cy) / f];
      const [m11, m12, m21, m22, r1, r2] = [a - X * g, b - X * h, c - Y * g, d - Y * h, X * tz - tx, Y * tz - ty];
      const det = m11 * m22 - m12 * m21;
      if (Math.abs(det) < 1e-9) continue;
      const [x, y] = [(r1 * m22 - r2 * m12) / det, (r2 * m11 - r1 * m21) / det];
      const value = sample(art, (x + 0.5) * art.width - 0.5, (0.5 - y / aspect) * art.height - 0.5);
      if (Number.isNaN(value)) continue;
      points.push([u, v, value]);
      sum += value; squares += value * value;
    }
  }
  const total = points.length;
  const variance = squares - (sum * sum) / total;
  if (total < 60 || variance < total * 9) return null;
  const reach = Math.round(NEAR_REACH * Math.max(image.width, image.height));
  let best = { score: NEAR_SCORE };
  const visit = (cu, cv, around, stride, skip) => {
    for (let dv = cv - around; dv <= cv + around; dv += stride) {
      for (let du = cu - around; du <= cu + around; du += stride) {
        let [n, s, ss, t, tt, st] = [0, 0, 0, 0, 0, 0];
        for (let i = 0; i < total; i += skip) {
          const [u, v, value] = points[i];
          const [x, y] = [u + du, v + dv];
          if (x < 0 || y < 0 || x >= image.width || y >= image.height) continue;
          const q = image.data[y * image.width + x];
          n++; s += value; ss += value * value; t += q; tt += q * q; st += value * q;
        }
        // Con menos de media obra a la vista, cualquier mancha se parece.
        if (n * skip < total * 0.5) continue;
        const spread = (ss - (s * s) / n) * (tt - (t * t) / n);
        const score = spread > 0 ? (st - (s * t) / n) / Math.sqrt(spread) : -1;
        if (score > best.score) best = { score, du, dv };
      }
    }
  };
  // Primero la mitad de los puntos y uno de cada dos lugares; luego, fino alrededor del mejor.
  const strict = best.score;
  best.score = strict - 0.15;
  visit(0, 0, reach, 2, 3);
  if (best.du === undefined) return null;
  const { du, dv } = best;
  best = { score: strict };
  visit(du, dv, 2, 1, 1);
  if (best.du === undefined) return null;
  // Lo que falla después de una sacudida es el giro del teléfono, no el lugar de la persona.
  const [mu, mv] = [(x0 + x1) / 2 - cx, (y0 + y1) / 2 - cy].map((value) => value / f);
  const turn = [Math.atan(mv) - Math.atan(mv + best.dv / f), Math.atan(mu + best.du / f) - Math.atan(mu), 0];
  const moved = rotate(start, turn);
  const m = rotate([1, 0, 0, 0, 1, 0, 0, 0, 1], turn);
  for (let i = 0; i < 3; i++) moved[9 + i] = m[i * 3] * start[9] + m[i * 3 + 1] * start[10] + m[i * 3 + 2] * start[11];
  return { pose: moved, score: best.score };
}

// ---------- seguimiento de una imagen a otra ----------

const CORNERS = [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]];

function cornersOf(pose, focal, aspect) {
  return CORNERS.map(([x, y]) => project(pose, focal, x, y * aspect, [0, 0, 0]));
}

// Supone que el teléfono sigue moviéndose como en las dos últimas imágenes. `ahead` es cuánto se
// adelanta: 1 es un intervalo igual al anterior.
export function predictPose(previous, last, focal, aspect, ahead = 1) {
  const [before, now] = [previous, last].map((pose) => cornersOf(pose, focal, aspect));
  const matches = CORNERS.map(([x, y], i) => [x, y * aspect, ...[0, 1].map((k) => now[i][k] + (now[i][k] - before[i][k]) * ahead), 1]);
  return fitPose(last, focal, matches, { tolerance: 1e4, rounds: 4 }) ?? last;
}

// ---------- la lente ----------

// Cada teléfono abre distinto y el navegador recorta a su manera. Con la lente equivocada el cuadro no
// cuadra al verlo de lado, así que se deduce de ahí: es la que mejor explica dónde cayeron los puntos.
const LENS_STEP = 0.03;
const MIN_TILT = 0.94; // coseno de unos 20 grados: de frente todas las lentes explican lo mismo

export function adjustFocal(focal, { pose, count, matches }, range) {
  if (count < 50 || Math.abs(pose[8]) > MIN_TILT) return focal;
  const p = [0, 0, 0];
  const costOf = (candidate) => {
    const start = pose.slice();
    start[11] *= candidate / focal;
    const fit = fitPose(start, candidate, matches, { tolerance: 3, rounds: 5 });
    if (!fit) return Infinity;
    return matches.reduce((total, [x, y, u, v]) => {
      project(fit, candidate, x, y, p);
      return total + Math.min(9, (u - p[0]) ** 2 + (v - p[1]) ** 2);
    }, 0);
  };
  const [shorter, same, longer] = [1 - LENS_STEP, 1, 1 + LENS_STEP].map((k) => costOf(focal * k));
  const best = Math.min(shorter, longer);
  // Solo si de verdad explica mejor, y poco a poco: una lectura mala no debe mover la imagen.
  if (!(best < same * 0.97)) return focal;
  return Math.min(range[1], Math.max(range[0], focal * (best === shorter ? 0.995 : 1.005)));
}

// ---------- seguir un cuadro ----------

// Cuánto se sostiene un cuadro que debería verse y no se reconoce, con el teléfono ya quieto. Tapado o
// descolgado, la animación no debe quedarse flotando.
const HOLD_IN_VIEW_MS = 1500;
// Cuánto se recuerda dónde quedó un cuadro que salió de la imagen.
const HOLD_OUT_OF_VIEW_MS = 15000;
// Movimiento, en pixeles de la imagen de 640, desde el que ya no se suaviza nada.
const STEADY = 1.2;
// Parte del cuadro que debe caber en la imagen para esperar reconocerlo.
const ENOUGH_IN_VIEW = 0.35;

// Qué parte del cuadro cae dentro de la imagen, por muestreo.
export function shareInView(pose, focal, aspect, { width, height }) {
  const p = [0, 0, 0];
  let inside = 0;
  for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) {
    project(pose, focal, (i + 0.5) / 5 - 0.5, ((j + 0.5) / 6 - 0.5) * aspect, p);
    if (p[2] > 0 && Math.abs(p[0]) < width / 2 && Math.abs(p[1]) < height / 2) inside++;
  }
  return inside / 30;
}

// Sigue una obra. Con cada imagen de la cámara se llama a `update`; si no la vio, a `hold` con el lugar
// donde debería haber quedado. Mientras `isActive`, se sabe o se supone dónde está.
export function createFollower(reference) {
  const { aspect } = reference;
  let last = null; // última posición, medida o supuesta, sin suavizar
  let before = null;
  let shown = null;
  let lastTime = 0;
  let gap = 0;
  let wasSeen = false;
  let result = null;
  let step = null;
  let missing = 0; // milisegundos sin reconocerlo cuando ya debería
  let away = 0; // milisegundos fuera de la imagen

  const predict = (time, focal) => (before && gap > 0 ? predictPose(before, last, focal, aspect, Math.min(3, (time - lastTime) / gap)) : last);

  // Con el teléfono quieto, la medida tiembla fracciones de pixel. Se promedia solo ese temblor: en
  // cuanto hay movimiento de verdad se usa tal cual, porque promediar atrasa.
  function steady(pose, focal) {
    if (!shown) return pose;
    const [from, to] = [shown, pose].map((one) => cornersOf(one, focal, aspect));
    const move = Math.max(...to.map(([u, v], i) => Math.hypot(u - from[i][0], v - from[i][1])));
    if (move >= STEADY) return pose;
    const keep = Math.max(0.2, move / STEADY);
    const corners = CORNERS.map(([x, y], i) => [x, y * aspect, ...[0, 1].map((k) => from[i][k] + (to[i][k] - from[i][k]) * keep), 1]);
    return fitPose(pose, focal, corners, { tolerance: 1e4, rounds: 3 }) ?? pose;
  }

  function see(focal, time) {
    const isNext = wasSeen && time - lastTime < 250;
    step = isNext ? { from: last, to: result.pose, count: result.count } : null;
    [before, gap] = isNext ? [last, time - lastTime] : [null, 0];
    [last, lastTime, wasSeen, missing, away] = [result.pose, time, true, 0, 0];
    shown = steady(last, focal);
    return shown;
  }

  return {
    get isActive() { return last !== null; },
    // Lo que se midió en la última imagen, o null si no se vio.
    get result() { return result; },
    // De dónde a dónde se movió, si se vio en esta imagen y en la anterior.
    get step() { return step; },
    get pose() { return last; },
    get isAway() { return last !== null && away > 0; },
    start(pose, time) {
      [last, before, shown, lastTime, gap, wasSeen, missing, away] = [pose, null, null, time, 0, false, 0, 0];
    },
    // Devuelve su posición, o null si no se reconoció.
    update(frame, focal, time) {
      result = step = null;
      // Si ya falló en la imagen anterior, le toca a `hold`: todos los intentos en cada imagen harían
      // lento al teléfono justo cuando más se mueve.
      if (!last || !wasSeen) return null;
      const guess = predict(time, focal);
      result = trackPose(reference, frame, focal, guess);
      // Al frenar o cambiar de dirección, la predicción se pasa: se prueba también desde donde estaba.
      if (!result && guess !== last) result = trackPose(reference, frame, focal, last);
      return result ? see(focal, time) : null;
    },
    // `expected` es dónde debe estar según lo que se movió la cámara. Se busca ahí a lo ancho y, si no
    // aparece, se queda en ese lugar: el cuadro no se fue, solo salió borroso o de la imagen.
    // `canSearch` permite además la búsqueda de más lejos, que es la que más tarda.
    hold(expected, frame, focal, time, { isCalm, canSearch }) {
      if (!last) return null;
      const share = shareInView(expected, focal, aspect, frame[0]);
      const elapsed = Math.min(250, time - lastTime);
      if (share >= ENOUGH_IN_VIEW / 2) {
        result = trackPose(reference, frame, focal, expected, { isWide: true });
        const near = !result && canSearch && findNear(reference, frame, focal, expected);
        if (near) result = trackPose(reference, frame, focal, near, { isWide: true });
        if (result) return see(focal, time);
      }
      [last, shown, before, lastTime, wasSeen] = [expected, null, null, time, false];
      away = share === 0 ? away + elapsed : 0;
      // En pleno movimiento no se cuenta: es normal no reconocerlo.
      if (share >= ENOUGH_IN_VIEW && isCalm) missing += elapsed;
      if (missing > HOLD_IN_VIEW_MS || away > HOLD_OUT_OF_VIEW_MS) last = null;
      return last;
    },
    stop() { last = before = shown = result = step = null; },
  };
}
