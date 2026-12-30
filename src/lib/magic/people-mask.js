// Decide qué parte de lo que marca el detector es una persona de verdad y no una pintada.

// Una persona de verdad nunca cabe entera dentro del cuadro: también se le ve algo fuera. Medido: sin nadie
// delante, con el video real de un iPhone, marca fuera menos de 0.02 de la imagen; con alguien, más de 0.1.
const MIN_OUTSIDE = 0.04;
// Con el cuadro llenando la pantalla casi no hay afuera donde buscarla, y esa prueba no sirve.
const MIN_ROOM = 0.25;
const SURE = 0.7;
const LIKELY = 0.35;

// `outside`: 255 fuera de los cuadros. `covered`: 255 en lo que está tapado dentro de ellos, o null.
// Escribe en `body` la silueta, de 0 a 255, y dice si hay alguien.
//
// Lo que tapa el cuadro tiene que venir unido a alguien de afuera. Sin esa regla, un reflejo sobre la cara
// de Alicia le abría un hueco en la boca mientras la persona estaba a un lado.
export function readBody(confidence, outside, covered, size, body) {
  let [room, seen] = [0, 0];
  for (let i = 0; i < confidence.length; i++) {
    if (outside[i] < 128) continue;
    room++;
    seen += confidence[i] > SURE;
  }
  const hasRoom = room > confidence.length * MIN_ROOM;
  if (hasRoom && seen < confidence.length * MIN_OUTSIDE) {
    body.fill(0);
    return false;
  }

  const stack = [];
  for (let i = 0; i < confidence.length; i++) {
    const isOutside = outside[i] >= 128;
    body[i] = isOutside ? confidence[i] * 255 : 0;
    if (confidence[i] < SURE) continue;
    const [x, y] = [i % size, Math.floor(i / size)];
    // Sin afuera a la vista, se entra por la orilla de la imagen.
    const isEdge = x === 0 || y === 0 || x === size - 1 || y === size - 1;
    if (isOutside || (!hasRoom && isEdge && covered?.[i] >= 128)) stack.push(i);
  }
  let count = stack.length;
  if (!covered) return count > 0;
  const enter = (i) => {
    if (outside[i] >= 128 || covered[i] < 128 || body[i] || confidence[i] < LIKELY) return;
    body[i] = confidence[i] * 255;
    count++;
    stack.push(i);
  };
  while (stack.length > 0) {
    const i = stack.pop();
    if (body[i] === 0) enter(i);
    const x = i % size;
    if (x > 0) enter(i - 1);
    if (x < size - 1) enter(i + 1);
    if (i >= size) enter(i - size);
    if (i < size * (size - 1)) enter(i + size);
  }
  return count > 0;
}

const fillRow = (values, size, row, from, to, value) => {
  const [left, right] = [Math.max(0, Math.ceil(from - 0.5)), Math.min(size, Math.floor(to + 0.5))];
  if (right > left) values.fill(value, row * size + left, row * size + right);
};

// Rellena un cuadrilátero sin huecos hacia adentro. A mano y no con un lienzo: leerlo de regreso tardaba más
// que todo lo demás junto.
export function fillQuad(values, size, points, value) {
  for (let row = 0; row < size; row++) {
    const y = row + 0.5;
    let [from, to] = [Infinity, -Infinity];
    points.forEach(([ax, ay], i) => {
      const [bx, by] = points[(i + 1) % points.length];
      if (ay <= y === by <= y) return;
      const x = ax + ((y - ay) / (by - ay)) * (bx - ax);
      from = Math.min(from, x);
      to = Math.max(to, x);
    });
    fillRow(values, size, row, from, to, value);
  }
}

export function fillDisc(values, size, [x, y], radius, value) {
  for (let row = Math.max(0, Math.floor(y - radius)); row < Math.min(size, y + radius); row++) {
    const half = Math.sqrt(Math.max(0, radius ** 2 - (row + 0.5 - y) ** 2));
    fillRow(values, size, row, x - half, x + half, value);
  }
}
