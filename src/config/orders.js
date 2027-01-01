import { MAGIC_PIECES } from "./magic-registry.js";

// Pedidos personalizados. El QR de atrás de la pieza trae ?pedido=CÓDIGO: dice de quién es y qué recuerdos
// salen. Los nombres no sirven para eso, porque se repiten, y la cámara no los lee.
//
// Este repositorio es público: aquí solo va la muestra, con personajes inventados. Ni nombres ni videos de clientes.
//
// `memories.video` lleva los cuatro recuerdos en un solo archivo, dos arriba y dos abajo: un teléfono reproduce
// bien uno y se traba con cuatro. `cards` son sus tarjetas en el mismo orden, con la foto quieta y su título.
const ORDERS = {
  MUESTRA: {
    piece: "cuadro-luna",
    memories: { video: "/ar/cuadro-luna/recuerdos.mp4", cards: "/ar/cuadro-luna/tarjetas.webp" },
  },
};

// La pieza del pedido con sus recuerdos, o null si el código no existe: entonces la cámara busca todas.
export function findOrderPiece(code) {
  const key = code?.trim().toUpperCase();
  if (!key || !Object.hasOwn(ORDERS, key)) return null;
  const { piece: id, memories } = ORDERS[key];
  return { ...MAGIC_PIECES.find((piece) => piece.id === id), memories };
}
