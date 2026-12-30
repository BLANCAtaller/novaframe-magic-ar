// Cuadros clásicos de dominio público. Los reconoce el QR general y también se abren solos en
// /magic/clasicos/.
//
// `animation` usa el formato del taller de efectos (src/lib/magic/taller/tipos.js): las zonas van en
// fracciones de la obra, de 0 a 1 desde abajo a la izquierda.
import { GRAN_OLA, NOCHE_ESTRELLADA, RODANO, TERRAZA } from "../lib/magic/taller/aprobadas.js";
import { limpiarAnimacion } from "../lib/magic/taller/tipos.js";
import { groupLayers } from "./collections.js";

export const CLASSICS_ID = "clasicos";

const outline = (...puntos) => ({ puntos });

// `obra` es el id con que el taller conoce la pieza; las colecciones usan ese.
const classic = ({ id, obra, animation, ...piece }) => ({
  id,
  obra,
  title: piece.name,
  artwork: `/ar/${id}/obra.webp`,
  reference: `/ar/${id}/obra.webp`,
  lookalikes: [],
  target: `/ar/${id}/reconocimiento.mind`,
  effect: "layers",
  animation: limpiarAnimacion({ duracion: 12, ...animation, capas: [...animation.capas, ...groupLayers(obra)] }),
  ...piece,
});

export const CLASSIC_PIECES = [
  classic({
    id: "noche-estrellada",
    obra: "la-noche-estrellada-vincent-van-gogh",
    name: "La noche estrellada",
    intro: "Vincent van Gogh, 1889. Interpretación animada de NovaFrame.",
    hint: "Toca una estrella o la luna.",
    play: { kind: "stars", colors: ["#ffd45a", "#ffe9a8", "#9cc8ff"] },
    aspect: 1200 / 1500,
    print: { width: 80, height: 60 },
    animation: NOCHE_ESTRELLADA,
  }),
  classic({
    id: "noche-rodano",
    obra: "noche-estrellada-sobre-el-rodano-vincent-van-gogh",
    name: "Noche estrellada sobre el Ródano",
    intro: "Vincent van Gogh, 1888. Interpretación animada de NovaFrame.",
    hint: "Toca una estrella o un farol.",
    play: { kind: "stars", colors: ["#e9f28a", "#ffc65c", "#9cc8ff"] },
    aspect: 1163 / 1500,
    print: { width: 80, height: 60 },
    animation: RODANO,
  }),
  classic({
    id: "terraza-cafe",
    obra: "terraza-de-cafe-por-la-noche-vincent-van-gogh",
    name: "Terraza de café por la noche",
    intro: "Vincent van Gogh, 1888. Interpretación animada de NovaFrame.",
    hint: "Toca una estrella o la lámpara.",
    play: { kind: "stars", colors: ["#ffc04a", "#fff0b8", "#a9c8ff"] },
    aspect: 1500 / 1196,
    print: { width: 60, height: 80 },
    animation: TERRAZA,
  }),
  classic({
    id: "gran-ola",
    obra: "la-gran-ola-de-kanagawa-katsushika-hokusai",
    name: "La gran ola de Kanagawa",
    intro: "Katsushika Hokusai, c. 1831. Interpretación animada de NovaFrame.",
    hint: "Toca la ola.",
    play: { kind: "drops", colors: ["#dcebf2", "#8fb9d6", "#ffffff"] },
    aspect: 1088 / 1600,
    print: { width: 60, height: 40 },
    animation: GRAN_OLA,
  }),
];

// Dibujo de ensayo, en espera de la pintura real y su animación del taller. No se carga: cada obra de
// más hace más lento el arranque en el teléfono.
export const DRAFT_PIECES = [
  classic({
    id: "nocturno-whistler",
    obra: "nocturno-en-negro-y-oro-el-cohete-que-cae-james-mcneill-whistler",
    name: "Nocturno en negro y oro",
    intro: "James McNeill Whistler, 1875. Interpretación animada de NovaFrame.",
    aspect: 5807 / 4371,
    print: { width: 60, height: 80 },
    animation: {
      superficie: "lisa", levanta: "claro", relieve: 10, sonido: "cohetes", volumen: 70,
      capas: [
        { id: "humo", tipo: "pincelada", nombre: "Humo", params: { intensidad: 45, velocidad: 26, suave: 80 }, formas: [outline([0, 0.25], [1, 0.25], [1, 0.75], [0, 0.75])] },
        { id: "brasas", tipo: "brillar", nombre: "Brasas pintadas", params: { intensidad: 85, velocidad: 58, color: "#ffa733" }, formas: [] },
        { id: "cohetes", tipo: "cohetes", nombre: "Fuegos artificiales", params: { cantidad: 200, tamano: 16, velocidad: 34, alcance: 60, color: "#ffc65c" }, formas: [outline([0.2, 0.62], [0.85, 0.62], [0.85, 0.9], [0.2, 0.9])] },
        { id: "caen", tipo: "salpicar", nombre: "Chispas que caen", params: { cantidad: 120, tamano: 9, velocidad: 34, alcance: 38, direccion: 90, color: "#ffb347" }, formas: [outline([0.35, 0.4], [0.95, 0.4], [0.95, 0.85], [0.35, 0.85])] },
      ],
    },
  }),
];
