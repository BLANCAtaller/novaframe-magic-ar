// Encuentra los puntos característicos de una imagen en grises, con la misma receta que MindAR usó al
// crear los archivos de reconocimiento: si algo cambiara aquí, dejarían de coincidir.
//
// Por qué no el de MindAR: trabaja en la tarjeta gráfica y desde el hilo que dibuja. En un iPhone cada
// búsqueda detenía la animación, y solo cabía un recorte de 256 pixeles. Este es puro cálculo, corre en
// otro hilo y acepta la imagen completa.
import { FREAKPOINTS } from "mind-ar/src/image-target/detector/freak.js";

const MAX_OCTAVES = 5;
const MIN_SIZE = 8;
const REACH = 7; // hasta dónde llega la descripción de un punto, y margen sin puntos en la orilla
const MIN_CONTRAST = 2;
const MAX_EDGE = ((4 + 1) * (4 + 1)) / 4;
const BINS = 36;
// Reparto: un cuadro con mucho detalle no debe quedarse con todos los puntos y dejar sin ninguno a otro.
const CELL = 40; // pixeles
const POINTS_PER_CELL = 5;

const size = (width, height) => ({ data: new Float32Array(width * height), width, height });

// Desenfoque 1-4-6-4-1 en los dos sentidos.
function blur({ data, width, height }) {
  const rows = new Float32Array(data.length);
  for (let y = 0; y < height; y++) {
    const from = y * width;
    const last = from + width - 1;
    for (let x = 0; x < width; x++) {
      const at = from + x;
      if (x > 1 && x < width - 2) {
        rows[at] = data[at - 2] + data[at + 2] + 4 * (data[at - 1] + data[at + 1]) + 6 * data[at];
      } else {
        rows[at] = data[Math.max(from, at - 2)] + data[Math.min(last, at + 2)]
          + 4 * (data[Math.max(from, at - 1)] + data[Math.min(last, at + 1)]) + 6 * data[at];
      }
    }
  }
  const out = size(width, height);
  for (let y = 0; y < height; y++) {
    const [a, b, c, d, e] = [y - 2, y - 1, y, y + 1, y + 2].map((row) => Math.min(height - 1, Math.max(0, row)) * width);
    const to = y * width;
    for (let x = 0; x < width; x++) {
      out.data[to + x] = (rows[a + x] + rows[e + x] + 4 * (rows[b + x] + rows[d + x]) + 6 * rows[c + x]) / 256;
    }
  }
  return out;
}

function halve({ data, width, height }) {
  const out = size(width >> 1, height >> 1);
  for (let y = 0, to = 0; y < out.height; y++) {
    let at = y * 2 * width;
    for (let x = 0; x < out.width; x++, at += 2) out.data[to++] = (data[at] + data[at + 1] + data[at + width] + data[at + width + 1]) / 4;
  }
  return out;
}

function subtract(a, b) {
  const out = size(a.width, a.height);
  for (let i = 0; i < out.data.length; i++) out.data[i] = a.data[i] - b.data[i];
  return out;
}

const pixel = ({ data, width, height }, x, y) =>
  data[Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))];

// Entre cuatro pixeles, por partes: las cuatro sumas pesan 1.
function between(image, x, y) {
  const [x0, y0] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - x0, y - y0];
  return (pixel(image, x0, y0) * (1 - fx) + pixel(image, x0 + 1, y0) * fx) * (1 - fy)
    + (pixel(image, x0, y0 + 1) * (1 - fx) + pixel(image, x0 + 1, y0 + 1) * fx) * fy;
}

// ¿Es el punto más claro o más oscuro de sus vecinos, también en los tamaños de arriba y abajo?
function isPeak(value, finer, same, coarser, x, y) {
  const { data, width } = same;
  const at = y * width + x;
  const sign = value > 0 ? 1 : -1;
  const top = value * sign;
  for (let row = -width; row <= width; row += width) {
    for (let i = -1; i <= 1; i++) if (data[at + row + i] * sign > top) return false;
  }
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const [px, py] = [(x + i) * 2, (y + j) * 2];
      const fine = (pixel(finer, px, py) + pixel(finer, px + 1, py) + pixel(finer, px, py + 1) + pixel(finer, px + 1, py + 1)) / 4;
      if (fine * sign > top) return false;
      if (between(coarser, (x + i) / 2 - 0.25, (y + j) / 2 - 0.25) * sign > top) return false;
    }
  }
  return true;
}

