// Compara lo que ve la cámara con la obra completa para saber dos cosas:
// si de verdad es ese cuadro y qué parte de la obra se imprimió.
//
// Por qué: la misma obra se vende en varias medidas y, al imprimir, se recorta por igual lo que
// sobra. Con un solo QR para todos los cuadros la medida no puede venir en el enlace, así que la
// deducimos: donde termina el cuadro, la cámara deja de parecerse a la obra y empieza la pared.

export const GRID = 64;
const CHANNELS = 3;
// Diferencia con la obra: dentro del cuadro es ruido (0.02 a 0.2) y en la pared pasa de 0.5.
const MAX_INSIDE = 0.2;
const WALL = 0.35;
const SAME_POINT = 0.25;
// Una pared lisa "coincide" con cualquier obra si se le quita todo el contraste. Aquí se nota:
// sus colores no suben y bajan con los de la obra. Un cuadro real pasa de 0.9.
const MIN_CORRELATION = 0.5;

// Coloca una rejilla GRID x GRID sobre la obra y lee el color de la cámara en cada punto.
// `project(u, v)` recibe fracciones de la obra (0 a 1, desde arriba a la izquierda) y devuelve
// el pixel de la imagen de cámara.
// Con `skipGlare` descarta el blanco puro: en la cámara es un reflejo que tapó el color. En el
// archivo de la obra es color de verdad y hay que conservarlo.
export function sampleGrid({ data, width, height }, project, { skipGlare = false } = {}) {
  const samples = new Float32Array(GRID * GRID * CHANNELS).fill(NaN);
  for (let row = 0; row < GRID; row++) {
    for (let column = 0; column < GRID; column++) {
      const { x, y } = project((column + 0.5) / GRID, (row + 0.5) / GRID);
      const [px, py] = [Math.floor(x), Math.floor(y)];
      // Fuera de la imagen se queda en NaN: no sabemos qué hay ahí.
      if (!(px >= 0 && py >= 0 && px < width && py < height)) continue;
      const from = (py * width + px) * 4;
      const to = (row * GRID + column) * CHANNELS;
      if (skipGlare && Math.min(data[from], data[from + 1], data[from + 2]) > 250) continue;
      for (let c = 0; c < CHANNELS; c++) samples[to + c] = data[from + c];
    }
  }
  return samples;
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

const isCentral = (line) => line >= GRID / 4 && line < (GRID * 3) / 4;

// Ajusta cámara ≈ ganancia * obra + base en un color, usando solo los puntos confiables.
function fitLight(camera, artwork, channel, trusted) {
  let [n, sumA, sumB, sumAA, sumBB, sumAB] = [0, 0, 0, 0, 0, 0];
  for (const point of trusted) {
    const a = artwork[point * CHANNELS + channel];
    const b = camera[point * CHANNELS + channel];
    n++; sumA += a; sumB += b; sumAA += a * a; sumBB += b * b; sumAB += a * b;
  }
  const varA = sumAA / n - (sumA / n) ** 2;
  const varB = sumBB / n - (sumB / n) ** 2;
  const covariance = sumAB / n - (sumA / n) * (sumB / n);
  const gain = covariance / (varA + 1e-6);
  return {
    gain,
    base: sumB / n - gain * (sumA / n),
    scale: Math.sqrt(varA) * Math.abs(gain) + 1,
    correlation: covariance / Math.sqrt(varA * varB + 1e-6),
  };
}

// La luz del cuarto cambia brillo y contraste. La calculamos con la zona central, que está
// impresa en cualquier medida, y luego vemos cuánto se aparta cada punto de lo esperado.
export function matchLight(camera, artwork) {
  const central = [];
  for (let point = 0; point < GRID * GRID; point++) {
    const isSeen = !Number.isNaN(camera[point * CHANNELS]);
    if (isSeen && isCentral(point % GRID) && isCentral(Math.floor(point / GRID))) central.push(point);
  }
  if (central.length < 100) return null;

  const compare = (trusted) => {
    const fits = [0, 1, 2].map((channel) => fitLight(camera, artwork, channel, trusted));
    // `source` es el punto de la obra con que se compara; normalmente es el mismo lugar.
    const errorOf = (reading, point, source = point) => {
      let total = 0;
      for (let c = 0; c < CHANNELS; c++) {
        const { gain, base, scale } = fits[c];
        total += Math.abs(reading[point * CHANNELS + c] - (gain * artwork[source * CHANNELS + c] + base)) / scale / CHANNELS;
      }
      return total;
    };
    return { fits, errorOf, errorAt: (point) => errorOf(camera, point) };
  };

  // Segunda pasada sin la mitad que peor coincide: un reflejo falsearía la luz de todo el cuadro.
  const first = compare(central);
  const limit = median(central.map(first.errorAt));
  const { fits, errorAt, errorOf } = compare(central.filter((point) => first.errorAt(point) <= limit));
  if (fits.reduce((total, fit) => total + fit.correlation, 0) / CHANNELS < MIN_CORRELATION) return null;

  return {
    errors: Float32Array.from({ length: GRID * GRID }, (_, point) => errorAt(point)),
    // La misma luz aplicada a otra lectura, para cuando algo ya tapa el cuadro.
    errorOf,
    // Parte del centro que coincide. Es mejor que una correlación global: un reflejo tapa puntos
    // pero deja intactos los demás, mientras que otra obra del mismo estilo falla en todos lados.
    similarity: central.filter((point) => errorAt(point) < SAME_POINT).length / central.length,
  };
}

// Diferencia típica de cada columna (o fila), mirando solo la mitad central de la otra dirección:
// las orillas pueden ser pared. Usa la mediana para que un reflejo pequeño no cuente.
function edgeProfile(errors, isColumn) {
  return Array.from({ length: GRID }, (_, line) => {
    const values = [];
    for (let k = GRID / 4; k < (GRID * 3) / 4; k++) {
      const error = errors[isColumn ? k * GRID + line : line * GRID + k];
      if (!Number.isNaN(error)) values.push(error);
    }
    return values.length >= GRID / 4 ? median(values) : NaN;
  });
}

// Recorre de afuera hacia el centro y devuelve en qué fracción de la obra empieza la impresión:
// 0 si llega completa hasta la orilla, null si la cámara no alcanza a ver esa orilla.
// Va de afuera hacia adentro para que un reflejo en medio del cuadro no parezca el final.
function findEdge(profile, inside) {
  for (let line = 0; line < GRID / 2; line++) {
    if (Number.isNaN(profile[line])) return null;
    // Una sola línea parecida puede ser casualidad: el cuadro sigue hacia adentro.
    if (profile[line] >= WALL || profile[line + 1] >= WALL) continue;
    if (line === 0) return 0;
    // La línea anterior mezcla cuadro y pared: su valor dice en qué punto se corta.
    const outside = line > 1 ? profile[line - 2] : profile[line - 1];
    const covered = Math.min(1, Math.max(0, (outside - profile[line - 1]) / (outside - inside)));
    return (line - covered) / GRID;
  }
  return null;
}

// Devuelve { similarity, area }. `similarity` va de 0 a 1. `area` es la parte impresa de la
// obra en fracciones, con `y` desde abajo como en Three.js, o null si no se ven las orillas.
export function detectPrint(camera, artwork) {
  const match = matchLight(camera, artwork);
  if (!match) return { similarity: 0, area: null };

  const sides = [true, false].map((isColumn) => {
    const profile = edgeProfile(match.errors, isColumn);
    const inside = median(profile.slice(GRID / 4, (GRID * 3) / 4));
    // Si ni el centro coincide bien (un reflejo grande), la orilla no se distingue de la pared.
    if (inside > MAX_INSIDE) return null;
    let start = findEdge(profile, inside);
    let end = findEdge([...profile].reverse(), inside);
    // Si solo se ve una orilla, la otra es igual: la impresión se recorta al centro.
    start ??= end;
    end ??= start;
    return start === null ? null : { start, end };
  });
  const [horizontal, vertical] = sides;
  const area = horizontal && vertical && {
    x: horizontal.start,
    y: vertical.end,
    width: 1 - horizontal.start - horizontal.end,
    height: 1 - vertical.start - vertical.end,
  };
  return { similarity: match.similarity, area: area && isPlausible(horizontal, vertical, area) ? area : null };
}

// Al imprimir se recorta lo mismo de cada lado y en una sola dirección. Si la lectura dice otra
// cosa, un reflejo tapó una orilla: es mejor volver a medir que animar con un borde falso.
function isPlausible(horizontal, vertical, area) {
  const isCentered = [horizontal, vertical].every(({ start, end }) => Math.abs(start - end) < 0.04);
  return isCentered && Math.max(area.width, area.height) > 0.96;
}

// ¿Es esta obra, y no otra versión con el mismo dibujo y otros colores? Se decide por comparación
// y no con un mínimo fijo, porque un reflejo le baja el parecido a la correcta tanto como a las otras.
export function isBestMatch(camera, similarity, lookalikes) {
  return lookalikes.every((artwork) => (matchLight(camera, artwork)?.similarity ?? 0) <= similarity);
}

// Junta varias lecturas con la mediana, para que un reflejo o un movimiento no decidan solos.
export function combineReadings(readings) {
  const areas = readings.map((reading) => reading.area).filter(Boolean);
  const pick = (key) => median(areas.map((area) => area[key]));
  return {
    similarity: median(readings.map((reading) => reading.similarity)),
    area:
      areas.length > readings.length / 2
        ? { x: pick("x"), y: pick("y"), width: pick("width"), height: pick("height") }
        : null,
  };
}
