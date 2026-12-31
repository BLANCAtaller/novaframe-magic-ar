// Colecciones: cuadros que, al verse juntos, agregan una animación además de la suya.
// Es el mismo formato que arma el taller de efectos, para copiar aquí lo que se diseñe allá:
//
// { id, nombre, obras: [ids del taller], minimo,
//   animacion: { duracion, sonido, volumen, capas: [...], puente: { cantidad, tamano, velocidad, alcance, color } | null } }
//
// - `minimo`: cuántas deben verse a la vez.
// - `capas`: iguales a las de cada obra; se encienden sobre todas las de la colección. Una capa con
//   `obra: id` sale solo en esa, para poder usar zonas dibujadas sobre ella.
// - `puente`: lo que cruza de un cuadro a otro. Sin `tipo` son luces viajeras. Con `tipo: "fugaz"` es una
//   estrella que pasa una vez por ciclo: { tipo, cuantas, tamano, direccion, color, inicio, fin }.
//   Con `tipo: "puerta"` es el torii del taller, que rodea a los cuadros: { tipo, tamano, alcance, color }.
export const COLLECTIONS = [
  {
    // Copia de la del taller, con los tiempos ajustados allá a mano.
    id: "van-gogh-noche",
    nombre: "Noches de Van Gogh",
    obras: [
      "la-noche-estrellada-vincent-van-gogh",
      "noche-estrellada-sobre-el-rodano-vincent-van-gogh",
      "terraza-de-cafe-por-la-noche-vincent-van-gogh",
    ],
    minimo: 2,
    animacion: {
      duracion: 15,
      sonido: "canon",
      volumen: 72,
      capas: [],
      puente: { tipo: "fugaz", cuantas: 1, tamano: 22, velocidad: 40, alcance: 62, direccion: 352, color: "#fff1c4", inicio: 1.9, fin: 14.8 },
    },
  },
];

// Lo que las colecciones agregan a una obra. `conjunto` le dice al motor que solo aparece en grupo.
export const groupLayers = (obra, collections = COLLECTIONS) =>
  collections
    .filter(({ obras }) => obras.includes(obra))
    .flatMap(({ animacion }) => animacion.capas.filter((capa) => !capa.obra || capa.obra === obra))
    .map((capa) => ({ ...capa, conjunto: true }));
