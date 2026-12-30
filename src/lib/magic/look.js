// Cómo se mira la imagen de la cámara al buscar cuadros. Lo usan el hilo que busca y, en teléfonos viejos,
// la pantalla.

// En turnos: [reducción, estirón, dirección]. Un cuadro visto muy de lado se ve angosto y sus puntos ya no
// se parecen a los de la obra; estirar la imagen hacia donde se encogió los recupera. La imagen completa va
// más seguido porque así se apunta casi siempre. Medido con dos videos de un iPhone: de frente y lejos, la
// completa encontró los dos cuadros en 20 de 20 imágenes; muy de lado, las estiradas en 13 de 16 cada una.
const LOOKS = [
  [1], [0.42, 2.5, 2.7], [1], [0.42, 2.5, 0.44], [0.75], [0.5, 2, Math.PI / 2],
  [1], [0.36, 3, 2.6], [0.5], [0.36, 3, 0.54],
];
// Lado largo de la imagen con que se midió lo anterior.
const LONG_SIDE = 1280;

export function chooseLook(turn, width, height) {
  const [shrink, stretch = 1, angle = 0] = LOOKS[turn % LOOKS.length];
  const scale = (shrink * LONG_SIDE) / Math.max(width, height);
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  // [a, b, b, d] agranda `stretch` veces hacia `angle`.
  const [a, b, d] = [stretch * cos * cos + sin * sin, (stretch - 1) * cos * sin, stretch * sin * sin + cos * cos].map((k) => k * scale);
  const det = a * d - b * b;
  return {
    scale, width, height, a, b, d,
    lookWidth: Math.round(width * Math.abs(a) + height * Math.abs(b)),
    lookHeight: Math.round(width * Math.abs(b) + height * Math.abs(d)),
    // De un punto de lo que se miró a la imagen de la cámara, contando desde el centro.
    toCamera(x, y) {
      const [u, v] = [x + 0.5 - this.lookWidth / 2, y + 0.5 - this.lookHeight / 2];
      return [(d * u - b * v) / det, (a * v - b * u) / det];
    },
  };
}

// Dibuja la cámara como lo pide `look` y devuelve sus pixeles.
export function drawLook(context, image, { a, b, d, width, height, lookWidth, lookHeight }) {
  Object.assign(context.canvas, { width: lookWidth, height: lookHeight });
  context.fillStyle = "#808080";
  context.fillRect(0, 0, lookWidth, lookHeight);
  context.imageSmoothingQuality = "high";
  context.setTransform(a, b, b, d, (lookWidth - a * width - b * height) / 2, (lookHeight - b * width - d * height) / 2);
  context.drawImage(image, 0, 0, width, height);
  return context.getImageData(0, 0, lookWidth, lookHeight);
}
