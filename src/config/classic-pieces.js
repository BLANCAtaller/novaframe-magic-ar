// Prueba de cuadros clásicos: se abre en /magic/clasicos/ y no aparece en el QR de los clientes, para
// no tocar lo que ya funciona de Alicia y Matías. Al aprobar una pieza, se pasa a MAGIC_PIECES.
//
// `animation` usa el formato del taller de efectos (src/lib/magic/taller/tipos.js): las zonas van en
// fracciones de la obra, de 0 a 1 desde abajo a la izquierda.
import { limpiarAnimacion } from "../lib/magic/taller/tipos.js";

export const CLASSICS_ID = "clasicos";

const oval = (x, y, rx, ry) => ({ x, y, rx, ry });
const outline = (...puntos) => ({ puntos });

// Lo que cada obra agrega cuando se ve junto a las demás de su colección.
const TOGETHER = [
  { id: "junta-luz", tipo: "destellar", conjunto: true, params: { intensidad: 45, velocidad: 45, color: "#ffd98a" } },
  { id: "junta-estrellas", tipo: "estrellas", conjunto: true, params: { cantidad: 45, tamano: 30, alcance: 45, color: "#ffe2a0" } },
];

const classic = ({ id, animation, ...piece }) => ({
  id,
  title: piece.name,
  artwork: `/ar/${id}/obra.webp`,
  reference: `/ar/${id}/obra.webp`,
  lookalikes: [],
  target: `/ar/${id}/reconocimiento.mind`,
  effect: "layers",
  animation: limpiarAnimacion({ duracion: 12, ...animation, capas: [...animation.capas, ...TOGETHER] }),
  ...piece,
});

export const CLASSIC_PIECES = [
  classic({
    id: "noche-estrellada",
    name: "La noche estrellada",
    intro: "Vincent van Gogh, 1889. Interpretación animada de NovaFrame.",
    aspect: 23756 / 30000,
    print: { width: 80, height: 60 },
    animation: {
      superficie: "lisa", levanta: "claro", relieve: 18, sonido: "viento", volumen: 60,
      capas: [
        { id: "cielo", tipo: "pincelada", nombre: "Cielo", params: { intensidad: 70, velocidad: 30, suave: 60 },
          formas: [outline([0, 0.42], [0.3, 0.4], [0.5, 0.36], [0.72, 0.4], [1, 0.52], [1, 1], [0, 1])] },
        { id: "cipres", tipo: "mecer", nombre: "Ciprés", params: { intensidad: 14, velocidad: 28, apoyo: "abajo", suave: 60 },
          formas: [outline([0.1, 0], [0.12, 0.3], [0.19, 0.7], [0.225, 0.98], [0.27, 0.6], [0.32, 0.3], [0.37, 0])] },
        { id: "luna", tipo: "brillar", nombre: "Luna", params: { intensidad: 55, velocidad: 36, color: "#ffb52e" }, formas: [oval(0.915, 0.83, 0.075, 0.1)] },
        { id: "estrellas", tipo: "brillar", nombre: "Estrellas", params: { intensidad: 60, velocidad: 48, color: "#ffe07a" },
          formas: [oval(0.32, 0.45, 0.05, 0.065), oval(0.05, 0.75, 0.04, 0.05), oval(0.14, 0.92, 0.04, 0.05), oval(0.38, 0.9, 0.04, 0.05), oval(0.6, 0.88, 0.04, 0.05), oval(0.7, 0.68, 0.04, 0.05)] },
        { id: "ventanas", tipo: "brillar", nombre: "Ventanas", params: { intensidad: 50, velocidad: 62, color: "#ff9a2e", suave: 60 }, formas: [outline([0.38, 0.03], [1, 0.03], [1, 0.24], [0.38, 0.24])] },
        { id: "polvo", tipo: "chispas", nombre: "Polvo de estrellas", params: { cantidad: 45, tamano: 14, velocidad: 25, alcance: 45, color: "#ffe9a3" }, formas: [outline([0.35, 0.5], [1, 0.55], [1, 1], [0.35, 1])] },
      ],
    },
  }),
  classic({
    id: "gran-ola",
    name: "La gran ola",
    intro: "Katsushika Hokusai, 1831. Interpretación animada de NovaFrame.",
    aspect: 5640 / 8242,
    print: { width: 60, height: 40 },
    animation: {
      superficie: "lisa", levanta: "oscuro", relieve: 0, sonido: "mar", volumen: 70,
      capas: [
        { id: "ola", tipo: "mecer", nombre: "La gran ola", params: { intensidad: 24, velocidad: 30, apoyo: "abajo", suave: 70 },
          formas: [outline([0, 0.1], [0, 0.78], [0.2, 0.94], [0.4, 0.92], [0.58, 0.68], [0.5, 0.5], [0.36, 0.4], [0.3, 0.2])] },
        { id: "volumen", tipo: "levantar", nombre: "Volumen de la ola", params: { intensidad: 45, velocidad: 30, suave: 90 },
          formas: [outline([0.03, 0.4], [0.05, 0.75], [0.22, 0.9], [0.4, 0.88], [0.54, 0.68], [0.4, 0.55], [0.25, 0.4])] },
        { id: "agua", tipo: "pincelada", nombre: "Agua", params: { intensidad: 45, velocidad: 34, suave: 50 }, formas: [outline([0, 0], [1, 0], [1, 0.26], [0.62, 0.22], [0.3, 0.4], [0, 0.5])] },
        { id: "barca-izquierda", tipo: "desplazar", nombre: "Barca izquierda", params: { intensidad: 22, velocidad: 36, direccion: 80, suave: 60 }, formas: [oval(0.3, 0.2, 0.2, 0.09)] },
        { id: "barca-derecha", tipo: "desplazar", nombre: "Barca derecha", params: { intensidad: 26, velocidad: 40, direccion: 100, suave: 60 }, formas: [oval(0.83, 0.33, 0.17, 0.09)] },
        { id: "espuma", tipo: "salpicar", nombre: "Espuma", params: { cantidad: 200, tamano: 22, velocidad: 48, alcance: 42, direccion: 35, color: "#f4f1e4" },
          formas: [outline([0.2, 0.86], [0.42, 0.88], [0.6, 0.66], [0.54, 0.56], [0.4, 0.74], [0.2, 0.8])] },
      ],
    },
  }),
  classic({
    id: "nocturno-whistler",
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
