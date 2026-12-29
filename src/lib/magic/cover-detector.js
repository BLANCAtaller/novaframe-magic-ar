// Dice qué puntos de un cuadro están tapados por algo que se puso delante.
//
// Por qué no basta con el detector de personas: también marca a las personas pintadas, y le abriría
// un hoyo a la animación justo sobre Alicia. Aquí se compara la cámara con la obra impresa: solo donde
// dejan de parecerse hay algo delante.
import { GRID, matchLight } from "./print-detector.js";

// Diferencia con la obra. Un cuadro despejado da de 0.02 a 0.2.
const COVERED = 0.35;
// Un punto suelto es ruido o un reflejo: alguien delante tapa también a los vecinos.
const MIN_NEIGHBORS = 5;
// Parte mínima del cuadro que debe estar tapada. Medido con cámara simulada: sin nadie delante no
// pasa de 0.04, y con una persona es más de 0.2.
const MIN_SHARE = 0.05;

// El seguimiento va unos fotogramas detrás de la cámara. En una obra con mucho detalle, como Alicia,
// ese desfase parece alguien delante. Por eso se busca primero cuánto se corrió todo el cuadro y
// después se le permite a cada punto parecerse a un vecino.
const MAX_SHIFT = 3;
const SLACK = 1;

function alignedErrors(camera, errorOf) {
  const errorAt = (row, column, dy, dx) => {
    const [y, x] = [row + dy, column + dx];
    return y < 0 || x < 0 || y >= GRID || x >= GRID ? Infinity : errorOf(camera, row * GRID + column, y * GRID + x);
  };
  let shift = { dy: 0, dx: 0, matches: -1 };
  for (let dy = -MAX_SHIFT; dy <= MAX_SHIFT; dy++) {
    for (let dx = -MAX_SHIFT; dx <= MAX_SHIFT; dx++) {
      // Se cuentan los puntos que coinciden, no el promedio: quien esté delante no debe influir.
      let matches = 0;
      for (let row = 1; row < GRID; row += 3) for (let column = 1; column < GRID; column += 3) matches += errorAt(row, column, dy, dx) < COVERED / 2;
      if (matches > shift.matches) shift = { dy, dx, matches };
    }
  }
  return Float32Array.from({ length: GRID * GRID }, (_, point) => {
    const [row, column] = [Math.floor(point / GRID), point % GRID];
    if (Number.isNaN(camera[point * 3])) return NaN;
    let best = Infinity;
    for (let dy = -SLACK; dy <= SLACK; dy++) for (let dx = -SLACK; dx <= SLACK; dx++) best = Math.min(best, errorAt(row, column, shift.dy + dy, shift.dx + dx));
    // En la orilla, tras alinear, puede no haber obra con qué comparar: no se sabe, no es que esté tapado.
    return best === Infinity ? NaN : best;
  });
}

// Promedia cada punto con sus vecinos. En obras de trazo fino, como La noche estrellada, un punto suelto
// de la cámara cae en otra pincelada y parece distinto aunque el cuadro esté despejado.
export function smoothGrid(grid) {
  const smooth = new Float32Array(grid.length).fill(NaN);
  for (let row = 0; row < GRID; row++) {
    for (let column = 0; column < GRID; column++) {
      const to = (row * GRID + column) * 3;
      if (Number.isNaN(grid[to])) continue;
      const sum = [0, 0, 0];
      let count = 0;
      for (let y = Math.max(0, row - 1); y <= Math.min(GRID - 1, row + 1); y++) {
        for (let x = Math.max(0, column - 1); x <= Math.min(GRID - 1, column + 1); x++) {
          const from = (y * GRID + x) * 3;
          if (Number.isNaN(grid[from])) continue;
          for (let c = 0; c < 3; c++) sum[c] += grid[from + c];
          count++;
        }
      }
      for (let c = 0; c < 3; c++) smooth[to + c] = sum[c] / count;
    }
  }
  return smooth;
}

// `area` es la parte impresa, en fracciones y con `y` desde abajo. `light` es la luz medida cuando el
// cuadro estaba despejado: con una persona encima ya no se puede calcular bien.
// Devuelve { cells, isCovered }; `cells` tiene un 1 por cada punto tapado, desde arriba a la izquierda.
export function detectCover(camera, artwork, area, light) {
  const cells = new Uint8Array(GRID * GRID);
  const errorOf = (light ?? matchLight(camera, artwork))?.errorOf;
  if (!errorOf) return { cells, isCovered: false };
  const errors = alignedErrors(camera, errorOf);

  const isDifferent = (row, column) => {
    if (row < 0 || column < 0 || row >= GRID || column >= GRID) return false;
    const [u, v] = [(column + 0.5) / GRID, 1 - (row + 0.5) / GRID];
    const isPrinted = u > area.x && u < area.x + area.width && v > area.y && v < area.y + area.height;
    return isPrinted && errors[row * GRID + column] > COVERED;
  };

  let covered = 0;
  for (let row = 0; row < GRID; row++) {
    for (let column = 0; column < GRID; column++) {
      let neighbors = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) neighbors += isDifferent(row + dy, column + dx);
      if (neighbors < MIN_NEIGHBORS) continue;
      cells[row * GRID + column] = 1;
      covered++;
    }
  }
  return { cells, isCovered: covered > GRID * GRID * area.width * area.height * MIN_SHARE };
}
