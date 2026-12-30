// Piezas que solo se abren con un enlace privado de prueba, nunca en la dirección pública. Alicia es un
// personaje con marca; de Matías falta aclarar de dónde salió la imagen.
//
// Es una función y no una lista para que la versión pública no se lleve ni sus nombres.
import { limpiarAnimacion } from "../lib/magic/taller/tipos.js";

export const PRIVATE_IDS = ["alice-lego", "matias-bubble-bath"];

export const privatePieces = () => [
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
    // Lo que le lanza a quien se pone junto al cuadro.
    play: { kind: "bricks", colors: ["#d32020", "#1769c7", "#f5c518", "#e9e6df", "#2f8f3a"] },
    // Al cambiar el video hay que cambiarle el nombre: los teléfonos guardan el anterior.
    video: "/ar/alice-lego/animacion-2.mp4",
    // Alto entre ancho de la obra completa.
    aspect: 2730 / 1536,
    // Medida en cm que se supone mientras la cámara no alcance a ver las orillas del cuadro.
    print: { width: 40, height: 60 },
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
    play: { kind: "bubbles", colors: ["#dff6ff", "#e8fff1"] },
    hint: "Toca una burbuja para tronarla o arrástrala.",
    aspect: 1874 / 2272,
    print: { width: 50, height: 40 },
  },
];
