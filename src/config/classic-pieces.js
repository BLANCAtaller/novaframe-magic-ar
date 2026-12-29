// Prueba de cuadros clásicos: se abre en /magic/clasicos/ y no aparece en el QR de los clientes, para
// no tocar lo que ya funciona de Alicia y Matías. Al aprobar una pieza, se pasa a MAGIC_PIECES.
//
// `animation` usa el formato del taller de efectos (src/lib/magic/taller/tipos.js): las zonas van en
// fracciones de la obra, de 0 a 1 desde abajo a la izquierda.
import { limpiarAnimacion } from "../lib/magic/taller/tipos.js";
import { groupLayers } from "./collections.js";

export const CLASSICS_ID = "clasicos";

const oval = (x, y, rx, ry) => ({ x, y, rx, ry });
const outline = (...puntos) => ({ puntos });
// Lo mismo que usa el taller en esta obra: se ve redondo a pesar de que la obra es apaisada.
const round = (x, y, rx, ry = rx / 0.792) => ({ x, y, rx, ry });
const layer = (id, tipo, nombre, formas, params, tiempo) => ({ id, tipo, nombre, formas, params, ...tiempo });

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
    aspect: 1188 / 1500,
    print: { width: 80, height: 60 },
    // Copia de la que Jesus aprobó en el taller el 29-dic-2026: los cambios se hacen allá.
    animation: {
      entrada: "pintar", superficie: "lisa", levanta: "claro", relieve: 0, movimiento: 0, sonido: "noche", volumen: 35, duracion: 15,
      capas: [
        layer("lejos", "plano", "Cielo, lejos", [outline([0, 0.3], [0.1, 0.315], [0.3, 0.325], [0.42, 0.315], [0.555, 0.355], [0.565, 0.43], [0.62, 0.43], [0.63, 0.385], [0.66, 0.4], [0.78, 0.4], [0.88, 0.47], [1, 0.51], [1, 1], [0, 1])], { profundidad: -60, suave: 60 }),
        layer("colinas", "plano", "Colinas, a media distancia", [outline([0, 0.2], [0.3, 0.24], [0.45, 0.25], [0.56, 0.265], [0.561, 0.35], [0.625, 0.375], [0.626, 0.275], [0.75, 0.3], [0.88, 0.33], [1, 0.38], [1, 0.51], [0.88, 0.47], [0.78, 0.4], [0.66, 0.4], [0.55, 0.355], [0.42, 0.315], [0.3, 0.325], [0.1, 0.315], [0, 0.3])], { profundidad: -20, suave: 60 }),
        layer("cerca", "plano", "Pueblo, cerca", [outline([0, 0], [1, 0], [1, 0.36], [0.88, 0.31], [0.75, 0.28], [0.625, 0.255], [0.62, 0.42], [0.565, 0.42], [0.56, 0.245], [0.45, 0.23], [0.3, 0.22], [0, 0.18])], { profundidad: 25, suave: 40 }),
        layer("viento", "pincelada", "Viento del cielo", [outline([0, 0.33], [0.3, 0.35], [0.42, 0.34], [0.55, 0.38], [0.66, 0.425], [0.78, 0.425], [0.88, 0.495], [1, 0.535], [1, 1], [0, 1])], { intensidad: 45, velocidad: 22, suave: 70 }),
        layer("remolino", "remolino", "Remolino grande", [round(0.475, 0.635, 0.14)], { intensidad: 55, velocidad: 18, sentido: "derecha", suave: 100 }),
        layer("remolino-2", "remolino", "Remolino chico", [round(0.625, 0.545, 0.085)], { intensidad: 45, velocidad: 24, sentido: "derecha", suave: 100 }),
        layer("luna", "brillar", "Halo de la luna", [round(0.915, 0.83, 0.085)], { intensidad: 40, velocidad: 26, color: "#ffb52e", orden: "juntas", tocar: "chispas", suave: 100 }),
        layer("estrellas", "brillar", "Halos de las estrellas", [round(0.325, 0.47, 0.058), round(0.05, 0.75, 0.042), round(0.14, 0.915, 0.042), round(0.02, 0.55, 0.028), round(0.385, 0.895, 0.04), round(0.6, 0.885, 0.04), round(0.7, 0.69, 0.04), round(0.485, 0.955, 0.025), round(0.275, 0.965, 0.025), round(0.79, 0.93, 0.025)], { intensidad: 50, velocidad: 38, color: "#ffe07a", orden: "destiempo", tocar: "chispas", suave: 100 }),
        layer("ventanas", "brillar", "Ventanas del pueblo", [[0.4462, 0.125], [0.848, 0.1425], [0.592, 0.155], [0.9105, 0.0625], [0.53, 0.146], [0.7113, 0.14], [0.4855, 0.0625], [0.82, 0.065], [0.6775, 0.14], [0.9462, 0.0625], [0.7775, 0.161], [0.5195, 0.0625], [0.935, 0.1625], [0.715, 0.0575]].map(([x, y]) => round(x, y, 0.011)), { intensidad: 70, velocidad: 45, color: "#ff9a2e", orden: "una", tocar: "nada", suave: 60 }),
        layer("cipres", "salir", "Ciprés", [
          outline([0.095, 0], [0.11, 0.12], [0.105, 0.22], [0.135, 0.33], [0.14, 0.45], [0.165, 0.55], [0.17, 0.66], [0.195, 0.76], [0.2, 0.86], [0.222, 0.985], [0.238, 0.87], [0.25, 0.78], [0.258, 0.66], [0.282, 0.56], [0.28, 0.45], [0.308, 0.36], [0.312, 0.24], [0.345, 0.14], [0.37, 0]),
          outline([0.33, 0], [0.335, 0.1], [0.355, 0.2], [0.372, 0.26], [0.385, 0.18], [0.395, 0.08], [0.4, 0]),
        ], { intensidad: 24, velocidad: 24, grosor: 25, giro: 8, llama: 55, suave: 12 }),
        layer("fugaz", "fugaz", "Estrella fugaz", [round(0.42, 0.93, 0.02)], { cuantas: 1, tamano: 30, velocidad: 40, alcance: 48, direccion: 335, color: "#fff1c4" }, { inicio: 8, fin: 9.6 }),
      ],
    },
  }),
  classic({
    id: "gran-ola",
    obra: "la-gran-ola-de-kanagawa-katsushika-hokusai",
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
