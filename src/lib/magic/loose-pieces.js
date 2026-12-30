// Las piezas sueltas que juegan con la persona: vuelan del cuadro, caen, se le quedan en la cabeza y los
// hombros, y salen volando si se mueve. Aquí solo va el movimiento; dibujarlas es de person-play.js.
//
// Todo se mide en alturas de la imagen de la cámara: `x` hacia la derecha, `y` hacia abajo.

export const KINDS = {
  // gravedad, freno del aire, cuánto rebota y si se queda encima de la persona.
  bricks: { gravity: 1.3, drag: 0.2, bounce: 0.3, rests: true, life: 9 },
  stars: { gravity: 0.35, drag: 0.9, bounce: 0.2, rests: true, life: 4 },
  drops: { gravity: 1.3, drag: 0.1, bounce: 0.25, rests: false, life: 4 },
  bubbles: { gravity: -0.05, drag: 1.2, bounce: 0, rests: false, life: 7 },
};
const FADE = 0.5;
// Lo más que se busca hacia arriba dónde termina la persona. Más adentro, la pieza va por delante de ella.
const MAX_CLIMB = 0.06;
const POP_SECONDS = 0.22;

// `aspect`: ancho entre alto de la cámara.
const isPerson = (body, aspect, x, y) => {
  const [column, row] = [Math.floor((x / aspect) * body.size), Math.floor(y * body.size)];
  return column >= 0 && row >= 0 && column < body.size && row < body.size && body.pixels[row * body.size + column] > 128;
};

export function createPiece(kind, { x, y, vx, vy, size, shade, spin }) {
  return { kind, x, y, vx, vy, size, shade, spin, turn: 0, age: 0, restsFor: 0, wasInside: null, poppedAt: null };
}

// Qué tan visible está, de 0 a 1.
export function visibility(piece) {
  if (piece.poppedAt !== null) return Math.max(0, 1 - (piece.age - piece.poppedAt) / POP_SECONDS);
  return Math.min(1, piece.age / 0.12, Math.max(0, (KINDS[piece.kind].life - piece.age) / FADE));
}

// Avanza una pieza. `body` es la silueta de la persona, o null. Devuelve si sigue viva.
export function movePiece(piece, seconds, body, aspect) {
  const { gravity, drag, bounce, rests, life } = KINDS[piece.kind];
  piece.age += seconds;
  if (piece.poppedAt !== null) return piece.age - piece.poppedAt < POP_SECONDS;
  piece.vy += gravity * seconds;
  const slow = Math.exp(-drag * seconds);
  piece.vx *= slow;
  piece.vy *= slow;
  piece.x += piece.vx * seconds;
  piece.y += piece.vy * seconds;
  piece.turn += piece.spin * seconds;

  const isInside = body !== null && isPerson(body, aspect, piece.x, piece.y);
  // La que nace o queda muy adentro de la silueta pasa por delante: solo choca la que viene de afuera.
  piece.wasInside ??= isInside;
  if (!isInside) {
    piece.wasInside = false;
    piece.restsFor = 0;
  } else if (!piece.wasInside) {
    if (piece.kind === "bubbles") {
      piece.poppedAt = piece.age;
      return true;
    }
    collide(piece, body, aspect, { bounce, rests });
  }
  return piece.age < life && piece.y < 1.15 && piece.y > -0.6 && piece.x > -0.3 && piece.x < aspect + 0.3;
}

function collide(piece, body, aspect, { bounce, rests }) {
  const step = 1 / body.size;
  let climb = step;
  while (climb <= MAX_CLIMB && isPerson(body, aspect, piece.x, piece.y - climb)) climb += step;
  if (climb > MAX_CLIMB) {
    // Pegó de lado o la persona se le echó encima.
    piece.wasInside = true;
    piece.vx *= -bounce;
    return;
  }
  // La superficie que se levanta (un hombro, una mano) empuja a la pieza hacia arriba.
  piece.y -= climb;
  const push = Math.max(0, climb - 2 * step) * 6;
  const isLanding = piece.vy > 0.25;
  piece.vy = isLanding ? -piece.vy * bounce : -push;
  // Resbala hacia el lado más bajo, para que no se queden colgadas en una orilla.
  const reach = 3 * step;
  const [left, right] = [-reach, reach].map((dx) => isPerson(body, aspect, piece.x + dx, piece.y + reach));
  const slide = left === right ? 0 : left ? 0.12 : -0.12;
  piece.vx = rests ? piece.vx * 0.5 + slide : piece.vx + slide * 2;
  piece.spin *= rests ? 0.3 : 0.8;
  piece.restsFor++;
}

// Dónde lanzarle algo a la persona: un punto de su contorno de arriba, visible fuera del cuadro. Null si no hay.
export function findShoulder(body, aspect, random = Math.random) {
  const tops = [];
  for (let column = 2; column < body.size - 2; column += 3) {
    for (let row = 6; row < body.size * 0.9; row++) {
      if (body.pixels[row * body.size + column] <= 128) continue;
      if (body.pixels[(row + 5) * body.size + column] > 128) tops.push({ x: ((column + 0.5) / body.size) * aspect, y: row / body.size });
      break;
    }
  }
  if (tops.length < 4) return null;
  // La mitad más alta: cabeza y hombros, no la cadera.
  tops.sort((a, b) => a.y - b.y);
  return tops[Math.floor((random() * tops.length) / 2)];
}

// Velocidad para que salga de `from` y caiga en `to` en ese tiempo.
export function aim(kind, from, to, seconds) {
  const { gravity, drag } = KINDS[kind];
  const slow = drag > 0 ? (1 - Math.exp(-drag * seconds)) / drag : seconds;
  const fall = drag > 0 ? (gravity / drag) * (seconds - slow) : (gravity * seconds * seconds) / 2;
  return { vx: (to.x - from.x) / slow, vy: (to.y - from.y - fall) / slow };
}
