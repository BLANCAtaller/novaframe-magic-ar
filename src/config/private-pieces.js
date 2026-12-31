// Piezas que solo se abren con un enlace privado de prueba, nunca en la dirección pública. Alicia,
// Mario, Mickey y Jack Daniel's son marcas y Marilyn, una persona famosa: solo bazar. De Matías falta aclarar de dónde salió la imagen.
//
// Es una función y no una lista para que la versión pública no se lleve ni sus nombres.
// Nubes Rosas, la Estatua, Astronauta Espacial y Geisha esperan el sí de Jesus para salir al público; con él, pasan a PUBLIC_PIECES en
// magic-registry.js.
import { ESPACIAL, ESTATUA, GEISHA, LLAMADA, NUBES_ROSAS } from "../lib/magic/taller/aprobadas.js";
import { AMBITION, CYBERPUNK, JACK, JUEGO_MONEY, MARILYN, MARIO, MATIAS, MICKEY, MONEY, PATO, ROJO_JAPON } from "../lib/magic/taller/aprobadas-bazar.js";
import { limpiarAnimacion } from "../lib/magic/taller/tipos.js";
import { LUNA_PAPER } from "./paper-luna.js";

export const PRIVATE_IDS = ["alice-lego", "matias-bubble-bath", "astronauta-nubes-rosas", "estatua-bubblegum", "marilyn-pop-art", "mario-vitral", "mickey-grafiti", "mickey-money", "jack-daniels-vintage", "pato-millonario", "astronauta-espacial", "geisha-pop-art", "cyberpunk-rojo", "cuadro-luna", "llamada-al-cielo", "matias-banera-rosa", "ambition-money-bunny"];

// El taller anima una imagen limpia, encuadrada un poco distinto que la foto del cuadro enderezado. `matrix`
// lleva cada punto de aquella a las orillas reales, para que lo animado caiga justo sobre lo impreso.
// Trabaja en píxeles de imágenes de 900 de ancho; `from` y `to` son sus altos.
const printEdges = ([a, b, c, d, e, f, g, h], from, to) => ({ x, y }) => {
  const px = x * 900, py = (1 - y) * from;
  const w = g * px + h * py + 1;
  return { x: (a * px + b * py + c) / w / 900, y: 1 - (d * px + e * py + f) / w / to };
};

// Comparando 952 puntos de ambas fotos (error medio: medio píxel de 900).
export const nubesEdges = printEdges(
  [0.97215823, -1.06832827e-4, -2.54145272, -0.0204919424, 0.96555648, -18.7258834, 1.69117622e-5, -2.96815535e-5], 1826, 1826,
);
// Comparando 1,157 puntos (error medio: 1.2 píxeles de 900). El cuadro impreso muestra menos orilla que la imagen.
export const marilynEdges = printEdges(
  [1.1559444, 4.80661403e-4, -78.505951, -0.00366166089, 1.19808618, -73.1897178, -1.02993312e-5, 8.32825482e-7], 1599.52607, 1757,
);
// Comparando 243 puntos (error medio: 1.2 píxeles de 900). El impreso está estirado a lo alto y recorta las orillas.
export const marioEdges = printEdges(
  [1.25739934, 0.00512288665, -89.4281204, 0.00141799603, 1.46864063, -144.552765, 1.08414364e-5, 1.94453148e-5], 1357, 1757,
);
// Comparando 2,041 puntos (error medio: 1 píxel de 900). El impreso de 30x36 recorta la obra arriba y abajo.
export const mickeyEdges = printEdges(
  [1.0090578, 0.00419276309, -4.20880974, -0.00280864276, 1.00053599, -99.0367383, 1.23864778e-6, -1.22298106e-5], 1205, 1080,
);
// Comparando 1,436 puntos (error medio: 1.2 píxeles de 900). El impreso recorta los cuatro lados: corta las puntas de la corona.
export const moneyEdges = printEdges(
  [1.1997637, 0.00833649661, -125.714596, 0.0131336866, 1.40674026, -239.071531, 9.38488537e-6, 1.68353494e-5], 1347, 1482,
);
// Comparando 2,717 puntos (error medio: 0.7 píxeles de 900). El impreso recorta los cuatro lados, más arriba.
export const patoEdges = printEdges(
  [1.15210888, -0.00326077337, -57.6350166, 0.0160427415, 1.1449135, -83.919055, -5.20607455e-7, 2.90196435e-6], 1072, 1114,
);
// Comparando 503 puntos (error medio: 0.7 píxeles de 900). El impreso está estirado a lo alto y recorta poco más de un centímetro a la izquierda.
export const espacialEdges = printEdges(
  [1.03638729, 0.00676013107, -22.2006707, 0.00981691979, 1.08795009, -0.926465333, 1.03650766e-5, 1.08899434e-5], 900, 951,
);

