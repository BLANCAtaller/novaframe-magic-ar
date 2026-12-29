// Colecciones: cuadros que, al verse juntos, agregan una animación además de la suya.
//
// Una colección tiene dos partes:
//   - Lo que cambia DENTRO de cada obra son capas normales del taller marcadas con `conjunto: true`
//     en la animación de esa obra. Se encienden y se apagan solas.
//   - Lo que pasa ENTRE los cuadros es `puente`: luces que viajan de uno a otro.
//
// { id, nombre, piezas: [ids], minimo, sonido, volumen, puente: { cantidad, tamano, velocidad, alcance, color } }
// `minimo` es cuántas deben verse a la vez. Los números van de 0 a 100, como en el taller.
export const COLLECTIONS = [
  {
    // Provisional: las tres son de autores distintos y sirven para probar la idea.
    id: "arte-clasico",
    nombre: "Arte clásico",
    piezas: ["noche-estrellada", "gran-ola", "nocturno-whistler"],
    minimo: 2,
    sonido: "magia",
    volumen: 60,
    puente: { cantidad: 140, tamano: 30, velocidad: 45, alcance: 45, color: "#ffd98a" },
  },
];
