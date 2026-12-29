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
export const COLLECTIONS = [
  {
    // Copia de la del taller. Se activa cuando haya en el AR al menos dos de estas obras.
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
      sonido: "noche",
      volumen: 35,
      capas: [],
      puente: { tipo: "fugaz", cuantas: 1, tamano: 22, velocidad: 40, alcance: 62, direccion: 352, color: "#fff1c4", inicio: 10, fin: 13 },
    },
  },
  {
    // Provisional: las tres son de autores distintos y sirven para probar la idea.
    id: "arte-clasico",
    nombre: "Arte clásico",
    obras: [
      "la-noche-estrellada-vincent-van-gogh",
      "la-gran-ola-de-kanagawa-katsushika-hokusai",
      "nocturno-en-negro-y-oro-el-cohete-que-cae-james-mcneill-whistler",
    ],
    minimo: 2,
    animacion: {
      duracion: 12,
      sonido: "magia",
      volumen: 60,
      capas: [
        { id: "junta-luz", tipo: "destellar", params: { intensidad: 45, velocidad: 45, color: "#ffd98a" } },
        { id: "junta-estrellas", tipo: "estrellas", params: { cantidad: 45, tamano: 30, alcance: 45, color: "#ffe2a0" } },
      ],
      puente: { cantidad: 140, tamano: 30, velocidad: 45, alcance: 45, color: "#ffd98a" },
    },
  },
];

// Lo que las colecciones agregan a una obra. `conjunto` le dice al motor que solo aparece en grupo.
export const groupLayers = (obra, collections = COLLECTIONS) =>
  collections
    .filter(({ obras }) => obras.includes(obra))
    .flatMap(({ animacion }) => animacion.capas.filter((capa) => !capa.obra || capa.obra === obra))
    .map((capa) => ({ ...capa, conjunto: true }));