function alignShape(shape, toPrint) {
  if (shape.puntos) return { ...shape, puntos: shape.puntos.map(([x, y]) => Object.values(toPrint({ x, y }))) };
  const { x, y } = shape;
  const center = toPrint(shape);
  return { ...shape, ...center, rx: Math.abs(toPrint({ x: x + shape.rx, y }).x - center.x), ry: Math.abs(toPrint({ x, y: y + shape.ry }).y - center.y) };
}

const alignAnimation = (animation, toPrint) => ({
  ...animation, capas: animation.capas.map((layer) => ({ ...layer, formas: layer.formas.map((shape) => alignShape(shape, toPrint)) })),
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
    animation: limpiarAnimacion(alignAnimation(NUBES_ROSAS, nubesEdges)),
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
  {
    id: "marilyn-pop-art",
    name: "Marilyn Pop Art",
    title: "Despierta a Marilyn",
    intro: "Apunta la cámara a tu cuadro: es noche de estreno.",
    artwork: "/ar/marilyn-pop-art/obra.webp",
    reference: "/ar/marilyn-pop-art/obra.webp",
    painting: "/ar/marilyn-pop-art/pintura.webp",
    lookalikes: [],
    target: "/ar/marilyn-pop-art/reconocimiento.mind",
    effect: "layers",
    animation: limpiarAnimacion(alignAnimation(MARILYN, marilynEdges)),
    play: { kind: "stars", colors: ["#fff0cf", "#dcecff", "#ffcf73"] },
    aspect: 1757 / 900,
    print: { width: 42, height: 82 },
  },
  {
    id: "mario-vitral",
    name: "Mario Vitral",
    title: "Despierta a Mario",
    intro: "Apunta la cámara a tu cuadro y mira cómo le pega al bloque.",
    // La foto del cuadro está cubierta de plástico: es el arte limpio, encuadrado como quedó impreso.
    artwork: "/ar/mario-vitral/obra.webp",
    reference: "/ar/mario-vitral/obra.webp",
    painting: "/ar/mario-vitral/obra.webp",
    lookalikes: [],
    target: "/ar/mario-vitral/reconocimiento.mind",
    effect: "layers",
    animation: limpiarAnimacion(alignAnimation(MARIO, marioEdges)),
    play: { kind: "stars", colors: ["#f2b440", "#ffe2a0", "#6fb8ff"] },
    aspect: 1757 / 900,
    print: { width: 42, height: 82 },
  },
  {
    id: "mickey-grafiti",
    name: "Mickey Grafiti",
    title: "Despierta a Mickey",
    intro: "Apunta la cámara a tu cuadro y mira cómo la barda cobra vida.",
    // El arte limpio, encuadrado como quedó impreso: la foto del cuadro trae reflejos.
    artwork: "/ar/mickey-grafiti/obra.webp",
    reference: "/ar/mickey-grafiti/obra.webp",
    painting: "/ar/mickey-grafiti/obra.webp",
    lookalikes: [],
    target: "/ar/mickey-grafiti/reconocimiento.mind",
    effect: "layers",
    animation: limpiarAnimacion(alignAnimation(MICKEY, mickeyEdges)),
    play: { kind: "stars", colors: ["#ff5fa2", "#ffe14d", "#4db8ff"] },
    aspect: 1080 / 900,
    print: { width: 30, height: 36 },
  },
  {
    id: "mickey-money",
    obra: "mickey-money",
    name: "Mickey Money",
    title: "Despierta a Mickey",
    intro: "Apunta la cámara a tu cuadro y mira cómo llueve el dinero.",
    // El arte limpio, encuadrado como quedó impreso.
    artwork: "/ar/mickey-money/obra.webp",
    reference: "/ar/mickey-money/obra.webp",
    painting: "/ar/mickey-money/obra.webp",
    lookalikes: [],
    target: "/ar/mickey-money/reconocimiento.mind",
    effect: "layers",
    animation: limpiarAnimacion(alignAnimation(MONEY, moneyEdges)),
    play: { kind: "stars", colors: ["#f2c14e", "#fff1b8", "#5fd08a"] },
    aspect: 1482 / 900,
    print: { width: 34, height: 56 },
  },
  {
    id: "jack-daniels-vintage",
    name: "Jack Daniel's Vintage",
    title: "Enciende la cantina",
    intro: "Apunta la cámara a tu cuadro y mira cómo se sirve el trago.",
    // No hay archivo original: el taller lo reconstruyó sobre la foto del cuadro. La orilla gastada es inventada,
    // así que en la de reconocer va difuminada, para que la cámara no busque manchas que el cuadro no tiene.
    artwork: "/ar/jack-daniels-vintage/pintura.webp",
    reference: "/ar/jack-daniels-vintage/obra.webp",
    painting: "/ar/jack-daniels-vintage/pintura.webp",
    lookalikes: [],
    target: "/ar/jack-daniels-vintage/reconocimiento.mind",
    effect: "layers",
    // Sin acomodo: la reconstrucción ya tiene el encuadre del cuadro (438 puntos, error medio de 1.2 píxeles de 900).
    animation: limpiarAnimacion(JACK),
    play: { kind: "stars", colors: ["#ffc860", "#ff9a2e", "#fff0cf"] },
    aspect: 1200 / 900,
    print: { width: 60, height: 80 },
  },
  {
    id: "pato-millonario",
    obra: "pato-millonario",
    name: "Pato Millonario",
    title: "Abre la bóveda",
    intro: "Apunta la cámara a tu cuadro y mira cómo se derrama el tesoro.",
    // El arte limpio, encuadrado como quedó impreso.
    artwork: "/ar/pato-millonario/obra.webp",
    reference: "/ar/pato-millonario/obra.webp",
    painting: "/ar/pato-millonario/obra.webp",
    lookalikes: [],
    target: "/ar/pato-millonario/reconocimiento.mind",
    effect: "layers",
    animation: limpiarAnimacion(alignAnimation(PATO, patoEdges)),
    play: { kind: "stars", colors: ["#ffbf3f", "#fff1b8", "#3fa37a"] },
    aspect: 1114 / 900,
    print: { width: 42, height: 52 },
  },
  {
    id: "astronauta-espacial",
    name: "Astronauta Espacial",
    title: "Prepara el despegue",
    intro: "Apunta la cámara a tu cuadro y empieza la cuenta regresiva.",
    // El arte limpio, encuadrado como quedó impreso: la foto del cuadro trae plástico.
    artwork: "/ar/astronauta-espacial/obra.webp",
    reference: "/ar/astronauta-espacial/obra.webp",
    painting: "/ar/astronauta-espacial/obra.webp",
    lookalikes: [],
    target: "/ar/astronauta-espacial/reconocimiento.mind",
    effect: "layers",
    animation: limpiarAnimacion(alignAnimation(ESPACIAL, espacialEdges)),
    play: { kind: "stars", colors: ["#dbe8ff", "#59d8ff", "#ffb070"] },
    aspect: 951 / 900,
    print: { width: 53, height: 56 },
  },
  {
    id: "geisha-pop-art",
    obra: "geisha-pop-art",
    name: "Geisha Pop Art",
    title: "Despierta al dragón",
    intro: "Apunta la cámara a tu cuadro y el dragón sale a rodearlo.",
    // El arte limpio salió de la foto enderezada del cuadro: coincide con el impreso y no pide mapa de bordes.
    artwork: "/ar/geisha-pop-art/obra.webp",
    reference: "/ar/geisha-pop-art/obra.webp",
    painting: "/ar/geisha-pop-art/obra.webp",
    lookalikes: [],
    target: "/ar/geisha-pop-art/reconocimiento.mind",
    effect: "layers",
    animation: limpiarAnimacion(GEISHA),
    play: { kind: "stars", colors: ["#ff3a2c", "#ffd08a", "#ffffff"] },
    aspect: 1758 / 900,
    print: { width: 42, height: 82 },
  },
  {
    id: "cyberpunk-rojo",
    obra: "cyberpunk-rojo",
    name: "Cyberpunk Rojo",
    title: "Despierta al guerrero",
    intro: "Apunta la cámara a tu cuadro y el guerrero desenvaina.",
    // Se rehízo a partir de la foto del cuadro y sus orillas coinciden con las impresas: no pide mapa de bordes.
    artwork: "/ar/cyberpunk-rojo/obra.webp",
    reference: "/ar/cyberpunk-rojo/obra.webp",
    painting: "/ar/cyberpunk-rojo/obra.webp",
    lookalikes: [],
    target: "/ar/cyberpunk-rojo/reconocimiento.mind",
    effect: "layers",
    animation: limpiarAnimacion(CYBERPUNK),
    play: { kind: "stars", colors: ["#ff2a30", "#ffffff", "#ff8a6a"] },
    aspect: 1758 / 900,
    print: { width: 42, height: 82 },
  },
  {
    id: "cuadro-luna",
    name: "Luna",
    title: "Despierta a la luna",
    intro: "Apunta la cámara a su cuadro y mira cómo se mece la luna.",
    // Cuadro para parejas. Cambian los nombres del letrero; el resto del dibujo es igual en todos.
    artwork: "/ar/cuadro-luna/obra.webp",
    reference: "/ar/cuadro-luna/obra.webp",
    lookalikes: [],
    target: "/ar/cuadro-luna/reconocimiento.mind",
    effect: "paper",
    paper: LUNA_PAPER,
    // Solo dice qué suena: las capas las mueve paper-effect.js.
    animation: { sonido: "danubio", volumen: 70 },
    play: { kind: "stars", colors: ["#ffd76a", "#ff8fb0", "#9fb0ff"] },
    aspect: 1350 / 900,
    print: { width: 40, height: 60 },
  },
  {
    id: "llamada-al-cielo",
    name: "Llamada al Cielo",
    title: "Abre el cielo",
    intro: "Apunta la cámara a tu cuadro y las nubes se abren sobre la montaña.",
    artwork: "/ar/llamada-al-cielo/obra.webp",
    reference: "/ar/llamada-al-cielo/obra.webp",
    painting: "/ar/llamada-al-cielo/obra.webp",
    lookalikes: [],
    target: "/ar/llamada-al-cielo/reconocimiento.mind",
    effect: "layers",
    animation: limpiarAnimacion(LLAMADA),
    play: { kind: "stars", colors: ["#ffd98a", "#ffffff", "#ff9a4c"] },
    aspect: 1281 / 767,
    // Todavía no se imprime: es la proporción de la imagen completa. Al imprimirlo, poner la medida real.
    print: { width: 60, height: (60 * 1281) / 767 },
  },
  {
    id: "matias-banera-rosa",
    name: "Matías en la bañera rosa",
    title: "Despierta a Matías",
    intro: "Apunta la cámara a tu cuadro y acompáñalo en su baño.",
    artwork: "/ar/matias-banera-rosa/obra.webp",
    reference: "/ar/matias-banera-rosa/obra.webp",
    painting: "/ar/matias-banera-rosa/obra.webp",
    // Misma pose que la verde y su versión para colorear. La parecida-v3 es esta misma: no va aquí.
    lookalikes: ["/ar/matias-bubble-bath/obra.webp", "/ar/matias-bubble-bath/parecida-v2.webp"],
    target: "/ar/matias-banera-rosa/reconocimiento.mind",
    effect: "layers",
    animation: limpiarAnimacion(MATIAS),
    play: { kind: "bubbles", colors: ["#ffe3ea", "#fff6e6"] },
    aspect: 888 / 900,
    // Tampoco está impreso: es la proporción de la imagen completa.
    print: { width: 50, height: (50 * 888) / 900 },
  },
  {
    id: "ambition-money-bunny",
    obra: "ambition-money-bunny",
    name: "Ambition",
    title: "Sube la apuesta",
    intro: "Apunta la cámara a tu cuadro y mira cómo sale del marco.",
    artwork: "/ar/ambition-money-bunny/obra.webp",
    reference: "/ar/ambition-money-bunny/obra.webp",
    painting: "/ar/ambition-money-bunny/obra.webp",
    lookalikes: [],
    target: "/ar/ambition-money-bunny/reconocimiento.mind",
    effect: "layers",
    animation: limpiarAnimacion(AMBITION),
    play: { kind: "stars", colors: ["#ffbf3f", "#fff1b8", "#e2571e"] },
    aspect: 998 / 900,
    // Aún no se imprime: es la proporción de la imagen, no una medida real.
    print: { width: 45, height: (45 * 998) / 900 },
  },
];

// Los juegos que incluyen algún cuadro privado. Mismo formato que collections.js; en el taller el puente se
// guarda como una capa, y aquí es lo que se dibuja entre los cuadros.
const juego = (id, nombre, obras, receta) => {
  const [{ tipo, params }] = receta.capas;
  const { duracion, sonido, volumen } = receta;
  return { id, nombre, obras, minimo: 2, animacion: { duracion, sonido, volumen, capas: [], puente: { tipo, ...params } } };
};

export const privateCollections = () => [
  juego("rojo-japon", "Rojo Japón", ["geisha-pop-art", "cyberpunk-rojo"], ROJO_JAPON),
  juego("money", "Money", ["mickey-money", "pato-millonario", "ambition-money-bunny"], JUEGO_MONEY),
];
