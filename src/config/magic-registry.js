import { WORMHOLE } from "../lib/magic/taller/aprobadas.js";
import { limpiarAnimacion } from "../lib/magic/taller/tipos.js";
import { CLASSIC_PIECES, CLASSICS_ID } from "./classic-pieces.js";

// Cuadros con experiencia AR. Un solo QR (/magic/) reconoce todos los de esta lista.
//
// Para agregar una pieza hacen falta tres archivos en public/ar/<id>/ y una entrada aquí:
//   - reconocimiento.mind: lo que busca la cámara. Se compila de la imagen EXACTA que se imprime,
//     reducida a 1000 px por lado: más detalle del que ve la cámara solo hace pesada la descarga.
//   - obra.webp: copia ligera de esa misma imagen, para comprobar la pieza y medir su recorte.
//   - animacion.mp4, si lleva video. Con el efecto "layers" se le suma lo que diga `animation`, en el
//     formato del taller; con "fade" solo se funde y debe empezar idéntico a la impresión.
// Si el video trae la obra con bandas, recortada o corrida, `videoFrame` dice dónde quedó, en
// fracciones del video desde abajo a la izquierda. Sin él se supone completa y centrada.
// Si cambia un archivo, cámbiale el nombre: Vercel guarda los .mind un año en el teléfono.
export const MAGIC_PIECES = [
  {
    id: "alice-lego",
    name: "Alicia Lego",
    title: "Despierta a Alicia",
    intro: "Apunta la cámara a tu cuadro y mira cómo se arma, pieza por pieza.",
    // La v1, la azul.
    artwork: "/images/products/lego-alice/color/lego-alice-v1.webp",
    reference: "/ar/alice-lego/obra.webp",
    // Otras versiones en venta con el mismo dibujo. Sin compararlas, el video azul se armaría
    // sobre un cuadro naranja. Bastan copias de 256 px.
    lookalikes: ["v2", "v3", "guide"].map((version) => `/ar/alice-lego/parecida-${version}.webp`),
    target: "/ar/alice-lego/reconocimiento.mind",
    effect: "layers",
    // El sonido lo trae el video.
    animation: limpiarAnimacion({
      superficie: "bloques", relieve: 35, movimiento: 20,
      capas: [{ id: "sueltas", tipo: "bloques", nombre: "Piezas sueltas", params: { cantidad: 60, alcance: 50 } }],
    }),
    // Al cambiar el video hay que cambiarle el nombre: los teléfonos guardan el anterior.
    video: "/ar/alice-lego/animacion-2.mp4",
    // Alto entre ancho de la obra completa.
    aspect: 2730 / 1536,
    // Medida en cm que se supone mientras la cámara no alcance a ver las orillas del cuadro.
    print: { width: 38, height: 78 },
    // El video quedó corrido 4 px de 720 a la derecha respecto a la obra.
    videoFrame: { x: 4 / 720, y: 0, width: 1, height: 1 },
    // Franja vertical útil del video, de abajo (0) a arriba (1): fuera de ella hay barras negras.
    videoVisibleRange: [0.01, 0.99],
  },
  {
    id: "matias-bubble-bath",
    name: "Matías en la bañera",
    title: "Despierta a Matías",
    intro: "Apunta la cámara a tu cuadro y acompáñalo en su baño de burbujas.",
    // La v1, la verde.
    artwork: "/images/products/matias-bubble-bath/color/matias-bubble-bath-v1.webp",
    reference: "/ar/matias-bubble-bath/obra.webp",
    lookalikes: ["v2", "v3"].map((version) => `/ar/matias-bubble-bath/parecida-${version}.webp`),
    target: "/ar/matias-bubble-bath/reconocimiento.mind",
    // Provisional, dibujada a partir de la propia imagen. Al llegar su video: effect "fade" y `video`.
    effect: "bath",
    hint: "Toca una burbuja para tronarla o arrástrala.",
    aspect: 1874 / 2272,
    print: { width: 50, height: 40 },
  },
  {
    id: "astronauta-wormhole",
    name: "Astronauta Wormhole",
    title: "Despierta al astronauta",
    intro: "Apunta la cámara a tu cuadro y cruza el agujero de gusano.",
    // No hay archivo original: es la foto del cuadro impreso, enderezada de esquina a esquina.
    artwork: "/ar/astronauta-wormhole/obra.webp",
    reference: "/ar/astronauta-wormhole/obra.webp",
    lookalikes: [],
    target: "/ar/astronauta-wormhole/reconocimiento.mind",
    effect: "layers",
    animation: limpiarAnimacion(WORMHOLE),
    aspect: 1482 / 900,
    print: { width: 34, height: 56 },
  },
];

// Dirección fija de los QR impresos. No se toma de la página abierta: desde una vista previa, el
// generador haría códigos que dejan de servir al caducar ese enlace.
// En vercel.json esta dirección solo abre el AR; lo demás manda a la tienda.
export const QR_ORIGIN = "https://novaframe-magic-ar.vercel.app";

// La experiencia general, la del QR único.
export const ALL_PIECES_ID = "default";

// Los QR que se generaron antes con la dirección general eran todos de Alicia.
export const LEGACY_QR_PIECE_ID = "alice-lego";

export const MAGIC_IDS = [ALL_PIECES_ID, CLASSICS_ID, ...MAGIC_PIECES.map((piece) => piece.id)];

export function findPieces(id) {
  if (id === CLASSICS_ID) return CLASSIC_PIECES;
  const piece = MAGIC_PIECES.find((candidate) => candidate.id === id);
  return piece ? [piece] : MAGIC_PIECES;
}

// El mismo WhatsApp de ventas del pie de página, con el mensaje ya escrito.
export const HELP_URL = `https://wa.me/526321059822?text=${encodeURIComponent("Hola, necesito ayuda para ver mi cuadro con realidad aumentada.")}`;
