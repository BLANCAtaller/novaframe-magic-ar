import { WORMHOLE } from "../lib/magic/taller/aprobadas.js";
import { limpiarAnimacion } from "../lib/magic/taller/tipos.js";
import { CLASSIC_PIECES, CLASSICS_ID } from "./classic-pieces.js";
import { COLLECTIONS } from "./collections.js";
import { privateCollections, privatePieces } from "./private-pieces.js";

// Cuadros con experiencia AR. Un solo QR (/magic/) reconoce todos los de MAGIC_PIECES.
//
// Para agregar una pieza hacen falta tres archivos en public/ar/<id>/ y una entrada aquí:
//   - reconocimiento.mind: lo que busca la cámara. Se compila de la imagen EXACTA que se imprime,
//     reducida a 1000 px por lado: más detalle del que ve la cámara solo hace pesada la descarga.
//   - obra.webp: copia ligera de esa misma imagen, para comprobar la pieza y medir su recorte.
//   - animacion.mp4, si lleva video. Con el efecto "layers" se le suma lo que diga `animation`, en el
//     formato del taller; con "fade" solo se funde y debe empezar idéntico a la impresión.
// Si el video trae la obra con bandas, recortada o corrida, `videoFrame` dice dónde quedó, en
// fracciones del video desde abajo a la izquierda. Sin él se supone completa y centrada.
// `play` es lo que el cuadro le lanza a la persona que se pone junto a él; los tipos están en loose-pieces.js.
// Si cambia un archivo, cámbiale el nombre: Vercel guarda los .mind un año en el teléfono.
const PUBLIC_PIECES = [
  {
    id: "astronauta-wormhole",
    name: "Astronauta Wormhole",
    title: "Despierta al astronauta",
    intro: "Apunta la cámara a tu cuadro y cruza el agujero de gusano.",
    // No hay archivo original: es la foto del cuadro impreso, enderezada de esquina a esquina.
    artwork: "/ar/astronauta-wormhole/obra.webp",
    reference: "/ar/astronauta-wormhole/obra.webp",
    // La misma foto con el color y las orillas limpias. La cámara busca la otra, que es como se ve el cuadro.
    painting: "/ar/astronauta-wormhole/pintura.webp",
    lookalikes: [],
    target: "/ar/astronauta-wormhole/reconocimiento.mind",
    effect: "layers",
    animation: limpiarAnimacion(WORMHOLE),
    play: { kind: "stars", colors: ["#b9a0ff", "#ff9a3c", "#8fd0ff"] },
    aspect: 1482 / 900,
    print: { width: 34, height: 56 },
  },
  ...CLASSIC_PIECES,
];

// La dirección pública no incluye las piezas que Jesus pidió dejar en privado. Lo decide
// scripts/construir.mjs, que además borra sus archivos. Al comparar así, el código de esas piezas ni
// siquiera entra en la página publicada.
export const MAGIC_PIECES =
  process.env.NEXT_PUBLIC_SOLO_PUBLICAS === "1" ? PUBLIC_PIECES : [...privatePieces(), ...PUBLIC_PIECES];

export const MAGIC_COLLECTIONS =
  process.env.NEXT_PUBLIC_SOLO_PUBLICAS === "1" ? COLLECTIONS : [...privateCollections(), ...COLLECTIONS];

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