function findPeaks(finer, same, coarser, octave, cells, columns, rows) {
  const { data, width, height } = same;
  for (let y = REACH; y < height - REACH; y++) {
    for (let x = REACH; x < width - REACH; x++) {
      const at = y * width + x;
      const value = data[at];
      const strength = Math.abs(value);
      if (strength < MIN_CONTRAST) continue;
      const cell = cells[Math.min(rows - 1, Math.floor((y * rows) / height)) * columns + Math.min(columns - 1, Math.floor((x * columns) / width))];
      if (cell.length === POINTS_PER_CELL && strength <= cell.at(-1).strength) continue;
      if (!isPeak(value, finer, same, coarser, x, y)) continue;

      const dxx = data[at + 1] + data[at - 1] - 2 * value;
      const dyy = data[at + width] + data[at - width] - 2 * value;
      const dxy = 0.25 * (data[at - width - 1] + data[at + width + 1] - data[at - width + 1] - data[at + width - 1]);
      const det = dxx * dyy - dxy * dxy;
      // Sobre una línea recta el punto podría resbalar: no sirve.
      if (Math.abs(det) < 0.0001 || Math.abs((dxx + dyy) ** 2 / det) >= MAX_EDGE) continue;

      const dx = 0.5 * (data[at + 1] - data[at - 1]);
      const dy = 0.5 * (data[at + width] - data[at - width]);
      const peak = {
        isMax: value > 0, strength, octave, column: x, row: y,
        x: x + (dxy * dy - dyy * dx) / det,
        y: y + (dxy * dx - dxx * dy) / det,
      };
      const place = cell.findIndex((other) => strength > other.strength);
      cell.splice(place === -1 ? cell.length : place, 0, peak);
      if (cell.length > POINTS_PER_CELL) cell.pop();
    }
  }
}

// Vecinos que votan por la dirección de un punto, y cuánto pesa cada uno.
const VOTERS = [];
for (let y = -5; y <= 5; y++) {
  for (let x = -5; x <= 5; x++) {
    const away = x * x + y * y;
    if (away <= 4.5 * 4.5) VOTERS.push([x, y, Math.exp(-away / 18)]);
  }
}

let votes = new Float64Array(BINS);
let smooth = new Float64Array(BINS);

function directionOf(image, column, row) {
  votes.fill(0);
  for (const [i, j, weight] of VOTERS) {
    const [x, y] = [column + i, row + j];
    const dy = pixel(image, x, y + 1) - pixel(image, x, y - 1);
    const dx = pixel(image, x + 1, y) - pixel(image, x - 1, y);
    const turn = ((Math.atan2(dy, dx) + Math.PI) * BINS) / (2 * Math.PI);
    const bin = Math.floor(turn - 0.5);
    const share = turn - bin - 0.5;
    const force = weight * Math.sqrt(dx * dx + dy * dy);
    votes[(bin + BINS) % BINS] += (1 - share) * force;
    votes[(bin + 1 + BINS) % BINS] += share * force;
  }
  for (let round = 0; round < 5; round++) {
    for (let i = 0; i < BINS; i++) {
      smooth[i] = 0.274068619061197 * (votes[(i + BINS - 1) % BINS] + votes[(i + 1) % BINS]) + 0.451862761877606 * votes[i];
    }
    [votes, smooth] = [smooth, votes];
  }
  let top = 0;
  for (let i = 1; i < BINS; i++) if (votes[i] > votes[top]) top = i;
  const [before, after] = [votes[(top + BINS - 1) % BINS], votes[(top + 1) % BINS]];
  const curve = before - 2 * votes[top] + after;
  const bin = curve === 0 ? top : top + (before - after) / (2 * curve);
  return (2 * Math.PI * (bin + 0.5)) / BINS - Math.PI;
}

const readings = new Float64Array(FREAKPOINTS.length);
const WORDS = Math.ceil((FREAKPOINTS.length * (FREAKPOINTS.length - 1)) / 2 / 32);

// Compara de dos en dos 37 lecturas alrededor del punto: cada comparación es un bit.
function describe(image, x, y, angle) {
  const [cos, sin] = [REACH * Math.cos(angle), REACH * Math.sin(angle)];
  for (let i = 0; i < FREAKPOINTS.length; i++) {
    const [, px, py] = FREAKPOINTS[i];
    readings[i] = between(image, x + px * cos - py * sin, y + px * sin + py * cos);
  }
  const words = new Array(WORDS).fill(0);
  let bit = 0;
  for (let i = 0; i < FREAKPOINTS.length; i++) {
    for (let j = i + 1; j < FREAKPOINTS.length; j++, bit++) {
      if (readings[i] < readings[j] + 0.01) words[bit >> 5] |= 1 << (31 - (bit & 31));
    }
  }
  return words.map((word) => word >>> 0);
}

// `image` es { data, width, height } en grises de 0 a 255. Devuelve los puntos como los espera MindAR.
export function detectFeatures(image) {
  const levels = [];
  for (let next = image; levels.length < MAX_OCTAVES && Math.min(next.width, next.height) >= MIN_SIZE; next = halve(levels.at(-1).soft)) {
    const sharp = blur(next);
    const soft = blur(sharp);
    levels.push({ soft, change: subtract(sharp, soft) });
  }
  const [columns, rows] = [image.width, image.height].map((side) => Math.max(1, Math.round(side / CELL)));
  const cells = Array.from({ length: columns * rows }, () => []);
  for (let i = 1; i < levels.length - 1; i++) {
    findPeaks(levels[i - 1].change, levels[i].change, levels[i + 1].change, i, cells, columns, rows);
  }
  return cells.flat().map(({ isMax, octave, column, row, x, y }) => {
    const { soft } = levels[octave];
    const angle = directionOf(soft, column, row);
    const scale = 2 ** octave;
    return {
      maxima: isMax, scale, angle,
      x: x * scale + scale / 2 - 0.5,
      y: y * scale + scale / 2 - 0.5,
      descriptors: describe(soft, x, y, angle),
    };
  });
}
