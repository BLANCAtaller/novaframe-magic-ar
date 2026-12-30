// Piezas que solo se abren con un enlace privado de prueba, nunca en la dirección pública. Alicia es un
// personaje con marca; de Matías falta aclarar de dónde salió la imagen.
//
// Es una función y no una lista para que la versión pública no se lleve ni sus nombres.
// Nubes Rosas y la Estatua esperan el sí de Jesus para salir al público; con él, pasan a PUBLIC_PIECES en
// magic-registry.js.
import { ESTATUA, NUBES_ROSAS } from "../lib/magic/taller/aprobadas.js";
import { limpiarAnimacion } from "../lib/magic/taller/tipos.js";

export const PRIVATE_IDS = ["alice-lego", "matias-bubble-bath", "astronauta-nubes-rosas", "estatua-bubblegum"];

// El taller midió las zonas sobre una foto encuadrada un poco distinto a la del cuadro enderezado. Esto
// las pasa a las orillas reales, para que el astronauta animado caiga justo sobre el impreso. Los
// números salen de comparar 952 puntos de ambas fotos (error medio: medio píxel de 900).
export function toPrintEdges({ x, y }) {
  const px = x * 900, py = (1 - y) * 1826;
  const w = 1.69117622e-5 * px - 2.96815535e-5 * py + 1;
  return {
    x: (0.97215823 * px - 1.06832827e-4 * py - 2.54145272) / w / 900,
    y: 1 - (-0.0204919424 * px + 0.96555648 * py - 18.7258834) / w / 1826,
  };
}

const alignShape = (shape) => shape.puntos
  ? { ...shape, puntos: shape.puntos.map(([x, y]) => Object.values(toPrintEdges({ x, y }))) }
  : { ...shape, ...toPrintEdges(shape) };

const alignAnimation = (animation) => ({
  ...animation, capas: animation.capas.map((layer) => ({ ...layer, formas: layer.formas.map(alignShape) })),
});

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
  {
    id: "astronauta-nubes-rosas",
    name: "Astronauta Nubes Rosas",
    title: "Despierta al astronauta",
    intro: "Apunta la cámara a tu cuadro y camina entre las nubes.",
    // No hay archivo original: es la foto del cuadro, enderezada, con las zonas de plástico difuminadas
    // para que la cámara no busque reflejos que el cuadro sin plástico no tiene.
    artwork: "/ar/astronauta-nubes-rosas/obra.webp",
    reference: "/ar/astronauta-nubes-rosas/obra.webp",
    painting: "/ar/astronauta-nubes-rosas/pintura.webp",
    lookalikes: [],
    target: "/ar/astronauta-nubes-rosas/reconocimiento.mind",
    effect: "layers",
    animation: limpiarAnimacion(alignAnimation(NUBES_ROSAS)),
    play: { kind: "stars", colors: ["#ffb3dc", "#ffd9a0", "#9fe3e0"] },
    aspect: 1826 / 900,
    print: { width: 42, height: 82 },
  },
  {
    id: "estatua-bubblegum",
    name: "Estatua Bubblegum",
    title: "Despierta a la estatua",
    intro: "Apunta la cámara a tu cuadro y mira cómo infla su chicle.",
    // Igual que Nubes Rosas: foto enderezada, con el plástico de los lados difuminado.
    artwork: "/ar/estatua-bubblegum/obra.webp",
    reference: "/ar/estatua-bubblegum/obra.webp",
    painting: "/ar/estatua-bubblegum/pintura.webp",
    lookalikes: [],
    target: "/ar/estatua-bubblegum/reconocimiento.mind",
    effect: "layers",
    animation: limpiarAnimacion(ESTATUA),
    play: { kind: "bubbles", colors: ["#ff6fb5", "#ffb3da"] },
    aspect: 1757 / 900,
    print: { width: 42, height: 82 },
  },
];
