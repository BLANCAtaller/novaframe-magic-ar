// Cuadros con experiencia AR. Un solo QR (/magic/) reconoce todos los de esta lista.
//
// Para agregar una pieza hacen falta tres archivos en public/ar/<id>/ y una entrada aquí:
//   - reconocimiento.mind: lo que busca la cámara. Se compila de la imagen EXACTA que se imprime,
//     reducida a 1000 px por lado: más detalle del que ve la cámara solo hace pesada la descarga.
//   - obra.webp: copia ligera de esa misma imagen, para comprobar la pieza y medir su recorte.
//   - animacion.mp4, si usa el efecto "bricks".
// Si cambia un archivo, cámbiale el nombre: Vercel guarda los .mind un año en el teléfono.
export const MAGIC_PIECES = [
  {
    id: "alice-lego",
    name: "Alicia Lego",
    title: "Despierta a Alicia",
    intro: "Apunta la cámara a tu cuadro y mira cómo se arma, ladrillo por ladrillo.",
    // La v1, la azul. Otra versión del cuadro sería otra pieza.
    artwork: "/images/products/lego-alice/color/lego-alice-v1.webp",
    reference: "/ar/alice-lego/obra.webp",
    target: "/ar/alice-lego/reconocimiento.mind",
    effect: "bricks",
    video: "/ar/alice-lego/animacion.mp4",
    // Alto entre ancho de la obra completa.
    aspect: 2730 / 1536,
    // Medida en cm que se supone mientras la cámara no alcance a ver las orillas del cuadro.
    print: { width: 38, height: 78 },
    // Franja vertical útil del video, de abajo (0) a arriba (1): fuera de ella hay barras negras.
    videoVisibleRange: [0.01, 0.99],
    // El video quedó corrido 4 px de 720 a la derecha respecto a la obra.
    videoShiftX: 4 / 720,
  },
  {
    id: "matias-bubble-bath",
    name: "Matías en la bañera",
    title: "Despierta a Matías",
    intro: "Apunta la cámara a tu cuadro y acompáñalo en su baño de burbujas.",
    // La v1, la verde.
    artwork: "/images/products/matias-bubble-bath/color/matias-bubble-bath-v1.webp",
    reference: "/ar/matias-bubble-bath/obra.webp",
    target: "/ar/matias-bubble-bath/reconocimiento.mind",
    // No tiene video: la animación se dibuja a partir de la propia imagen.
    effect: "bath",
    aspect: 1874 / 2272,
    print: { width: 50, height: 40 },
  },
];

// La experiencia general, la del QR único.
export const ALL_PIECES_ID = "default";

export const MAGIC_IDS = [ALL_PIECES_ID, ...MAGIC_PIECES.map((piece) => piece.id)];

export function findPieces(id) {
  const piece = MAGIC_PIECES.find((candidate) => candidate.id === id);
  return piece ? [piece] : MAGIC_PIECES;
}
