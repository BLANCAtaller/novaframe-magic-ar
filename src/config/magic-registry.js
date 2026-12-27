// Cuadros con experiencia AR. La clave es la que va en el enlace y en el QR: /magic/<clave>/
const ALICE_LEGO = {
  name: "Alicia Lego",
  // `alice.mind` se compiló a partir de esta imagen exacta (v1, la azul).
  // Otra versión del cuadro necesita su propio archivo .mind.
  artwork: "/images/products/lego-alice/color/lego-alice-v1.webp",
  target: "/alice.mind",
  video: "/ar/alice-lego/animacion.mp4",
  // Alto entre ancho de la obra impresa (1536 x 2730).
  aspect: 2730 / 1536,
  // Medida en cm cuando el enlace no la trae. La animación se recorta igual que la impresión.
  print: { width: 38, height: 78 },
  // Franja vertical útil del video, de abajo (0) a arriba (1): fuera de ella hay barras negras.
  videoVisibleRange: [0.01, 0.99],
  // El video quedó corrido 4 px de 720 a la derecha respecto a la obra.
  videoShiftX: 4 / 720,
};

export const MAGIC_REGISTRY = {
  "alice-lego": ALICE_LEGO,
  // /magic/ sin clave abre el único cuadro disponible.
  default: ALICE_LEGO,
};
