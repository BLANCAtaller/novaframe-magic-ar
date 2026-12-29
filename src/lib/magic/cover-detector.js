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
// Parte mínima del cuadro que debe estar tapada: evita trabajar por un reflejo.
const MIN_SHARE = 0.015;

// `area` es la parte impresa, en fracciones y con `y` desde abajo. `light` es la luz medida cuando el
// cuadro estaba despejado: con una persona encima ya no se puede calcular bien.
// Devuelve { cells, isCovered }; `cells` tiene un 1 por cada punto tapado, desde arriba a la izquierda.
export function detectCover(camera, artwork, area, light) {
  const cells = new Uint8Array(GRID * GRID);
  const errors = light?.errorsOf(camera) ?? matchLight(camera, artwork)?.errors;
  if (!errors) return { cells, isCovered: false };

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
